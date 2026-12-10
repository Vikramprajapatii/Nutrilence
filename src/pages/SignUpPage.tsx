import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NUTRILENS_LOGO } from '../services/storageService';

export const SignUpPage: React.FC = () => {
  const {
    setCurrentRoute,
    sendSignupOtp,
    verifySignupOtp,
    resendSignupOtp,
    completeSignupPassword,
    loginAsDemo,
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  // Step 1: create the account and email the 6-digit OTP.
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }

    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      await sendSignupOtp(name.trim(), email.trim());
      setStep(2);
      setCooldown(30);
      setInfoMessage(`We sent a 6-digit code to ${email.trim()}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to send the code. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: verify the OTP and establish the session.
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (otp.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit code.');
      return;
    }

    setIsLoading(true);
    try {
      await verifySignupOtp(email.trim(), otp.trim());
      setStep(3);
      setInfoMessage('Email verified. Create your password to finish.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isLoading) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      await resendSignupOtp(email.trim());
      setCooldown(30);
      setInfoMessage(`A new code was sent to ${email.trim()}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to resend the code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: set the real password and land on the dashboard.
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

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
      await completeSignupPassword(password);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to set your password. Please try again.'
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
            {step === 1 && 'Start tracking meals, calories, and macros in seconds.'}
            {step === 2 && 'Enter the 6-digit code we emailed you.'}
            {step === 3 && 'Choose a secure password to finish.'}
          </p>
          {step > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${step >= s ? 'w-8 bg-emerald-500' : 'w-4 bg-neutral-200'}`}
                />
              ))}
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
            {infoMessage}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-4 text-xs">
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <span>Sending code...</span>
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Verification code</label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tracking-[0.4em] text-center"
                />
                <ShieldCheck size={16} className="absolute left-3 top-3 text-neutral-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <span>Verifying...</span>
              ) : (
                <>
                  <span>Verify code</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11px] pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setInfoMessage(null);
                  setErrorMessage(null);
                }}
                className="text-neutral-500 hover:text-neutral-900 font-medium flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft size={13} /> Change email
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || isLoading}
                className="text-emerald-700 hover:text-emerald-900 font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={13} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleCreateAccount} className="space-y-4 text-xs">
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
                  className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
                />
                <Lock size={16} className="absolute left-3 top-3 text-neutral-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <span>Creating account...</span>
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        )}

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
