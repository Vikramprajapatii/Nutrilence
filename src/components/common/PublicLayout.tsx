import React from 'react';
import { useApp } from '../../context/AppContext';
import { Header } from './Header';
import { Toast } from './Toast';
import { NUTRILENS_LOGO } from '../../services/storageService';

/**
 * Full-width public website layout used by the informational pages (Pricing,
 * Support, Privacy, Terms, Refund, Contact, Help). It reuses the same public
 * header/footer as the landing page and never renders the authenticated
 * Dashboard sidebar, so these pages behave like standalone web pages.
 */
export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setCurrentRoute } = useApp();

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-neutral-900 flex flex-col">
      {/* Public top navigation (same as the landing page) */}
      <Header variant="landing" />

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Public footer (consistent across all public pages) */}
      <footer className="mt-auto bg-white border-t border-neutral-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-8 border-b border-neutral-100">
            <div className="flex items-center gap-2.5">
              <img
                src={NUTRILENS_LOGO}
                alt="NutriLens Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain"
              />
              <span className="text-base font-extrabold text-neutral-900">
                NutriLens<span className="text-emerald-600">AI</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-neutral-500 font-medium">
              <button
                onClick={() => setCurrentRoute('landing')}
                className="hover:text-neutral-900 transition-colors"
              >
                Home
              </button>
              <button
                onClick={() => setCurrentRoute('subscription')}
                className="hover:text-neutral-900 transition-colors"
              >
                Pricing
              </button>
              <button
                onClick={() => setCurrentRoute('privacy')}
                className="hover:text-neutral-900 transition-colors"
              >
                Privacy Policy
              </button>
              <button
                onClick={() => setCurrentRoute('terms')}
                className="hover:text-neutral-900 transition-colors"
              >
                Terms & Conditions
              </button>
              <button
                onClick={() => setCurrentRoute('refund')}
                className="hover:text-neutral-900 transition-colors"
              >
                Refund & Cancellation
              </button>
              <button
                onClick={() => setCurrentRoute('contact')}
                className="hover:text-neutral-900 transition-colors"
              >
                Contact Us
              </button>
              <button
                onClick={() => setCurrentRoute('help')}
                className="hover:text-neutral-900 transition-colors"
              >
                Help & FAQ
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-600">
            <p>© 2026 NutriLens AI. Snap Your Food. Know Your Nutrition.</p>
            <p>Designed for health awareness. Not intended as medical diagnosis.</p>
          </div>
        </div>
      </footer>

      <Toast />
    </div>
  );
};
