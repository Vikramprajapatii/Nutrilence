import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

export interface SignUpParams {
  name: string;
  email: string;
  password: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface AuthResult {
  user: User | null;
  session: Session | null;
  /** True when the account was created but still needs email confirmation. */
  needsEmailConfirmation: boolean;
}

/** Map raw Supabase auth errors to user-friendly messages. */
function friendlyAuthError(message: string): string {
  const msg = message.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (msg.includes('user already registered') || msg.includes('already registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (msg.includes('password should be at least') || msg.includes('password is too short')) {
    return 'Password must be at least 6 characters.';
  }
  if (msg.includes('email rate limit') || msg.includes('over_email_send_rate_limit')) {
    return 'Supabase is temporarily rate-limiting sign-ups because too many confirmation emails were sent. ' +
      'Please wait a few minutes and try again — if you already created this account, use "Sign in" instead.';
  }
  if (msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return 'Please enter a valid email address.';
  }
  return message;
}

export const authService = {
  /** Create a new account. */
  async signUp({ name, email, password }: SignUpParams): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });
    if (error) throw new Error(friendlyAuthError(error.message));

    return {
      user: data.user,
      session: data.session,
      // No session returned means email confirmation is required.
      needsEmailConfirmation: !!data.user && !data.session,
    };
  },

  /** Sign in an existing account with email + password. */
  async signIn({ email, password }: SignInParams): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendlyAuthError(error.message));

    return { user: data.user, session: data.session, needsEmailConfirmation: false };
  },

  /** Sign the current user out and clear the stored session. */
  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(friendlyAuthError(error.message));
  },

  /** Read the persisted session (used on app start). */
  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(friendlyAuthError(error.message));
    return data.session;
  },

  /** Subscribe to auth changes. Returns an unsubscribe function. */
  onAuthStateChange(callback: (user: User | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  },
};
