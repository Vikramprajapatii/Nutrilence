import React, { useRef, useState } from 'react';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SUCCESS_MESSAGE =
  'If an account exists with this email, a password reset link has been sent. Please check your inbox and spam folder.';

interface ForgotPasswordPanelProps {
  /** Return to the Sign In form. */
  onBack: () => void;
}

/**
 * Step A of the reset flow: request the recovery email. Rendered inside the
 * existing Sign In card, so it shares the same layout and design tokens.
 */
export const ForgotPasswordPanel: React.FC<ForgotPasswordPanelProps> = ({ onBack }) => {
  const { requestPasswordReset } = useApp();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  // Guards against double-submits that a fast double click could otherwise fire.
  const inFlightRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitted) return;

    setErrorMessage(null);

    const value = email.trim();
    if (!value) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!EMAIL_RE.test(value)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    inFlightRef.current = true;
    setIsLoading(true);
    try {
      await requestPasswordReset(value);
      // Supabase resolves even for unknown emails (anti-enumeration), so the
      // message must never confirm whether the account exists.
      setSubmitted(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to send the reset link. Please try again.'
      );
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="text-center mb-6">
        <h1 className="text-2xl font-black tracking-tight text-neutral-900">Forgot Password?</h1>
        <p className="text-xs text-neutral-500 mt-1">
          Enter your registered email address and we will send you a password reset link.
        </p>
      </div>

      {submitted && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-medium flex items-start gap-2">
          <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
          <span>{SUCCESS_MESSAGE}</span>
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-start gap-2">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {submitted ? (
        <button
          type="button"
          onClick={onBack}
          className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <ArrowLeft size={15} />
          <span>Back to Sign In</span>
        </button>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Email address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  disabled={isLoading}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium disabled:opacity-60"
                />
                <Mail size={16} className="absolute left-3 top-3 text-neutral-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <span>Sending...</span>
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-neutral-500 mt-6">
            Remembered your password?{' '}
            <button
              type="button"
              onClick={onBack}
              className="font-bold text-neutral-900 hover:text-emerald-700 underline"
            >
              Back to Sign In
            </button>
          </p>
        </>
      )}
    </div>
  );
};
