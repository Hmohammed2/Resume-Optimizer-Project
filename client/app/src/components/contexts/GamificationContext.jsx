import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';

// ---- Config ----
const STORAGE_KEY = 'gamification:v1';
const XP_PER_LEVEL = 250;
const DAILY_XP_CAP = 300;

export const BADGES = {
    SOLID_FIT: { id: 'SOLID_FIT', name: 'Solid Fit', description: 'Reached 70% AI score once.' },
    STRONG_FIT: { id: 'STRONG_FIT', name: 'Strong Fit', description: 'Reached 85% AI score once.' },
    TOP_CANDIDATE: { id: 'TOP_CANDIDATE', name: 'Top Candidate', description: 'Reached 95% AI score once.' },
    PERFECT_MATCH: { id: 'PERFECT_MATCH', name: 'Perfect Match', description: 'Reached 100% AI score.' },
    KEYWORD_HUNTER: { id: 'KEYWORD_HUNTER', name: 'Keyword Hunter', description: 'Added 10 new keywords in one resume.' },
    CONSISTENCY_CHAMP: { id: 'CONSISTENCY_CHAMP', name: 'Consistency Champ', description: 'Optimized 7 days in a row.' },
};

const DEFAULT_WEEKLY_CHALLENGE = {
    id: 'WEEKLY_+10_AI',
    title: "Raise any resume's AI score by +10% this week",
    rewardXp: 150,
    active: false,
    startedAt: null,
    completedAt: null,
    meta: {},
};

// ---- Utilities (client-side only for derived data) ----
function levelProgress(xp) {
    const intoLevel = xp % XP_PER_LEVEL;
    return { intoLevel, toNext: XP_PER_LEVEL - intoLevel, ratio: intoLevel / XP_PER_LEVEL };
}

const LEVELS = [
    { level: 0, name: "Beginner Optimizer", icon: "🍼" },
    { level: 1, name: "Resume Rookie", icon: "🍼" },
    { level: 2, name: "Job Seeker", icon: "📘" },
    { level: 3, name: "CV Craftsman", icon: "✏️" },
    { level: 4, name: "Experience Explorer", icon: "🧭" },
    { level: 5, name: "Skill Sharpened", icon: "⚡" },
    { level: 6, name: "Optimization Adept", icon: "🎯" },
    { level: 7, name: "Matchmaker", icon: "❤️" },
    { level: 8, name: "Resume Hero", icon: "🛡️" },
    { level: 9, name: "Career Champion", icon: "🏆" },
    { level: 10, name: "Grandmaster of CVs", icon: "🌟" },
];

const initialState = {
    xp: 0,
    level: 0,
    lastActivityAt: null,
    cooldownUntil: null,
    daily: { dateKey: '', xpAwarded: 0 },
    streak: { days: 0, lastDateKey: null },
    badges: [],
    baselines: { firstAnalysis: null },
    weeklyChallenge: DEFAULT_WEEKLY_CHALLENGE,
};

const GamificationContext = createContext(null);

function reducer(state, action) {
    switch (action.type) {
        case 'HYDRATE_FROM_SERVER':
            return { ...state, ...action.payload };
        case 'HYDRATE_FROM_CACHE':
            return { ...state, ...action.payload };
        case 'RESET':
            return initialState;
        default:
            return state;
    }
}

