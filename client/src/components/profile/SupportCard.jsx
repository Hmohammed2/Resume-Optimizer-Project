import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HelpCircle, Bell, Eye, EyeOff } from 'lucide-react'

// Adjust these imports to your project structure
import { useAuth } from '../contexts/AuthContext.jsx'
import { useAlert } from '../contexts/AlertContext.jsx'
import MessageModal from '../MessageModal'
import SupportModal from '../SupportModal'

/**
 * SupportCard
 * -------------------------------------------------
 * Self-contained Support & Feedback + Delete Account section.
 * - Opens feedback modal and posts to /api/user/feedback
 * - Confirms password then deletes account via /api/user/delete/:id
 * - Uses its own internal state (no props required)
 */
export default function SupportCard() {
  const { user, logout } = useAuth()
  const { showAlert } = useAlert()
  const navigate = useNavigate()
  const BACKEND = import.meta.env.VITE_BACKEND_URL

  // Feedback modal state
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [feedbackLoading, setFeedbackLoading] = useState(false)

  // Delete account modal state
  const [isOpen, setIsOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [showDeletePassword, setShowDeletePassword] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleSendFeedback = async () => {
    if (!feedbackMessage.trim()) {
      showAlert('Please enter your feedback.', 'error')
      return
    }

    try {
      setFeedbackLoading(true)
      const res = await fetch(`${BACKEND}/api/user/feedback`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user?._id || '',
          message: feedbackMessage.trim(),
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to send feedback')

      showAlert('Thank you for your feedback!', 'success')
      setFeedbackMessage('')
      setFeedbackModalOpen(false)
    } catch (err) {
      showAlert(err.message, 'error')
    } finally {
      setFeedbackLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      showAlert('Please enter your password to confirm deletion', 'error')
      return
    }

    try {
      setDeleting(true)
      // 1) verify password
      let res = await fetch(`${BACKEND}/api/user/verify-password`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      })

      if (!res.ok) {
        if (res.status === 401) throw new Error('Incorrect password. Please try again.')
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.message || 'Password verification failed')
      }

      // 2) delete account
      res = await fetch(`${BACKEND}/api/user/delete/${user._id}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.message || 'Failed to delete account')
      }

      showAlert('Your account has been deleted successfully.', 'success')
      setIsOpen(false)
      setDeletePassword('')
      await logout()
      navigate('/')
    } catch (err) {
      showAlert(err.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      {/* Support Section */}
      <section className="bg-white rounded-3xl shadow-lg overflow-hidden mb-6">
        <div className="p-8">
          <h2 className="text-xl font-semibold text-black mb-4 flex items-center gap-2">
            <HelpCircle className="h-5 w-5" /> Support & Feedback
          </h2>
          <button
            onClick={() => setFeedbackModalOpen(true)}
            className="bg-black text-white px-6 py-3 rounded-lg transition-all duration-300 hover:shadow-xl hover:scale-105"
          >
            Send us Feedback <Bell className="inline ml-2" />
          </button>
        </div>
      </section>

      {/* Delete Account Section */}
      <section className="bg-white rounded-3xl shadow-lg overflow-hidden">
        <div className="p-8">
          <h2 className="text-xl font-semibold text-black mb-4">Delete your Account</h2>
          <p className="text-gray-700 mb-4">
            Deleting your account will permanently remove all your data, and cannot be undone.
          </p>
          <button
            onClick={() => setIsOpen(true)}
            className="bg-red-600 hover:bg-red-800 text-white px-6 py-3 rounded-lg transition-all duration-300 hover:shadow-xl hover:scale-105"
          >
            Delete My Account
          </button>
        </div>
      </section>

      {/* Confirm Delete Modal */}
      <MessageModal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false)
          setDeletePassword('')
        }}
        title="Account Deletion"
        onConfirm={handleDeleteAccount}
        confirmText={deleting ? 'Deleting…' : 'Confirm Delete'}
        confirmDisabled={deleting}
        text={
          <div className="space-y-4">
            <p className="text-base">Are you sure you want to delete your account? This action is irreversible.</p>
            <div>
              <label className="block text-sm font-bold mb-2">Enter your password to confirm</label>
              <div className="relative">
                <input
                  type={showDeletePassword ? 'text' : 'password'}
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  placeholder="Enter your password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowDeletePassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-800"
                >
                  {showDeletePassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>
        }
      />

      {/* Feedback Modal */}
      <SupportModal isOpen={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} title="Send us Feedback">
        <div className="space-y-4">
          <textarea
            className="w-full border rounded-md p-2 min-h-[200px]"
            placeholder="Write your feedback or message here..."
            value={feedbackMessage}
            onChange={(e) => setFeedbackMessage(e.target.value)}
            disabled={feedbackLoading}
          />
          <button
            onClick={handleSendFeedback}
            className="bg-green-600 hover:bg-green-800 text-white px-6 py-2 rounded-full text-base font-semibold w-full disabled:opacity-60"
            disabled={feedbackLoading}
          >
            {feedbackLoading ? 'Sending...' : 'Send'}
          </button>
        </div>
      </SupportModal>
    </>
  )
}
