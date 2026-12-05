import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NUTRILENS_LOGO } from '../services/storageService';

export const SignUpPage: React.FC = () => {
  const { setCurrentRoute, signUp, loginAsDemo } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }

    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);

    try {
      const { needsEmailConfirmation } = await signUp(name.trim(), email.trim(), password);
      if (needsEmailConfirmation) {
        setSuccessMessage(
          `We've sent a confirmation link to ${email.trim()}. Please verify your email to finish creating your account.`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create your account. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center px-4 py-8">
      {/* Brand */}
      <button
        onClick={() => setCurrentRoute('landing')}
        className="flex items-center gap-2.5 mb-8 cursor-pointer"
      >
        <img
          src={NUTRILENS_LOGO}
          alt="NutriLens Logo"
          referrerPolicy="no-referrer"
          className="w-10 h-10 object-contain"
        />
        <span className="text-2xl font-black tracking-tight text-neutral-900">
          NutriLens<span className="text-emerald-600">AI</span>
        </span>
      </button>

      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-neutral-100 shadow-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black tracking-tight text-neutral-900">
            Create your account
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Start tracking meals, calories, and macros in seconds.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-neutral-700 font-semibold mb-1">Your Name</label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                required
                className="w-full pl-9 pr-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
              />
              <User size={16} className="absolute left-3 top-3 text-neutral-400" />
            </div>
          </div>

          <div>
            <label className="block text-neutral-700 font-semibold mb-1">Email address</label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full pl-9 pr-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
              />
              <Mail size={16} className="absolute left-3 top-3 text-neutral-400" />
            </div>
          </div>

          <div>
            <label className="block text-neutral-700 font-semibold mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                className="w-full pl-9 pr-10 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
              />
              <Lock size={16} className="absolute left-3 top-3 text-neutral-400" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isLoading ? (
              <span>Creating Account...</span>
            ) : (
              <>
                <span>Get Started</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-neutral-100" />
          </div>
          <span className="relative bg-white px-3 text-[11px] text-neutral-400 uppercase font-semibold">
            Or explore
          </span>
        </div>

        <button
          onClick={loginAsDemo}
          className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles size={15} className="text-emerald-600" />
          <span>Quick Demo Access (Explore without signup)</span>
        </button>

        <p className="text-center text-xs text-neutral-500 mt-6">
          Already have an account?{' '}
          <button
            onClick={() => setCurrentRoute('signin')}
            className="font-bold text-neutral-900 hover:text-emerald-700 underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};
