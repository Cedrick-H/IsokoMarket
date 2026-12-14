import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { MapPin, Tag } from 'lucide-react'
import { Input, Select, Textarea } from '../components/common/Fields'
import Button from '../components/common/Button'
import { FormError, PageLoader } from '../components/common/Feedback'
import { OrderItemsList, SummaryRows } from '../components/checkout/OrderSummary'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createOrder, fetchDeliveryZones, validateCoupon } from '../services/orders'
import { listAddresses } from '../services/account'
import { rememberGuestOrder } from '../lib/guestOrders'
import { formatRWF } from '../lib/format'
import { cleanPhone, isEmail, isValidRwPhone } from '../utils/phone'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'

const KEY_STORE = 'isoko_checkout_key'
function idemKey() {
  let k = sessionStorage.getItem(KEY_STORE)
  if (!k) { k = crypto.randomUUID(); sessionStorage.setItem(KEY_STORE, k) }
  return k
}

export default function Checkout() {
  useSeo({ title: 'Checkout' })
  const cart = useCart()
  const { user, profile } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const zones = useAsync(fetchDeliveryZones, [])
  const addresses = useAsync(() => (user ? listAddresses() : Promise.resolve([])), [user?.id])
  const [f, setF] = useState({ full_name: '', phone: '', email: '', zone_id: '', sector: '', cell: '', village: '', address_details: '', delivery_instructions: '' })
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  useEffect(() => {
    if (profile || user) setF((s) => ({ ...s, full_name: s.full_name || profile?.full_name || '', phone: s.phone || profile?.phone || '', email: s.email || user?.email || '' }))
  }, [profile, user])
  useEffect(() => { if (zones.data?.length === 1) setF((s) => ({ ...s, zone_id: s.zone_id || zones.data[0].id })) }, [zones.data])

  const zone = zones.data?.find((z) => z.id === f.zone_id)
  const items = cart.items.filter((i) => !i.unavailable)
  const discount = applied?.discount || 0
  const total = cart.subtotal - discount + (zone?.fee_rwf || 0)

  const useAddress = (id) => {
    const a = addresses.data?.find((x) => x.id === id)
    if (!a) return
    const z = zones.data?.find((x) => x.district.toLowerCase() === a.district.toLowerCase() && !x.sector) || zones.data?.find((x) => x.district.toLowerCase() === a.district.toLowerCase())
    setF((s) => ({ ...s, full_name: a.full_name || s.full_name, phone: a.phone || s.phone, zone_id: z?.id || s.zone_id, sector: a.sector || '', cell: a.cell || '', village: a.village || '', address_details: a.details || '' }))
  }

  const applyCoupon = async () => {
    if (!coupon.trim()) return
    setCouponBusy(true)
    try {
      const r = await validateCoupon(coupon, cart.subtotal)
      if (r.valid) { setApplied({ code: r.code, discount: r.discount }); toast.success(`Coupon ${r.code} applied`) }
      else { setApplied(null); toast.error(r.message) }
    } catch (e) { toast.error(e.message) } finally { setCouponBusy(false) }
  }

  const validate = () => {
    const e = {}
    if (f.full_name.trim().length < 2) e.full_name = 'Enter your full name'
    if (!isValidRwPhone(f.phone)) e.phone = 'Enter a valid phone number, e.g. 0788 123 456'
    if (f.email && !isEmail(f.email)) e.email = 'Enter a valid email address'
    if (!f.zone_id) e.zone_id = 'Select your delivery area'
    if (!f.sector.trim()) e.sector = 'Enter your sector'
    if (f.address_details.trim().length < 3) e.address_details = 'Enter your delivery address details'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault(); setFormError('')
    if (!validate()) { setFormError('Please fix the highlighted fields.'); return }
    setBusy(true)
    try {
      const r = await createOrder({
        items, zoneId: f.zone_id, couponCode: applied?.code || null, idempotencyKey: idemKey(),
        customer: { full_name: f.full_name, phone: cleanPhone(f.phone), email: f.email, sector: f.sector, cell: f.cell, village: f.village,
          address_details: f.address_details, delivery_instructions: f.delivery_instructions },
      })
      sessionStorage.removeItem(KEY_STORE)
      if (!user) rememberGuestOrder(r.order_number, r.guest_token)
      cart.clear()
      toast.success(`Order ${r.order_number} created`)
      nav(`/payment/${r.order_number}${user ? '' : `?t=${r.guest_token}`}`, { replace: true })
    } catch (e) {
      setFormError(e.message)
      cart.refresh()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally { setBusy(false) }
  }

  const summaryItems = useMemo(() => items.map((i) => ({ ...i, image: i.image })), [items])
  if (!cart.items.length) return <Navigate to="/cart" replace />
  if (zones.loading) return <PageLoader />

  return (
    <div className="container-x py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Checkout</h1>
      {!user && <p className="mt-2 text-sm text-gray-600">Checking out as a guest. <Link to="/login" state={{ from: '/checkout' }} className="font-bold text-brand">Log in</Link> to save your orders and addresses.</p>}
      <form onSubmit={submit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <FormError>{formError}</FormError>
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-bold">Contact details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name *" value={f.full_name} onChange={set('full_name')} error={errors.full_name} autoComplete="name" />
              <Input label="Phone number *" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} error={errors.phone} placeholder="07XX XXX XXX" autoComplete="tel" />
              <Input label="Email (optional)" type="email" value={f.email} onChange={set('email')} error={errors.email} className="sm:col-span-2" autoComplete="email" />
            </div>
          </section>

          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><MapPin size={20} className="text-brand" /> Delivery address</h2>
            {addresses.data?.length > 0 && (
              <Select label="Use a saved address" onChange={(e) => useAddress(e.target.value)} defaultValue="">
                <option value="">Choose…</option>{addresses.data.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.district}{a.sector ? `, ${a.sector}` : ''}</option>)}
              </Select>
            )}
            {!zones.data?.length ? <FormError>Delivery is not available yet. Please contact us to place your order.</FormError> : (
              <Select label="Delivery area (district) *" value={f.zone_id} onChange={set('zone_id')} error={errors.zone_id}>
                <option value="">Select your area…</option>
                {zones.data.map((z) => <option key={z.id} value={z.id}>{z.name} — {formatRWF(z.fee_rwf)}{z.estimated_time ? ` · ${z.estimated_time}` : ''}</option>)}
              </Select>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Sector *" value={f.sector} onChange={set('sector')} error={errors.sector} />
              <Input label="Cell" value={f.cell} onChange={set('cell')} />
              <Input label="Village" value={f.village} onChange={set('village')} />
            </div>
            <Textarea label="Detailed address *" value={f.address_details} onChange={set('address_details')} error={errors.address_details} placeholder="Street, house number, landmarks…" />
            <Textarea label="Delivery instructions" value={f.delivery_instructions} onChange={set('delivery_instructions')} rows={2} placeholder="e.g. call when you arrive" />
          </section>
        </div>

        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">Order summary</h2>
          <div className="max-h-64 overflow-y-auto pr-1"><OrderItemsList items={summaryItems} /></div>
          <div>
            <label className="label flex items-center gap-1"><Tag size={14} /> Coupon code</label>
            <div className="flex gap-2"><input className="input uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Enter code" />
              <Button type="button" variant="outline" loading={couponBusy} onClick={applyCoupon}>Apply</Button></div>
            {applied && <p className="mt-1 text-xs font-semibold text-brand">{applied.code} applied: -{formatRWF(applied.discount)}</p>}
          </div>
          <SummaryRows subtotal={cart.subtotal} savings={cart.savings} discount={discount} delivery={zone ? zone.fee_rwf : null} deliveryLabel="Select your area" total={total} />
          {zone?.estimated_time && <p className="text-xs text-gray-600">Estimated delivery: {zone.estimated_time}</p>}
          <Button size="lg" className="w-full" loading={busy} disabled={!zones.data?.length}>Place order & pay</Button>
          <p className="text-xs text-gray-500">You will pay with MTN MoMoPay on the next step. The final total is confirmed by our system when your order is placed.</p>
        </aside>
      </form>
    </div>
  )
}
