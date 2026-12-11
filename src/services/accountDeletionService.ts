import { supabase } from './supabaseClient';

/**
 * Manual account deletion requests.
 *
 * The user can only SUBMIT a request — nothing here (or anywhere else) deletes
 * an account. The owner is emailed and removes the account by hand after review.
 *
 * Identity (user_id / email / full_name) is NEVER sent from the browser: the
 * database trigger `enforce_deletion_request_identity` derives it from the
 * verified session. This service only sends the reason + optional feedback.
 */

/** Deletion reasons offered in the modal. Must match the DB CHECK constraint. */
export const DELETION_REASONS = [
  'I no longer need NutriLens.',
  'I am switching to another service.',
  'I am facing technical issues.',
  'Privacy concerns.',
  'Other.',
] as const;

export type DeletionReason = (typeof DELETION_REASONS)[number];

export interface DeletionRequestSummary {
  id: string;
  status: string;
  reason: string;
  requested_at: string;
  notified_at: string | null;
}

export interface SubmitDeletionRequestInput {
  reason: DeletionReason | string;
  feedback?: string;
}

export interface SubmitDeletionRequestResult {
  requestId: string;
  /** Whether the owner notification email was delivered. Never blocks the request. */
  notified: boolean;
}

export const accountDeletionService = {
  /**
   * Submits a deletion request for the current user and asks the Edge Function
   * to notify the owner. The request row is written FIRST, so a failed email
   * never loses the request.
   */
  async submitDeletionRequest(
    input: SubmitDeletionRequestInput
  ): Promise<SubmitDeletionRequestResult> {
    // Identity is intentionally omitted — the DB trigger fills it from the session.
    const { data, error } = await supabase
      .from('account_deletion_requests')
      .insert({
        reason: input.reason,
        feedback: input.feedback?.trim() ? input.feedback.trim() : null,
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('You already have a pending account deletion request.');
      }
      throw new Error(error.message || 'Could not submit your deletion request.');
    }

    const requestId = data.id as string;

    // Notify the owner server-side. A failure here must NOT lose the request
    // and must NOT be reported as "owner notified".
    let notified = false;
    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'account-deletion-request',
        { method: 'POST', body: { request_id: requestId } }
      );
      if (!fnError && fnData?.ok) notified = Boolean(fnData.notified);
    } catch {
      // Swallow: the request is already persisted.
      notified = false;
    }

    return { requestId, notified };
  },

  /** Returns the caller's own pending request, or null (scoped by RLS + user id). */
  async getPendingDeletionRequest(): Promise<DeletionRequestSummary | null> {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return null;

    const { data, error } = await supabase
      .from('account_deletion_requests')
      .select('id, status, reason, requested_at, notified_at')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return data as DeletionRequestSummary;
  },
};
