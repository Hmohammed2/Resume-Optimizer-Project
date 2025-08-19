import { useState } from 'react';
import { User, Eye, EyeOff, AlertCircle, CheckCircle, ChevronDown } from 'lucide-react';
import { useAlert } from '../components/contexts/AlertContext.jsx';
import { Link, useNavigate } from 'react-router-dom';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

export default function RegisterPage() {
    const { showAlert } = useAlert();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirm: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [touched, setTouched] = useState({});
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [apiError, setApiError] = useState('');
    const [passwordRequirements, setPasswordRequirements] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false
    });

    const BACKEND = import.meta.env.VITE_BACKEND_URL;

    const validate = () => {
        const errs = {};
        if (!form.firstName) errs.firstName = 'First name is required';
        if (!form.lastName) errs.lastName = 'Last name is required';
        if (!form.email) errs.email = 'Email is required';
        else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Email is invalid';
        if (!form.password) errs.password = 'Password is required';
        else if (!PASSWORD_REGEX.test(form.password)) {
            errs.password = 'Password must be at least 8 characters, include uppercase, lowercase, number & special char';
        }
        if (!form.confirm) errs.confirm = 'Please confirm your password';
        else if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleBlur = field => {
        setTouched(prev => ({ ...prev, [field]: true }));
        validate();
    };

    const validatePassword = (password) => {
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*]/.test(password)
        };
        setPasswordRequirements(requirements);
        return Object.values(requirements).every(Boolean);
    };

    const handleChange = e => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        if (name === 'password') validatePassword(value);
    };

    const handleSubmit = async e => {
        e.preventDefault();
        if (!validate()) return;
        setIsSubmitting(true);
        setApiError('');
        try {
            const res = await fetch(`${BACKEND}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    firstName: form.firstName,
                    lastName: form.lastName,
                    email: form.email,
                    password: form.password
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Registration failed');
            showAlert('Registration successful! Please check your email to activate your account.', 'success');
            navigate('/register-success');
        } catch (err) {
            setApiError(err.message);
            showAlert(err.message, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const reqList = [
        { key: 'length', label: 'At least 8 characters' },
        { key: 'uppercase', label: 'One uppercase letter' },
        { key: 'lowercase', label: 'One lowercase letter' },
        { key: 'number', label: 'One number' },
        { key: 'special', label: 'One special character (!@#$%^&*)' }
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8 pt-20">
            <div className="py-12 w-full max-w-md p-6 bg-white rounded-xl shadow-lg">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-6">
                    <User className="text-indigo-700" /> Create Account
                </h2>

                {apiError && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded flex items-center gap-2 text-sm">
                        <AlertCircle size={18} /> {apiError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                    {/* First & Last Name */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="firstName" className="block text-xs sm:text-sm font-medium text-gray-700">First Name</label>
                            <input
                                id="firstName"
                                name="firstName"
                                value={form.firstName}
                                onChange={handleChange}
                                onBlur={() => handleBlur('firstName')}
                                placeholder="First"
                                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.firstName && errors.firstName ? 'border-red-500' : touched.firstName ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            {touched.firstName && errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>}
                        </div>
                        <div>
                            <label htmlFor="lastName" className="block text-xs sm:text-sm font-medium text-gray-700">Last Name</label>
                            <input
                                id="lastName"
                                name="lastName"
                                value={form.lastName}
                                onChange={handleChange}
                                onBlur={() => handleBlur('lastName')}
                                placeholder="Last"
                                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.lastName && errors.lastName ? 'border-red-500' : touched.lastName ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            {touched.lastName && errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>}
                        </div>
                    </div>

                    {/* Email */}
                    <div>
                        <label htmlFor="email" className="block text-xs sm:text-sm font-medium text-gray-700">Email</label>
                        <div className="relative">
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                onBlur={() => handleBlur('email')}
                                placeholder="you@example.com"
                                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.email && errors.email ? 'border-red-500' : touched.email ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            {touched.email && errors.email && <AlertCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />}
                            {touched.email && !errors.email && <CheckCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />}
                        </div>
                        {touched.email && errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                    </div>

                    {/* Password */}
                    <div>
                        <label htmlFor="password" className="block text-xs sm:text-sm font-medium text-gray-700">Password</label>
                        <div className="relative">
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                value={form.password}
                                onChange={handleChange}
                                onBlur={() => handleBlur('password')}
                                placeholder="••••••••"
                                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.password && errors.password ? 'border-red-500' : touched.password ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(s => !s)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {touched.password && errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label htmlFor="confirm" className="block text-xs sm:text-sm font-medium text-gray-700">Confirm Password</label>
                        <input
                            id="confirm"
                            name="confirm"
                            type={showPassword ? 'text' : 'password'}
                            value={form.confirm}
                            onChange={handleChange}
                            onBlur={() => handleBlur('confirm')}
                            placeholder="••••••••"
                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                ${touched.confirm && errors.confirm ? 'border-red-500' : touched.confirm ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
                        />
                        {touched.confirm && errors.confirm && <p className="mt-1 text-xs text-red-600">{errors.confirm}</p>}
                    </div>

                    {/* Password requirements (collapsible on mobile, always visible on sm+) */}
                    <div className="mt-2">
                        {/* Mobile: collapsible */}
                        <details
                            className="sm:hidden border border-gray-200 rounded-lg"
                            // auto-open if user has a password error to help them
                            open={touched.password && !!errors.password}
                        >
                            <summary className="flex items-center justify-between p-3 cursor-pointer select-none">
                                <span className="text-xs font-medium text-gray-700">Password requirements</span>
                                <ChevronDown className="shrink-0" size={16} />
                            </summary>
                            <ul className="px-3 pb-3 text-xs text-gray-600 space-y-1">
                                {reqList.map(req => (
                                    <li key={req.key} className={`flex items-center ${passwordRequirements[req.key] ? 'text-green-600' : 'text-gray-500'}`}>
                                        <span className="mr-1">{passwordRequirements[req.key] ? '✓' : '○'}</span>
                                        {req.label}
                                    </li>
                                ))}
                            </ul>
                        </details>

                        {/* Desktop/tablet: always visible */}
                        <ul className="hidden sm:block text-xs text-gray-600 space-y-1">
                            {reqList.map(req => (
                                <li key={req.key} className={`flex items-center ${passwordRequirements[req.key] ? 'text-green-600' : 'text-gray-500'}`}>
                                    <span className="mr-1">{passwordRequirements[req.key] ? '✓' : '○'}</span>
                                    {req.label}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full px-4 py-2 sm:px-6 sm:py-3 text-sm sm:text-base bg-indigo-700 text-white rounded-lg font-semibold shadow hover:bg-indigo-800 transition disabled:opacity-50"
                    >
                        {isSubmitting ? 'Creating...' : 'Register'}
                    </button>
                </form>
                <br />
                <p className="text-center text-sm text-gray-600 mt-4">
                    Already have an account?{" "}
                    <Link to="/login" className="text-indigo-700 hover:underline font-medium">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}
