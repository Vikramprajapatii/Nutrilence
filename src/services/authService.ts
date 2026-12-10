import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

export interface SignUpParams {
  name: string;
  email: string;
  password: string;
}

export interface SignUpOtpParams {
  name: string;
  email: string;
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
  if (msg.includes('already been used') || msg.includes('already used')) {
    return 'That verification code was already used. Please request a new one or sign in.';
  }
  if (msg.includes('expired')) {
    return 'That verification code has expired. Please request a new one.';
  }
  if (
    (msg.includes('token') || msg.includes('otp')) &&
    (msg.includes('invalid') || msg.includes('not found'))
  ) {
    return 'That verification code is incorrect. Please check and try again.';
  }
  if (msg.includes('password should be at least') || msg.includes('password is too short')) {
    return 'Password must be at least 6 characters.';
  }
  if (msg.includes('72 characters') || msg.includes('longer than 72')) {
    return 'Password must be 72 characters or fewer.';
  }
  if (
    msg.includes('504') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('gateway')
  ) {
    return 'The email service took too long to respond, so the request timed out. Please wait a moment and try again. ' +
      'If it keeps failing, check your Supabase email/SMTP settings (Authentication → Emails) and the Supabase status page.';
  }
  if (
    msg.includes('error sending') ||
    msg.includes('sending confirmation email') ||
    msg.includes('error sending email') ||
    msg.includes('smtp')
  ) {
    return "We couldn't send the verification email. This usually means the project's email (SMTP) settings are misconfigured — please try again in a few minutes or contact support.";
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

  /**
   * Signup step 1: create the unconfirmed account with a random throwaway
   * password and send the "Confirm signup" email (6-digit OTP via {{ .Token }}).
   * The real password is set later via setPassword, so it never leaves the
   * browser before the email is verified.
   */
  async sendSignupOtp({ name, email }: SignUpOtpParams): Promise<void> {
    // A single UUID keeps this under Supabase's 72-character password limit.
    const tempPassword = `Tmp_${crypto.randomUUID()}`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password: tempPassword,
      options: { data: { display_name: name } },
    });
    if (error) throw new Error(friendlyAuthError(error.message));

    // With email confirmation ON, Supabase obfuscates an existing account by
    // returning a user whose identities array is empty (anti-enumeration).
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
  },

  /** Signup step 2: verify the emailed 6-digit OTP for type 'signup'. */
  async verifySignupOtp(email: string, token: string): Promise<Session | null> {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: token.trim(),
      type: 'signup',
    });
    if (error) throw new Error(friendlyAuthError(error.message));
    return data.session;
  },

  /** Signup step 2b: re-send the signup OTP (subject to Supabase rate limits). */
  async resendSignupOtp(email: string): Promise<void> {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) throw new Error(friendlyAuthError(error.message));
  },

  /** Signup step 3: set the real password on the verified session. */
  async setPassword(password: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(friendlyAuthError(error.message));
  },

  /**
   * Send a password recovery email using Supabase's standard reset flow.
   * The email contains a link ({{ .ConfirmationURL }}) that redirects back to
   * `redirectTo` with a recovery session in the URL. Resolves successfully even
   * when the email is not registered (anti-enumeration), so never assume
   * delivery succeeded just because no error was thrown.
   */
  async resetPasswordForEmail(email: string, redirectTo: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(friendlyAuthError(error.message));
  },

  /**
   * Update the password for the current session. Guarded so it can only run
   * when a real (recovery) session exists — an unauthenticated visitor can
   * never reach password-update functionality.
   */
  async updatePassword(password: string): Promise<void> {
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw new Error(friendlyAuthError(sessionError.message));
    if (!data.session) {
      throw new Error('Your reset link is invalid or has expired. Please request a new one.');
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(friendlyAuthError(error.message));
  },

  /**
   * Subscribe to Supabase's PASSWORD_RECOVERY event, fired when the app loads a
   * valid password-recovery link. Returns an unsubscribe function.
   */
  onPasswordRecovery(callback: () => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') callback();
    });
    return () => data.subscription.unsubscribe();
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
