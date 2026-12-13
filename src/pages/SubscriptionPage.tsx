import React, { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, Shield, ArrowLeft, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestProfileLinksScroll } from '../utils/profileNav';
import { paymentService } from '../services/paymentService';

// Fireworks burst layout for the Pro activation celebration — a few staggered
// bursts, each emitting radial sparks. Positions are percentages of the box.
const FIREWORK_BURSTS: { cx: string; cy: string; delay: string; color: string }[] = [
  { cx: '50%', cy: '44%', delay: '0.05s', color: '#34d399' },
  { cx: '27%', cy: '58%', delay: '0.45s', color: '#60a5fa' },
  { cx: '73%', cy: '54%', delay: '0.85s', color: '#fbbf24' },
];
const FIREWORK_SPARKS = Array.from({ length: 12 }, (_, i) => i);

export const SubscriptionPage: React.FC = () => {
  const { userProfile, setCurrentRoute, refreshUserData, isAuthenticated } = useApp();
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showExistingProModal, setShowExistingProModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [showProCelebration, setShowProCelebration] = useState(false);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clear any pending timers if the page is left mid-activation/celebration.
  useEffect(() => {
    return () => {
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
      if (pollTimer.current) clearInterval(pollTimer.current);
    };
  }, []);

  const isFree = userProfile.subscription_tier === 'free';

  // Free users go straight into the FamGateway checkout. Existing Pro users get
  // the renewal popup first — we never open the payment scanner directly for a
  // user who already has an active Pro subscription.
  const handleSelectPro = () => {
    setCheckoutError(null);
    if (isFree) {
      setShowCheckoutModal(true);
    } else {
      setShowExistingProModal(true);
    }
  };

  // The authoritative upgrade is written server-side by FamGateway verification
  // (webhook or server-side check). Pull the fresh entitlement from the server
  // instead of writing a local optimistic tier, then run the celebration + redirect.
  const finishProActivation = async () => {
    if (pollTimer.current) clearInterval(pollTimer.current);
    await refreshUserData();
    setIsProcessing(false);
    setShowCheckoutModal(false);
    setShowProCelebration(true);
    if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    celebrationTimer.current = setTimeout(() => {
      setShowProCelebration(false);
      setCurrentRoute('dashboard');
    }, 3000);
  };

  // FamGateway verifies the payment server-side; poll until it reports success.
  const startPolling = (orderId: string, startedAt: number) => {
    if (pollTimer.current) clearInterval(pollTimer.current);
    pollTimer.current = setInterval(async () => {
      // FamGateway UPI sessions expire after ~5 minutes; allow a small buffer.
      if (Date.now() - startedAt > 5.5 * 60 * 1000) {
        if (pollTimer.current) clearInterval(pollTimer.current);
        setCheckoutError('We could not confirm your payment yet. It may still be processing.');
        return;
      }
      const res = await paymentService.checkOrder(orderId);
      if (res.ok && res.status === 'success') {
        void finishProActivation();
      } else if (res.ok && res.status === 'expired') {
        if (pollTimer.current) clearInterval(pollTimer.current);
        setCheckoutError('This payment window has expired. Please start a new checkout.');
      }
    }, 5000);
  };

  const handleConfirmPro = async () => {
    setIsProcessing(true);
    setCheckoutError(null);
    const res = await paymentService.createProOrder();
    if (!res.ok || !res.order_id || !res.checkout_url) {
      setIsProcessing(false);
      setCheckoutError(res.error || 'Could not start checkout. Please try again.');
      return;
    }
    // Send the customer to FamGateway's hosted UPI checkout.
    window.open(res.checkout_url, '_blank', 'noopener,noreferrer');
    setIsProcessing(false);
    startPolling(res.order_id, Date.now());
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-10 pb-28">
      <div className="mb-6">
        <button
          onClick={() => {
            requestProfileLinksScroll();
            setCurrentRoute('settings');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Profile
        </button>
      </div>

      <div className="text-center max-w-xl mx-auto mb-8">
        <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">
          Plans & Pricing
        </span>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900">
          Supercharge Your Nutrition with AI
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 mt-2">
          Accurate meal scans, detailed macronutrient insights, and effortless daily tracking.
        </p>

        {/* Billing note: monthly only */}
        <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 rounded-full text-[11px] font-semibold text-neutral-600">
          Monthly Pro Membership
        </div>
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {/* FREE PLAN */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs flex flex-col justify-between relative">
          {isFree && (
            <div className="absolute top-5 right-5 text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2.5 py-0.5 rounded-full">
              Current Plan
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold text-neutral-900">Free</h3>
            <p className="text-xs text-neutral-500 mt-1">Essential everyday calorie tracking</p>

            <div className="my-6">
              <span className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tabular-nums">
                ₹0
              </span>
              <span className="text-xs text-neutral-500 font-medium ml-1">/ forever</span>
            </div>

            <ul className="space-y-3 text-xs text-neutral-700">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>4 AI food image scans</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Daily calorie & macro goal tracker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Food Diary with Breakfast, Lunch, Dinner & Snacks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Hydration Water Tracker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Dashboard access</span>
              </li>
              <li className="flex items-center gap-2.5">
                <X size={16} className="text-neutral-300 shrink-0" />
                <span className="text-neutral-400 line-through">Progress Tracking</span>
              </li>
            </ul>
          </div>
        </div>

        {/* PRO PLAN */}
        <div className="bg-neutral-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={13} />
              Recommended
            </span>
            {!isFree && (
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-400/10 px-2.5 py-0.5 rounded-full">
                Current Plan
              </span>
            )}
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">Pro</h3>
            <p className="text-xs text-neutral-400 mt-1">For dedicated health & body transformation</p>

            <div className="my-6">
              <span className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                ₹50
              </span>
              <span className="text-xs text-neutral-400 font-medium ml-1">/ month</span>
              <span className="block text-[11px] text-neutral-500 font-medium mt-1">
                Billed monthly
              </span>
            </div>

            <ul className="space-y-3 text-xs text-neutral-300">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span><strong>Unlimited</strong> AI food image scans</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Daily calorie & macro goal tracker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Food Diary with Breakfast, Lunch, Dinner & Snacks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Hydration Water Tracker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Dashboard access</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Full historical weight & calories trend analytics</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Complete Progress Tracking page access</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-4 border-t border-neutral-800">
            <button
              onClick={handleSelectPro}
              disabled={!isAuthenticated}
              className="w-full py-3.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-100 text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upgrade to Pro
            </button>
          </div>
        </div>
      </div>

      {/* Integration Disclaimer */}
      <div className="mt-8 max-w-xl mx-auto p-4 bg-neutral-100/70 border border-neutral-200/60 rounded-2xl text-[11px] text-neutral-500 leading-relaxed text-center">
        The Pro plan is billed monthly at ₹50 via a secure UPI checkout. Your account is
        upgraded automatically once the payment is verified on our server.
      </div>

      {/* Existing Pro — renewal popup. Shown instead of the scanner so an
          already-active subscriber is never charged without confirmation. */}
      {showExistingProModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-100 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4 text-emerald-600">
              <Sparkles size={24} />
            </div>

            <h3 className="text-lg font-bold text-neutral-900 mb-2">
              You Already Have Pro!
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed mb-6">
              Your Pro subscription is already active. Would you like to extend your subscription
              for another 30 days?
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowExistingProModal(false)}
                className="flex-1 py-3 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowExistingProModal(false);
                  setCheckoutError(null);
                  setShowCheckoutModal(true);
                }}
                className="flex-1 py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Extend Pro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Confirmation Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-100 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4 text-neutral-900">
              <Shield size={24} />
            </div>

            <h3 className="text-lg font-bold text-neutral-900 mb-2">
              Upgrade to Pro
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed mb-2">
              You selected the <strong>Pro</strong> plan.
            </p>
            <p className="text-2xl font-extrabold text-neutral-900 mb-4">
              ₹50<span className="text-sm font-medium text-neutral-500">/month</span>
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed mb-6">
              You'll be redirected to a secure UPI checkout to pay ₹50. Your Pro access activates
              automatically once the payment is verified.
            </p>
            {checkoutError && (
              <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-2.5 mb-4 font-medium">
                {checkoutError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="flex-1 py-3 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPro}
                disabled={isProcessing}
                className="flex-1 py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isProcessing ? 'Activating…' : 'Activate Pro — ₹50/mo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pro Activation Celebration — small centered popup with fireworks */}
      {showProCelebration && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-neutral-950/30 animate-in fade-in duration-200">
          <div className="w-full max-w-xs bg-white rounded-3xl shadow-2xl border border-neutral-100 px-5 pt-5 pb-6 text-center animate-in zoom-in-95 duration-300">
            {/* Fireworks stage */}
            <div className="relative h-28 rounded-2xl overflow-hidden bg-neutral-950 mb-4">
              <div className="absolute inset-0 bg-gradient-to-b from-neutral-900/0 via-neutral-900/0 to-emerald-500/10" />
              {FIREWORK_BURSTS.map((burst, bi) => (
                <div
                  key={bi}
                  className="absolute"
                  style={{ left: burst.cx, top: burst.cy }}
                >
                  {/* Expanding glow ring */}
                  <span
                    className="absolute block rounded-full border"
                    style={{
                      left: 0,
                      top: 0,
                      width: 34,
                      height: 34,
                      borderColor: burst.color,
                      animation: `nlFireworkRing 0.9s ease-out ${burst.delay} both`,
                    }}
                  />
                  {/* Bright core */}
                  <span
                    className="absolute block w-1.5 h-1.5 rounded-full"
                    style={{
                      left: 0,
                      top: 0,
                      background: burst.color,
                      boxShadow: `0 0 10px ${burst.color}`,
                      animation: `nlFireworkCore 0.9s ease-out ${burst.delay} both`,
                    }}
                  />
                  {/* Radial sparks */}
                  {FIREWORK_SPARKS.map((s) => {
                    const angle = (s / FIREWORK_SPARKS.length) * Math.PI * 2;
                    const dist = 24 + (s % 2) * 12;
                    const dx = `${Math.round(Math.cos(angle) * dist)}px`;
                    const dy = `${Math.round(Math.sin(angle) * dist)}px`;
                    return (
                      <span
                        key={s}
                        className="absolute block w-1 h-1 rounded-full"
                        style={
                          {
                            left: 0,
                            top: 0,
                            background: burst.color,
                            '--dx': dx,
                            '--dy': dy,
                            animation: `nlFireworkSpark 0.9s ease-out ${burst.delay} both`,
                          } as React.CSSProperties
                        }
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            <h3 className="text-lg font-black tracking-tight text-neutral-900">
              Thank You for Going Pro!
            </h3>
            <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">
              You now have unlimited AI scans and full progress tracking.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
