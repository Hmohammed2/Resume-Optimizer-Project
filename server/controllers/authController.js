const bcrypt = require("bcryptjs");
const crypto = require('crypto');
const jwt = require("jsonwebtoken");
const User = require("../model/User");
const { validationResult } = require("express-validator");
const logger = require('../logger');
const { sendEmails } = require('../utils/sendEmails');

const FORGOT_TEMPLATE_ID = "d-4bf4f73a84ac4b8ca2304a9857c4f748";
const ACTIVATION_TEMPLATE_ID = "d-37a55fed4e224d84b7e6410658e82cfc";
// Check if environment is secure (e.g., production)
const isSecureEnv = ['production', 'UAT'].includes(process.env.NODE_ENV);

if (!process.env.JWT_SECRET_TOKEN || !process.env.JWT_REFRESH_SECRET) {
  logger.error("Missing JWT secrets in environment variables.");
  process.exit(1);
}

// Utility: generate JWT access token
const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET_TOKEN, { expiresIn: '1h' });
};

// @desc    Register new user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  logger.debug(`POST /register – start; email: ${email}`);
  try {
    const lowerCaseEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: lowerCaseEmail })) {
      logger.warn(`POST /register – user exists; email: ${lowerCaseEmail}`);
      return res.status(400).json({ message: 'User already exists' });
    }
    const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
    if (!pwdRegex.test(password)) {
      logger.warn(`POST /register – weak password; email: ${lowerCaseEmail}`);
      return res.status(400).json({ message: 'Password must be at least 8 characters long and include uppercase, lowercase, a number, and a special character' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const activationToken = crypto.randomBytes(32).toString('hex');
    const user = await User.create({ firstName, lastName, email: lowerCaseEmail, isVerified: false, activationToken, password: hashed });
    // Send activation email
    const activationLink = `${process.env.BACKEND_URL}/api/auth/activate/${activationToken}`;
    await sendEmails(
      [{ email: user.email, activation_link: activationLink, name: user.firstName }],
      ACTIVATION_TEMPLATE_ID,
      'no-reply@aielevatecv.com'
    );
    logger.info(`POST /register – success; userId: ${user._id}`);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    logger.error(`POST /register – error: ${err.message}`);
    res.status(500).json({ message: 'An unexpected error occurred. Please try again later.' });
  }
};

exports.activateAccount = async (req, res) => {
  const { token } = req.params;
  const user = await User.findOne({ activationToken: token });
  if (!user) return res.status(400).json({ message: 'Invalid or expired activation token.' });
  user.isVerified = true;
  user.activationToken = undefined;
  await user.save({ validateBeforeSave: false });
  logger.info(`GET /activate/${token} – success; userId: ${user._id}`);
  const redirectUrl = `${process.env.FRONTEND_URL}/?activated=1`; 
  return res.redirect(302, redirectUrl);
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) {
    logger.warn(`POST /login – validation errors; ${JSON.stringify(errs.array())}`);
    return res.status(400).json({ errors: errs.array() });
  }
  const { email, password } = req.body;
  logger.debug(`POST /login – start; email: ${email}`);
  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      logger.warn(`POST /login – invalid credentials; email: ${email}`);
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    if (!user.isVerified) {
      logger.warn(`POST /login – account not verified; email: ${email}`);
      return res.status(403).json({ message: 'Please activate your account via the email sent.' });
    }
    const accessToken = generateAccessToken({ userId: user._id, username: user.userName });
    const refreshToken = jwt.sign({ userId: user._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    const cookieOpts = { httpOnly: true, secure: isSecureEnv, sameSite: 'Strict' };
    res.cookie('token', accessToken, { ...cookieOpts, maxAge: 3600000 });
    res.cookie('refreshToken', refreshToken, { ...cookieOpts, maxAge: 7 * 24 * 3600000 });
    logger.info(`POST /login – success; userId: ${user._id}`);
    res.status(200).json({ token: accessToken });
  } catch (err) {
    logger.error(`POST /login – error: ${err.message}`);
    res.status(500).json({ message: 'An unexpected error occurred. Please try again later.' });
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh-token
exports.refreshToken = async (req, res) => {
  const oldToken = req.cookies.refreshToken;
  logger.debug('POST /refresh-token – start');
  if (!oldToken) return res.status(401).json({ message: 'Refresh token missing' });
  let payload;
  try { payload = jwt.verify(oldToken, process.env.JWT_REFRESH_SECRET); }
  catch (e) { logger.warn(`POST /refresh-token – invalid token: ${e.message}`); return res.status(403).json({ message: 'Invalid or expired refresh token' }); }
  const user = await User.findById(payload.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const newAccess = generateAccessToken({ userId: user._id, username: user.userName });
  const newRefresh = jwt.sign({ userId: user._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  try {
    const updated = await User.findOneAndUpdate(
      { _id: user._id, refreshToken: oldToken },
      { refreshToken: newRefresh }, { new: true }
    );
    if (!updated) return res.status(403).json({ message: 'Invalid refresh token' });
    const cookieOpts = { httpOnly: true, secure: isSecureEnv, sameSite: 'Strict' };
    res.cookie('token', newAccess, { ...cookieOpts, maxAge: 3600000 });
    res.cookie('refreshToken', newRefresh, { ...cookieOpts, maxAge: 7 * 24 * 3600000 });
    logger.info(`POST /refresh-token – success; userId: ${user._id}`);
    res.json({ token: newAccess });
  } catch (err) {
    logger.error(`POST /refresh-token – db error: ${err.message}`);
    res.status(500).json({ message: 'An unexpected error occurred. Please try again later.' });
  }
};
// @desc    Logout user
// @route   POST /api/auth/logout
exports.logout = async (req, res) => {
  logger.debug('POST /logout – start');
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      await User.findByIdAndUpdate(decoded.userId, { refreshToken: null });
      logger.debug(`POST /logout – cleared token; userId: ${decoded.userId}`);
    } catch (e) {
      logger.warn(`POST /logout – invalid token: ${e.message}`);
    }
  }
  res.clearCookie('token');
  res.clearCookie('refreshToken');
  logger.info('POST /logout – success');
  res.status(200).json({ message: 'Logged out successfully' });
};

// @desc    Verify access token
// @route   GET /api/auth/verify-token
exports.verifyToken = (req, res) => {
  const token = req.cookies.token;
  logger.debug('GET /verify-token – start');
  if (!token) return res.status(401).json({ message: 'Token is missing' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_TOKEN);
    logger.debug(`GET /verify-token – success; userId: ${decoded.userId}`);
    res.json({ valid: true, userId: decoded.userId, username: decoded.username });
  } catch (err) {
    logger.error(`GET /verify-token – error: ${err.message}`);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// @desc    Initiate password reset
// @route   POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  const { email } = req.body;
  logger.debug(`POST /reset-password – start; email: ${email}`);
  if (!email) return res.status(400).json({ message: 'Invalid email address' });
  try {
    const user = await User.findOne({ email });
    if (!user) {
      logger.warn(`POST /reset-password – no user; email: ${email}`);
      return res.status(200).json({ message: 'If an account with that email exists, a reset email has been sent.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiration = Date.now() + 3600000;
    user.resetToken = token;
    user.resetTokenExpiration = expiration;
    await user.save({ validateBeforeSave: false });
    const link = `${process.env.FRONTEND_URL}/change-password/${token}`;
    await sendEmails([{ email: user.email, reset_link: link, name: user.firstName }], FORGOT_TEMPLATE_ID, 'no-reply@aielevatecv.com');
    logger.info(`POST /reset-password – email sent; userId: ${user._id}`);
    res.status(200).json({ message: 'If an account with that email exists, a reset email has been sent.' });
  } catch (err) {
    logger.error(`POST /reset-password – error: ${err.message}`);
    res.status(500).json({ message: 'An unexpected error occurred. Please try again later.' });
  }
};

// @desc    Change password via reset token
// @route   POST /api/auth/change-password/:token
exports.changePassword = async (req, res) => {
  const { token } = req.params;
  const { newPassword } = req.body;
  logger.debug(`POST /change-password/${token} – start`);
  if (!newPassword) return res.status(400).json({ message: 'New password is required.' });
  try {
    const user = await User.findOne({ resetToken: token, resetTokenExpiration: { $gt: Date.now() } });
    if (!user) {
      logger.warn(`POST /change-password – invalid token: ${token}`);
      return res.status(400).json({ message: 'Invalid or expired token.' });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetToken = undefined;
    user.resetTokenExpiration = undefined;
    await user.save({ validateBeforeSave: false });
    logger.info(`POST /change-password – success; userId: ${user._id}`);
    res.status(200).json({ message: 'Password changed successfully.' });
  } catch (err) {
    logger.error(`POST /change-password – error: ${err.message}`);
    res.status(500).json({ message: 'An unexpected error occurred. Please try again later.' });
  }
};