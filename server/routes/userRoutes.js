const express = require("express");
const cookieParser = require("cookie-parser");
const {
  getUser,
  deleteAccount,
  updateProfile,
  changePassword,
  verifyPassword,
  postFeedback,
  getMonthlyUsage,
} = require("../controllers/userController");
const { authMiddleware, ensureSelfParam } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(express.json());
router.use(cookieParser());
router.use(authMiddleware);

// Fetch profile
router.get("/user/:userId", ensureSelfParam("userId"), getUser);

// Delete account
router.delete("/delete/:userId", ensureSelfParam("userId"), deleteAccount);

// Update profile fields
router.put("/profile-change/:userId", ensureSelfParam("userId"), updateProfile);

// Change password
router.post("/change-password", changePassword);

// Verify password (for deletion)
router.post("/verify-password", verifyPassword);

// Submit feedback
router.post("/feedback", postFeedback);

// Get monthly usage
router.get("/monthly/:userId", ensureSelfParam("userId"), getMonthlyUsage);

module.exports = router;
