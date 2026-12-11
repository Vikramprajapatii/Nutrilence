import React from 'react';
import { ArrowLeft, FileText, ShieldAlert, Scale, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestProfileLinksScroll } from '../utils/profileNav';

const BUSINESS_NAME = 'NutriLens AI';
const SUPPORT_EMAIL = 'nutrilens.supportt@gmail.com';
const WEBSITE_URL = 'https://nutrilensai.com';

export const TermsPage: React.FC = () => {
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
            Terms & Conditions
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Last updated: December 2026 · {BUSINESS_NAME}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <FileText size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Service Agreement</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              These terms govern your use of the NutriLens AI nutrition analysis platform.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Scale size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">User Responsibilities</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              You agree to use the service lawfully and not to misuse the AI scanning features.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <ShieldAlert size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Not Medical Advice</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              NutriLens provides estimates only and is not a substitute for professional healthcare.
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs text-neutral-600 leading-relaxed">
          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">1. Acceptance of Terms</h3>
            <p>
              By accessing or using {BUSINESS_NAME} (&quot;the Service&quot;), including our website{' '}
              <a href={WEBSITE_URL} className="text-emerald-700 underline font-medium">{WEBSITE_URL}</a>{' '}
              and the NutriLens AI application, you agree to be bound by these Terms & Conditions
              (&quot;Terms&quot;). If you do not agree, you may not use the Service.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">2. Description of Service</h3>
            <p>
              {BUSINESS_NAME} provides an AI-powered food scanning and nutrition tracking application that
              estimates calories and macronutrients from food photographs. The Service is intended for
              general health awareness and fitness tracking purposes.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">3. Account Registration</h3>
            <p>
              To use certain features, you must register an account. You agree to provide accurate, current,
              and complete information and to update it as necessary. You are responsible for safeguarding
              your account credentials and for all activity under your account.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">4. Subscription & Payments</h3>
            <p>
              {BUSINESS_NAME} offers free and premium subscription plans. Premium features require payment
              of the applicable subscription fee. Payments are processed through Razorpay and other
              authorized payment gateways. By subscribing, you authorize us to charge the applicable fees to
              your payment method. Subscription fees are non-refundable except as outlined in our{' '}
              <button onClick={() => setCurrentRoute('refund')} className="text-emerald-700 underline font-medium">
                Refund & Cancellation Policy
              </button>
              .
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">5. Acceptable Use</h3>
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li>Use the Service for any unlawful purpose or in violation of applicable laws.</li>
              <li>Upload harmful, offensive, or non-food images that violate community standards.</li>
              <li>Attempt to reverse engineer, scrape, or disrupt the Service or its underlying models.</li>
              <li>Share your account credentials with unauthorized third parties.</li>
              <li>Use the Service to provide nutrition advice to others as a licensed medical professional without disclosure.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">6. Intellectual Property</h3>
            <p>
              All content, software, branding, logos, and AI models provided by {BUSINESS_NAME} are the
              intellectual property of {BUSINESS_NAME} or its licensors. You are granted a limited,
              non-exclusive, non-transferable license to use the Service for personal, non-commercial
              purposes.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">7. User-Generated Content</h3>
            <p>
              You retain ownership of the food photographs and data you upload. By uploading content, you
              grant {BUSINESS_NAME} a limited license to process, store, and analyze it solely to provide
              the Service. You represent that you have the right to upload all content you submit.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">8. Medical & Nutritional Disclaimer</h3>
            <p className="flex items-start gap-2">
              <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-500" />
              <span>
                The nutritional information provided by {BUSINESS_NAME} is generated by artificial
                intelligence models and is an <strong>estimate</strong> only. It may not be accurate for
                every food item, portion, or preparation method. The Service is <strong>not</strong>{' '}
                intended to be, and should not be used as, medical advice, diagnosis, or treatment. Always
                consult a qualified healthcare professional or registered dietitian before making dietary
                changes, especially if you have medical conditions, allergies, or special nutritional needs.
              </span>
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">9. Limitation of Liability</h3>
            <p>
              To the fullest extent permitted by law, {BUSINESS_NAME} shall not be liable for any indirect,
              incidental, special, consequential, or punitive damages, including loss of data, profits, or
              business, arising from your use of or inability to use the Service. Our total liability shall
              not exceed the amount you paid for the Service in the preceding 12 months.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">10. Termination</h3>
            <p>
              We may suspend or terminate your access to the Service at any time, with or without cause,
              including for violations of these Terms. You may delete your account at any time. Sections
              that by their nature should survive termination shall continue to apply.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">11. Privacy</h3>
            <p>
              Your use of the Service is also governed by our{' '}
              <button onClick={() => setCurrentRoute('privacy')} className="text-emerald-700 underline font-medium">
                Privacy Policy
              </button>
              , which explains how we collect, use, and protect your personal information.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">12. Governing Law & Jurisdiction</h3>
            <p>
              These Terms are governed by and construed in accordance with the laws of India. Any disputes
              arising from or related to the Service shall be subject to the exclusive jurisdiction of the
              courts located in the jurisdiction where {BUSINESS_NAME} is established.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">13. Contact Information</h3>
            <p>
              For questions about these Terms, contact us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">14. Changes to Terms</h3>
            <p>
              We may modify these Terms at any time. Material changes will be notified through the Service
              or by email. Continued use of the Service after changes take effect constitutes acceptance of
              the revised Terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
