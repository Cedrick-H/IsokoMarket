import { useEffect, useState } from 'react'
import { PageHead, Panel } from '../components/admin/AdminUI'
import { Input, Textarea } from '../components/common/Fields'
import { FormError, PageLoader } from '../components/common/Feedback'
import Button from '../components/common/Button'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { saveSettings } from '../services/settings'

export default function Settings() {
  const s = useSettings()
  const toast = useToast()
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!s.loaded) return
    setF({
      store_name: s.storeName, tagline: s.tagline, contact_email: s.email, contact_phone: s.phone, whatsapp_number: s.whatsapp, business_address: s.address,
      opening_hours: s.hours, announcement: s.announcement, facebook: s.social.facebook || '', instagram: s.social.instagram || '', twitter: s.social.twitter || '', tiktok: s.social.tiktok || '',
      momo_merchant_code: s.merchantCode, momo_merchant_name: s.merchantName, payment_instructions: s.paymentSteps.join('\n'), delivery_info: s.deliveryInfo, unpaid_order_hours: String(s.raw.unpaid_order_hours ?? 24),
    })
  }, [s.loaded]) // eslint-disable-line
  if (!f) return <PageLoader />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr('')
    if (!f.store_name.trim()) return setErr('Store name is required')
    if (!/^\d{4,10}$/.test(f.momo_merchant_code.trim())) return setErr('MoMo merchant code should be digits only')
    const steps = f.payment_instructions.split('\n').map((x) => x.trim()).filter(Boolean)
    if (!steps.length) return setErr('Add at least one payment instruction')
    if (!(Number(f.unpaid_order_hours) >= 1)) return setErr('Unpaid-order hours must be at least 1')
    setBusy(true)
    try {
      await saveSettings({
        store_name: f.store_name.trim(), tagline: f.tagline.trim(), contact_email: f.contact_email.trim(), contact_phone: f.contact_phone.trim(), whatsapp_number: f.whatsapp_number.replace(/\D/g, ''),
        business_address: f.business_address.trim(), opening_hours: f.opening_hours.trim(), announcement: f.announcement.trim(),
        social_links: { facebook: f.facebook.trim(), instagram: f.instagram.trim(), twitter: f.twitter.trim(), tiktok: f.tiktok.trim() },
        momo_merchant_code: f.momo_merchant_code.trim(), momo_merchant_name: f.momo_merchant_name.trim(), payment_instructions: steps, delivery_info: f.delivery_info.trim(), unpaid_order_hours: Number(f.unpaid_order_hours),
      })
      await s.reload(); toast.success('Settings saved')
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <PageHead title="Store settings" actions={<Button loading={busy}>Save settings</Button>} />
      <FormError>{err}</FormError>
      <Panel title="Store">
        <div className="grid gap-4 sm:grid-cols-2"><Input label="Store name" value={f.store_name} onChange={set('store_name')} /><Input label="Tagline" value={f.tagline} onChange={set('tagline')} />
          <Input label="Announcement bar text" className="sm:col-span-2" value={f.announcement} onChange={set('announcement')} hint="Leave empty to hide the bar" /></div>
      </Panel>
      <Panel title="Contact details">
        <div className="grid gap-4 sm:grid-cols-2"><Input label="Email" type="email" value={f.contact_email} onChange={set('contact_email')} /><Input label="Phone" value={f.contact_phone} onChange={set('contact_phone')} />
          <Input label="WhatsApp number" value={f.whatsapp_number} onChange={set('whatsapp_number')} hint="Digits with country code, e.g. 250788123456" /><Input label="Opening hours" value={f.opening_hours} onChange={set('opening_hours')} />
          <Input label="Business address" className="sm:col-span-2" value={f.business_address} onChange={set('business_address')} /></div>
      </Panel>
      <Panel title="Social media">
        <div className="grid gap-4 sm:grid-cols-2">{['facebook', 'instagram', 'twitter', 'tiktok'].map((k) => <Input key={k} label={k[0].toUpperCase() + k.slice(1)} value={f[k]} onChange={set(k)} placeholder="https://" />)}</div>
      </Panel>
      <Panel title="MTN MoMoPay (manual payment)">
        <div className="grid gap-4 sm:grid-cols-2"><Input label="Merchant code" value={f.momo_merchant_code} onChange={set('momo_merchant_code')} hint="Shown to customers on the payment page. This is NOT an API credential." />
          <Input label="Registered merchant name" value={f.momo_merchant_name} onChange={set('momo_merchant_name')} hint="Customers are told to check this name on their phone" />
          <Textarea label="Payment instructions (one step per line)" className="sm:col-span-2" rows={8} value={f.payment_instructions} onChange={set('payment_instructions')} /></div>
        <p className="mt-2 text-xs text-gray-500">New orders use the merchant code set here at the time they are placed.</p>
      </Panel>
      <Panel title="Delivery & orders">
        <Textarea label="Delivery information" rows={3} value={f.delivery_info} onChange={set('delivery_info')} />
        <Input className="mt-4 max-w-xs" label="Release unpaid orders after (hours)" type="number" min="1" value={f.unpaid_order_hours} onChange={set('unpaid_order_hours')} hint="Used by the “Release unpaid orders” button in Orders" />
        <p className="mt-2 text-xs text-gray-500">Delivery areas and fees are managed in the Delivery section.</p>
      </Panel>
      <Button loading={busy}>Save settings</Button>
    </form>
  )
}
