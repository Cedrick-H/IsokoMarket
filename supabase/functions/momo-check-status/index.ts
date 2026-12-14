// POST { reference_id } — re-checks a Request to Pay with MTN and marks the order paid only if MTN says SUCCESSFUL and amounts match.
import { corsHeaders, json } from '../_shared/cors.ts'
import { apiEnabled, verifyAndMarkPaid } from '../_shared/momo.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (!apiEnabled()) return json({ error: 'MoMo API payments are not enabled.' }, 501)
  try {
    const { reference_id } = await req.json()
    if (!/^[0-9a-f-]{36}$/i.test(String(reference_id))) return json({ error: 'Bad reference' }, 400)
    return json({ status: await verifyAndMarkPaid(reference_id) })
  } catch (e) {
    console.error(e)
    return json({ error: 'Status check failed' }, 502)
  }
})
