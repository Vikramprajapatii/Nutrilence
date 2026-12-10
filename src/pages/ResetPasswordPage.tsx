import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NUTRILENS_LOGO } from '../services/storageService';

/**
 * Dedicated Reset Password screen. Only rendered while the app is handling a
 * Supabase recovery link (see AppContext `isPasswordRecovery`), so it can never
 * be reached by an ordinary unauthenticated visitor. Uses the exact same
 * password rules as signup and never persists the password anywhere except
 * Supabase Auth.
 */
export const ResetPasswordPage: React.FC = () => {
  const { updatePassword, exitPasswordRecovery, passwordRecoveryError } = useApp();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!password || !confirmPassword) {
      setErrorMessage('Please fill in both password fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (password.length > 72) {
      setErrorMessage('Password must be 72 characters or fewer.');
      return;
    }

    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMessage('Password must include at least one letter and one number.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      await updatePassword(password);
      setIsDone(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update your password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center px-4 py-8">
      {/* Brand Mark */}
      <div className="flex items-center gap-2.5 mb-8">
        <img
          src={NUTRILENS_LOGO}
          alt="NutriLens Logo"
          referrerPolicy="no-referrer"
          className="w-10 h-10 object-contain"
        />
        <span className="text-2xl font-black tracking-tight text-neutral-900">
          NutriLens<span className="text-emerald-600">AI</span>
        </span>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-neutral-100 shadow-sm">
        {passwordRecoveryError ? (
          /* Invalid / expired / already-used recovery link */
          <div>
            <div className="text-center mb-6">
              <h1 className="text-2xl font-black tracking-tight text-neutral-900">
                Reset Link Not Valid
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                We couldn't verify your password reset link.
              </p>
            </div>

            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{passwordRecoveryError}</span>
            </div>

            <button
              type="button"
              onClick={() => exitPasswordRecovery()}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <ArrowLeft size={15} />
              <span>Back to Sign In</span>
            </button>
          </div>
        ) : isDone ? (
          /* Password updated successfully */
          <div>
            <div className="text-center mb-6">
              <h1 className="text-2xl font-black tracking-tight text-neutral-900">
                Password Updated
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Your password has been changed successfully.
              </p>
            </div>

            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-medium flex items-start gap-2">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
              <span>You can now sign in using your new password.</span>
            </div>

            <button
              type="button"
              onClick={() => exitPasswordRecovery({ signOut: true })}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Return to Sign In</span>
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          /* Reset form */
          <div>
            <div className="text-center mb-6">
              <h1 className="text-2xl font-black tracking-tight text-neutral-900">
                Set a New Password
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Choose a new password for your account.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-start gap-2">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    disabled={isLoading}
                    className="w-full pl-9 pr-10 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium disabled:opacity-60"
                  />
                  <Lock size={16} className="absolute left-3 top-3 text-neutral-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    disabled={isLoading}
                    className="w-full pl-9 pr-10 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium disabled:opacity-60"
                  />
                  <Lock size={16} className="absolute left-3 top-3 text-neutral-400" />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700"
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-neutral-400 font-medium">
                At least 6 characters, including one letter and one number.
              </p>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Updating...</span>
                ) : (
                  <>
                    <span>Update Password</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-xs text-neutral-500 mt-6">
              <button
                type="button"
                onClick={() => exitPasswordRecovery()}
                className="font-bold text-neutral-900 hover:text-emerald-700 underline"
              >
                Back to Sign In
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
