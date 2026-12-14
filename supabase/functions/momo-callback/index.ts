// MTN calls this URL when a Request to Pay finishes. The body is NOT trusted:
// we only read the reference id, then ask MTN directly for the real status before marking anything paid.
// Deploy with:  supabase functions deploy momo-callback --no-verify-jwt   (MTN cannot send a Supabase JWT)
import { json } from '../_shared/cors.ts'
import { apiEnabled, verifyAndMarkPaid } from '../_shared/momo.ts'

Deno.serve(async (req) => {
  if (!apiEnabled()) return json({ error: 'disabled' }, 501)
  try {
    const url = new URL(req.url)
    if (url.searchParams.get('secret') !== Deno.env.get('MOMO_CALLBACK_SECRET')) return json({ error: 'forbidden' }, 403)
    const body = await req.json().catch(() => ({}))
    const ref = String(body.referenceId ?? body.externalReferenceId ?? url.searchParams.get('ref') ?? '')
    if (!/^[0-9a-f-]{36}$/i.test(ref)) return json({ error: 'Bad reference' }, 400)
    await verifyAndMarkPaid(ref)
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'failed' }, 500)
  }
})
