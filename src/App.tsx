import React, { useEffect, lazy, Suspense } from 'react';
import { AppProvider, PROTECTED_ROUTES, PUBLIC_SITE_ROUTES, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ScannerPage } from './pages/ScannerPage';
import { ResultsPage } from './pages/ResultsPage';
import { DiaryPage } from './pages/DiaryPage';
import { WaterPage } from './pages/WaterPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { RefundPage } from './pages/RefundPage';
import { ContactPage } from './pages/ContactPage';
import { HelpPage } from './pages/HelpPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { PublicLayout } from './components/common/PublicLayout';
import { Toast } from './components/common/Toast';
import { OfflinePage, useOnlineStatus } from './components/pwa/OfflinePage';
import { PWAInstallProvider } from './components/pwa/PWAInstallProvider';
import { PWAInstallPrompt } from './components/pwa/PWAInstallPrompt';
import { PWAReloadPrompt } from './components/pwa/PWAReloadPrompt';

// Super Admin Dashboard is lazy-loaded so normal users never download the
// admin-only bundle. It renders in its own full-screen shell (not the app
// sidebar) and is only reachable through a protected, server-verified route.
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

const RouteFallback: React.FC = () => (
  <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-neutral-200 border-t-emerald-600 animate-spin" />
  </div>
);

const AppContent: React.FC = () => {
  const { currentRoute, authLoading, isAuthenticated, isPasswordRecovery } = useApp();
  const isOnline = useOnlineStatus();

  // Scroll to top whenever the route changes so users always see the
  // hero / above-the-fold section instead of landing at the footer position.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [currentRoute]);

  // Offline fallback: the static app shell is served from the service-worker
  // cache, but signing in, AI scanning and payments all need a connection —
  // so show a clear, on-brand screen instead of a broken UI.
  if (!isOnline) {
    return <OfflinePage />;
  }

  // Wait for the persisted Supabase session to resolve before rendering,
  // so an authenticated user is not briefly shown the landing page.
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-200 border-t-emerald-600 animate-spin" />
      </div>
    );
  }

  // Password recovery (Forgot / Reset Password): a recovery link must always
  // open the dedicated reset screen, whatever the current route is. This is
  // checked before the route guard so the reset UI is never blocked.
  if (isPasswordRecovery) {
    return <ResetPasswordPage />;
  }

  // Safety net for the route guard: never render a protected app page for a
  // logged-out visitor (e.g. if the session ends from another tab). Public
  // routes are unaffected and keep opening their own pages.
  if (!isAuthenticated && PROTECTED_ROUTES.includes(currentRoute)) {
    return <SignInPage />;
  }

  // Super Admin Dashboard — full-screen shell rendered outside the normal app
  // chrome. Unauthenticated visitors are sent to Sign In; the page itself shows
  // Access Denied to signed-in non-admins and every data request is authorised
  // server-side inside the database.
  if (currentRoute === 'admin') {
    if (!isAuthenticated) return <SignInPage />;
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminDashboardPage />
      </Suspense>
    );
  }

  // Full-bleed standalone pages
  if (currentRoute === 'landing') {
    return <LandingPage />;
  }

  if (currentRoute === 'signin') {
    return <SignInPage />;
  }

  if (currentRoute === 'signup') {
    return <SignUpPage />;
  }

  // Informational pages (Pricing, Privacy, Terms, Refund, Contact, Help).
  // The SAME page components are reused by both layouts — only the surrounding
  // chrome changes based on authentication, never the page itself.
  const infoPages = (
    <>
      {currentRoute === 'subscription' && <SubscriptionPage />}
      {currentRoute === 'privacy' && <PrivacyPage />}
      {currentRoute === 'terms' && <TermsPage />}
      {currentRoute === 'refund' && <RefundPage />}
      {currentRoute === 'contact' && <ContactPage />}
      {currentRoute === 'help' && <HelpPage />}
    </>
  );

  // Logged-out visitors: informational pages use the standalone public website
  // layout (marketing header with Sign In / Open App, no dashboard sidebar).
  if (PUBLIC_SITE_ROUTES.includes(currentRoute) && !isAuthenticated) {
    return <PublicLayout>{infoPages}</PublicLayout>;
  }

  // In-App Shell with responsive layout. Every authenticated page — protected
  // app pages AND the informational pages — renders here, so the dashboard
  // sidebar and authenticated header always remain visible.
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Desktop Sidebar (visible on lg screens) */}
      <Sidebar />

      {/* Main Viewport Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header variant="app" />

        <main className="flex-1">
          {currentRoute === 'dashboard' && <DashboardPage />}
          {currentRoute === 'scanner' && <ScannerPage />}
          {currentRoute === 'results' && <ResultsPage />}
          {currentRoute === 'diary' && <DiaryPage />}
          {currentRoute === 'water' && <WaterPage />}
          {currentRoute === 'progress' && <ProgressPage />}
          {currentRoute === 'settings' && <SettingsPage />}
          {infoPages}
        </main>

        {/* Mobile Bottom Navigation (visible on < sm screens) */}
        <BottomNav />
      </div>

      {/* Global Toast Alert */}
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <PWAInstallProvider>
        <AppContent />
        {/* PWA overlays (single shared install state + update prompt). They
            render above the existing UI and stay hidden until relevant. */}
        <PWAInstallPrompt />
        <PWAReloadPrompt />
      </PWAInstallProvider>
    </AppProvider>
  );
}
