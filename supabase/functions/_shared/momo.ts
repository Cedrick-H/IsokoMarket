// MTN MoMo Collection API helper (server-side ONLY).
// Nothing here runs until you complete MTN merchant onboarding and set the secrets listed in README.md.
// The merchant code 003080 is NOT used here: it is only for manual "merchant payment" instructions.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export const apiEnabled = () => Deno.env.get('MOMO_API_ENABLED') === 'true'

export function admin() {
  // SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase into Edge Functions. Never ship them to the browser.
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

const base = () => Deno.env.get('MOMO_BASE_URL')! // e.g. https://sandbox.momodeveloper.mtn.com (or the production URL MTN gives you)
const env = () => Deno.env.get('MOMO_TARGET_ENV') ?? 'sandbox'

export async function accessToken(): Promise<string> {
  const basic = btoa(`${Deno.env.get('MOMO_API_USER')}:${Deno.env.get('MOMO_API_KEY')}`)
  const r = await fetch(`${base()}/collection/token/`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Ocp-Apim-Subscription-Key': Deno.env.get('MOMO_SUBSCRIPTION_KEY')! },
  })
  if (!r.ok) throw new Error(`MoMo token request failed (${r.status})`)
  return (await r.json()).access_token
}

export async function requestToPay(p: { referenceId: string; amount: number; currency: string; externalId: string; msisdn: string; message: string }) {
  const token = await accessToken()
  const callback = Deno.env.get('MOMO_CALLBACK_URL')
  const r = await fetch(`${base()}/collection/v1_0/requesttopay`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`, 'X-Reference-Id': p.referenceId, 'X-Target-Environment': env(),
      'Ocp-Apim-Subscription-Key': Deno.env.get('MOMO_SUBSCRIPTION_KEY')!, 'Content-Type': 'application/json',
      ...(callback ? { 'X-Callback-Url': callback } : {}),
    },
    body: JSON.stringify({
      amount: String(p.amount), currency: p.currency, externalId: p.externalId,
      payer: { partyIdType: 'MSISDN', partyId: p.msisdn }, payerMessage: p.message, payeeNote: p.externalId,
    }),
  })
  if (r.status !== 202) throw new Error(`Request to pay failed (${r.status})`)
}

export async function transactionStatus(referenceId: string) {
  const token = await accessToken()
  const r = await fetch(`${base()}/collection/v1_0/requesttopay/${referenceId}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Target-Environment': env(), 'Ocp-Apim-Subscription-Key': Deno.env.get('MOMO_SUBSCRIPTION_KEY')! },
  })
  if (!r.ok) throw new Error(`Status check failed (${r.status})`)
  return await r.json() as { status: string; amount: string; currency: string; externalId: string; financialTransactionId?: string }
}

/** Verify with MTN (never trust a callback body), then mark paid through the service-role-only DB function. */
export async function verifyAndMarkPaid(referenceId: string) {
  const db = admin()
  const { data: pay } = await db.from('payments').select('id, order_id, amount_rwf, status').eq('provider_reference', referenceId).maybeSingle()
  if (!pay) throw new Error('Unknown reference')
  const st = await transactionStatus(referenceId)
  const currency = Deno.env.get('MOMO_CURRENCY') ?? 'RWF'
  if (st.status === 'SUCCESSFUL' && Number(st.amount) === pay.amount_rwf && st.currency === currency) {
    const { error } = await db.rpc('system_mark_paid', { p_order_id: pay.order_id, p_provider_ref: st.financialTransactionId ?? referenceId })
    if (error) throw new Error(error.message)
  }
  return st.status
}
