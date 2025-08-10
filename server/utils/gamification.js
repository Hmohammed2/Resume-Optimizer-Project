// lib/gamification.js (CommonJS)
const XP_PER_LEVEL = 250;
const DAILY_XP_CAP = 300;
const COOLDOWN_MINUTES = 30;

const dateKey = (d = new Date()) => d.toDateString();
const calcLevel = (xp) => Math.floor(Math.max(0, xp) / XP_PER_LEVEL);

function updateStreak(streak) {
    const today = dateKey();
    if (!streak?.lastDateKey) return { days: 1, lastDateKey: today };
    if (streak.lastDateKey === today) return streak;
    const last = new Date(streak.lastDateKey);
    const diffDays = Math.round((new Date(today) - last) / 86400000);
    if (diffDays === 1) return { days: streak.days + 1, lastDateKey: today };
    return { days: 1, lastDateKey: today };
}

function awardXpServer(state, amount) {
    const now = new Date();
    //   if (state.cooldownUntil && now < new Date(state.cooldownUntil)) {
    //     return { state, granted: 0 };
    //   }
    const dk = dateKey(now);
    const daily =
        state.daily?.dateKey === dk ? state.daily : { dateKey: dk, xpAwarded: 0 };
    const remaining = Math.max(0, DAILY_XP_CAP - (daily.xpAwarded || 0));
    const grant = Math.max(0, Math.min(amount, remaining));

    const xp = (state.xp || 0) + grant;
    const level = calcLevel(xp);
    //   const cooldownUntil = new Date(now.getTime() + COOLDOWN_MINUTES * 60000);

    return {
        state: {
            ...state,
            xp,
            level,
            daily: { dateKey: dk, xpAwarded: (daily.xpAwarded || 0) + grant },
            //   cooldownUntil,
            updatedAt: now,
        },
        granted: grant,
    };
}

module.exports = {
    XP_PER_LEVEL,
    DAILY_XP_CAP,
    COOLDOWN_MINUTES,
    calcLevel,
    updateStreak,
    awardXpServer,
};