export function GamificationProvider({ children, onAward, onBadge, userId }) {
    const [state, dispatch] = useReducer(reducer, initialState);
    const BACKEND = import.meta.env.VITE_BACKEND_URL;

    // --- tiny fetch helper
    const api = async (path, { method = 'GET', body } = {}) => {
        if (!BACKEND) throw new Error('BACKEND URL missing');
        const res = await fetch(`${BACKEND}/api/gamification${path}`, {
            method,
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
            body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
            // bubble error text up for UI if needed
            const text = await res.text().catch(() => '');
            throw new Error(text || `Request failed: ${method} ${path}`);
        }
        return res.json();
    };
    const refresh = async () => {
        const server = await api('/');
        dispatch({ type: 'HYDRATE_FROM_SERVER', payload: server });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(server));
        return server;
    };

    // --- initial hydrate: try server, fallback to cache
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                await refresh();
            } catch {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw && !cancelled) {
                        dispatch({ type: 'HYDRATE_FROM_CACHE', payload: JSON.parse(raw) });
                    }
                } catch { }
            }
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // persist to cache whenever state changes
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch { }
    }, [state]);

    // whenever the logged-in user changes, pull fresh stats
    useEffect(() => {
        if (!userId) {
            // logged out: clear state  cache
            dispatch({ type: 'RESET' });
            try { localStorage.removeItem(STORAGE_KEY); } catch { }
            return;
        }
        // logged in: fetch fresh from server
        refresh().catch(console.error);
    }, [userId]);

    // ---- Server-authoritative actions ----
    const awardXp = async (amount, meta = {}) => {
        if (!amount || amount <= 0) return;
        try {
            const { state: newState, granted } = await api('/award', { method: 'POST', body: { amount, meta } });
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
            if (granted > 0 && typeof onAward === 'function') onAward(granted, meta);
        } catch (e) {
            // optional: swallow or surface
            console.error(e);
        }
    };

    const grantBadge = async (badgeId, meta = {}) => {
        try {
            const newState = await api('/badge', { method: 'POST', body: { id: badgeId } });
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
            if (typeof onBadge === 'function') onBadge(badgeId, meta);
        } catch (e) {
            console.error(e);
        }
    };

    const setBaseline = async (baseline) => {
        if (!baseline) return;
        try {
            const newState = await api('/baseline', { method: 'POST', body: { firstAnalysis: baseline } });
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
        } catch (e) {
            console.error(e);
        }
    };

    const recordActivity = async (activityType, meta = {}) => {
        try {
            const newState = await api('/activity', { method: 'POST', body: { activityType, meta } });
            // After updating the streak, check for milestones
            const updatedStreak = newState.streak

            if (updatedStreak.days === 3) {
                awardXp(10, { reason: '3-day streak' });
            }
            if (updatedStreak.days === 7) {
                awardXp(50, { reason: '7-day streak' });
            }
            if (updatedStreak.days === 30) {
                grantBadge(BADGES.CONSISTENCY_CHAMP.id);
            }
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
        } catch (e) {
            console.error(e);
        }
    };

    const startWeeklyChallenge = async (meta) => {
        try {
            const challenge = { ...DEFAULT_WEEKLY_CHALLENGE, active: true, meta: meta || {} };
            const newState = await api('/weekly/start', { method: 'POST', body: { challenge } });
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
        } catch (e) {
            console.error(e);
        }
    };

    const completeWeeklyChallenge = async () => {
        try {
            const newState = await api('/weekly/complete', { method: 'POST' });
            dispatch({ type: 'HYDRATE_FROM_SERVER', payload: newState });
        } catch (e) {
            console.error(e);
        }
    };

    const levelInfo = LEVELS.find(l => l.level === (state.level || 0)) || { name: `Level ${state.level || 0}`, icon: "🎓" };

    const value = useMemo(() => ({
        state,
        xpProgress: levelProgress(state.xp || 0),
        currentLevel: state.level || 0,
        nextLevelAt: XP_PER_LEVEL * ((state.level || 0) + 1),
        levelName: levelInfo.name,
        levelIcon: levelInfo.icon,
        refresh,
        awardXp,
        grantBadge,
        setBaseline,
        recordActivity,
        startWeeklyChallenge,
        completeWeeklyChallenge,
        BADGES,
        XP_PER_LEVEL,
        DAILY_XP_CAP,
    }), [state]);

    return (
        <GamificationContext.Provider value={value}>
            {children}
        </GamificationContext.Provider>
    );
}

export function useGamification() {
    const ctx = useContext(GamificationContext);
    if (!ctx) throw new Error('useGamification must be used within a GamificationProvider');
    return ctx;
}

// ---- Optimizer helpers (unchanged API; now they trigger server endpoints via the actions above)
export function initBaselineIfNeeded(g, analysis) {
    if (!g?.state?.baselines?.firstAnalysis && analysis) {
        g.setBaseline({
            matchScore: analysis.matchScore,
            keywordPresenceScore: analysis.keywordPresenceScore || 0,
            keywordsFound: analysis.keywordsFound || [],
        });
        g.awardXp(5, { reason: 'first_analysis' });
        g.recordActivity('analyze');
    }
}

export function rewardAfterOptimization(g, initialAnalysis, newAnalysis) {
    if (!g || !initialAnalysis || !newAnalysis) return;
    const delta = Math.max(0, Math.round(newAnalysis.matchScore - initialAnalysis.matchScore));
    if (delta > 0) g.awardXp(delta, { reason: 'score_improvement', delta });

    const newlyAdded = (newAnalysis.newlyAddedKeywords || []).length;
    if (newlyAdded > 0) g.awardXp(newlyAdded * 2, { reason: 'keywords_added', count: newlyAdded });
    if (newlyAdded >= 10) g.grantBadge(BADGES.KEYWORD_HUNTER.id, { count: newlyAdded });

    const s = newAnalysis.matchScore;
    if (s >= 70) g.grantBadge(BADGES.SOLID_FIT.id);
    if (s >= 85) g.grantBadge(BADGES.STRONG_FIT.id);
    if (s >= 95) g.grantBadge(BADGES.TOP_CANDIDATE.id);
    if (s >= 100) g.grantBadge(BADGES.PERFECT_MATCH.id);

    g.recordActivity('optimize');
}
