import React, { useState } from 'react'
import { Eye, EyeOff, Shield } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useAlert } from '../contexts/AlertContext.jsx'

export default function SecurityCard() {
  const { user } = useAuth()
  const { showAlert } = useAlert()

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false })
  const [passwordRequirements, setPasswordRequirements] = useState({ length: false, uppercase: false, lowercase: false, number: false, special: false })
  const [passwordStrength, setPasswordStrength] = useState(0)
  const [error, setError] = useState('')

  const validatePassword = (password) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*]/.test(password),
    }
    setPasswordRequirements(requirements)
    setPasswordStrength(Object.values(requirements).filter(Boolean).length)
    return Object.values(requirements).every(Boolean)
  }

  const getPasswordStrengthInfo = () => {
    if (passwordStrength <= 2) return { label: 'Weak', cls: 'bg-red-700' }
    if (passwordStrength === 3) return { label: 'Fair', cls: 'bg-amber-700' }
    return { label: 'Strong', cls: 'bg-green-700' }
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (field === 'newPassword') validatePassword(value)
  }

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }))
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      showAlert('New passwords do not match', 'error')
      return
    }
    if (formData.newPassword && !validatePassword(formData.newPassword)) {
      showAlert('Password does not meet the requirements', 'error')
      return
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/user/change-password`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword,
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.message || 'Failed to update profile')

      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      showAlert('Settings updated successfully', 'success')
    } catch (err) {
      setError(err.message)
      showAlert(err.message, 'error')
    }
  }

  const strengthInfo = getPasswordStrengthInfo()

  return (
    <section id="security" className="rounded-2xl bg-white border p-6">
      <h2 className="text-base font-semibold flex items-center gap-2">
        <Shield className="h-4 w-4" /> Security
      </h2>
      {error && <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">⚠️ {error}</div>}
      <form onSubmit={handleProfileUpdate} className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input type="email" value={user?.email || ''} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50" />
        </div>
        <div className="md:col-span-2 space-y-4">
          {['current', 'new', 'confirm'].map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {field === 'current' ? 'Current Password' : field === 'new' ? 'New Password' : 'Confirm Password'}
              </label>
              <div className="relative">
                <input
                  type={showPasswords[field] ? 'text' : 'password'}
                  value={formData[field + (field === 'confirm' ? 'Password' : 'Password')] || formData[`${field}Password`] || ''}
                  onChange={(e) => handleInputChange(`${field}Password`, e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder={`Enter your ${field} password`}
                  disabled={field === 'confirm' && !formData.newPassword}
                />
                <button type="button" onClick={() => togglePasswordVisibility(field)} className="absolute right-3 top-1/2 -translate-y-1/2">
                  {showPasswords[field] ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {field === 'new' && (
                <>
                  <ul className="mb-4 text-sm space-y-1">
                    <li className={passwordRequirements.length ? 'text-green-600' : 'text-gray-500'}>• At least 8 characters</li>
                    <li className={passwordRequirements.uppercase ? 'text-green-600' : 'text-gray-500'}>• One uppercase letter</li>
                    <li className={passwordRequirements.lowercase ? 'text-green-600' : 'text-gray-500'}>• One lowercase letter</li>
                    <li className={passwordRequirements.number ? 'text-green-600' : 'text-gray-500'}>• One number</li>
                    <li className={passwordRequirements.special ? 'text-green-600' : 'text-gray-500'}>• One special character (!@#$%^&*)</li>
                  </ul>
                  <div className="mb-6 flex items-center gap-2">
                    <span className="text-sm">Strength:</span>
                    <span className={`inline-block w-3 h-3 rounded-full ${strengthInfo.cls}`} />
                    <span className="text-sm font-medium">{strengthInfo.label}</span>
                  </div>
                </>
              )}
              {field === 'confirm' && formData.confirmPassword && (
                <p className={`text-sm ${formData.newPassword === formData.confirmPassword ? 'text-green-600' : 'text-red-500'}`}>
                  {formData.newPassword === formData.confirmPassword ? '✅ Passwords match' : '❌ Passwords do not match'}
                </p>
              )}
            </div>
          ))}
          <div className="mt-6">
            <button type="submit" className="bg-black text-white px-6 py-3 rounded-lg hover:shadow-xl hover:scale-105">
              Update Settings
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
