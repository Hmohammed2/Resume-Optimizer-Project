import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts'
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
  const { state, xpProgress, currentLevel } = useGamification()
  const COLORS = ['#4ade80', '#60a5fa', '#f87171', '#fbbf24']; // Green, Blue, Red, Yellow

  const BACKEND = import.meta.env.VITE_BACKEND_URL

  // Optimizations/usage
  const [usage, setUsage] = useState({ used: 0, limit: 3 })
  const [loadingUsage, setLoadingUsage] = useState(true)
  const [applications, setApplications] = useState([]);
  // Plan/status
  const [status, setStatus] = useState(null) // 'active' | 'past_due' | 'canceled' | 'inactive' | null
  const [loadingStatus, setLoadingStatus] = useState(true)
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

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/applications`, {
          headers: {
            "Content-Type": "application/json",
          },
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) throw new Error("Failed to fetch applications");

        const data = await res.json();
        setApplications(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingRecent(false);
      }
    };

    fetchApplications();
  }, []);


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

  const statusCounts = applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  const recent = [...applications]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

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

  console.log(applications)

  return (
    <>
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
      </section>

      <section className="space-y-4">
        {/* Top row: Optimizations, Plan, XP */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* ...existing top row cards... */}
        </div>

        {/* Bottom row: Recent Activity (left) + Application Tracker (right) */}
        <div className="flex flex-col md:flex-row gap-4 mt-4">
          {/* Recent Activity */}
          <div className="flex-1 rounded-2xl bg-white border p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4" /> Recent Activity
              </h3>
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
                    <span className="text-sm text-gray-700">Created Application to {a.company}. Applied on {a.appliedDate}</span>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-gray-500">No recent activity.</p>
            )}
          </div>

          {/* Application Tracker */}
          <div className="flex-1 rounded-2xl bg-white border p-6">
            <h3 className="text-base font-semibold mb-4">Application Tracker</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  label={false} // hide data labels
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </>

  )
}
