// controllers/gamification.controllers.js
const Gamification = require("../model/Gamification");
const { awardXpServer, updateStreak } = require("../utils/gamification");

// GET /api/gamification
async function getState(req, res, next) {
  try {
    let doc = await Gamification.findOne({ user_id: req.user.id });
    if (!doc) doc = await Gamification.create({ user_id: req.user.id });
    return res.json(doc);
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/award
async function awardXp(req, res, next) {
  try {
    const { amount = 0, meta = {} } = req.body || {};
    let doc = await Gamification.findOne({ user_id: req.user.id });
    if (!doc) doc = await Gamification.create({ user_id: req.user.id });

    const { state, granted } = awardXpServer(doc.toObject(), Number(amount) || 0);
    state.streak = updateStreak(doc.streak);

    await Gamification.updateOne({ _id: doc._id }, state);
    const updated = await Gamification.findById(doc._id);
    return res.json({ granted, state: updated, meta });
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/badge
async function grantBadge(req, res, next) {
  try {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: "Missing badge id" });

    const doc = await Gamification.findOneAndUpdate(
      { user_id: req.user.id },
      { $addToSet: { badges: id }, $set: { updatedAt: new Date() } },
      { new: true, upsert: true }
    );
    return res.json(doc);
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/baseline
async function setBaseline(req, res, next) {
  try {
    const { firstAnalysis } = req.body || {};
    const doc = await Gamification.findOneAndUpdate(
      { user_id: req.user.id },
      { $set: { "baselines.firstAnalysis": firstAnalysis, updatedAt: new Date() } },
      { new: true, upsert: true }
    );
    return res.json(doc);
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/activity
async function recordActivity(req, res, next) {
  try {
    let doc = await Gamification.findOne({ user_id: req.user.id });
    if (!doc) doc = await Gamification.create({ user_id: req.user.id });

    const streak = updateStreak(doc.streak);
    doc.lastActivityAt = new Date();
    doc.streak = streak;
    await doc.save();

    return res.json(doc);
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/weekly/start
async function startWeekly(req, res, next) {
  try {
    const { challenge } = req.body || {};
    const doc = await Gamification.findOneAndUpdate(
      { user_id: req.user.id },
      {
        $set: {
          weeklyChallenge: {
            ...challenge,
            active: true,
            startedAt: new Date(),
            completedAt: null,
          },
          updatedAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );
    return res.json(doc);
  } catch (err) {
    return next(err);
  }
}

// POST /api/gamification/weekly/complete
async function completeWeekly(req, res, next) {
  try {
    let doc = await Gamification.findOne({ user_id: req.user.id });
    if (!doc) return res.json({}); // nothing to complete

    if (!doc.weeklyChallenge?.active || doc.weeklyChallenge.completedAt) {
      return res.json(doc);
    }

    const reward = doc.weeklyChallenge.rewardXp || 0;
    const { state } = awardXpServer(doc.toObject(), reward);
    state.weeklyChallenge = {
      ...(doc.weeklyChallenge.toObject?.() ?? doc.weeklyChallenge),
      active: false,
      completedAt: new Date(),
    };

    await Gamification.updateOne({ _id: doc._id }, state);
    const updated = await Gamification.findById(doc._id);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getState,
  awardXp,
  grantBadge,
  setBaseline,
  recordActivity,
  startWeekly,
  completeWeekly,
};
