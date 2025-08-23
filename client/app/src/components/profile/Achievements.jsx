import React from 'react'
import { useGamification, BADGES } from '../contexts/GamificationContext.jsx';
import RpgXpDial from '../RgpXpDial.js';

const Achievements = () => {
    const { state, xpProgress, currentLevel, levelName, levelIcon } = useGamification();

    return (
        <div className="bg-white rounded-3xl shadow-lg overflow-hidden mt-6 mb-6">
            <div className="p-8">

                {/* XP & Level */}
                <div className="mb-4">
                    <p className="text-lg font-medium flex items-center gap-2">
                        {levelIcon} Level {currentLevel} – {levelName}
                    </p>
                    <p className="text-sm text-gray-600">
                        {state.xp} XP — {xpProgress.intoLevel} XP into level {currentLevel}, {xpProgress.toNext} XP to next level {currentLevel + 1}
                    </p>

                    <div className="mt-4 flex items-center gap-4">
                        <RpgXpDial
                            value={xpProgress.ratio}        // 0..1
                            level={currentLevel}
                            rarity="common"                 // "common" | "rare" | "epic" | "legendary"
                            label="XP"
                            className="mt-4"
                        />

                        {/* Optional: textual summary beside the circle */}
                        <div className="text-sm text-gray-600">
                            <div><span className="font-medium">Into level:</span> {xpProgress.intoLevel} XP</div>
                            <div><span className="font-medium">To next:</span> {xpProgress.toNext} XP</div>
                        </div>
                    </div>
                </div>

                {/* Streak */}
                <div className="mb-4">
                    <p className="text-lg font-medium">🔥 Streak: {state.streak.days} days</p>
                </div>

                {/* Badges */}
                <div>
                    <p className="text-lg font-medium mb-2">Badges Earned</p>
                    {state.badges.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {state.badges.map((badgeId) => {
                                const badge = BADGES[badgeId];
                                return (
                                    <div
                                        key={badgeId}
                                        className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium"
                                        title={badge?.description}
                                    >
                                        🏅 {badge?.name || badgeId}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-gray-500">No badges earned yet</p>
                    )}
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium">Weekly Challenge</p>
                    {state.weeklyChallenge.active ? (
                        <div>
                            <p>{state.weeklyChallenge.title}</p>
                            <p className="text-xs text-gray-500">
                                Started at: {new Date(state.weeklyChallenge.startedAt).toLocaleDateString()}
                            </p>
                        </div>
                    ) : (
                        <button
                            onClick={() => startWeeklyChallenge('WEEKLY_+10_AI')}
                            className="mt-2 px-4 py-1 bg-blue-600 text-white rounded"
                        >
                            Start Challenge
                        </button>
                    )}
                </div>

            </div>
        </div>
    )
}

export default Achievements;
