import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Download, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useAlert } from '../contexts/AlertContext'

/**
 * BillingCard (self-contained)
 * ---------------------------------------
 * - Owns its state and side effects (no props).
 * - Reads current user from AuthContext.
 * - Fetches subscription status on mount.
 * - Handles both "Manage Subscription" and "Upgrade" flows internally.
 * - Drop anywhere in your app without wiring.
 */
export default function BillingCard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showAlert } = useAlert()

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState(null) // 'active' | 'past_due' | 'canceled' | 'inactive' | null
  const planLabel = user?.subscription?.type
    ? user.subscription.type[0].toUpperCase() + user.subscription.type.slice(1)
    : 'Free'

  // fetch subscription status
  useEffect(() => {
    let cancelled = false
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/payments/subscription-status`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!cancelled) setStatus(data.status)
      } catch (err) {
        console.error(err)
        if (!cancelled) setStatus(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchStatus()
    return () => {
      cancelled = true
    }
  }, [])

  const handleManageSubscription = async () => {
    const subscriptions = user?.subscription || {}
    if (!subscriptions?.customerId) {
      showAlert('No active subscription to manage.', 'error')
      return
    }

    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/payments/customers/${subscriptions.customerId}`,
        { method: 'GET', credentials: 'include', headers: { Accept: 'application/json' } }
      )
      const body = await res.json()
      if (!res.ok) throw new Error(body.message || 'Failed to get billing URL')
      if (body.url) {
        window.location.href = body.url
      } else {
        showAlert('Failed to retrieve billing portal URL', 'error')
      }
    } catch (err) {
      console.error(err)
      showAlert('Error retrieving subscription data', 'error')
    }
  }

  const handleUpgrade = () => {
    navigate('/pricing')
  }

  const statusView = (() => {
    if (loading) return { label: 'Loading status…', Icon: Mail, tone: 'text-gray-500' }
    if (status === 'active') return { label: `✅ ${planLabel} — Active`, Icon: CheckCircle2, tone: 'text-green-700' }
    if (status === 'past_due') return { label: '⚠️ Payment Past Due', Icon: AlertCircle, tone: 'text-amber-700' }
    if (status === 'canceled') return { label: '❌ Subscription Canceled', Icon: XCircle, tone: 'text-red-700' }
    return { label: '❌ Not Subscribed', Icon: XCircle, tone: 'text-gray-700' }
  })()

  return (
    <section id="billing" className="rounded-2xl bg-white border p-6">
      <h2 className="text-base font-semibold flex items-center gap-2">
        <Mail className="h-4 w-4" /> Your Plan
      </h2>

      <div className="mt-2 flex items-center gap-2">
        <statusView.Icon className={`h-4 w-4 ${statusView.tone}`} />
        <p className={`text-lg ${statusView.tone}`}>{statusView.label}</p>
      </div>

      <div className="mt-4">
        {['active', 'past_due'].includes(status || '') ? (
          <button
            onClick={handleManageSubscription}
            disabled={loading}
            className="rounded-xl bg-gray-900 text-white font-semibold px-5 py-3 hover:bg-black disabled:opacity-60"
          >
            Manage Subscription <Download className="inline ml-2" />
          </button>
        ) : (
          <button
            onClick={handleUpgrade}
            disabled={loading}
            className="rounded-xl bg-gray-900 text-white font-semibold px-5 py-3 hover:bg-black disabled:opacity-60"
          >
            {status === 'canceled' || status === 'inactive' ? 'Subscribe Now' : 'Upgrade Membership'}
          </button>
        )}
      </div>
    </section>
  )
}
