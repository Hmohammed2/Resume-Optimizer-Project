import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGamification } from '../components/contexts/GamificationContext'

/**
 * GlobalXpToast
 * -------------------------------------------------
 * Mount once near the root (e.g., in App.jsx) and it will
 * listen for XP/level changes and show a bottom-right toast.
 *
 * Usage:
 *   <Navbar />
 *   <Outlet />
 *   <GlobalXpToast />
 */
export default function GlobalXpToast({ duration = 2500, right = 16, bottom = 16 }) {
  const g = useGamification()
  const [toast, setToast] = useState(null) // { delta, leveledUp, ts }
  const timer = useRef(null)
  const prevXp = useRef(g.state?.xp ?? 0)
  const prevLevel = useRef(g.currentLevel ?? 1)

  useEffect(() => {
    const delta = (g.state?.xp ?? 0) - (prevXp.current ?? 0)
    const leveledUp = (g.currentLevel ?? 0) > (prevLevel.current ?? 0)

    if (delta > 0 || leveledUp) {
      setToast({ delta: Math.max(delta, 0), leveledUp, ts: Date.now() })
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setToast(null), duration)
    }

    prevXp.current = g.state?.xp ?? 0
    prevLevel.current = g.currentLevel ?? 0

    return () => clearTimeout(timer.current)
  }, [g.state?.xp, g.currentLevel, duration])

  if (!toast) return null

  const into = Number(g.xpProgress?.intoLevel ?? 0)
  const toNext = Number(g.xpProgress?.toNext ?? 0)
  const nextAt = Number(g.nextLevelAt ?? into + toNext)

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      onClick={() => setToast(null)}
      className="fixed z-50 rounded-xl shadow-lg ring-1 ring-black/10 bg-white text-gray-800 px-3 py-6 text-xs animate-[fadein_.15s_ease-out]"
      style={{
        right,
        // Respect iOS safe-area.
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottom}px)`,
        minWidth: 160,
      }}
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white">
          {toast.leveledUp ? '⬆️' : '★'}
        </span>
        <div className="leading-tight">
          {toast.leveledUp ? (
            <>
              <div className="font-semibold">Level Up!</div>
              <div>Now Level {g.currentLevel}</div>
            </>
          ) : (
            <>
              <div className="font-semibold">XP +{toast.delta}</div>
              <div>
                {into}/{nextAt - toNext} to next
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
