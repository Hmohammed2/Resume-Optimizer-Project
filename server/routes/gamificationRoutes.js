// routes/gamification.routes.js
const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const cookieParser = require("cookie-parser");
const {
  getState,
  awardXp,
  grantBadge,
  setBaseline,
  recordActivity,
  startWeekly,
  completeWeekly,
} = require("../controllers/gamificationController");

const router = express.Router();
router.use(cookieParser());
router.use(express.json());

router.get("/", authMiddleware, getState);
router.post("/award", authMiddleware, awardXp);
router.post("/badge", authMiddleware, grantBadge);
router.post("/baseline", authMiddleware, setBaseline);
router.post("/activity", authMiddleware, recordActivity);
router.post("/weekly/start", authMiddleware, startWeekly);
router.post("/weekly/complete", authMiddleware, completeWeekly);

module.exports = router;
