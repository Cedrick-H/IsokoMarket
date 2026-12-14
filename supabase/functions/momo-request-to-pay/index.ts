// POST { order_number, phone }  — logged-in customer starts an official MoMo "Request to Pay".
// DISABLED by default. Enable only after MTN onboarding: supabase secrets set MOMO_API_ENABLED=true ...
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/cors.ts'
import { admin, apiEnabled, requestToPay } from '../_shared/momo.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (!apiEnabled()) return json({ error: 'MoMo API payments are not enabled. Use the manual MoMoPay flow.' }, 501)
  try {
    // identify the caller from their JWT
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Not authenticated' }, 401)

    const { order_number, phone } = await req.json()
    const db = admin()
    const { data: order } = await db.from('orders').select('id,user_id,total_rwf,order_number,payment_status,order_status').eq('order_number', order_number).maybeSingle()
    if (!order || order.user_id !== user.id) return json({ error: 'Order not found' }, 404)
    if (order.order_status === 'cancelled' || order.payment_status === 'paid') return json({ error: 'Order is not payable' }, 409)
    const msisdn = String(phone ?? '').replace(/\D/g, '').replace(/^0/, '250')
    if (!/^2507\d{8}$/.test(msisdn)) return json({ error: 'Invalid MTN number' }, 400)

    const referenceId = crypto.randomUUID()
    await requestToPay({ referenceId, amount: order.total_rwf, currency: Deno.env.get('MOMO_CURRENCY') ?? 'RWF', externalId: order.order_number, msisdn, message: `Order ${order.order_number}` })
    await db.from('payments').update({ provider_reference: referenceId, method: 'momo_api', status: 'submitted' }).eq('order_id', order.id)
    return json({ reference_id: referenceId, status: 'PENDING' }, 202)
  } catch (e) {
    console.error(e)
    return json({ error: 'Could not start the payment' }, 502)
  }
})
