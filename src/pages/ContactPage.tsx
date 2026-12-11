import React, { useState } from 'react';
import { ArrowLeft, Mail, Send, CheckCircle2, Clock, MessageSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../services/supabaseClient';
import { requestProfileLinksScroll } from '../utils/profileNav';

const BUSINESS_NAME = 'NutriLens AI';
const SUPPORT_EMAIL = 'nutrilens.supportt@gmail.com';

/**
 * Turns a failed `functions.invoke` into a message we can show the user.
 * Prefers the backend's own JSON `error` string; otherwise falls back to a
 * friendly generic message (supabase-js internal messages are not useful here).
 */
async function readFunctionError(error: unknown): Promise<string> {
  const context = (error as { context?: Response } | null)?.context;
  if (context && typeof context.json === 'function') {
    try {
      const payload = await context.clone().json();
      if (payload && typeof payload.error === 'string' && payload.error) {
        return payload.error;
      }
    } catch {
      // No JSON body — fall through to the generic message.
    }
  }
  return 'Could not send your message. Please try again.';
}

export const ContactPage: React.FC = () => {
  const { setCurrentRoute, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setSending(true);
    setSubmitError('');

    try {
      // Delivery happens server-side. Success is only acknowledged once the
      // backend confirms the email actually went out.
      const { data, error } = await supabase.functions.invoke('contact-message', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        },
      });

      if (error) {
        // Non-2xx: read the backend's own JSON `error` off the raw Response
        // so we show the real reason instead of a generic message.
        throw new Error(await readFunctionError(error));
      }
      if (!data?.ok) {
        throw new Error(data?.error || 'Could not send your message.');
      }

      setSubmitted(true);
      showToast('Your message has been sent to our team!');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not send your message.');
      showToast('Failed to send your message. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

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
            Get in Touch
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900">
            Contact Us
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            We're here to help · {BUSINESS_NAME}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Mail size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Email Support</h2>
            <p className="text-[11px] text-neutral-500 mt-1 break-all">
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <Clock size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Response Time</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              We reply within 24–48 hours on business days.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
            <MessageSquare size={18} className="text-neutral-900 mb-2" />
            <h2 className="text-xs font-bold text-neutral-900">Helpful Topics</h2>
            <p className="text-[11px] text-neutral-500 mt-1">
              Billing, refunds, app issues, or partnership inquiries.
            </p>
          </div>
        </div>

        <div className="p-5 bg-emerald-50/60 border border-emerald-100 rounded-2xl">
          <p className="text-xs text-emerald-900 leading-relaxed">
            <strong>Preferred contact method:</strong> Email. Please reach out to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-semibold">
              {SUPPORT_EMAIL}
            </a>{' '}
            for the fastest response. We do not currently offer phone support.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900">Send us a message</h2>

          {submitted ? (
            <div className="p-6 bg-neutral-50 rounded-2xl border border-neutral-100 text-center space-y-3">
              <CheckCircle2 size={28} className="text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-neutral-900">Message sent!</h3>
              <p className="text-xs text-neutral-500">
                Thank you for reaching out. Our team will get back to you at{' '}
                <span className="font-semibold">{email || 'your email'}</span> within 24–48 hours.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setSubmitError('');
                  setName('');
                  setEmail('');
                  setSubject('');
                  setMessage('');
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Jane Doe"
                    className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Your Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={5}
                  placeholder="Describe your question or issue in detail..."
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900 resize-none"
                />
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 text-white text-xs font-bold hover:bg-neutral-800 active:scale-[0.99] transition-all shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Send size={15} />
                {sending ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        <div className="pt-6 border-t border-neutral-100 space-y-2 text-xs text-neutral-500">
          <h3 className="text-sm font-bold text-neutral-900">Direct Email</h3>
          <p className="flex items-center gap-2">
            <Mail size={14} className="shrink-0 text-neutral-400" />
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline font-medium">
              {SUPPORT_EMAIL}
            </a>
          </p>
          <p className="text-neutral-400">
            Business hours: Monday to Friday, 9:00 AM – 6:00 PM (IST)
          </p>
        </div>
      </div>
    </div>
  );
};
