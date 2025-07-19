// controllers/userController.js

const User          = require("../model/User");
const Feedback      = require("../model/Feedback");
const Subscription  = require("../model/Subscription");
const PaymentFacade = require("../services/PaymentFacade");
const Usage         = require("../model/Usage");
const logger        = require("../logger");
const bcrypt        = require("bcryptjs");
const mongoose      = require("mongoose");

/**
 * GET /user/:userId
 */
exports.getUser = async (req, res) => {
  const { userId } = req.params;
  logger.debug(`GET /user/${userId} – start`);
  try {
    const user = await User.findById(userId)
      .select({ _id:1,firstName:1,lastName:1,email:1 })
      .lean()
      .populate({
        path: "subscription",
        options: { sort: { current_period_end:-1, updatedAt:-1 }, limit:1 },
        select: "status_type current_period_start current_period_end customer_id subscription_type"
      });

    if (!user) {
      logger.warn(`GET /user/${userId} – not found`);
      return res.status(404).json({ message: "User not found" });
    }

    const [sub] = user.subscription || [];
    const resp = {
      _id: user._id,
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      subscription: sub
        ? {
            status: sub.status_type,
            currentPeriodStart: sub.current_period_start,
            currentPeriodEnd: sub.current_period_end,
            customerId: sub.customer_id,
            type: sub.subscription_type,
          }
        : null,
    };

    logger.info(`GET /user/${userId} – success; subscription: ${sub?.status_type||"none"}`);
    res.json(resp);
  } catch (err) {
    logger.error(`GET /user/${userId} – error: ${err.message}`);
    res.status(500).json({ message: "An unexpected error occurred. Please try again later." });
  }
};

/**
 * DELETE /user/delete/:userId
 */
exports.deleteAccount = async (req, res) => {
  const userId = req.params.userId;
  logger.debug(`DELETE /user/${userId} – start`);
  try {
    // Cancel Stripe subscription (ignore if none)
    try {
      await PaymentFacade.cancelSubscription(userId, false);
      logger.info(`Cancelled subscription for user ${userId}`);
    } catch (_) {
      logger.info(`No active subscription to cancel for user ${userId}`);
    }

    // Delete subscription records and user
    await Promise.all([
      Subscription.deleteMany({ user_id: userId }),
      User.deleteOne({ _id: userId }),
    ]);

    logger.info(`DELETE /user/${userId} – account deleted`);
    res.json({ message: "Account (and subscription) deleted successfully." });
  } catch (err) {
    logger.error(`DELETE /user/${userId} – error: ${err.message}`);
    res.status(500).json({ message: "Error deleting account." });
  }
};

/**
 * PUT /user/profile-change/:userId
 */
exports.updateProfile = async (req, res) => {
  const userId = req.params.userId;
  logger.debug(`PUT /user/profile-change/${userId} – start`);
  try {
    const { firstName, lastName, email } = req.body;
    const updateData = { firstName, lastName, email };
    Object.keys(updateData).forEach(k => updateData[k]==null && delete updateData[k]);

    const user = await User.findByIdAndUpdate(userId, { $set: updateData }, { new: true });
    if (!user) {
      logger.warn(`PUT /user/profile-change/${userId} – not found`);
      return res.status(404).json({ message: "User not found" });
    }

    logger.info(`PUT /user/profile-change/${userId} – success`);
    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    logger.error(`PUT /user/profile-change/${userId} – error: ${err.message}`);
    res.status(500).json({ message: "An unexpected error occurred. Please try again later." });
  }
};

/**
 * POST /user/change-password
 */
exports.changePassword = async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;
  logger.debug(`POST /user/change-password – start; userId: ${userId}`);

  try {
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new passwords are required." });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ message: "Current password is incorrect." });

    const pwdRx = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
    if (!pwdRx.test(newPassword)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    logger.info(`POST /user/change-password – success; userId: ${userId}`);
    res.json({ message: "Password changed successfully." });
  } catch (err) {
    logger.error(`POST /user/change-password – error: ${err.message}`);
    res.status(500).json({ message: "An unexpected error occurred. Please try again later." });
  }
};

/**
 * POST /user/verify-password
 */
exports.verifyPassword = async (req, res) => {
  const userId = req.user.id;
  const { password } = req.body;
  logger.debug(`POST /user/verify-password – start; userId: ${userId}`);

  try {
    if (!password) return res.status(400).json({ message: "Password is required." });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Incorrect password." });

    logger.info(`POST /user/verify-password – success; userId: ${userId}`);
    res.json({ message: "Password verified successfully." });
  } catch (err) {
    logger.error(`POST /user/verify-password – error: ${err.message}`);
    res.status(500).json({ message: "An unexpected error occurred. Please try again later." });
  }
};

/**
 * POST /user/feedback
 */
exports.postFeedback = async (req, res) => {
  const { user_id, message } = req.body;
  logger.debug(`POST /user/feedback – start; userId: ${user_id}`);

  try {
    if (!user_id || !message) {
      return res.status(400).json({ error: "User ID and message are required." });
    }
    const feedback = await Feedback.create({ user_id, message });
    logger.info(`POST /user/feedback – success; feedbackId: ${feedback._id}`);
    res.status(201).json({ message: "Feedback submitted successfully", feedback });
  } catch (err) {
    logger.error(`POST /user/feedback – error: ${err.message}`);
    res.status(500).json({ error: "An unexpected error occurred. Please try again later." });
  }
};

exports.getMonthlyUsage = async (req, res) => {
  try {
    // key was stored as a string (userId.toString() or req.ip)
    const userKey = req.params.userId || req.user._id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const result = await Usage.aggregate([
      {
        $match: {
          key: userKey,                 // ← match the string directly
          date: { $gte: startOfMonth },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$count" },
        },
      },
    ]);

    const used = (result.length > 0 && typeof result[0].total === "number")
      ? result[0].total
      : 0;

    res.json({ used });
  } catch (err) {
    logger.error(`GET /user/monthly – error: ${err.message}`);
    res.status(500).json({ error: "Could not retrieve monthly usage" });
  }
};

