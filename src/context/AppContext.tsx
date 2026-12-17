import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AnalysisStatus,
  AppRoute,
  DiaryEntry,
  FoodAnalysisResult,
  MealCategory,
  UserProfile,
  WaterLog,
  WeightEntry,
} from '../types';
import {
  getTodayDateString,
  storageService,
} from '../services/storageService';
import { authService } from '../services/authService';
import { foodAnalysisService } from '../services/foodAnalysisService';
import { adminService } from '../services/adminService';
import {
  ProfileRow,
  profileRowToProfile,
  supabaseDataService,
} from '../services/supabaseDataService';

// Routes that require an authenticated user. Every route NOT listed here is
// publicly accessible — the landing page, the auth pages and the informational
// pages (Pricing, Support, Privacy, Terms, Refund, Contact, Help).
export const PROTECTED_ROUTES: AppRoute[] = [
  'dashboard',
  'scanner',
  'results',
  'diary',
  'water',
  'progress',
  'settings',
];

// Informational routes that belong to the public website (full-width layout
// with the marketing header/footer) rather than the authenticated app shell.
export const PUBLIC_SITE_ROUTES: AppRoute[] = [
  'subscription',
  'privacy',
  'terms',
  'refund',
  'contact',
  'help',
];

// Route <-> URL hash mapping. Landing maps to an empty hash so the home URL
// stays clean (no "#/"). Informational pages get friendly slugs.
const ROUTE_TO_HASH: Record<AppRoute, string> = {
  landing: '',
  signin: 'signin',
  signup: 'signup',
  dashboard: 'dashboard',
  scanner: 'scanner',
  results: 'results',
  diary: 'diary',
  water: 'water',
  progress: 'progress',
  settings: 'settings',
  subscription: 'pricing',
  privacy: 'privacy',
  terms: 'terms',
  refund: 'refund',
  contact: 'contact',
  help: 'help',
  admin: 'admin',
};

const HASH_TO_ROUTE: Record<string, AppRoute> = Object.entries(ROUTE_TO_HASH).reduce(
  (acc, [route, hash]) => {
    if (hash) acc[hash] = route as AppRoute;
    return acc;
  },
  {} as Record<string, AppRoute>
);

function routeFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  return HASH_TO_ROUTE[raw] ?? 'landing';
}

function hashForRoute(route: AppRoute): string {
  const hash = ROUTE_TO_HASH[route];
  return hash ? `#/${hash}` : '';
}

/** Map the error code Supabase puts on an expired/invalid recovery link. */
function mapRecoveryUrlError(code: string | null, description: string | null): string {
  const c = (code || '').toLowerCase();
  const d = (description || '').toLowerCase();
  if (c.includes('expired') || d.includes('expired')) {
    return 'This password reset link has expired. Please request a new one.';
  }
  return 'This password reset link is invalid or has already been used. Please request a new one.';
}

/**
 * Detect a Supabase password-recovery redirect in the current URL. The implicit
 * flow appends the recovery credentials (or an error) to the URL hash, which
 * this app's hash router does not otherwise use for authentication. Read once,
 * synchronously, before any effect can clean the URL, so a valid recovery link
 * is never missed.
 */
