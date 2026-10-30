import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ScannerPage } from './pages/ScannerPage';
import { ResultsPage } from './pages/ResultsPage';
import { DiaryPage } from './pages/DiaryPage';
import { WaterPage } from './pages/WaterPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { HelpPage } from './pages/HelpPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { CheckCircle2 } from 'lucide-react';

const AppContent: React.FC = () => {
  const { currentRoute, toastMessage } = useApp();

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

  if (currentRoute === 'onboarding') {
    return <OnboardingPage />;
  }

  // In-App Shell with responsive layout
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
          {currentRoute === 'subscription' && <SubscriptionPage />}
          {currentRoute === 'privacy' && <PrivacyPage />}
          {currentRoute === 'help' && <HelpPage />}
        </main>

        {/* Mobile Bottom Navigation (visible on < sm screens) */}
        <BottomNav />
      </div>

      {/* Global Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 bg-neutral-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-neutral-700/60 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
