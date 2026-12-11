import React from 'react';
import { ArrowLeft, RefreshCcw, CreditCard, Clock, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestProfileLinksScroll } from '../utils/profileNav';

const BUSINESS_NAME = 'NutriLens AI';
const SUPPORT_EMAIL = 'nutrilens.supportt@gmail.com';

export const RefundPage: React.FC = () => {
  const { setCurrentRoute } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 pb-28">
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

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-100 shadow-xs space-y-8">
        <div>
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
            Legal & Compliance
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900">
            Refund & Cancellation Policy
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Last updated: December 2026 · {BUSINESS_NAME}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Clock size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Refund Window</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              Eligible refund requests are reviewed within 7 working days from the date of request.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <CreditCard size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Payment Method</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              Approved refunds are credited to the original payment method within 5–10 business days.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <RefreshCcw size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Cancellations</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              You may cancel your subscription at any time from your account settings.
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs text-neutral-600 leading-relaxed">
          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">1. Overview</h3>
            <p>
              This Refund & Cancellation Policy describes how {BUSINESS_NAME} handles subscription fees,
              cancellations, and refund requests for the NutriLens AI food scanning and nutrition tracking
              application. By subscribing to any of our paid plans, you agree to the terms outlined below.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">2. Digital Service Nature</h3>
            <p>
              NutriLens AI provides an online, software-as-a-service (SaaS) nutrition analysis platform.
              Because our service is a digital offering delivered instantly upon payment, access to the
              premium features begins immediately after a successful transaction.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">3. Subscription Cancellation</h3>
            <p>
              You may cancel your recurring subscription at any time. Cancellation will take effect at the
              end of the current billing period, and you will retain access to premium features until that
              date. To cancel, go to <strong>Settings → Subscription & Billing</strong> or email us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">4. Eligibility for Refunds</h3>
            <p>
              Refunds are considered on a case-by-case basis and are generally eligible under the following
              circumstances:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li>Unauthorized or duplicate charges not initiated by you.</li>
              <li>A technical defect that prevents you from accessing the core service and that we are unable to resolve within a reasonable period.</li>
              <li>You were charged for a renewal you did not authorize after cancelling your subscription.</li>
            </ul>
            <p className="mt-1">
              Refunds are <strong>not</strong> provided for partial billing periods, change of mind,
              dissatisfaction with estimated calorie accuracy (which is explicitly an estimate), or for
              services already consumed during the active subscription period.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">5. How to Request a Refund</h3>
            <p>
              To request a refund, please email us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                {SUPPORT_EMAIL}
              </a>{' '}
              with the following details:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li>Your registered email address.</li>
              <li>The date and amount of the transaction.</li>
              <li>The payment method / Razorpay transaction reference ID (if available).</li>
              <li>A clear reason for the refund request.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">6. Refund Processing Timeline</h3>
            <p>
              Once your request is received, our team will review it and respond within{' '}
              <strong>7 working days</strong>. If approved, the refund will be processed to your original
              payment method. Depending on your bank or card issuer, the amount may reflect in your account
              within <strong>5 to 10 business days</strong>. Refunds are processed in the same currency and
              through the same payment gateway (Razorpay) used for the original transaction.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">7. Chargebacks & Disputes</h3>
            <p>
              We encourage you to contact us directly before initiating a chargeback with your bank or card
              provider. Most billing issues can be resolved quickly through our support team. Unwarranted
              chargebacks may result in the suspension of your account and future access to our services.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">8. Contact</h3>
            <p className="flex items-start gap-2">
              <Mail size={14} className="shrink-0 mt-0.5 text-neutral-500" />
              <span>
                For refund or cancellation queries, reach us at{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                  {SUPPORT_EMAIL}
                </a>
                . We aim to respond to all inquiries within 24–48 hours on business days.
              </span>
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">9. Changes to This Policy</h3>
            <p>
              We may update this Refund & Cancellation Policy from time to time. Any changes will be posted
              on this page with an updated &quot;Last updated&quot; date. Continued use of the service after changes
              constitutes your acceptance of the revised policy.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
