import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, HelpCircle, Send, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: 'How accurate are the AI calorie and macronutrient estimates?',
    answer:
      'NutriLens AI uses vision-based volume and density approximation models. In optimal lighting with visible ingredients, accuracy is generally within 10-15% of actual caloric value. You can always review and fine-tune portions or ingredients on the Results screen before logging.',
  },
  {
    question: 'What is the best way to photograph my food for optimal detection?',
    answer:
      'Hold your phone at a 45-degree angle or directly top-down over the plate in well-lit conditions. Ensure all key meal components (proteins, grains, dressings, sides) are clearly visible and not obscured by hands or napkins.',
  },
  {
    question: 'How do I connect my self-hosted n8n webhook workflow?',
    answer:
      'Go to Profile & Settings > n8n AI Webhook Endpoint. Paste your webhook production URL. When active, all meal photo requests will be forwarded directly to your workflow payload with Base64 image data.',
  },
  {
    question: 'Can I track food without an internet connection?',
    answer:
      'Yes, NutriLens AI maintains your meal history, hydration logs, and weight measurements in local browser storage, and supports Demo Simulation Mode even when offline.',
  },
  {
    question: 'How are my daily calorie and protein targets calculated?',
    answer:
      'Targets are calculated using the Mifflin-St Jeor equation factoring in your age, gender, height, current weight, activity level, and selected goal (fat loss, maintenance, or muscle gain). You can also manually customize any goal anytime in Settings.',
  },
];

export const HelpPage: React.FC = () => {
  const { setCurrentRoute, showToast } = useApp();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMessage.trim()) return;
    setIsSubmitted(true);
    showToast('Your message has been sent to our support team!');
    setTimeout(() => {
      setContactSubject('');
      setContactMessage('');
      setIsSubmitted(false);
    }, 3000);
  };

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

      <div className="text-center max-w-xl mx-auto mb-8">
        <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-1">
          Support Center
        </span>
        <h1 className="text-3xl font-black tracking-tight text-neutral-900">
          How can we help you?
        </h1>
        <p className="text-xs text-neutral-500 mt-1">
          Answers to common questions about meal scanning, nutrition targets, and integrations.
        </p>
      </div>

      {/* FAQ Accordion */}
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-neutral-100 shadow-xs mb-8">
        <h2 className="text-sm font-bold text-neutral-900 mb-4 flex items-center gap-2">
          <HelpCircle size={16} />
          Frequently Asked Questions
        </h2>

        <div className="divide-y divide-neutral-100">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={idx} className="py-3.5">
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-semibold text-neutral-900 hover:text-emerald-700 transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    size={16}
                    className={`text-neutral-400 shrink-0 ml-2 transition-transform duration-200 ${
                      isOpen ? 'transform rotate-180 text-neutral-900' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-xs text-neutral-500 mt-2 leading-relaxed pl-1 animate-in fade-in duration-150">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Contact Support Form */}
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-neutral-100 shadow-xs">
        <h2 className="text-sm font-bold text-neutral-900 mb-1">
          Send a Support Request
        </h2>
        <p className="text-xs text-neutral-500 mb-5">
          Have an issue with a food scan or a question about custom integrations? We're here to help.
        </p>

        {isSubmitted ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>Thank you! Your inquiry has been received. We usually respond within 24 hours.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmitContact} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Subject</label>
              <input
                type="text"
                placeholder="e.g. Question about portion size or n8n workflow"
                value={contactSubject}
                onChange={(e) => setContactSubject(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Message</label>
              <textarea
                rows={4}
                placeholder="Describe your inquiry or feedback..."
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 resize-none"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-neutral-950 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Send size={14} />
              <span>Submit Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
