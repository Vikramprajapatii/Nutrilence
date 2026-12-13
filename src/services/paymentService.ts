import { supabase } from './supabaseClient';

export interface CreateOrderResult {
  ok: boolean;
  order_id?: string;
  checkout_url?: string;
  qr_url?: string;
  upi_intent?: string;
  expires_at?: string;
  error?: string;
}

export interface CheckOrderResult {
  ok: boolean;
  status?: 'pending' | 'success' | 'expired' | string;
  amount?: number;
  utr?: string | null;
  error?: string;
}

/**
 * Talks to the `famgateway-order` Supabase Edge Function. The FamGateway API
 * key never touches the browser — it lives only in the function's environment,
 * and the caller is authenticated with the current Supabase session token.
 */
async function callFunction(payload: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke('famgateway-order', {
    method: 'POST',
    body: payload,
  });
  if (error) throw error;
  return data;
}

export const paymentService = {
  async createProOrder(): Promise<CreateOrderResult> {
    try {
      return (await callFunction({ action: 'create' })) as CreateOrderResult;
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Could not reach the payment service.' };
    }
  },

  async checkOrder(orderId: string): Promise<CheckOrderResult> {
    try {
      return (await callFunction({ action: 'check', order_id: orderId })) as CheckOrderResult;
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Could not check the order status.' };
    }
  },
};
