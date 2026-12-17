import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { X, Share, Plus } from 'lucide-react';

/** Chrome/Edge/Android `beforeinstallprompt` event shape. */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_KEY = 'nutrilens_pwa_install_dismissed_at';
const DISMISS_DAYS = 14;
const IOS_PROMPT_DELAY_MS = 8000;
const HINT_TIMEOUT_MS = 6000;

/** True when the app is already running installed (standalone / iOS home-screen). */
export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || iosStandalone;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** iOS Safari is the only iOS browser that supports "Add to Home Screen". */
function isIosSafari(): boolean {
  if (!isIosDevice()) return false;
  return !/crios|fxios|edgios|opios|brave/i.test(navigator.userAgent);
}

type InstallSource = 'float' | 'nav';

interface PWAInstallContextValue {
  /** Already running installed (standalone / iOS home screen) → hide install UI. */
  installed: boolean;
  /** A native install prompt is available (Android Chrome, desktop Chrome/Edge). */
  canInstallNatively: boolean;
  /** The original floating popup should be visible (its gating rules are unchanged). */
  showFloatingPopup: boolean;
  /** Trigger install: native browser prompt where possible, otherwise a no-modal hint. */
  requestInstall: (source?: InstallSource) => Promise<void>;
  /** Dismiss the original floating popup for 14 days (unchanged behaviour). */
  dismissFloatingPopup: () => void;
}

const PWAInstallContext = createContext<PWAInstallContextValue | null>(null);

/** Single source of truth for the whole app's install state and install actions. */
export function usePWAInstall(): PWAInstallContextValue {
  const ctx = useContext(PWAInstallContext);
  if (!ctx) throw new Error('usePWAInstall must be used within <PWAInstallProvider>');
  return ctx;
}

/**
 * Step-by-step "Add to Home Screen" guide — used ONLY by the original floating
 * popup (iOS Safari has no programmatic install). The navbar button never opens
 * this modal.
 */
const IosInstallGuide: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="nl-modal-overlay-in fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 px-4"
    onClick={onClose}
  >
    <div
      className="nl-modal-card-in w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight text-neutral-900">
          Install NutriLens
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Add NutriLens to your iPhone or iPad home screen in three steps:
      </p>
      <ol className="mt-4 space-y-3 text-sm text-neutral-700">
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            1
          </span>
          <span>
            Open this page in <strong>Safari</strong>.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            2
          </span>
          <span>
            Tap the <Share size={14} className="-mt-0.5 inline" /> <strong>Share</strong> icon in
            the toolbar.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            3
          </span>
          <span>
            Choose <Plus size={14} className="-mt-0.5 inline" />{' '}
            <strong>Add to Home Screen</strong>.
          </span>
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-6 w-full rounded-xl bg-neutral-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
      >
        Got it
      </button>
    </div>
  </div>
);

/**
 * Owns the single PWA install state for the whole app.
 * Both the original floating popup and the navbar "Install App" button consume
 * this same context, so there is exactly one `beforeinstallprompt` listener and
 * one installation flow.
 *
 * The navbar button triggers the native prompt directly and never opens a modal
 * (a small non-blocking hint is used for iOS / unsupported browsers). The
 * floating popup keeps its original behaviour, including the iOS guide modal.
 */
export const PWAInstallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosSafari, setIosSafari] = useState(false);
  const [autoPromptReady, setAutoPromptReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const hintTimer = useRef<number | null>(null);

  useEffect(() => {
    // Already installed / running standalone → no install UI anywhere.
    if (isStandaloneDisplay()) {
      setInstalled(true);
      return;
    }

    // A recent dismissal only hides the original floating popup — the navbar
    // button must keep working, so the listeners below still run.
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000) {
        setDismissed(true);
      }
    } catch {
      /* localStorage may be unavailable (private mode) — continue without it */
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setAutoPromptReady(true);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setAutoPromptReady(false);
      setInstalled(true);
      try {
        localStorage.removeItem(DISMISS_KEY);
      } catch {
        /* ignore */
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // iOS Safari never fires beforeinstallprompt, so offer manual instructions
    // after the user has had a moment to explore the page.
    let iosTimer: number | undefined;
    if (isIosSafari()) {
      setIosSafari(true);
      iosTimer = window.setTimeout(() => setAutoPromptReady(true), IOS_PROMPT_DELAY_MS);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      if (iosTimer) window.clearTimeout(iosTimer);
    };
  }, []);

  useEffect(
    () => () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    },
    []
  );

  const dismissFloatingPopup = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }, []);

  /** Small, non-blocking, self-dismissing message (used instead of a modal). */
  const showHint = useCallback((message: string) => {
    setHint(message);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(null), HINT_TIMEOUT_MS);
  }, []);

  const requestInstall = useCallback(
    async (source: InstallSource = 'nav') => {
      // 1) Native prompt available → trigger it immediately and directly.
      if (deferredPrompt) {
        try {
          await deferredPrompt.prompt();
          const choice = await deferredPrompt.userChoice;
          setDeferredPrompt(null);
          setAutoPromptReady(false);
          if (choice.outcome === 'accepted') {
            try {
              localStorage.removeItem(DISMISS_KEY);
            } catch {
              /* ignore */
            }
          } else if (source === 'float') {
            // Keep the original popup's dismissal behaviour unchanged.
            dismissFloatingPopup();
          }
        } catch {
          if (source === 'float') {
            dismissFloatingPopup();
          } else {
            showHint('The install prompt could not be opened. Please try again.');
          }
        }
        return;
      }

      // 2) Floating popup, no native prompt → original iOS guide modal (unchanged).
      if (source === 'float') {
        setShowIosGuide(true);
        return;
      }

      // 3) Navbar button, no native prompt → no modal, just a brief hint.
      if (isIosSafari()) {
        showHint('To install on iPhone or iPad, tap Share, then "Add to Home Screen".');
      } else {
        showHint(
          'Install isn\u2019t available in this browser. Try Chrome or Edge on Android / desktop, or Safari on iPhone & iPad.'
        );
      }
    },
    [deferredPrompt, dismissFloatingPopup, showHint]
  );

  const canInstallNatively = Boolean(deferredPrompt);
  const showFloatingPopup =
    !installed && !dismissed && autoPromptReady && (canInstallNatively || iosSafari);

  const value = useMemo<PWAInstallContextValue>(
    () => ({
      installed,
      canInstallNatively,
      showFloatingPopup,
      requestInstall,
      dismissFloatingPopup,
    }),
    [installed, canInstallNatively, showFloatingPopup, requestInstall, dismissFloatingPopup]
  );

  const closeIosGuide = useCallback(() => {
    setShowIosGuide(false);
    // Preserve the floating popup's original "close guide → dismiss" behaviour.
    dismissFloatingPopup();
  }, [dismissFloatingPopup]);

  return (
    <PWAInstallContext.Provider value={value}>
      {children}
      {showIosGuide && <IosInstallGuide onClose={closeIosGuide} />}
      {hint && (
        <div
          role="status"
          aria-live="polite"
          className="nl-modal-card-in fixed top-20 left-1/2 -translate-x-1/2 z-[60] w-[min(22rem,calc(100vw-2rem))]"
        >
          <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-xl">
            <p className="min-w-0 flex-1 text-xs font-medium text-neutral-700">{hint}</p>
            <button
              type="button"
              onClick={() => setHint(null)}
              aria-label="Dismiss message"
              className="shrink-0 text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </PWAInstallContext.Provider>
  );
};
