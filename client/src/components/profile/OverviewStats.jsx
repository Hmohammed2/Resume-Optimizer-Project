import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useAlert } from '../contexts/AlertContext.jsx'
import { useGamification } from '../contexts/GamificationContext.jsx'
import { TrendingUp, CreditCard, Clock, Zap } from 'lucide-react'

/**
 * OverviewStats
 * -------------------------------------------------
 * Self-contained overview section with four cards:
 * 1) Optimizations this month
 * 2) Subscription plan + status
 * 3) XP progress bar
 * 4) Recent activity
 *
 * Drop-in component (no props). Reads from contexts + backend.
 */
export default function OverviewStats() {
  const { user } = useAuth()
  const { showAlert } = useAlert()
  const { state, xpProgress, currentLevel } = useGamification()

  const BACKEND = import.meta.env.VITE_BACKEND_URL

  // Optimizations/usage
  const [usage, setUsage] = useState({ used: 0, limit: 3 })
  const [loadingUsage, setLoadingUsage] = useState(true)

  // Plan/status
  const [status, setStatus] = useState(null) // 'active' | 'past_due' | 'canceled' | 'inactive' | null
  const [loadingStatus, setLoadingStatus] = useState(true)

  // Recent activity
  const [recent, setRecent] = useState([])
  const [loadingRecent, setLoadingRecent] = useState(true)

  // Fetch monthly usage (re-using your existing endpoint pattern)
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!user?._id) return
      try {
        const res = await fetch(`${BACKEND}/api/user/monthly/${user._id}`, { credentials: 'include' })
        const data = await res.json()
        if (!cancelled) {
          setUsage({ used: Number(data.used) || 0, limit: user?.subscription?.type === 'pro' ? 50 : 3 })
        }
      } catch (e) {
        console.error('Usage fetch failed', e)
      } finally {
        if (!cancelled) setLoadingUsage(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [user?._id])

  // Fetch subscription status
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/payments/subscription-status`, {
          method: 'GET', credentials: 'include', headers: { Accept: 'application/json' },
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!cancelled) setStatus(data.status)
      } catch (e) {
        console.error(e)
      } finally {
        if (!cancelled) setLoadingStatus(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [])

  // Fetch recent activity (tries two endpoints, then falls back to context if present)
  useEffect(() => {
    let cancelled = false
    const fallbackFromContext = () => {
      const ctx = Array.isArray(state?.activityLog)
        ? state.activityLog
        : Array.isArray(state?.activities)
        ? state.activities
        : Array.isArray(state?.recentActivities)
        ? state.recentActivities
        : []
      return ctx.slice(-5).reverse().map((a, i) => ({
        id: a?.id || i,
        message: a?.message || a?.text || a?.type || 'Activity',
        at: a?.at || a?.date || a?.createdAt || new Date().toISOString(),
      }))
    }

    const run = async () => {
      try {
        const u = user?._id
        if (!u) throw new Error('No user id')
        let res = await fetch(`${BACKEND}/api/user/activity/recent/${u}?limit=5`, { credentials: 'include' })
        if (!res.ok) {
          // try generic endpoint
          res = await fetch(`${BACKEND}/api/activity/recent?limit=5`, { credentials: 'include' })
        }
        if (res.ok) {
          const list = await res.json()
          if (!cancelled) {
            const mapped = (Array.isArray(list) ? list : list.items || []).map((a, i) => ({
              id: a.id || a._id || i,
              message: a.message || a.action || a.type || 'Activity',
              at: a.at || a.timestamp || a.createdAt || a.date || new Date().toISOString(),
            }))
            setRecent(mapped)
          }
        } else {
          if (!cancelled) setRecent(fallbackFromContext())
        }
      } catch (e) {
        console.warn('Recent activity fetch failed; falling back to context')
        if (!cancelled) setRecent(fallbackFromContext())
      } finally {
        if (!cancelled) setLoadingRecent(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [user?._id, state])

  const planLabel = user?.subscription?.type
    ? user.subscription.type[0].toUpperCase() + user.subscription.type.slice(1)
    : 'Free'

  const statusLabel = loadingStatus
    ? 'Loading…'
    : status === 'active'
    ? `✅ ${planLabel} — Active`
    : status === 'past_due'
    ? '⚠️ Payment Past Due'
    : status === 'canceled'
    ? '❌ Subscription Canceled'
    : '❌ Not Subscribed'

  const xpPct = Math.round((Number(xpProgress?.ratio) || 0) * 100)

  return (
    <section className="space-y-4">
      {/* Top row: Optimizations, Plan, XP */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Optimizations */}
        <div className="rounded-2xl bg-white border p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">Optimizations (Monthly)</p>
            <TrendingUp className="h-4 w-4 text-gray-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold">{loadingUsage ? '—' : usage.used}</span>
            <span className="text-sm text-gray-500">of {usage.limit}</span>
          </div>
          <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
            <div className="bg-gray-900 h-2 rounded-full" style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100 || 0)}%` }} />
          </div>
        </div>

        {/* Plan */}
        <div className="rounded-2xl bg-white border p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">Subscription</p>
            <CreditCard className="h-4 w-4 text-gray-400" />
          </div>
          <p className="mt-3 text-lg font-semibold">{planLabel}</p>
          <p className="text-sm mt-1">{statusLabel}</p>
        </div>

        {/* XP */}
        <div className="rounded-2xl bg-white border p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">XP Progress</p>
            <Zap className="h-4 w-4 text-gray-400" />
          </div>
          <p className="mt-2 text-sm text-gray-600">Level {currentLevel} · {state?.xp ?? 0} XP total</p>
          <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
            <div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${xpPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-gray-500">{xpProgress?.intoLevel} XP into level · {xpProgress?.toNext} to next</p>
        </div>
      </div>

      {/* Recent activity */}
      <div className="rounded-2xl bg-white border p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold flex items-center gap-2"><Clock className="h-4 w-4"/> Recent Activity</h3>
          {!loadingRecent && (
            <span className="text-xs text-gray-500">Last {recent.length} events</span>
          )}
        </div>
        {loadingRecent ? (
          <p className="mt-4 text-sm text-gray-500">Loading…</p>
        ) : recent.length ? (
          <ul className="mt-4 divide-y divide-gray-100">
            {recent.map((a) => (
              <li key={a.id} className="py-3 flex items-start justify-between gap-4">
                <span className="text-sm text-gray-700">{a.message}</span>
                <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(a.at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-gray-500">No recent activity.</p>
        )}
      </div>
    </section>
  )
}
