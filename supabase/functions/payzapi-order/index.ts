import { createClient } from 'npm:@supabase/supabase-js@2';

const PAYZAPI_BASE = 'https://payzapi.in/api/v1';
const PAYZAPI_CHECKOUT_BASE = 'https://payzapi.in/pay';
const PRO_AMOUNT = 50; // INR
const PRO_PROVIDER = 'fampay';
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

// Grants Pro for 30 days, extending from the current expiry when it is still
// active. Idempotent: the status flip is a guarded UPDATE, so a repeat call for
// an already-paid order cannot double-apply an activation.
async function fulfillOrder(admin: any, order: any, data: any): Promise<boolean> {
  const paidAt = new Date().toISOString();
  const utr = typeof data?.utr === 'string' ? data.utr : null;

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
  const payzapiKey = Deno.env.get('PAYZAPI_API_KEY');
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');

  if (!payzapiKey) return json({ ok: false, error: 'PAYZAPI_API_KEY not configured' }, 500);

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
  const action = body?.action ?? 'create';

  // ---- CHECK: poll Payzapi + reconcile our order ----
  if (action === 'check') {
    const orderId = body?.order_id;
    if (!orderId) return json({ ok: false, error: 'order_id required' }, 400);

    const { data: order } = await admin
      .from('payment_orders')
      .select('*')
      .eq('order_id', orderId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!order) return json({ ok: false, error: 'Order not found' }, 404);

    const r = await fetch(`${PAYZAPI_BASE}/check?order_id=${encodeURIComponent(orderId)}`, {
      headers: { 'x-api-key': payzapiKey },
    });
    const data = await r.json().catch(() => ({}));
    const status = data?.status ?? order.status;

    if (status === 'completed' && order.status !== 'paid') {
      // Only documented field (data.amount) is used to guard against underpay.
      const paidAmount = typeof data?.amount === 'number' ? data.amount : null;
      if (paidAmount !== null && paidAmount + 0.01 < Number(order.amount)) {
        return json({ ok: true, status: 'amount_mismatch' });
      }
      await fulfillOrder(admin, order, data);
    }
    return json({
      ok: true,
      status,
      amount: typeof data?.amount === 'number' ? data.amount : order.amount,
      utr: data?.utr ?? order.utr,
    });
  }

  // ---- CREATE: new ₹50 FamPay order ----
  const clientOrderId = `nutrilens-${user.id.slice(0, 8)}-${Date.now()}`;
  const payload = {
    amount: PRO_AMOUNT,
    payment_provider: PRO_PROVIDER,
    client_order_id: clientOrderId,
    customer_name: (user.user_metadata?.display_name as string) ?? 'NutriLens User',
    customer_email: user.email ?? undefined,
    description: 'NutriLens Pro — 1 month',
    redirect_url: appUrl ? `${appUrl}/#/subscription` : undefined,
    expiry_minutes: 30,
  };

  const r = await fetch(`${PAYZAPI_BASE}/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': payzapiKey },
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  const orderId = data?.order_id;
  if (!r.ok || !orderId) {
    return json({ ok: false, error: data?.error || `Payzapi error ${r.status}` }, 502);
  }

  await admin.from('payment_orders').insert({
    order_id: orderId,
    user_id: user.id,
    amount: PRO_AMOUNT,
    status: 'pending',
    client_order_id: clientOrderId,
  });

  // Documented hosted checkout page is /pay/{order_id}; prefer the API's value.
  return json({
    ok: true,
    order_id: orderId,
    payment_url: data?.payment_url ?? `${PAYZAPI_CHECKOUT_BASE}/${orderId}`,
    upi_link: data?.upi_link ?? null,
    qr_data: data?.qr_data ?? null,
    expires_at: data?.expires_at ?? null,
  });
});
