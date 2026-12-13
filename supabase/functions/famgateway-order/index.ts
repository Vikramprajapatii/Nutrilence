import { createClient } from 'npm:@supabase/supabase-js@2';

// FamGateway (https://famgateway.in) — non-custodial UPI gateway.
// Every gateway call happens server-side; the API key never reaches the browser.
const FAMGATEWAY_BASE = 'https://famgateway.in';
const PRO_AMOUNT = 50; // INR
const PRO_DAYS = 30;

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

function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

// Reject underpayment. FamGateway may add an adaptive +₹0.01 isolation paisa, so
// `payable_amount` can legitimately exceed the requested amount. Compare with a
// small tolerance, and never trust a frontend-supplied figure.
function amountSatisfied(expected: number, settled: unknown): boolean {
  const paid = typeof settled === 'number' ? settled : Number(settled);
  if (!Number.isFinite(paid)) return true; // gateway omitted amount → rely on verified success
  return paid + 0.02 >= expected;
}

// Marks a verified order paid and grants/extends 30 days of Pro.
// Idempotent: the status flip is a guarded UPDATE (≠'paid'), so duplicate
// callers can never apply the activation twice.
async function fulfillOrder(admin: any, order: any, utr: string | null): Promise<boolean> {
  const paidAt = new Date().toISOString();

  const { data: updated } = await admin
    .from('payment_orders')
    .update({ status: 'paid', utr, paid_at: paidAt })
    .eq('order_id', order.order_id)
    .neq('status', 'paid')
    .select('id');
  if (!updated || updated.length === 0) return false; // already fulfilled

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

  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const apiKey = Deno.env.get('FAMGATEWAY_API_KEY');
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');

  if (!apiKey) return json({ ok: false, error: 'FAMGATEWAY_API_KEY not configured' }, 500);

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
  const reqBody = await req.json().catch(() => ({}));
  const action = reqBody?.action ?? 'create';

  // ---- CHECK: authoritative server-to-server verification + reconcile ----
  if (action === 'check') {
    const orderId = reqBody?.order_id;
    if (!orderId) return json({ ok: false, error: 'order_id required' }, 400);

    const { data: order } = await admin
      .from('payment_orders')
      .select('*')
      .eq('order_id', orderId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!order) return json({ ok: false, error: 'Order not found' }, 404);

    // Server-to-server authoritative check (API key required, never exposed).
    const r = await fetch(
      `${FAMGATEWAY_BASE}/api/verify-order.php?order_id=${encodeURIComponent(orderId)}`,
      { headers: { 'X-Api-Key': apiKey } }
    );
    const gateway = await r.json().catch(() => ({}));
    const detail = gateway?.data ?? {};
    // HTTP 408 (or a body status) signals an expired session.
    const status: string = r.status === 408 ? 'expired' : gateway?.status ?? order.status;

    if (status === 'success' && order.status !== 'paid') {
      if (!amountSatisfied(Number(order.amount), detail.amount)) {
        return json({ ok: true, status: 'amount_mismatch' });
      }
      await fulfillOrder(admin, order, typeof detail.utr === 'string' ? detail.utr : null);
    } else if (status === 'expired' && order.status === 'pending') {
      await admin.from('payment_orders').update({ status: 'expired' }).eq('order_id', orderId);
    }

    const { data: fresh } = await admin
      .from('payment_orders')
      .select('status, utr')
      .eq('order_id', orderId)
      .maybeSingle();
    const mapped =
      fresh?.status === 'paid' ? 'success' : fresh?.status === 'expired' ? 'expired' : 'pending';

    return json({
      ok: true,
      status: mapped,
      amount: typeof detail.amount === 'number' ? detail.amount : order.amount,
      utr: detail.utr ?? fresh?.utr ?? order.utr ?? null,
    });
  }

  // ---- CREATE: new ₹50 Pro order ----
  const clientOrderId = `nutrilens-${user.id.slice(0, 8)}-${Date.now()}`;
  const createPayload = {
    amount: PRO_AMOUNT,
    customer_name: (user.user_metadata?.display_name as string) ?? 'NutriLens User',
    customer_email: user.email ?? undefined,
    redirect_url: appUrl ? `${appUrl}/#/pricing` : undefined,
    // Route this order's callback to our own webhook function.
    webhook_url: `${supabaseUrl}/functions/v1/famgateway-webhook`,
  };

  const r = await fetch(`${FAMGATEWAY_BASE}/api/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
    body: JSON.stringify(createPayload),
  });
  const gateway = await r.json().catch(() => ({}));
  const data = gateway?.data ?? {};
  const orderId = data?.order_id;
  if (!r.ok || gateway?.status !== 'success' || !orderId) {
    return json({ ok: false, error: gateway?.message || `FamGateway error ${r.status}` }, 502);
  }

  // Persist the pending order. Fail loudly rather than hand back an unreconcilable
  // checkout URL if the insert does not succeed.
  const { error: insertErr } = await admin.from('payment_orders').insert({
    order_id: orderId,
    user_id: user.id,
    amount: PRO_AMOUNT,
    status: 'pending',
    client_order_id: clientOrderId,
  });
  if (insertErr) return json({ ok: false, error: 'Could not record order' }, 500);

  return json({
    ok: true,
    order_id: orderId,
    checkout_url: data?.checkout_url ?? null,
    qr_url: data?.qr_url ?? null,
    upi_intent: data?.upi_intent ?? null,
    expires_at: data?.expires_at_ist ?? null,
  });
});
