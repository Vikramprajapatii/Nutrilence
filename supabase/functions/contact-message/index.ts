import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';

/**
 * NutriLens — Contact Us message delivery.
 *
 * Sends a Contact Us form submission straight to the owner's inbox over Gmail
 * SMTP. Nothing is persisted: no database table, no third-party email provider
 * (no Resend). Credentials live ONLY in Edge Function secrets and are never
 * exposed to the browser.
 *
 * Secrets (Supabase → Edge Functions → Secrets; never in the client):
 *   - SMTP_HOSTNAME  : default "smtp.gmail.com"
 *   - SMTP_PORT      : default "465" (implicit TLS)
 *   - SMTP_TLS       : default "true" when the port is 465
 *   - SMTP_USERNAME  : the Gmail address that authenticates (e.g. nutrilens.supportt@gmail.com)
 *   - SMTP_PASSWORD  : a 16-character Gmail App Password for that account
 *   - SMTP_FROM      : optional friendly From, default "NutriLens Support <SMTP_USERNAME>"
 *   - CONTACT_TO_EMAIL : optional recipient override, defaults below
 *   - ALLOWED_ORIGINS  : optional comma-separated origin allowlist (see corsHeaders)
 *
 * This function is intentionally public (the Contact page is reachable while
 * logged out), so it validates and length-caps every field instead of trusting
 * the caller.
 */

const DEFAULT_TO = 'nutrilens.supportt@gmail.com';

/** Field limits — cheap abuse protection on a public endpoint. */
const LIMITS = {
  name: 200,
  email: 320,
  subject: 300,
  message: 5000,
} as const;

/** Request headers the browser is allowed to send (matches supabase-js). */
const CORS_ALLOW_HEADERS = 'authorization, x-client-info, apikey, content-type';
const CORS_ALLOW_METHODS = 'POST, OPTIONS';

/**
 * Builds the CORS headers for a request.
 *
 * Default: every origin is allowed (`*`), which covers local development
 * (http://localhost:3000) and the production Vercel deployment without needing
 * to know its exact domain.
 *
 * To restrict access, set the ALLOWED_ORIGINS secret to a comma-separated list
 * (e.g. "http://localhost:3000,https://nutrilens.vercel.app"). Origins on that
 * list are echoed back; any other origin receives no CORS header and is blocked
 * by the browser.
 */
function corsHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
    'Access-Control-Allow-Methods': CORS_ALLOW_METHODS,
  };

  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (allowedOrigins.length === 0) {
    headers['Access-Control-Allow-Origin'] = '*';
    return headers;
  }

  const origin = req.headers.get('Origin') ?? '';
  if (origin && allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

/** JSON response that always carries the CORS headers for this request. */
function json(cors: Record<string, string>, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

/** Minimal HTML escaping so user input can't inject markup into the email. */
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

/** Basic, deliberately permissive email shape check. */
function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

Deno.serve(async (req) => {
  // Resolve CORS first and attach it to EVERY response below — preflight,
  // validation errors, SMTP failures and unexpected crashes alike. A bare 500
  // from the runtime carries no CORS headers and shows up in the browser as a
  // misleading CORS error even though the request did reach us.
  const cors = corsHeaders(req);

  // Preflight: answer immediately with the required CORS headers.
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    if (req.method !== 'POST') {
      return json(cors, { ok: false, error: 'Method not allowed' }, 405);
    }

    const hostname = Deno.env.get('SMTP_HOSTNAME') ?? 'smtp.gmail.com';
    const port = Number(Deno.env.get('SMTP_PORT') ?? '465');
    const tls = (Deno.env.get('SMTP_TLS') ?? String(port === 465)) === 'true';
    const username = Deno.env.get('SMTP_USERNAME');
    const password = Deno.env.get('SMTP_PASSWORD');
    const from = Deno.env.get('SMTP_FROM') ?? (username ? `NutriLens Support <${username}>` : '');
    const to = Deno.env.get('CONTACT_TO_EMAIL') ?? DEFAULT_TO;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return json(cors, { ok: false, error: 'Invalid request body' }, 400);
    }

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim();
    const subject = String(body.subject ?? '').trim();
    const message = String(body.message ?? '').trim();

    if (!name || !email || !message) {
      return json(cors, { ok: false, error: 'Name, email and message are required' }, 400);
    }
    if (!isEmail(email)) {
      return json(cors, { ok: false, error: 'Please provide a valid email address' }, 400);
    }
    if (
      name.length > LIMITS.name ||
      email.length > LIMITS.email ||
      subject.length > LIMITS.subject ||
      message.length > LIMITS.message
    ) {
      return json(cors, { ok: false, error: 'One or more fields are too long' }, 400);
    }

    if (!username || !password || !from) {
      // Configuration problem, NOT the user's fault. Never claim success.
      return json(
        cors,
        { ok: false, error: 'Email service is not configured. Please try again later.' },
        500
      );
    }

    const submittedAt = new Date().toISOString();
    const when = formatWhen(submittedAt);
    const emailSubject = subject ? `[Contact] ${subject}` : `[Contact] New message from ${name}`;

    const text = [
      'New message from the NutriLens Contact Us form.',
      '',
      `Name:            ${name}`,
      `Email:           ${email}`,
      `Subject:         ${subject || '—'}`,
      `Submitted at:    ${when} (IST)`,
      `Submitted at:    ${submittedAt} (UTC)`,
      '',
      'Message:',
      message,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#171717;line-height:1.55">
        <h2 style="margin:0 0 12px">New Contact Us Message</h2>
        <p style="margin:0 0 16px">A visitor submitted the Contact Us form on NutriLens.</p>
        <table style="border-collapse:collapse;width:100%;max-width:560px">
          <tr><td style="padding:6px 0;color:#737373;width:140px">Name</td><td style="padding:6px 0">${esc(name)}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Email</td><td style="padding:6px 0"><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#737373">Subject</td><td style="padding:6px 0">${esc(subject) || '—'}</td></tr>
          <tr><td style="padding:6px 0;color:#737373">Submitted at</td><td style="padding:6px 0">${esc(when)} (IST)</td></tr>
        </table>
        <h3 style="margin:20px 0 6px">Message</h3>
        <div style="white-space:pre-wrap;border-left:3px solid #e5e5e5;padding-left:12px">${esc(message)}</div>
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
        to,
        subject: emailSubject,
        content: text,
        html,
        // Replying goes straight back to the person who wrote in.
        replyTo: `${name} <${email}>`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return json(cors, { ok: false, error: `Failed to send message: ${msg}` }, 502);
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

    // Only reached when the SMTP send above resolved successfully.
    return json(cors, { ok: true });
  } catch (e) {
    // Unexpected failure: still return a CORS-bearing JSON response so the
    // browser can surface a real error instead of a CORS failure.
    const msg = e instanceof Error ? e.message : String(e);
    return json(cors, { ok: false, error: `Unexpected error: ${msg}` }, 500);
  }
});
