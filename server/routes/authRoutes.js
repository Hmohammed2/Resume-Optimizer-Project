const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const {
  register,
  login,
  refreshToken,
  logout,
  verifyToken,
  resetPassword,
  changePassword,
  activateAccount
} = require('../controllers/authController');
const logger = require('../logger');

const router = express.Router();
router.use(cookieParser());
router.use(express.json());

// Rate limiters
const loginLimiter = rateLimit({ windowMs: 5*60*1000, max: 10, standardHeaders: true, legacyHeaders: false, handler: (req, res) => {
    logger.warn('Too many login attempts', { ip: req.ip });
    res.status(429).json({ message: 'Too many login attempts - please try again later' });
}});

// Public auth routes
router.post('/register', register);
router.post('/login', [body('email').notEmpty(), body('password').notEmpty()], loginLimiter, login);
router.post('/refresh-token', refreshToken);
router.post('/logout', logout);
router.get('/verify-token', verifyToken);
router.post('/reset-password', resetPassword);
router.get('/activate/:token', activateAccount);
router.post('/change-password/:token', changePassword);

module.exports = router;