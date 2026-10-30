import React, { useState } from 'react';
import { Check, Sparkles, Shield, ArrowLeft, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SubscriptionPage: React.FC = () => {
  const { userProfile, setCurrentRoute } = useApp();
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('annual');
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [selectedPlanName, setSelectedPlanName] = useState('');

  const handleSelectPlan = (plan: string) => {
    setSelectedPlanName(plan);
    setShowCheckoutModal(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-10 pb-28">
      <div className="mb-6">
        <button
          onClick={() => setCurrentRoute('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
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

        {/* Monthly vs Annual Toggle */}
        <div className="mt-6 inline-flex items-center p-1 bg-neutral-100 rounded-2xl text-xs font-semibold">
          <button
            onClick={() => setBillingPeriod('monthly')}
            className={`px-4 py-2 rounded-xl transition-all ${
              billingPeriod === 'monthly'
                ? 'bg-white text-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Monthly billing
          </button>
          <button
            onClick={() => setBillingPeriod('annual')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              billingPeriod === 'annual'
                ? 'bg-white text-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <span>Annual billing</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded-md">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {/* FREE PLAN */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs flex flex-col justify-between relative">
          {userProfile.subscription_tier === 'free' && (
            <div className="absolute top-5 right-5 text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2.5 py-0.5 rounded-full">
              Current Plan
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold text-neutral-900">Free Tier</h3>
            <p className="text-xs text-neutral-500 mt-1">Essential everyday calorie tracking</p>

            <div className="my-6">
              <span className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tabular-nums">
                $0
              </span>
              <span className="text-xs text-neutral-500 font-medium ml-1">/ forever</span>
            </div>

            <ul className="space-y-3 text-xs text-neutral-700">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Up to 5 AI photo scans per day</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Daily calorie & macro goal tracker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Food diary with breakfast, lunch, dinner & snacks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-neutral-900 shrink-0" />
                <span>Hydration water tracker</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-4 border-t border-neutral-100">
            <button
              disabled={userProfile.subscription_tier === 'free'}
              className="w-full py-3 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 disabled:opacity-50 cursor-default"
            >
              {userProfile.subscription_tier === 'free' ? 'Active Plan' : 'Downgrade to Free'}
            </button>
          </div>
        </div>

        {/* PRO / PREMIUM PLAN */}
        <div className="bg-neutral-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={13} />
              Recommended
            </span>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">Pro Unlimited</h3>
            <p className="text-xs text-neutral-400 mt-1">For dedicated health & body transformation</p>

            <div className="my-6">
              <span className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                {billingPeriod === 'annual' ? '$7.99' : '$9.99'}
              </span>
              <span className="text-xs text-neutral-400 font-medium ml-1">/ month</span>
              {billingPeriod === 'annual' && (
                <span className="block text-[11px] text-emerald-400 font-medium mt-1">
                  Billed annually ($95.88/yr)
                </span>
              )}
            </div>

            <ul className="space-y-3 text-xs text-neutral-300">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span><strong>Unlimited</strong> AI photo nutrition scans</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Sub-ingredient micro breakdown & portion editing</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Full historical weight & calorie trend analytics</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Direct n8n webhook API integration access</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-emerald-400 shrink-0" />
                <span>Priority AI queue with sub-second response times</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-4 border-t border-neutral-800">
            <button
              onClick={() => handleSelectPlan('Pro Unlimited')}
              className="w-full py-3.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-100 text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              Upgrade to Pro
            </button>
          </div>
        </div>
      </div>

      {/* Integration Disclaimer */}
      <div className="mt-8 max-w-xl mx-auto p-4 bg-neutral-100/70 border border-neutral-200/60 rounded-2xl text-[11px] text-neutral-500 leading-relaxed text-center">
        Subscription pricing and limits are configurable in settings. Actual recurring payment
        processing requires connection to a verified payment provider (such as Stripe or LemonSqueezy).
      </div>

      {/* Payment Provider Checkout Notice Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-100 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4 text-neutral-900">
              <Shield size={24} />
            </div>

            <h3 className="text-lg font-bold text-neutral-900 mb-2">
              Payment Gateway Integration
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed mb-4">
              You selected the <strong>{selectedPlanName}</strong> plan ({billingPeriod} billing).
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed mb-6">
              In production mode, clicking this checkout button connects to your live Stripe /
              payment gateway checkout session. To preserve security and honesty, subscriptions are
              never simulated as paid without verified payment confirmation from the actual payment provider.
            </p>

            <button
              onClick={() => setShowCheckoutModal(false)}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
