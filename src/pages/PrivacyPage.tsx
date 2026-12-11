import React from 'react';
import { ArrowLeft, ShieldCheck, Lock, Eye, Database, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestProfileLinksScroll } from '../utils/profileNav';

const BUSINESS_NAME = 'NutriLens AI';
const SUPPORT_EMAIL = 'nutrilens.supportt@gmail.com';
const WEBSITE_URL = 'https://nutrilensai.com';

export const PrivacyPage: React.FC = () => {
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
            Privacy Policy
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Last updated: December 2026 · {BUSINESS_NAME}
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
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">1. Introduction</h3>
            <p>
              {BUSINESS_NAME} (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operates the NutriLens AI
              application and website at{' '}
              <a href={WEBSITE_URL} className="text-emerald-700 underline font-medium">{WEBSITE_URL}</a>.
              This Privacy Policy explains how we collect, use, disclose, and safeguard your information when
              you use our Service. By using {BUSINESS_NAME}, you consent to the practices described in this
              policy.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">2. Information We Collect</h3>
            <p>
              We collect only the information necessary to provide nutritional estimates and tracking
              services:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li><strong>Account information:</strong> name, email address, and authentication credentials.</li>
              <li><strong>Food photos:</strong> images captured or uploaded for nutrition inference.</li>
              <li><strong>Nutrition data:</strong> estimated and user-edited meal logs, timestamps, and categories.</li>
              <li><strong>Personal metrics:</strong> height, weight, age, gender, activity level, and goals.</li>
              <li><strong>Hydration and weight logs:</strong> water intake and weight measurements you enter.</li>
              <li><strong>Payment information:</strong> processed securely by Razorpay; we do not store full card details on our servers.</li>
              <li><strong>Usage data:</strong> app interactions, device type, and basic analytics for service improvement.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">3. How We Use Your Information</h3>
            <ul className="list-disc pl-5 space-y-1 text-neutral-500">
              <li>To provide AI-powered food analysis and nutrition tracking.</li>
              <li>To calculate and personalize your daily calorie and macronutrient targets.</li>
              <li>To process subscription payments and manage your account.</li>
              <li>To communicate important updates, support responses, and (with consent) promotional messages.</li>
              <li>To improve our models, fix technical issues, and enhance the user experience.</li>
              <li>To comply with legal obligations and enforce our Terms & Conditions.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">4. AI Model & Webhook Transmissions</h3>
            <p>
              Food analysis requests are processed through secure AI inference endpoints. When you use a
              connected n8n automation workflow, images are transmitted to your configured webhook URL for
              analysis. Images are not used for public model training without your explicit consent.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">5. Data Sharing & Disclosure</h3>
            <p>
              We do not sell your personal information. We may share your data with:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li><strong>Service providers:</strong> such as payment processors (Razorpay), hosting, and analytics vendors who process data on our behalf under contract.</li>
              <li><strong>Legal authorities:</strong> when required by law, court order, or to protect our rights and users.</li>
              <li><strong>Business transfers:</strong> in connection with a merger, acquisition, or sale of assets.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">6. Data Security</h3>
            <p>
              We implement industry-standard security measures including encryption in transit (HTTPS/TLS) and
              at rest, access controls, and regular security reviews. However, no method of transmission over
              the internet is 100% secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">7. Data Retention</h3>
            <p>
              We retain your personal data for as long as your account is active or as needed to provide the
              Service. You may request deletion of your account and associated data at any time. After
              deletion, residual copies may remain in backups for a limited period before being purged.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">8. Your Rights</h3>
            <p>
              Depending on your jurisdiction, you may have the right to:
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-1 text-neutral-500">
              <li>Access, correct, or update your personal information.</li>
              <li>Request deletion of your account and data.</li>
              <li>Export your data in a portable format.</li>
              <li>Withdraw consent for data processing where applicable.</li>
              <li>Lodge a complaint with a data protection authority.</li>
            </ul>
            <p className="mt-1">
              To exercise these rights, contact us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">9. Children's Privacy</h3>
            <p>
              The Service is not directed to individuals under the age of 13 (or the applicable age of
              digital consent in your jurisdiction). We do not knowingly collect personal information from
              children. If you believe a child has provided us with personal information, please contact us
              so we can delete it.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">10. Cookies & Tracking</h3>
            <p>
              We use cookies and similar technologies to operate the Service, remember your preferences, and
              understand usage patterns. You can control cookies through your browser settings.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">11. Medical & Nutritional Disclaimer</h3>
            <p>
              {BUSINESS_NAME} provides estimates calculated from computer vision and nutritional databases.
              These estimates are designed for fitness and lifestyle awareness and do not constitute certified
              medical, clinical, or dietary advice. Consult a healthcare professional before beginning any
              severe caloric restriction or specialized diet.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">12. Changes to This Policy</h3>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of material changes via
              the Service or email. The &quot;Last updated&quot; date at the top indicates when this policy
              was last revised.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-neutral-900 mb-1.5">13. Contact Us</h3>
            <p className="flex items-start gap-2">
              <ShieldCheck size={14} className="shrink-0 mt-0.5 text-neutral-500" />
              <span>
                If you have questions about this Privacy Policy, please contact us at{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                  {SUPPORT_EMAIL}
                </a>
                .
              </span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
