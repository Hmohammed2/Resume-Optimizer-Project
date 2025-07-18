import { useState, useEffect } from 'react';
import { User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAlert } from '../components/contexts/AlertContext';
import { useNavigate } from 'react-router-dom';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

export default function RegisterModal({ isOpen, onClose }) {
  const { showAlert } = useAlert();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    userName: '',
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

  const BACKEND = import.meta.env.VITE_BACKEND_URL;

  // Reset form on open/close
  useEffect(() => {
    if (!isOpen) {
      setForm({ userName: '', firstName: '', lastName: '', email: '', password: '', confirm: '' });
      setTouched({});
      setErrors({});
      setApiError('');
      setIsSubmitting(false);
      setShowPassword(false);
    }
  }, [isOpen]);

  const validate = () => {
    const errs = {};
    if (!form.userName) errs.userName = 'Username is required';
    if (!form.firstName) errs.firstName = 'First name is required';
    if (!form.lastName) errs.lastName = 'Last name is required';
    if (!form.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Email is invalid';
    if (!form.password) errs.password = 'Password is required';
    else if (!PASSWORD_REGEX.test(form.password)) errs.password =
      'Password must be at least 8 characters, include uppercase, lowercase, number & special char';
    if (!form.confirm) errs.confirm = 'Please confirm your password';
    else if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleBlur = field => {
    setTouched(prev => ({ ...prev, [field]: true }));
    validate();
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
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
          userName: form.userName,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          password: form.password
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      showAlert('Registration successful! Please log in.', 'success');
      onClose();
      navigate('/login');
    } catch (err) {
      setApiError(err.message);
      showAlert(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 transition-all">
      <div className="w-[90%] max-w-lg p-8 bg-white rounded-2xl shadow-2xl">
        <header className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <User className="text-indigo-700" /> Create Account
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
        </header>

        {apiError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded flex items-center gap-2">
            <AlertCircle /> {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <div>
            <label htmlFor="userName" className="block text-sm font-medium text-gray-700">Username</label>
            <div className="relative">
              <input
                id="userName"
                name="userName"
                value={form.userName}
                onChange={handleChange}
                onBlur={() => handleBlur('userName')}
                placeholder="your username"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.userName && errors.userName ? 'border-red-500' : touched.userName ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
              {touched.userName && errors.userName && <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />}
              {touched.userName && !errors.userName && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />}
            </div>
            {touched.userName && errors.userName && <p className="mt-1 text-sm text-red-600">{errors.userName}</p>}
          </div>

          {/* First & Last Name */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">First Name</label>
              <input
                id="firstName"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                onBlur={() => handleBlur('firstName')}
                placeholder="First"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.firstName && errors.firstName ? 'border-red-500' : touched.firstName ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
              {touched.firstName && errors.firstName && <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>}
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">Last Name</label>
              <input
                id="lastName"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                onBlur={() => handleBlur('lastName')}
                placeholder="Last"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.lastName && errors.lastName ? 'border-red-500' : touched.lastName ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
              {touched.lastName && errors.lastName && <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>}
            </div>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
            <div className="relative">
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onBlur={() => handleBlur('email')}
                placeholder="you@example.com"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.email && errors.email ? 'border-red-500' : touched.email ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
              {touched.email && errors.email && <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />}
              {touched.email && !errors.email && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />}
            </div>
            {touched.email && errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                onBlur={() => handleBlur('password')}
                placeholder="••••••••"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.password && errors.password ? 'border-red-500' : touched.password ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {touched.password && errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirm" className="block text-sm font-medium text-gray-700">Confirm Password</label>
            <div className="relative">
              <input
                id="confirm"
                name="confirm"
                type={showPassword ? 'text' : 'password'}
                value={form.confirm}
                onChange={handleChange}
                onBlur={() => handleBlur('confirm')}
                placeholder="••••••••"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${touched.confirm && errors.confirm ? 'border-red-500' : touched.confirm ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`}
              />
            </div>
            {touched.confirm && errors.confirm && <p className="mt-1 text-sm text-red-600">{errors.confirm}</p>}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-6 py-3 bg-indigo-700 text-white rounded-lg font-semibold shadow hover:bg-indigo-800 transition disabled:opacity-50`}
            >
              {isSubmitting ? 'Creating...' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
