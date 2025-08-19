import { useEffect, useState } from 'react'
import { useAuth } from '../components/contexts/AuthContext'
import { useAlert } from '../components/contexts/AlertContext'
import MessageModal from '../components/MessageModal'
import { useNavigate } from 'react-router-dom'
import {
    User,
    Eye,
    EyeOff,
    Download,
    HelpCircle,
    Mail,
    Bell
} from 'lucide-react';
import SupportModal from '../components/SupportModal'
import ProgressBar from '../components/ProgressBar'
import { useGamification, BADGES } from "../components/contexts/GamificationContext";
import RpgXpDial from '../components/RgpXpDial.js'

export default function Settings() {
    const { user, logout } = useAuth()
    const [status, setStatus] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const { showAlert } = useAlert()
    const [isOpen, setIsOpen] = useState(false)
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false)
    const [feedbackMessage, setFeedbackMessage] = useState('')
    const [feedbackLoading, setFeedbackLoading] = useState(false)
    const [deletePassword, setDeletePassword] = useState('');
    const [showDeletePassword, setShowDeletePassword] = useState(false);
    const [usage, setUsage] = useState({ used: 0, limit: 3 });
    const { state, xpProgress, currentLevel } = useGamification();


    const [loadingUsage, setLoadingUsage] = useState(true);
    const navigate = useNavigate()

    // Form data state
    const [formData, setFormData] = useState({
        userName: '',
        email: '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    })

    // Password visibility state
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    })

    // Add password validation states
    const [passwordRequirements, setPasswordRequirements] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false
    });
    const [passwordStrength, setPasswordStrength] = useState(0);
    const subscriptions = user?.subscription || []

    // Load user data
    useEffect(() => {
        if (user) {
            setFormData(prev => ({
                ...prev,
                userName: user.username || '',
                email: user.email || '',
            }))
        }
    }, [user])

    useEffect(() => {
        const fetchUsage = async () => {
            try {
                const res = await fetch(
                    `${import.meta.env.VITE_BACKEND_URL}/api/user/monthly/${user._id}`,
                    { credentials: 'include' }
                );
                const data = await res.json();
                // data = { used: number, plan: 'free'|'pro' }
                setUsage({
                    used: data.used,
                    limit: user?.subscription?.type === 'pro' ? 50 : 3
                });
            } catch {
                // handle error...
                console.error("Failed to fetch usage data");
            } finally {
                setLoadingUsage(false);
            }
        };
        fetchUsage();
    }, [user]);

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const res = await fetch(
                    `${import.meta.env.VITE_BACKEND_URL}/api/payments/subscription-status`,
                    {
                        method: 'GET',
                        credentials: 'include',              // send cookies
                        headers: { 'Accept': 'application/json' },
                    }
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                setStatus(data.status);
            } catch (err) {
                console.error(err);
                setError('Could not load your subscription status.');
            } finally {
                setLoading(false);
            }
        };

        fetchStatus();
    }, [user]);

    // Password validation function
    const validatePassword = (password) => {
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*]/.test(password)
        };

        setPasswordRequirements(requirements);

        // Calculate password strength (0-5)
        const strength = Object.values(requirements).filter(Boolean).length;
        setPasswordStrength(strength);

        return Object.values(requirements).every(Boolean);
    };

    // Function to get password strength label and color
    const getPasswordStrengthInfo = () => {
        if (passwordStrength <= 2) return { label: 'Weak', color: 'red' };
        if (passwordStrength === 3) return { label: 'Fair', color: 'amber' };
        return { label: 'Strong', color: 'green' };
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value,
        }))
    }

    const togglePasswordVisibility = (field) => {
        setShowPasswords(prev => ({
            ...prev,
            [field]: !prev[field],
        }))
    }

    const handleProfileUpdate = async (e) => {
        e.preventDefault();

        if (formData.newPassword) {
            if (formData.newPassword !== formData.confirmPassword) {
                showAlert('New passwords do not match', 'error');
                return;
            }
            if (!validatePassword(formData.newPassword)) {
                showAlert('Password does not meet the requirements', 'error');
                return;
            }
        }

        try {
            const payload = {};

            if (formData.newPassword) {
                payload.currentPassword = formData.currentPassword;
                payload.newPassword = formData.newPassword;
            }

            const res = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/user/change-password`,
                {
                    method: 'POST',
                    credentials: 'include',                      // send cookies
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                }
            );
            const body = await res.json();
            if (!res.ok) throw new Error(body.message || 'Failed to update profile');

            setFormData(prev => ({
                ...prev,
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            }));
            showAlert('Settings updated successfully', 'success');
        } catch (err) {
            showAlert(err.message, 'error');
        }
    };

    // Manage Subscription
    const handleManageSubscription = async () => {
        if (!subscriptions?.customerId) {
            showAlert("No active subscription to manage.", "error");
            return;
        }

        try {
            const res = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/payments/customers/${subscriptions.customerId}`,
                {
                    method: 'GET',
                    credentials: 'include',
                    headers: { 'Accept': 'application/json' },
                }
            );
            const body = await res.json();
            if (!res.ok) throw new Error(body.message || 'Failed to get billing URL');

            if (body.url) {
                window.location.href = body.url;
            } else {
                showAlert("Failed to retrieve billing portal URL", "error");
            }
        } catch (err) {
            showAlert("Error retrieving subscription data", "error");
        }
    };

    // Delete Account
    const handleDeleteAccount = async () => {
        if (!deletePassword) {
            showAlert('Please enter your password to confirm deletion', 'error');
            return;
        }

        try {
            // Verify password first
            let res = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/user/verify-password`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json', },
                    body: JSON.stringify({ password: deletePassword }),
                }
            );
            if (!res.ok) {
                if (res.status === 401) throw new Error('Incorrect password. Please try again.');
                else {
                    const errBody = await res.json();
                    throw new Error(errBody.message || 'Password verification failed');
                }
            }

            // Delete account
            res = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/user/delete/${user._id}`,
                {
                    method: 'DELETE',
                    credentials: 'include',
                }
            );
            if (!res.ok) {
                const errBody = await res.json();
                throw new Error(errBody.message || 'Failed to delete account');
            }

            showAlert("Your account has been deleted successfully.", "success");
            setTimeout(() => {
                logout();
                navigate("/");
            }, 1500);
        } catch (err) {
            showAlert(err.message, "error");
        }
    };

    // Send Feedback
    const handleSendFeedback = async () => {
        if (!feedbackMessage.trim()) {
            showAlert('Please enter your feedback.', 'error');
            return;
        }
        setFeedbackLoading(true);

        try {
            const res = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/user/feedback`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: user?._id || '',
                        message: feedbackMessage.trim(),
                    }),
                }
            );
            const body = await res.json();
            if (!res.ok) throw new Error(body.error || 'Failed to send feedback');

            showAlert('Thank you for your feedback!', 'success');
            setFeedbackMessage('');
            setFeedbackModalOpen(false);
        } catch (err) {
            showAlert(err.message, 'error');
        } finally {
            setFeedbackLoading(false);
        }
    };

    return (
        <div className="min-h-screen theme-bg px-4 py-6 sm:p-6">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                    <h1 className="text-2xl font-bold text-black">Settings</h1>
                </div>
                {error && (
                    <div className="p-3 bg-red-100 text-red-800 rounded">
                        ⚠️ {error}
                    </div>
                )}

                {!loadingUsage && (
                    <div className="mt-6">
                        <h2 className="px-8 text-xl font-semibold text-black flex items-center gap-2">
                            Requests Remaining (Monthly)
                        </h2>
                        <ProgressBar used={usage.used} limit={usage.limit} />
                    </div>
                )}

                {/* Account Section */}
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden mt-6">
                    <div className="p-8">
                        <h2 className="text-xl font-semibold text-black mb-6 flex items-center gap-2">
                            <User /> Account Settings
                        </h2>
                        <form onSubmit={handleProfileUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Email (read‑only) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    disabled
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                                />
                            </div>

                            {/* Password Fields */}
                            <div className="col-span-1 md:col-span-2 space-y-4">
                                {/* Current Password */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Current Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPasswords.current ? 'text' : 'password'}
                                            value={formData.currentPassword}
                                            onChange={e => handleInputChange('currentPassword', e.target.value)}
                                            className="w-full px-4 py-2 border rounded-lg"
                                            placeholder="Enter your current password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => togglePasswordVisibility('current')}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600"
                                        >
                                            {showPasswords.current ? <EyeOff /> : <Eye />}
                                        </button>
                                    </div>
                                </div>

                                {/* New Password */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        New Password
                                    </label>
                                    <div className="relative mb-2">
                                        <input
                                            type={showPasswords.new ? 'text' : 'password'}
                                            value={formData.newPassword}
                                            onChange={e => {
                                                handleInputChange('newPassword', e.target.value);
                                                validatePassword(e.target.value);
                                            }}
                                            className="w-full px-4 py-2 border rounded-lg"
                                            placeholder="Enter a new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => togglePasswordVisibility('new')}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                        >
                                            {showPasswords.new ? <EyeOff /> : <Eye />}
                                        </button>
                                    </div>
                                    {/* Password requirements go here */}
                                    <ul className="text-xs text-gray-600 mb-2 space-y-1">
                                        <ul className="mb-4 text-sm space-y-1">
                                            <li className={passwordRequirements.length ? 'text-green-600' : 'text-gray-500'}>
                                                • At least 8 characters
                                            </li>
                                            <li className={passwordRequirements.uppercase ? 'text-green-600' : 'text-gray-500'}>
                                                • One uppercase letter
                                            </li>
                                            <li className={passwordRequirements.lowercase ? 'text-green-600' : 'text-gray-500'}>
                                                • One lowercase letter
                                            </li>
                                            <li className={passwordRequirements.number ? 'text-green-600' : 'text-gray-500'}>
                                                • One number
                                            </li>
                                            <li className={passwordRequirements.special ? 'text-green-600' : 'text-gray-500'}>
                                                • One special character (!@#$%^&*)
                                            </li>
                                        </ul>
                                    </ul>
                                    {/* Strength indicator */}
                                    <div className="mb-6 flex items-center gap-2">
                                        <span className="text-sm">Strength:</span>
                                        <span
                                            className={`inline-block w-3 h-3 rounded-full bg-${getPasswordStrengthInfo().color
                                                }-700`}
                                        />
                                        <span className="text-sm font-medium">
                                            {getPasswordStrengthInfo().label}
                                        </span>
                                    </div>

                                    {/* Confirm Password */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Confirm Password
                                        </label>
                                        <div className="relative flex items-center mb-2">
                                            <input
                                                type={showPasswords.confirm ? 'text' : 'password'}
                                                value={formData.confirmPassword}
                                                onChange={e =>
                                                    handleInputChange('confirmPassword', e.target.value)
                                                }
                                                className="w-full px-4 py-2 border rounded-lg"
                                                placeholder="Re-type your new password"
                                                disabled={!formData.newPassword}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => togglePasswordVisibility('confirm')}
                                                className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                                disabled={!formData.newPassword}
                                            >
                                                {showPasswords.confirm ? <EyeOff /> : <Eye />}
                                            </button>
                                        </div>
                                        {formData.confirmPassword && (
                                            <p
                                                className={`text-sm ${formData.newPassword === formData.confirmPassword
                                                    ? 'text-green-600'
                                                    : 'text-red-500'
                                                    }`}
                                            >
                                                {formData.newPassword === formData.confirmPassword
                                                    ? '✅ Passwords match'
                                                    : '❌ Passwords do not match'}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <div className="col-span-1 md:col-span-2 flex justify-start">
                                    <button
                                        type="submit"
                                        className="bg-gradient-to-r from-indigo-700 to-cyan-400 text-white px-6 py-3 rounded-lg
                                                    transition-all duration-300
                                                    hover:from-indigo-800 hover:to-cyan-500
                                                    hover:shadow-xl hover:scale-105"
                                    >
                                        Update Settings
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Gamification Section */}
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden mt-6 mb-6">
                    <div className="p-8">
                        <h2 className="text-xl font-semibold text-black mb-4">Achievements</h2>

                        {/* XP & Level */}
                        <div className="mb-4">
                            <p className="text-lg font-medium">Level {currentLevel}</p>
                            <p className="text-sm text-gray-600">
                                {state.xp} XP — {xpProgress.intoLevel} XP into level {currentLevel}, {xpProgress.toNext} XP to next level {currentLevel + 1}
                            </p>

                            <div className="mt-4 flex items-center gap-4">
                                <RpgXpDial
                                    value={xpProgress.ratio}        // 0..1
                                    level={currentLevel}
                                    rarity="common"                   // "common" | "rare" | "epic" | "legendary"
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
                    </div>
                </div>


                {/* Subscription Section */}
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden mb-6">
                    <div className="p-8">
                        {loading ? (
                            <p className="text-center text-gray-500">Loading status…</p>
                        ) : (
                            <>
                                <h2 className="text-xl font-semibold text-black mb-4 flex items-center gap-2">
                                    <Mail /> Your Plan
                                </h2>
                                <p className="text-lg mb-4">
                                    {status === 'active'
                                        ? `✅ ${user?.subscription?.type[0].toUpperCase() + user?.subscription?.type.slice(1)} — Active`
                                        : status === 'past_due'
                                            ? '⚠️ Payment Past Due'
                                            : status === 'canceled'
                                                ? '❌ Subscription Canceled'
                                                : '❌ Not Subscribed'}
                                </p>
                                {['active', 'past_due'].includes(status) ? (
                                    <button
                                        onClick={handleManageSubscription}
                                        className="bg-gradient-to-r from-indigo-700 to-cyan-400 text-white px-6 py-3 rounded-lg
                                                    transition-all duration-300
                                                    hover:from-indigo-800 hover:to-cyan-500
                                                    hover:shadow-xl hover:scale-105"
                                    >
                                        Manage Subscription <Download className="inline ml-2" />
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => navigate('/pricing')}
                                        className="bg-gradient-to-r from-indigo-700 to-cyan-400 text-white px-6 py-3 rounded-lg
                                                    transition-all duration-300
                                                    hover:from-indigo-800 hover:to-cyan-500
                                                    hover:shadow-xl hover:scale-105"
                                    >
                                        {status === 'canceled' || status === 'inactive'
                                            ? 'Subscribe Now'
                                            : 'Upgrade Membership'}
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Support Section */}
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden mb-6">
                    <div className="p-8">
                        <h2 className="text-xl font-semibold text-black mb-4 flex items-center gap-2">
                            <HelpCircle /> Support & Feedback
                        </h2>
                        <button
                            onClick={() => setFeedbackModalOpen(true)}
                            className="bg-gradient-to-r from-indigo-700 to-cyan-400 text-white px-6 py-3 rounded-lg
                                                    transition-all duration-300
                                                    hover:from-indigo-800 hover:to-cyan-500
                                                    hover:shadow-xl hover:scale-105"
                        >
                            Send us Feedback <Bell className="inline ml-2" />
                        </button>
                    </div>
                </div>
                {/* Delete Account Section */}
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden">
                    <div className="p-8">
                        <h2 className="text-xl font-semibold text-black mb-4">
                            Delete your Account
                        </h2>
                        <p className="text-gray-700 mb-4">
                            Deleting your account will permanently remove all your data,
                            and cannot be undone.
                        </p>
                        <button
                            onClick={() => setIsOpen(true)}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-semibold transition"
                        >
                            Delete My Account
                        </button>
                    </div>
                </div>

                {/* Message Modal */}
                <MessageModal
                    isOpen={isOpen}
                    onClose={() => {
                        setIsOpen(false);
                        setDeletePassword(''); // Clear password when closing
                    }}
                    title="Account Deletion"
                    onConfirm={handleDeleteAccount}
                    text={
                        <div className="space-y-4">
                            <p className="text-base">Are you sure you want to delete your account? This action is irreversible.</p>
                            <div>
                                <label className="block text-sm font-bold mb-4">
                                    Enter your password to confirm
                                </label>
                                <div className="relative">
                                    <input
                                        type={showDeletePassword ? 'text' : 'password'}
                                        value={deletePassword}
                                        onChange={(e) => setDeletePassword(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 mb-4"
                                        placeholder="Enter your password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowDeletePassword(!showDeletePassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-800"
                                    >
                                        {showDeletePassword ? <Eye /> : <Eye />}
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
                            onChange={e => setFeedbackMessage(e.target.value)}
                            disabled={feedbackLoading}
                        />
                        <button
                            onClick={handleSendFeedback}
                            className="bg-green-600 hover:bg-green-800 text-white px-6 py-2 rounded-full text-base font-semibold w-full"
                            disabled={feedbackLoading}
                        >
                            {feedbackLoading ? 'Sending...' : 'Send'}
                        </button>
                    </div>
                </SupportModal>
            </div>
        </div>
    )
}
