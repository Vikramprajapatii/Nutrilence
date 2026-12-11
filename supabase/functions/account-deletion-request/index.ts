import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

/**
 * NutriLens — account deletion REQUEST notifier.
 *
 * This function NEVER deletes anything. Its only job is to email the owner so
 * a human can review the request and delete the account manually.
 *
 * Flow:
 *   1. The client inserts a row into public.account_deletion_requests
 *      (identity is derived server-side by a DB trigger).
 *   2. The client invokes this function; we re-read the caller's OWN pending
 *      request with the service role and email the owner.
 *   3. If the email fails we record `notification_error` and STILL return ok,
 *      so the request is never lost and the owner can see it in the table.
 *
 * Delivery is done over Gmail SMTP (same credentials as the Contact Us form).
 * Secrets (set in Supabase → Edge Functions → Secrets, never in the client):
 *   - SMTP_HOSTNAME  : default "smtp.gmail.com"
 *   - SMTP_PORT      : default "465" (implicit TLS)
 *   - SMTP_TLS       : default "true" when the port is 465
 *   - SMTP_USERNAME  : the Gmail address that authenticates (shared with Contact Us)
 *   - SMTP_PASSWORD  : a 16-character Gmail App Password (shared with Contact Us)
 *   - SMTP_FROM      : optional friendly From, default "NutriLens Support <SMTP_USERNAME>"
 *   - OWNER_NOTIFICATION_EMAIL : optional recipient override (defaults below)
 */

const OWNER_EMAIL = 'nutrilens.supportt@gmail.com';
const SUBJECT = 'New NutriLens Account Deletion Request';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** Minimal HTML escaping so user-supplied feedback can't inject markup. */
function esc(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

  // Gmail SMTP credentials — reused from the Contact Us secrets.
  const hostname = Deno.env.get('SMTP_HOSTNAME') ?? 'smtp.gmail.com';
  const port = Number(Deno.env.get('SMTP_PORT') ?? '465');
  const tls = (Deno.env.get('SMTP_TLS') ?? String(port === 465)) === 'true';
  const username = Deno.env.get('SMTP_USERNAME');
  const password = Deno.env.get('SMTP_PASSWORD');
  const from = Deno.env.get('SMTP_FROM') ?? (username ? `NutriLens Support <${username}>` : '');
  const ownerEmail = Deno.env.get('OWNER_NOTIFICATION_EMAIL') ?? OWNER_EMAIL;

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ ok: false, error: 'Missing authorization' }, 401);

    // Identify the caller from their Supabase session — never trust a client id.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) return json({ ok: false, error: 'Unauthorized' }, 401);

    const user = userData.user;
    const admin = createClient(supabaseUrl, serviceKey);

    const body = await req.json().catch(() => ({}));
    const requestId: string | undefined = body?.request_id;

    // Load the caller's OWN pending request (service role bypasses RLS but we
    // still scope the query to the authenticated user id).
    let query = admin
      .from('account_deletion_requests')
      .select('*')
      .eq('user_id', user.id);
    query = requestId ? query.eq('id', requestId) : query.eq('status', 'pending');
    const { data: row } = await query
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row) return json({ ok: false, error: 'No matching deletion request found' }, 404);

    // Idempotent: already notified → nothing to do (no duplicate email).
    if (row.notified_at) return json({ ok: true, notified: true, already_sent: true });

    if (!username || !password || !from) {
      const msg = 'SMTP_USERNAME/SMTP_PASSWORD are not configured';
      await admin
        .from('account_deletion_requests')
        .update({ notification_error: msg })
        .eq('id', row.id);
      // Request is preserved; the owner can still see it in the table.
      return json({ ok: true, notified: false, error: 'Email service is not configured' });
    }

    const when = formatWhen(row.requested_at);
    const feedbackText = row.feedback && String(row.feedback).trim() ? row.feedback : '—';

    const text = [
      'A user has requested manual account deletion.',
      '',
      `Full name:    ${row.full_name ?? '—'}`,
      `Email:        ${row.email ?? '—'}`,
      `User ID:      ${row.user_id}`,
      `Reason:       ${row.reason}`,
      `Feedback:     ${feedbackText}`,
      `Requested at: ${when} (IST)`,
      `Status:       ${row.status}`,
      `Request ID:   ${row.id}`,
      '',
      'Action required: review the account and its data, then delete manually.',
    ].join('\n');

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#171717;line-height:1.55">
        <h2 style="margin:0 0 12px">New Account Deletion Request</h2>
        <p style="margin:0 0 16px">A user has requested manual account deletion. Review the account and its associated data, then delete it manually.</p>
        <table style="border-collapse:collapse;width:100%;max-width:560px">
          <tr><td style="padding:6px 0;color:#737373;width:140px">Full name</td><td style="padding:6px 0">${esc(row.full_name) || '—'}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Email</td><td style="padding:6px 0">${esc(row.email) || '—'}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">User ID</td><td style="padding:6px 0"><code>${esc(row.user_id)}</code></td></tr>
          <tr><td style="padding:6px 0;color:#737373">Reason</td><td style="padding:6px 0">${esc(row.reason)}</td></tr>
          <tr><td style="padding:6px 0;color:#737373;vertical-align:top">Feedback</td><td style="padding:6px 0">${esc(row.feedback) || '—'}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Requested at</td><td style="padding:6px 0">${esc(when)} (IST)</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Status</td><td style="padding:6px 0">${esc(row.status)}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Request ID</td><td style="padding:6px 0"><code>${esc(row.id)}</code></td></tr>
        </table>
        <p style="margin:16px 0 0;color:#a3a3a3;font-size:12px">This is an automated notification. No data has been deleted.</p>
      </div>
    `;

    const client = new SMTPClient({
      connection: {
        hostname,
        port,
        tls,
        auth: { username, password },
      },
    });

    try {
      await client.send({
        from,
        to: ownerEmail,
        subject: SUBJECT,
        content: text,
        html,
      });
    } catch (e) {
      // Store the real reason for the owner, but never leak it to the caller.
      const msg = e instanceof Error ? e.message : String(e);
      await admin
        .from('account_deletion_requests')
        .update({ notification_error: msg })
        .eq('id', row.id);
      // IMPORTANT: the request is preserved and we do not falsely claim success.
      return json({ ok: true, notified: false, error: 'Notification email failed to send' });
    } finally {
      // denomailer's close() is synchronous/best-effort and returns void, so it
      // must NOT be chained with .catch(). Guard it so closing the SMTP worker
      // can never fail or override the response we are about to return.
      try {
        await client.close();
      } catch {
        // Ignore — the message was already handed to the SMTP server.
      }
    }

    await admin
      .from('account_deletion_requests')
      .update({ notified_at: new Date().toISOString(), notification_error: null })
      .eq('id', row.id);

    return json({ ok: true, notified: true });
  } catch (e) {
    // Unexpected failure: the request row (if any) is untouched and preserved.
    const msg = e instanceof Error ? e.message : String(e);
    console.error('account-deletion-request unexpected error:', msg);
    return json({ ok: false, error: 'Unexpected error' }, 500);
  }
});
