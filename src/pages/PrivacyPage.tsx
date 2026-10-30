import React from 'react';
import { ArrowLeft, ShieldCheck, Lock, Eye, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PrivacyPage: React.FC = () => {
  const { setCurrentRoute } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 pb-28">
      <div className="mb-6">
        <button
          onClick={() => setCurrentRoute('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-100 shadow-xs space-y-8">
        <div>
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
            Legal & Compliance
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900">
            Privacy Policy & Data Security
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Last updated: October 2026 · NutriLens AI Data Standards
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Lock size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Camera Privacy</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              Camera access is requested strictly when you open the scanner and is never recorded continuously.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Eye size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Image Processing</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              Food photos are analyzed exclusively to estimate food items, portions, and macronutrients.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Database size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">User Data Ownership</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              You own your meal logs, weight history, and personal metrics. Export or erase at any time.
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs text-neutral-600 leading-relaxed">
          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">
              1. Information We Collect
            </h3>
            <p>
              When you use NutriLens AI, we collect only the information necessary to provide nutritional estimates and tracking services:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li>Food photos captured or uploaded for nutrition inference</li>
              <li>Estimated and user-edited meal logs, timestamps, and categories</li>
              <li>Personal metrics (height, weight, age, activity level, and targets)</li>
              <li>Hydration logs and weight measurements</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">
              2. AI Model & Webhook Transmissions
            </h3>
            <p>
              Food analysis requests are processed through your configured n8n automation webhook or secure AI inference endpoints. Images are not used for public model training without explicit consent.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">
              3. Medical & Nutritional Disclaimer
            </h3>
            <p>
              NutriLens AI provides estimates calculated from computer vision and nutritional databases. These estimates are designed for fitness and lifestyle awareness and do not constitute certified medical, clinical, or dietary advice. Consult a healthcare professional before beginning any severe caloric restriction or specialized diet.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
