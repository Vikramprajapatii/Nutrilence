import { createClient } from 'npm:@supabase/supabase-js@2';

// FamGateway webhook receiver.
// Public endpoint (verify_jwt = false): FamGateway cannot present a Supabase JWT.
// Authenticity is proven by HMAC-SHA256 over the raw request body, using the
// merchant API key as the signing secret (X-FamGateway-Signature). Per the
// official docs there is no separate webhook secret.
const PRO_DAYS = 30;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false }, 405);

  const secret = Deno.env.get('FAMGATEWAY_API_KEY');
  if (!secret) return json({ ok: false, error: 'Gateway secret not configured' }, 500);

  // Signature must be computed over the raw, unparsed body.
  const raw = await req.text();
  const signature = req.headers.get('X-FamGateway-Signature') ?? '';

  const expected = await hmacSha256Hex(secret, raw);
  if (!timingSafeEqual(signature, expected)) {
    return json({ ok: false, error: 'Invalid HMAC signature' }, 401);
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400);
  }

  // Only the documented success event is acted upon. The payload is flat.
  const isSuccess = event?.event === 'payment.success' || event?.status === 'success';
  if (!isSuccess) return json({ ok: true });

  const orderId = event?.order_id;
  if (typeof orderId !== 'string' || !orderId) return json({ ok: true });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data: order } = await admin
    .from('payment_orders')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();
  if (!order) return json({ ok: true });

  // Guard against underpayment. `payable_amount` may include an adaptive +₹0.01
  // isolation paisa, so allow a small tolerance.
  const settled = event?.payable_amount ?? event?.amount;
  const paidNum = typeof settled === 'number' ? settled : Number(settled);
  if (Number.isFinite(paidNum) && paidNum + 0.02 < Number(order.amount)) {
    return json({ ok: true, ignored: 'amount_mismatch' });
  }

  const paidAt = new Date().toISOString();
  const utr = typeof event?.utr === 'string' ? event.utr : null;

  // Idempotent: the guarded UPDATE only flips non-paid orders, so a duplicate
  // webhook delivery cannot activate or extend Pro a second time.
  const { data: updated } = await admin
    .from('payment_orders')
    .update({ status: 'paid', utr, paid_at: paidAt })
    .eq('order_id', orderId)
    .neq('status', 'paid')
    .select('id');
  if (!updated || updated.length === 0) return json({ ok: true });

  const { data: profile } = await admin
    .from('profiles')
    .select('pro_expires_at')
    .eq('id', order.user_id)
    .maybeSingle();
  const current = profile?.pro_expires_at ? new Date(profile.pro_expires_at) : null;
  const base = current && current.getTime() > Date.now() ? current : new Date(paidAt);

  await admin
    .from('profiles')
    .upsert(
      {
        id: order.user_id,
        subscription_tier: 'premium',
        pro_expires_at: addDays(base.toISOString(), PRO_DAYS),
      },
      { onConflict: 'id' }
    );

  return json({ ok: true });
});
