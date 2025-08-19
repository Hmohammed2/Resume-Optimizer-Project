import { useState, useEffect } from 'react';
import { User, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../components/contexts/AuthContext.jsx';
import { useAlert } from '../components/contexts/AlertContext.jsx';
import { useNavigate } from 'react-router-dom';

const FIVE_MINUTES = 5 * 60; // seconds

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loginError, setLoginError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [countdown, setCountdown] = useState(0);

  const { showAlert } = useAlert();
  const { login } = useAuth();
  const navigate = useNavigate();

  const BACKEND = import.meta.env.VITE_BACKEND_URL;

  // cooldown start
  const startCountdown = () => {
    const now = Date.now();
    localStorage.setItem('loginCooldownStart', now.toString());
    setCountdown(FIVE_MINUTES);
    setFailedAttempts(2);
  };

  // restore cooldown
  useEffect(() => {
    const start = parseInt(localStorage.getItem('loginCooldownStart'), 10);
    if (!start) return;
    const elapsed = Math.floor((Date.now() - start) / 1000);
    const remaining = FIVE_MINUTES - elapsed;
    if (remaining > 0) setCountdown(remaining);
    else localStorage.removeItem('loginCooldownStart');
  }, []);

  // tick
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await login(email, password);
      showAlert('You have successfully logged in!', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || 'Login failed';
      setLoginError(msg);
      showAlert(msg, 'error');

      if (msg === 'Invalid credentials') {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);
        if (attempts >= 3) startCountdown();
      }

      setIsSubmitting(false);
    }
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const timerLabel = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-6">
          <User className="text-indigo-700" /> Welcome Back
        </h1>

        {loginError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
            <AlertCircle /> {loginError}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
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
}