function parseRecoveryFromUrl(): { active: boolean; error: string | null } {
  if (typeof window === 'undefined') return { active: false, error: null };
  const rawHash = window.location.hash.replace(/^#/, '');
  const rawSearch = window.location.search.replace(/^\?/, '');
  if (!rawHash && !rawSearch) return { active: false, error: null };

  const hashParams = new URLSearchParams(rawHash);
  const looksAuthy =
    hashParams.has('access_token') ||
    hashParams.has('type') ||
    hashParams.has('error') ||
    hashParams.has('error_code') ||
    hashParams.has('error_description');
  const params = looksAuthy ? hashParams : new URLSearchParams(rawSearch);

  const errorCode = params.get('error_code');
  const errorDescription = params.get('error_description');
  const hasError = !!(params.get('error') || errorCode || errorDescription);

  if (hasError) {
    return { active: true, error: mapRecoveryUrlError(errorCode, errorDescription) };
  }
  if (params.get('type') === 'recovery') {
    return { active: true, error: null };
  }
  return { active: false, error: null };
}

/** Lifecycle of the AI Food Scanner analysis. Kept global so it survives navigation. */
export type ScanPhase = 'idle' | 'analyzing' | 'completed' | 'error';

/** Non-food / uncertain-image notice produced by a completed scan. */
export interface ScanNotice {
  status: AnalysisStatus;
  detected_object?: string;
  warning?: string;
}

interface AppContextType {
  currentRoute: AppRoute;
  setCurrentRoute: (route: AppRoute) => void;
  userProfile: UserProfile;
  updateUserProfile: (updates: Partial<UserProfile>, silent?: boolean) => void;
  onboardingCompleted: boolean;
  setOnboardingCompleted: (v: boolean) => void;
  /**
   * True only for signed-in (non-demo) users whose Supabase profile is still
   * missing its core details — i.e. no profile has really been created yet.
   * Drives the first-time profile setup modal.
   */
  needsProfileSetup: boolean;
  /** Upload a profile picture (data URL or Blob) to Storage; resolves to its public URL. */
  uploadAvatar: (source: string | Blob) => Promise<string>;
  /**
   * Persist the first-time profile setup to Supabase (authenticated UUID),
   * mark onboarding complete and hide the modal. Rejects if the cloud write fails.
   */
  completeProfileSetup: (
    patch: Partial<UserProfile>,
    avatarSource?: string | Blob
  ) => Promise<void>;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  diaryEntries: DiaryEntry[];
  addDiaryEntry: (entry: Omit<DiaryEntry, 'id' | 'logged_at'>) => DiaryEntry;
  updateDiaryEntry: (id: string, updates: Partial<DiaryEntry>) => void;
  deleteDiaryEntry: (id: string) => void;
  currentAnalysis: FoodAnalysisResult | null;
  setCurrentAnalysis: (analysis: FoodAnalysisResult | null) => void;
  /**
   * Draft image selected on the AI Food Scanner. Held in the shared store so it
   * survives navigation away from and back to the scanner page. Cleared only by
   * the user via the × (remove) button.
   */
  scannerImage: string | null;
  scannerImageFile: File | null;
  setScannerImage: (image: string | null, file?: File | null) => void;
  clearScannerImage: () => void;
  /**
   * AI analysis lifecycle, kept global so a running request is not tied to the
   * scanner component's mount/unmount and continues while the user navigates.
   */
  scanPhase: ScanPhase;
  scanError: string | null;
  scanNonFood: ScanNotice | null;
  /** Start analysing the current scanner image. No-op if already running or no image. */
  startScanAnalysis: () => void;
  dismissScanError: () => void;
  dismissScanNonFood: () => void;
  waterLogs: WaterLog[];
  addWaterLog: (amount_ml: number) => void;
  deleteWaterLog: (id: string) => void;
  weightEntries: WeightEntry[];
  addWeightEntry: (weight_kg: number, notes?: string, date?: string) => void;
  deleteWeightEntry: (id: string) => void;
  // Computed stats for selectedDate
  selectedDateStats: {
    caloriesConsumed: number;
    caloriesGoal: number;
    caloriesLeft: number;
    proteinConsumed: number;
    proteinGoal: number;
    proteinLeft: number;
    carbsConsumed: number;
    carbsGoal: number;
    carbsLeft: number;
    fatConsumed: number;
    fatGoal: number;
    fatLeft: number;
    waterConsumed: number;
    waterGoal: number;
    waterLeft: number;
  };
  toastMessage: string | null;
  toastType: 'success' | 'error';
  showToast: (msg: string, type?: 'success' | 'error') => void;
  streakDays: number;
  logout: () => void;
  loginAsDemo: () => void;
  authLoading: boolean;
  /**
   * True only when a real Supabase session is active (or Demo Mode was started
   * from the auth page). Unlike `userProfile.is_authenticated`, this is not set
   * by the demo profile seed, so a first-time visitor is correctly treated as
   * logged out and redirected to Sign In before reaching app features.
   */
  isAuthenticated: boolean;
  /**
   * Server-verified authority flag (via the `admin_me` RPC). True only for the
   * single authorized Super Admin account. This drives the visibility of the
   * admin entry points — it is never used as the sole basis for data access,
   * which is enforced independently inside the database.
   */
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  sendSignupOtp: (name: string, email: string) => Promise<void>;
  verifySignupOtp: (email: string, token: string) => Promise<void>;
  resendSignupOtp: (email: string) => Promise<void>;
  completeSignupPassword: (password: string) => Promise<void>;
  // Password recovery (Forgot / Reset Password)
  /** True while the app is handling a Supabase password-recovery link. */
  isPasswordRecovery: boolean;
  /** User-facing message when a recovery link is invalid or expired. */
  passwordRecoveryError: string | null;
  /** Send a password-reset email via Supabase. Never reveals whether the email exists. */
  requestPasswordReset: (email: string) => Promise<void>;
  /** Set a new password for the current (recovery) session. */
  updatePassword: (password: string) => Promise<void>;
  /** Leave the recovery flow. Optionally signs out the recovery session. */
  exitPasswordRecovery: (opts?: { signOut?: boolean }) => void;
  // Scan credits (Supabase-backed daily quota for signed-in users)
  scansUsed: number;
  scanLimit: number | null;
  /** Consume one credit after a successful scan. Resolves false if the daily limit was hit. */
  recordScan: () => Promise<boolean>;
  /**
   * Force a fresh pull of the signed-in user's cloud state (profile tier, scan
   * credits, logs). Used after a payment so the UI reflects the server-side
   * Pro grant/expiry without a reload.
   */
  refreshUserData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const ONBOARDING_KEY = 'nutrilens_onboarding_completed';

// Keys owned by storageService — used only to detect "real" local data for migration.
const LOCAL_DIARY_KEY = 'nutrilens_diary_entries';
const LOCAL_WATER_KEY = 'nutrilens_water_logs';
const LOCAL_WEIGHT_KEY = 'nutrilens_weight_entries';

function readLocal<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/**
 * A profile is considered "created" once its core details exist in Supabase.
 * The `handle_new_user` trigger only inserts (id, display_name), so a freshly
 * registered user has NULL metric columns — that is the signal for "no profile
 * yet", which is what the first-time setup modal keys off (not the
 * `onboarding_completed` flag, which can be stale).
 */
function isProfileIncomplete(row: ProfileRow | null): boolean {
  if (!row) return true;
  if (row.onboarding_completed === true) return false;
  return (
    row.age == null ||
    row.height_cm == null ||
    row.current_weight_kg == null ||
    row.gender == null ||
    row.goal_type == null ||
    row.activity_level == null
  );
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRoute, setCurrentRouteState] = useState<AppRoute>(() => routeFromHash());
  // Real authentication signal, kept separate from the demo profile seed so a
  // first-time visitor (whose localStorage holds the demo profile) is not
  // mistaken for a signed-in user.
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  // Server-verified authority flag for the single Super Admin account.
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile>(() => storageService.loadProfile());
  const [onboardingCompleted, setOnboardingCompletedState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() => storageService.loadDiary());
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>(() => storageService.loadWater());
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() => storageService.loadWeight());
  const [currentAnalysis, setCurrentAnalysis] = useState<FoodAnalysisResult | null>(null);
  const [scannerImage, setScannerImageState] = useState<string | null>(null);
  const [scannerImageFile, setScannerImageFile] = useState<File | null>(null);
  const [scanPhase, setScanPhase] = useState<ScanPhase>('idle');
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanNonFood, setScanNonFood] = useState<ScanNotice | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [streakDays] = useState<number>(5);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [scansUsed, setScansUsed] = useState<number>(0);
  // Daily credit limit, resolved server-side (4 for Free, 500 for Pro). Null = demo/unlimited.
  const [scanLimit, setScanLimit] = useState<number | null>(null);
  // True when the signed-in user's Supabase profile has no core details yet.
  const [needsProfileSetup, setNeedsProfileSetup] = useState<boolean>(false);
  // Password recovery: set while the app is handling a Supabase recovery link.
  // Seeded synchronously from the URL so a valid link is detected before any
  // effect can clean the address bar.
  const [recoveryState, setRecoveryState] = useState<{ active: boolean; error: string | null }>(
    () => parseRecoveryFromUrl()
  );

  // Refs mirror remote state for use inside callbacks/timeouts.
  const remoteUserIdRef = useRef<string | null>(null);
  const isAuthenticatedRef = useRef(false);
  // Mirrors the active route so the async scan completion can tell whether the
  // user is still on the scanner before auto-navigating to the results page.
  const currentRouteRef = useRef<AppRoute>(currentRoute);
  // Guards against duplicate simultaneous analysis requests for the same image.
  const scanInFlightRef = useRef(false);
  const profileSyncTimer = useRef<number | null>(null);
  // Accumulates only the profile keys that actually changed, so a save never
  // overwrites unrelated columns (e.g. gender) with stale state.
  const pendingProfilePatch = useRef<Partial<UserProfile>>({});
  const toastTimer = useRef<number | null>(null);
  // De-dupes concurrent cloud refreshes so a focus + navigation burst results in
  // a single round-trip. Keyed by user id so an account switch always refetches.
  const inFlightHydrate = useRef<{ userId: string; promise: Promise<void> } | null>(null);

  const setRemote = (id: string | null) => {
    remoteUserIdRef.current = id;
  };

  // Single source of truth for the real auth signal (mirrored to a ref so the
  // route guard can read it synchronously inside navigation handlers).
  const markAuthenticated = (value: boolean) => {
    isAuthenticatedRef.current = value;
    setIsAuthenticated(value);
  };

  // Route guard: protected app routes require authentication. Logged-out
  // visitors are redirected to the Sign In / Sign Up page instead. Public
  // routes (Pricing, Support, Privacy, Terms, Refund, Contact, Help) and the
  // landing page are left untouched.
  const setCurrentRoute = (route: AppRoute) => {
    if (PROTECTED_ROUTES.includes(route) && !isAuthenticatedRef.current) {
      setCurrentRouteState('signin');
      return;
    }
    setCurrentRouteState(route);
  };

  // Keep the browser URL in sync with the current route so every page has its
  // own address and browser back/forward navigation works.
  useEffect(() => {
    const target = hashForRoute(currentRoute);
    if (target) {
      if (window.location.hash !== target) window.location.hash = target;
    } else if (window.location.hash) {
      // Landing keeps a clean URL (no "#/").
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [currentRoute]);

  // React to direct URL edits / back-forward navigation.
  useEffect(() => {
    const onHashChange = () => setCurrentRoute(routeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the route ref in sync for use inside async scan callbacks.
  useEffect(() => {
    currentRouteRef.current = currentRoute;
  }, [currentRoute]);

  // Once the persisted session has resolved, bounce logged-out visitors off
  // protected app routes so the URL and the rendered page stay consistent.
  useEffect(() => {
    if (!authLoading && !isAuthenticated && PROTECTED_ROUTES.includes(currentRoute)) {
      setCurrentRouteState('signin');
    }
  }, [authLoading, isAuthenticated, currentRoute]);

  // Persist to localStorage ONLY in local (Demo) mode, so cloud data never
  // pollutes the local demo dataset and vice-versa.
  useEffect(() => {
    if (!remoteUserIdRef.current) storageService.saveProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    if (!remoteUserIdRef.current) storageService.saveDiary(diaryEntries);
  }, [diaryEntries]);

  useEffect(() => {
    if (!remoteUserIdRef.current) storageService.saveWater(waterLogs);
  }, [waterLogs]);

  useEffect(() => {
    if (!remoteUserIdRef.current) storageService.saveWeight(weightEntries);
  }, [weightEntries]);

  // Debounced push of profile changes to Supabase. Only the keys in `patch`
  // are sent (merged with any still-pending keys), so unchanged columns such as
  // gender are never rewritten from stale in-memory state. Calls `onResult(true)`
  // only after the cloud write is confirmed, `false` when it fails.
  const scheduleProfileSync = (patch: Partial<UserProfile>, onResult?: (ok: boolean) => void) => {
    const uid = remoteUserIdRef.current;
    if (!uid) return;
    pendingProfilePatch.current = { ...pendingProfilePatch.current, ...patch };
    if (profileSyncTimer.current) window.clearTimeout(profileSyncTimer.current);
    profileSyncTimer.current = window.setTimeout(() => {
      const pending = pendingProfilePatch.current;
      pendingProfilePatch.current = {};
      supabaseDataService
        .upsertProfile(uid, pending)
        .then(() => onResult?.(true))
        .catch((e) => {
          console.warn('Failed to sync profile to Supabase', e);
          onResult?.(false);
        });
    }, 800);
  };

  // ── Supabase authentication + data ──────────────────────────────────────

  /**
   * Fetch every cloud record for the authenticated user and merge it into
   * application state. Supabase is the source of truth: database values
   * overwrite whatever is currently in memory. Each table is fetched
   * independently so a single failing query can never block the others, and
   * concurrent requests for the same user are de-duped into one round-trip.
   *
   * This is the single refresh primitive — used on load, on navigation, on tab
   * focus/visibility and on Realtime notifications.
   */
  const hydrateFromCloud = (userId: string): Promise<void> => {
    if (inFlightHydrate.current?.userId === userId) {
      return inFlightHydrate.current.promise;
    }

    const promise = (async () => {
      try {
        const [profileRow, diary, water, weight, credits] = await Promise.all([
          supabaseDataService.fetchProfile(userId).catch((e) => {
            console.warn('Failed to load profile from Supabase', e);
            return undefined;
          }),
          supabaseDataService.fetchDiary(userId).catch((e) => {
            console.warn('Failed to load diary from Supabase', e);
            return undefined;
          }),
          supabaseDataService.fetchWater(userId).catch((e) => {
            console.warn('Failed to load water logs from Supabase', e);
            return undefined;
          }),
          supabaseDataService.fetchWeight(userId).catch((e) => {
            console.warn('Failed to load weight entries from Supabase', e);
            return undefined;
          }),
          supabaseDataService.getScanCredits().catch(() => undefined),
        ]);

        // The account may have changed while the request was in flight.
        if (remoteUserIdRef.current !== userId) return;

        if (profileRow !== undefined) {
          setUserProfile((prev) => {
            if (!profileRow) return prev;
            const merged = profileRowToProfile(profileRow, prev);
            // Never let a background refresh undo a local edit that has not been
            // pushed to Supabase yet (the debounced sync is still pending).
            const pending = pendingProfilePatch.current;
            return Object.keys(pending).length ? { ...merged, ...pending } : merged;
          });
          // Decide whether the first-time setup modal should appear, based on the
          // raw cloud row (before demo fallbacks are merged into the profile).
          setNeedsProfileSetup(isProfileIncomplete(profileRow));
        }
        if (diary) setDiaryEntries(diary);
        if (water) setWaterLogs(water);
        if (weight) setWeightEntries(weight);
        if (credits) {
          setScanLimit(credits.limit);
          setScansUsed(credits.used);
        }
      } catch (e) {
        console.warn('Failed to refresh data from Supabase', e);
      }
    })().finally(() => {
      if (inFlightHydrate.current?.userId === userId) inFlightHydrate.current = null;
    });

    inFlightHydrate.current = { userId, promise };
    return promise;
  };

  /**
   * Initial hydration for a freshly adopted user: runs the one-time
   * local→cloud migration of legacy local data (only into an empty cloud
   * account), then loads everything from Supabase. Later refreshes call
   * `hydrateFromCloud` directly.
   */
  const loadRemoteData = async (userId: string) => {
    const migrationKey = `nutrilens_migrated_${userId}`;
    if (localStorage.getItem(migrationKey) !== 'true') {
      const localDiary = readLocal<DiaryEntry[]>(LOCAL_DIARY_KEY);
      const localWater = readLocal<WaterLog[]>(LOCAL_WATER_KEY);
      const localWeight = readLocal<WeightEntry[]>(LOCAL_WEIGHT_KEY);
      const hasLocalData = !!localDiary || !!localWater || !!localWeight;

      if (!hasLocalData) {
        localStorage.setItem(migrationKey, 'true');
      } else {
        const [cloudDiary, cloudWater, cloudWeight] = await Promise.all([
          supabaseDataService.fetchDiary(userId).catch(() => [] as DiaryEntry[]),
          supabaseDataService.fetchWater(userId).catch(() => [] as WaterLog[]),
          supabaseDataService.fetchWeight(userId).catch(() => [] as WeightEntry[]),
        ]);
        const cloudEmpty =
          cloudDiary.length === 0 && cloudWater.length === 0 && cloudWeight.length === 0;

        if (!cloudEmpty) {
          localStorage.setItem(migrationKey, 'true');
        } else {
          // Set the flag first so concurrent runs cannot double-import; clear it
          // again if the migration fails so it can be retried on the next load.
          // NOTE: the local profile is intentionally NOT migrated — it holds the
          // demo seed (gender 'female', demo name) and would overwrite the real
          // authenticated user's profile fields.
          localStorage.setItem(migrationKey, 'true');
          try {
            if (localDiary?.length) {
              for (const entry of localDiary) await supabaseDataService.upsertDiary(userId, entry);
            }
            if (localWater?.length) {
              for (const log of localWater) await supabaseDataService.upsertWater(userId, log);
            }
            if (localWeight?.length) {
              for (const entry of localWeight) await supabaseDataService.upsertWeight(userId, entry);
            }
          } catch (e) {
            localStorage.removeItem(migrationKey);
            console.warn('Local data migration to Supabase failed', e);
          }
        }
      }
    }

    await hydrateFromCloud(userId);
  };

  /**
   * Adopt the authenticated identity: point the app at this user (so all reads
   * and writes target their UUID) and drop the demo identity. Cloud data is
   * loaded by the caller so the first render already reflects the database.
   */
  const adoptUser = (user: User) => {
    setRemote(user.id);
    markAuthenticated(true);
    setUserProfile((prev) => ({
      ...prev,
      id: user.id,
      email: user.email ?? prev.email,
      display_name: (user.user_metadata?.display_name as string) || prev.display_name,
      is_authenticated: true,
      is_demo_mode: false,
    }));
  };

  /**
   * Detach the current user and fall back to the local demo dataset. Used on
   * sign-out so the previous user's records never linger in application state.
   */
  const detachUser = () => {
    setRemote(null);
    markAuthenticated(false);
    setIsAdmin(false);
    setScansUsed(0);
    setScanLimit(null);
    setNeedsProfileSetup(false);
    setUserProfile((prev) => ({ ...prev, is_authenticated: false, is_demo_mode: false }));
    setDiaryEntries(storageService.loadDiary());
    setWaterLogs(storageService.loadWater());
    setWeightEntries(storageService.loadWeight());
  };

  useEffect(() => {
    let active = true;

    authService
      .getSession()
      .then(async (session) => {
        if (!active || !session?.user) return;
        // On start-up Supabase's auth-state listener also fires INITIAL_SESSION
        // and may adopt this same user *first* (it is subscribed in the same
        // effect). When that happens the identity and data are already set — but
        // the redirect below must still run, otherwise reopening the app at "/"
        // would leave a signed-in user sitting on the landing page.
        const alreadyAdopted = session.user.id === remoteUserIdRef.current;
        if (!alreadyAdopted) {
          adoptUser(session.user);
          // Wait for the cloud hydration to finish before revealing the app, so
          // pages mount with the latest database values (never a stale snapshot).
          await loadRemoteData(session.user.id);
        }
        if (!active) return;
        setCurrentRouteState((route) =>
          route === 'landing' || route === 'signin' || route === 'signup'
            ? 'dashboard'
            : route
        );
      })
      .catch(() => {
        /* Not signed in or offline — stay on the landing page. */
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const unsubscribe = authService.onAuthStateChange((user) => {
      if (user) {
        if (user.id !== remoteUserIdRef.current) {
          adoptUser(user);
          void loadRemoteData(user.id);
        }
      } else if (remoteUserIdRef.current) {
        // Signed out: fall back to local demo data.
        detachUser();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase fires PASSWORD_RECOVERY once a valid recovery link has loaded its
  // session. This is a backup for the URL-based detection above so the reset
  // screen still opens if the initial hash read ever misses.
  useEffect(() => {
    const unsubscribe = authService.onPasswordRecovery(() => {
      setRecoveryState({ active: true, error: null });
    });
    return unsubscribe;
  }, []);

  // Resolve the server-verified authority flag whenever the signed-in account
  // changes. The database re-checks this on every admin request, so a stale or
  // tampered client flag can never grant access to admin data.
  useEffect(() => {
    if (!isAuthenticated) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    adminService
      .checkAdmin()
      .then((identity) => {
        if (active) setIsAdmin(identity.is_admin === true);
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, userProfile.id]);

  // Refresh from Supabase whenever the signed-in user navigates, so a page never
  // renders data that went stale while the user was elsewhere (e.g. a value
  // edited directly in the Supabase Dashboard).
  useEffect(() => {
    const uid = remoteUserIdRef.current;
    if (!uid) return;
    void hydrateFromCloud(uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRoute]);

  // Refresh whenever the browser tab becomes active again. This catches edits
  // made elsewhere while the tab was backgrounded, and works even when Realtime
  // is unavailable — a fresh database fetch is always the fallback.
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const uid = remoteUserIdRef.current;
      if (!uid) return;
      void hydrateFromCloud(uid);
    };
    document.addEventListener('visibilitychange', refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    return () => {
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.removeEventListener('focus', refreshIfVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live sync: mirror server-side changes for the signed-in user while the app
  // is open. Realtime enforces RLS, so only this user's rows are delivered. The
  // channel is torn down on sign-out or when the account changes.
  useEffect(() => {
    const uid = remoteUserIdRef.current;
    if (!isAuthenticated || !uid) return;
    const unsubscribe = supabaseDataService.subscribeToUserData(uid, () => {
      void hydrateFromCloud(uid);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, userProfile.id]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToastType(type);
    setToastMessage(msg);
    toastTimer.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const updateUserProfile = (updates: Partial<UserProfile>, silent = false) => {
    setUserProfile((prev) => ({ ...prev, ...updates }));

    const uid = remoteUserIdRef.current;
    if (!uid) {
      // Local / Demo mode — nothing to confirm against.
      if (!silent) showToast('Profile updated successfully');
      return;
    }

    // Signed in — only report success once Supabase confirms the write.
    scheduleProfileSync(updates, (ok) => {
      if (silent) return;
      showToast(
        ok ? 'Profile saved to your account' : 'Could not save your profile. Please try again.',
        ok ? 'success' : 'error'
      );
    });
  };

  const setOnboardingCompleted = (v: boolean) => {
    setOnboardingCompletedState(v);
    try {
      localStorage.setItem(ONBOARDING_KEY, v ? 'true' : 'false');
    } catch {
      /* ignore */
    }
    if (v) setNeedsProfileSetup(false);
    const uid = remoteUserIdRef.current;
    if (uid) {
      supabaseDataService
        .markOnboardingComplete(uid, v)
        .catch((e) => console.warn('Failed to sync onboarding flag', e));
    }
  };

  // Uploads a profile picture to Storage for the signed-in user and returns its
  // public URL. In local/demo mode the data URL is returned unchanged.
  const uploadAvatar = async (source: string | Blob): Promise<string> => {
    const uid = remoteUserIdRef.current;
    if (!uid) return typeof source === 'string' ? source : '';
    return supabaseDataService.uploadAvatar(uid, source);
  };

  // Persists the first-time profile setup to Supabase using the authenticated
  // UUID, marks onboarding complete and hides the modal. The in-memory profile
  // is only updated once Supabase confirms the write, so the caller can surface
  // a success message only after the data is actually saved.
  const completeProfileSetup = async (
    patch: Partial<UserProfile>,
    avatarSource?: string | Blob
  ): Promise<void> => {
    const uid = remoteUserIdRef.current;
    const finalPatch: Partial<UserProfile> = { ...patch };

    if (avatarSource) {
      finalPatch.avatar_url = await uploadAvatar(avatarSource);
    }

    if (!uid) {
      // Local / Demo mode — nothing to confirm against.
      setUserProfile((prev) => ({ ...prev, ...finalPatch }));
      setNeedsProfileSetup(false);
      return;
    }

    await supabaseDataService.upsertProfile(uid, finalPatch);
    await supabaseDataService.markOnboardingComplete(uid, true);

    setUserProfile((prev) => ({ ...prev, ...finalPatch }));
    setOnboardingCompletedState(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, 'true');
    } catch {
      /* ignore */
    }
    setNeedsProfileSetup(false);
  };

  const addDiaryEntry = (entryData: Omit<DiaryEntry, 'id' | 'logged_at'>): DiaryEntry => {
    const newEntry: DiaryEntry = {
      ...entryData,
      id: `diary_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      logged_at: new Date().toISOString(),
    };
    setDiaryEntries((prev) => [newEntry, ...prev]);

    const uid = remoteUserIdRef.current;
    if (!uid) {
      // Local / Demo mode — nothing to confirm against.
      showToast(`Added ${newEntry.food_name} to diary`);
      return newEntry;
    }

    // Signed in — upload the photo, persist, then confirm from Supabase.
    void (async () => {
      let image_url = newEntry.image_url;
      try {
        if (image_url) {
          const publicUrl = await supabaseDataService.uploadFoodImage(uid, image_url);
          if (publicUrl !== image_url) {
            image_url = publicUrl;
            setDiaryEntries((prev) =>
              prev.map((e) => (e.id === newEntry.id ? { ...e, image_url } : e))
            );
          }
        }
      } catch (e) {
        console.warn('Meal image upload failed; saving entry without hosted image', e);
      }
      try {
        await supabaseDataService.upsertDiary(uid, { ...newEntry, image_url });
        showToast(`Added ${newEntry.food_name} to diary`);
      } catch (e) {
        console.warn('Failed to sync diary entry to Supabase', e);
        showToast('Could not save this meal. Please check your connection and try again.', 'error');
      }
    })();
    return newEntry;
  };

  const updateDiaryEntry = (id: string, updates: Partial<DiaryEntry>) => {
    setDiaryEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast('Meal updated');
      return;
    }
    supabaseDataService
      .updateDiary(id, updates)
      .then(() => showToast('Meal updated'))
      .catch((e) => {
        console.warn('Failed to update diary entry', e);
        showToast('Could not update this meal. Please try again.', 'error');
      });
  };

  const deleteDiaryEntry = (id: string) => {
    setDiaryEntries((prev) => prev.filter((item) => item.id !== id));
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast('Meal removed from diary');
      return;
    }
    supabaseDataService
      .deleteDiary(id)
      .then(() => showToast('Meal removed from diary'))
      .catch((e) => {
        console.warn('Failed to delete diary entry', e);
        showToast('Could not remove this meal. Please try again.', 'error');
      });
  };

  const addWaterLog = (amount_ml: number) => {
    const newLog: WaterLog = {
      id: `water_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      date: selectedDate,
      amount_ml,
      logged_at: new Date().toISOString(),
    };
    setWaterLogs((prev) => [newLog, ...prev]);
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast(`Added +${amount_ml} ml water`);
      return;
    }
    supabaseDataService
      .upsertWater(uid, newLog)
      .then(() => showToast(`Added +${amount_ml} ml water`))
      .catch((e) => {
        console.warn('Failed to sync water log', e);
        showToast('Could not save your water log. Please try again.', 'error');
      });
  };

  const deleteWaterLog = (id: string) => {
    setWaterLogs((prev) => prev.filter((item) => item.id !== id));
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast('Water entry removed');
      return;
    }
    supabaseDataService
      .deleteWater(id)
      .then(() => showToast('Water entry removed'))
      .catch((e) => {
        console.warn('Failed to delete water log', e);
        showToast('Could not remove this water entry. Please try again.', 'error');
      });
  };

  const addWeightEntry = (weight_kg: number, notes?: string, date?: string) => {
    const entryDate = date || getTodayDateString();
    const newEntry: WeightEntry = {
      id: `wt_${Date.now()}`,
      date: entryDate,
      weight_kg,
      notes,
    };
    setWeightEntries((prev) =>
      [...prev.filter((e) => e.date !== entryDate), newEntry].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
    );
    setUserProfile((prev) => ({ ...prev, current_weight_kg: weight_kg }));
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast('Weight logged');
      return;
    }
    supabaseDataService
      .upsertWeight(uid, newEntry)
      .then(() => {
        showToast('Weight logged');
        scheduleProfileSync({ current_weight_kg: weight_kg });
      })
      .catch((e) => {
        console.warn('Failed to sync weight entry', e);
        showToast('Could not save your weight. Please try again.', 'error');
      });
  };

  const deleteWeightEntry = (id: string) => {
    setWeightEntries((prev) => prev.filter((item) => item.id !== id));
    const uid = remoteUserIdRef.current;
    if (!uid) {
      showToast('Weight entry removed');
      return;
    }
    supabaseDataService
      .deleteWeight(id)
      .then(() => showToast('Weight entry removed'))
      .catch((e) => {
        console.warn('Failed to delete weight entry', e);
        showToast('Could not remove this weight entry. Please try again.', 'error');
      });
  };

  const signIn = async (email: string, password: string) => {
    const { user } = await authService.signIn({ email, password });
    if (user) {
      adoptUser(user);
      await loadRemoteData(user.id);
    }
    setCurrentRouteState('dashboard');
    showToast('Signed in successfully');
  };

  const signUp = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ needsEmailConfirmation: boolean }> => {
    const result = await authService.signUp({ name, email, password });
    if (result.user && result.session) {
      adoptUser(result.user);
      await loadRemoteData(result.user.id);
      // Land on the dashboard; the first-time profile setup modal handles the
      // rest because this new profile has no core details yet.
      setCurrentRouteState('dashboard');
      showToast('Account created');
    }
    return { needsEmailConfirmation: result.needsEmailConfirmation };
  };

  const sendSignupOtp = async (name: string, email: string) => {
    await authService.sendSignupOtp({ name, email });
  };

  const verifySignupOtp = async (email: string, token: string) => {
    const session = await authService.verifySignupOtp(email, token);
    // Establish the authenticated identity now so step 3 can set the password
    // on a valid session; navigation happens only after the password is set.
    if (session?.user) {
      adoptUser(session.user);
      await loadRemoteData(session.user.id);
    }
  };

  const resendSignupOtp = async (email: string) => {
    await authService.resendSignupOtp(email);
  };

  const completeSignupPassword = async (password: string) => {
    await authService.setPassword(password);
    setCurrentRouteState('dashboard');
    showToast('Account created');
  };

  // ── Password recovery (Forgot / Reset Password) ─────────────────────────

  // Send the Supabase recovery email. The redirect target is the app root so
  // Supabase can append its own recovery hash; the hash router never sees it as
  // a route. Resolves even for unknown emails (Supabase anti-enumeration).
  const requestPasswordReset = async (email: string) => {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    await authService.resetPasswordForEmail(email.trim(), redirectTo);
  };

  // Set the new password on the active recovery session. `authService` refuses
  // to run without a valid session, so this cannot be reached unauthenticated.
  const updatePassword = async (password: string) => {
    await authService.updatePassword(password);
  };

  // Leave the recovery flow and optionally clear the recovery session so the
  // user signs in cleanly with their new password.
  const exitPasswordRecovery = (opts?: { signOut?: boolean }) => {
    setRecoveryState({ active: false, error: null });
    try {
      if (window.location.hash) {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        );
      }
    } catch {
      /* ignore */
    }
    if (opts?.signOut) {
      authService.signOut().catch(() => {
        /* Ignore network errors on sign-out. */
      });
      detachUser();
    }
    setCurrentRouteState('signin');
  };

  const logout = () => {
    authService.signOut().catch(() => {
      /* Ignore network errors on sign-out. */
    });
    detachUser();
    setCurrentRouteState('landing');
    showToast('Signed out');
  };

  const loginAsDemo = () => {
    setUserProfile((prev) => ({ ...prev, is_authenticated: true, is_demo_mode: true }));
    markAuthenticated(true);
    setCurrentRouteState('dashboard');
    showToast('Logged in (Demo Mode)');
  };

  // Draft scanner image kept in the shared store so it survives navigation.
  // Choosing a new image also resets any previous analysis state.
  const setScannerImage = (image: string | null, file: File | null = null) => {
    setScannerImageState(image);
    setScannerImageFile(image ? file : null);
    setScanPhase('idle');
    setScanError(null);
    setScanNonFood(null);
  };

  // The × button: clears the selected image AND its associated analysis state.
  const clearScannerImage = () => {
    setScannerImageState(null);
    setScannerImageFile(null);
    setScanPhase('idle');
    setScanError(null);
    setScanNonFood(null);
  };

  const dismissScanError = () => {
    setScanError(null);
    setScanPhase((p) => (p === 'error' ? 'idle' : p));
  };

  const dismissScanNonFood = () => {
    setScanNonFood(null);
    setScanPhase((p) => (p === 'completed' ? 'idle' : p));
  };

  // Cache AI analysis results for signed-in users.
  const setCurrentAnalysisAndCache = (analysis: FoodAnalysisResult | null) => {
    setCurrentAnalysis(analysis);
    const uid = remoteUserIdRef.current;
    if (analysis && uid) {
      supabaseDataService
        .cacheAnalysis(uid, analysis)
        .catch((e) => console.warn('Failed to cache analysis', e));
    }
  };

  // Daily scan credits are enforced server-side (see consume_scan_credit RPC).
  // Called only after a successful analysis; the returned counters drive the UI.
  const recordScan = async (): Promise<boolean> => {
    const uid = remoteUserIdRef.current;
    // Metered only for signed-in users; Demo Mode is not tracked.
    if (!uid) return true;
    try {
      const c = await supabaseDataService.consumeScanCredit();
      setScanLimit(c.limit);
      setScansUsed(c.used);
      return c.allowed;
    } catch (e) {
      console.warn('Failed to record scan usage', e);
      return false;
    }
  };

  // Runs the AI analysis inside the app-level store so the request is NOT tied
  // to the scanner component's mount/unmount: navigating away neither aborts
  // nor restarts it, and a pre-existing request can never be duplicated.
  const startScanAnalysis = () => {
    if (scanInFlightRef.current || scanPhase === 'analyzing') return;
    if (!scannerImage) return;

    scanInFlightRef.current = true;
    setScanPhase('analyzing');
    setScanError(null);
    setScanNonFood(null);

    void (async () => {
      try {
        const result = await foodAnalysisService.analyzeFoodImage({
          imageBase64: scannerImage,
          imageFile: scannerImageFile || undefined,
          forceDemo: userProfile.is_demo_mode,
        });

        // Non-food / uncertain images must never reach the results page, never
        // consume a credit, and never be written to the food diary.
        if (
          result.status === 'no_food_detected' ||
          result.status === 'uncertain_image' ||
          result.success === false
        ) {
          setScanNonFood({
            status: result.status ?? 'no_food_detected',
            detected_object: result.detected_object,
            warning: result.warning,
          });
          setScanPhase('completed');
          return;
        }

        const allowed = await recordScan();
        if (!allowed) {
          setScanError("You've reached your daily scan limit. Upgrade to Pro for more scans.");
          setScanPhase('error');
          return;
        }

        setCurrentAnalysisAndCache(result);

        if (currentRouteRef.current === 'scanner') {
          // The user is watching: reveal the results page right away.
          setScanPhase('idle');
          setCurrentRouteState('results');
        } else {
          // The user navigated away: keep the result; the scanner consumes it
          // and shows the results page when they come back.
          setScanPhase('completed');
        }
      } catch (err) {
        setScanError(
          (err as Error)?.message ||
            'An error occurred while contacting the AI food analysis service. Please try again.'
        );
        setScanPhase('error');
      } finally {
        scanInFlightRef.current = false;
      }
    })();
  };

  // When a scan finished while the user was elsewhere, deliver its result the
  // moment they return to the scanner (no need to press Analyze again).
  useEffect(() => {
    if (
      currentRoute === 'scanner' &&
      scanPhase === 'completed' &&
      !scanNonFood &&
      currentAnalysis
    ) {
      setScanPhase('idle');
      setCurrentRouteState('results');
    }
  }, [currentRoute, scanPhase, scanNonFood, currentAnalysis]);

  // Force a fresh pull from Supabase (profile tier, scan credits, logs). Used
  // after a payment so the UI reflects the server-side Pro grant immediately.
  const refreshUserData = async (): Promise<void> => {
    const uid = remoteUserIdRef.current;
    if (!uid) return;
    await hydrateFromCloud(uid);
  };

  // Compute selected date statistics
  const dayMeals = diaryEntries.filter((e) => e.date === selectedDate);
  const dayWater = waterLogs.filter((w) => w.date === selectedDate);

  const caloriesConsumed = dayMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
  const proteinConsumed = dayMeals.reduce((acc, m) => acc + (m.protein_g || 0), 0);
  const carbsConsumed = dayMeals.reduce((acc, m) => acc + (m.carbs_g || 0), 0);
  const fatConsumed = dayMeals.reduce((acc, m) => acc + (m.fat_g || 0), 0);
  const waterConsumed = dayWater.reduce((acc, w) => acc + (w.amount_ml || 0), 0);

  const caloriesGoal = userProfile.daily_calorie_goal;
  const proteinGoal = userProfile.daily_protein_goal_g;
  const carbsGoal = userProfile.daily_carbs_goal_g;
  const fatGoal = userProfile.daily_fat_goal_g;
  const waterGoal = userProfile.daily_water_goal_ml;

  const selectedDateStats = {
    caloriesConsumed,
    caloriesGoal,
    caloriesLeft: Math.max(0, caloriesGoal - caloriesConsumed),
    proteinConsumed,
    proteinGoal,
    proteinLeft: Math.max(0, proteinGoal - proteinConsumed),
    carbsConsumed,
    carbsGoal,
    carbsLeft: Math.max(0, carbsGoal - carbsConsumed),
    fatConsumed,
    fatGoal,
    fatLeft: Math.max(0, fatGoal - fatConsumed),
    waterConsumed,
    waterGoal,
    waterLeft: Math.max(0, waterGoal - waterConsumed),
  };

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        setCurrentRoute,
        userProfile,
        updateUserProfile,
        onboardingCompleted,
        setOnboardingCompleted,
        needsProfileSetup,
        uploadAvatar,
        completeProfileSetup,
        selectedDate,
        setSelectedDate,
        diaryEntries,
        addDiaryEntry,
        updateDiaryEntry,
        deleteDiaryEntry,
        currentAnalysis,
        setCurrentAnalysis: setCurrentAnalysisAndCache,
        scannerImage,
        scannerImageFile,
        setScannerImage,
        clearScannerImage,
        scanPhase,
        scanError,
        scanNonFood,
        startScanAnalysis,
        dismissScanError,
        dismissScanNonFood,
        waterLogs,
        addWaterLog,
        deleteWaterLog,
        weightEntries,
        addWeightEntry,
        deleteWeightEntry,
        selectedDateStats,
        toastMessage,
        toastType,
        showToast,
        streakDays,
        logout,
        loginAsDemo,
        authLoading,
        isAuthenticated,
        isAdmin,
        signIn,
        signUp,
        sendSignupOtp,
        verifySignupOtp,
        resendSignupOtp,
        completeSignupPassword,
        isPasswordRecovery: recoveryState.active,
        passwordRecoveryError: recoveryState.error,
        requestPasswordReset,
        updatePassword,
        exitPasswordRecovery,
        scansUsed,
        scanLimit,
        recordScan,
        refreshUserData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
