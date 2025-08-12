import { useState, useEffect } from 'react';
import { User, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { useAlert } from './contexts/AlertContext';
import { useNavigate } from 'react-router-dom';

const FIVE_MINUTES = 5 * 60; // seconds

const LoginModal = ({ isOpen, onClose }) => {

    // form state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [loginError, setLoginError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // track consecutive invalid‐credentials failures
    const [failedAttempts, setFailedAttempts] = useState(0);
    // countdown state
    const [countdown, setCountdown] = useState(0);

    const { showAlert } = useAlert();
    const { login } = useAuth();
    const navigate = useNavigate();

    const BACKEND = import.meta.env.VITE_BACKEND_URL;

    // Start a 5-minute timer
    const startCountdown = () => {
        const now = Date.now();
        localStorage.setItem('loginCooldownStart', now.toString());
        setCountdown(FIVE_MINUTES);
        // ensure reCAPTCHA is visible
        setFailedAttempts(2);
    };

    // Restore countdown from localStorage
    useEffect(() => {
        const start = parseInt(localStorage.getItem('loginCooldownStart'), 10);
        if (!start) return;
        const elapsed = Math.floor((Date.now() - start) / 1000);
        const remaining = FIVE_MINUTES - elapsed;
        if (remaining > 0) setCountdown(remaining);
        else localStorage.removeItem('loginCooldownStart');
    }, []);

    // Tick the countdown
    useEffect(() => {
        if (countdown <= 0) return;
        const id = setInterval(() => {
            setCountdown(c => {
                if (c <= 1) {
                    clearInterval(id);
                    localStorage.removeItem('loginCooldownStart');
                    return 0;
                }
                return c - 1;
            });
        }, 1000);
        return () => clearInterval(id);
    }, [countdown]);

    // reset form, attempts, cooldown & recaptcha
    const resetForm = () => {
        setEmail('');
        setPassword('');
        setErrors({});
        setTouched({});
        setLoginError('');
        setIsSubmitting(false);
        setFailedAttempts(0);
        setCountdown(0);
        localStorage.removeItem('loginCooldownStart');
    };

    // clear form on open/close
    useEffect(() => {
        if (!isOpen) resetForm();
    }, [isOpen]);

    // validation
    const validateForm = () => {
        const newErrors = {};
        if (!email) newErrors.email = 'Email is required';
        else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Email is invalid';
        if (!password) newErrors.password = 'Password is required';
        else if (password.length < 6)
            newErrors.password = 'Password must be at least 6 characters';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleBlur = (field) => setTouched(t => ({ ...t, [field]: true }));

    // login submit
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        if (!validateForm()) return;

        setIsSubmitting(true);
        try {
            await login(email, password);
            // success! reset & close
            showAlert('You have successfully logged in!', 'success');
            resetForm();
            onClose();
            navigate('/dashboard');
        } catch (err) {
            const msg = err.message || 'Login failed';
            setLoginError(msg);
            showAlert(msg, 'error');

            // count only "Invalid credentials"
            if (msg === 'Invalid credentials') {
                const attempts = failedAttempts + 1;
                setFailedAttempts(attempts);
                if (attempts >= 3) startCountdown();
            }

            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    // format countdown as M:SS
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    const timerLabel = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    return (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 transition-all">
            <div className="w-[90%] max-w-md p-8 bg-white rounded-2xl shadow-2xl transform transition hover:scale-[1.02]">
                <header className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <User className="text-indigo-700" /> Welcome Back
                    </h1>
                    <button
                        onClick={() => { resetForm(); onClose(); }}
                        className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                        &times;
                    </button>
                </header>

                <form onSubmit={handleLogin} className="space-y-6">
                    {loginError && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
                            <AlertCircle /> {loginError}
                        </div>
                    )}

                    {/* Email */}
                    <div className="space-y-2">
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email Address
                        </label>
                        <div className="relative">
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                onBlur={() => handleBlur('email')}
                                placeholder="you@example.com"
                                className={`w-full px-4 py-3 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-indigo-500
              ${touched.email && errors.email
                                        ? 'border-red-500 bg-red-50'
                                        : touched.email && !errors.email
                                            ? 'border-green-500 bg-green-50'
                                            : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            {touched.email && errors.email && (
                                <AlertCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500" />
                            )}
                            {touched.email && !errors.email && email && (
                                <CheckCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500" />
                            )}
                        </div>
                        {touched.email && errors.email && (
                            <p className="text-sm text-red-600 mt-1">{errors.email}</p>
                        )}
                    </div>

                    {/* Password */}
                    <div className="space-y-2">
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                onBlur={() => handleBlur('password')}
                                placeholder="••••••••"
                                className={`w-full px-4 py-3 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-indigo-500
              ${touched.password && errors.password
                                        ? 'border-red-500 bg-red-50'
                                        : touched.password && !errors.password
                                            ? 'border-green-500 bg-green-50'
                                            : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(s => !s)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            >
                                {showPassword ? <EyeOff /> : <Eye />}
                            </button>
                            {touched.password && errors.password && (
                                <AlertCircle className="absolute right-12 top-1/2 -translate-y-1/2 text-red-500" />
                            )}
                            {touched.password && !errors.password && password && (
                                <CheckCircle className="absolute right-12 top-1/2 -translate-y-1/2 text-green-500" />
                            )}
                        </div>
                        {touched.password && errors.password && (
                            <p className="text-sm text-red-600 mt-1">{errors.password}</p>
                        )}
                    </div>

                    <div className="flex justify-end">
                        <a
                            href="/forgot-password"
                            className="text-sm text-indigo-700 hover:text-indigo-800 transition-colors duration-200"
                        >
                            Forgot Password?
                        </a>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={isSubmitting || countdown > 0}
                        className={`w-full py-3 rounded-lg text-white font-semibold transition cursor-pointer
          ${isSubmitting || countdown > 0
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-indigo-700 hover:bg-indigo-800 shadow-lg hover:shadow-xl'}`}
                    >
                        {countdown > 0
                            ? `Try again in ${timerLabel}`
                            : isSubmitting
                                ? 'Logging in…'
                                : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginModal;
