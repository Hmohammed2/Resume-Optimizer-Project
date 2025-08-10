// models/Gamification.js
const mongoose = require("mongoose");

const DailySchema = new mongoose.Schema({
    dateKey: { type: String, required: true },   // e.g. "2025-08-09" or locale date
    xpAwarded: { type: Number, default: 0 },
}, { _id: false });

const BaselinesSchema = new mongoose.Schema({
    firstAnalysis: {
        matchScore: Number,
        keywordPresenceScore: Number,
        keywordsFound: [String],
    }
}, { _id: false });

const WeeklyChallengeSchema = new mongoose.Schema({
    id: String,
    title: String,
    rewardXp: Number,
    active: Boolean,
    startedAt: Date,
    completedAt: Date,
    meta: Object,
}, { _id: false });

const GamificationSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    cooldownUntil: { type: Date, default: null },
    lastActivityAt: { type: Date, default: null },
    daily: { type: DailySchema, default: () => ({ dateKey: new Date().toDateString(), xpAwarded: 0 }) },
    streak: { days: { type: Number, default: 0 }, lastDateKey: { type: String, default: null } },
    badges: { type: [String], default: [] },
    baselines: { type: BaselinesSchema, default: () => ({}) },
    weeklyChallenge: { type: WeeklyChallengeSchema, default: () => ({}) },
    updatedAt: { type: Date, default: Date.now },
    version: { type: Number, default: 0 } // for conflict resolution if needed
});

module.exports = mongoose.model("Gamification", GamificationSchema);