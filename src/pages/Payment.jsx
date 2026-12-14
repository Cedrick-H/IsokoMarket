import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Copy, Hourglass, ShieldAlert, XCircle } from 'lucide-react'
import useOrder from '../hooks/useOrder'
import useSeo from '../hooks/useSeo'
import { PageLoader, ErrorBox, EmptyState, FormError } from '../components/common/Feedback'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import { ConfirmDialog } from '../components/common/Modal'
import { MomoBadge } from '../components/layout/Footer'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { cancelMyOrder, submitPayment } from '../services/orders'
import { uploadPaymentScreenshot } from '../lib/images'
import { formatRWF } from '../lib/format'
import { isValidRwPhone, cleanPhone } from '../utils/phone'

function CopyBtn({ text, label }) {
  const toast = useToast()
  return <button type="button" onClick={() => navigator.clipboard?.writeText(String(text)).then(() => toast.success(`${label} copied`))}
    className="rounded-lg bg-black/10 p-2 hover:bg-black/20" aria-label={`Copy ${label}`}><Copy size={16} /></button>
}

export default function Payment() {
  useSeo({ title: 'Pay with MTN MoMo' })
  const { orderNumber } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { merchantCode, merchantName, paymentSteps, phone: supportPhone } = useSettings()
  const { data, loading, error, reload, token } = useOrder(orderNumber)
  const [phone, setPhone] = useState('')
  const [ref, setRef] = useState('')
  const [amount, setAmount] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [cancelOpen, setCancelOpen] = useState(false)

  const order = data?.order
  useEffect(() => { if (order) { setPhone((p) => p || order.customer_phone); setAmount((a) => a || String(order.total_rwf)) } }, [order])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <EmptyState title="Order not found" text="Check the link, or log in to the account you used to place this order." action={<Button to="/track">Track an order</Button>} />
  if (order.payment_status === 'paid') return <Navigate to={`/order-confirmation/${order.order_number}${token ? `?t=${token}` : ''}`} replace />

  const submitted = order.payment_status === 'submitted'
  const cancelled = order.order_status === 'cancelled'
  const lastRejected = data.submissions?.find((s) => s.status === 'rejected' && s.rejection_reason !== 'Order cancelled')
  const confirmUrl = `/order-confirmation/${order.order_number}${token ? `?t=${token}` : ''}`

  const pickFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('Please choose an image')
    if (f.size > 8 * 1024 * 1024) return toast.error('Screenshot must be under 8 MB')
    setFile(f); setPreview(URL.createObjectURL(f))
  }

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (!isValidRwPhone(phone)) return setErr('Enter the MTN phone number you paid from')
    if (!/^[A-Za-z0-9.\-]{6,32}$/.test(ref.trim())) return setErr('Enter the transaction ID exactly as it appears in your MoMo SMS (6-32 letters/numbers)')
    if (!(Number(amount) > 0)) return setErr('Enter the amount you paid')
    setBusy(true)
    try {
      let screenshotPath = null
      if (file) screenshotPath = await uploadPaymentScreenshot(order.id, file)
      await submitPayment({ orderNumber: order.order_number, token, phone: cleanPhone(phone), reference: ref.trim(), amount, screenshotPath })
      toast.success('Payment details submitted for verification')
      nav(confirmUrl, { replace: true })
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }

  const doCancel = async () => {
    setBusy(true)
    try { await cancelMyOrder(order.order_number, token); toast.success('Order cancelled'); setCancelOpen(false); reload() }
    catch (e2) { toast.error(e2.message); setCancelOpen(false) } finally { setBusy(false) }
  }

  if (cancelled) return <EmptyState icon={XCircle} title="This order was cancelled" text="No payment is needed. You can place a new order any time." action={<Button to="/shop">Continue shopping</Button>} />

  return (
    <div className="container-x max-w-5xl py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Complete your payment</h1>
      <p className="mt-1 text-sm text-gray-600">Order <strong>{order.order_number}</strong> is reserved for you. Pay with MTN Mobile Money, then confirm below.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="overflow-hidden rounded-3xl bg-[#FFCC00] p-6 text-black shadow-lift">
            <div className="flex items-center justify-between"><MomoBadge className="!bg-black !text-[#FFCC00]" /><span className="text-xs font-bold uppercase">Merchant payment</span></div>
            <p className="mt-5 text-xs font-bold uppercase tracking-widest">Merchant code</p>
            <div className="flex items-center gap-3"><p className="text-5xl font-black tracking-widest" aria-label={`Merchant code ${merchantCode}`}>{merchantCode}</p><CopyBtn text={merchantCode} label="Merchant code" /></div>
            <p className="mt-1 text-sm font-semibold">{merchantName}</p>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-black/10 p-4">
              <div><p className="text-xs font-bold uppercase">Amount payable</p><p className="text-2xl font-black">{formatRWF(order.total_rwf)}</p></div>
              <CopyBtn text={order.total_rwf} label="Amount" />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs font-bold uppercase">Order number</dt><dd className="font-bold">{order.order_number}</dd></div>
              <div><dt className="text-xs font-bold uppercase">Customer</dt><dd className="font-bold">{order.customer_name}</dd></div>
              <div className="col-span-2"><dt className="text-xs font-bold uppercase">Phone on order</dt><dd className="font-bold">{order.customer_phone}</dd></div>
            </dl>
          </div>

          <div className="card p-5">
            <h2 className="font-bold">How to pay</h2>
            <ol className="mt-3 space-y-3">
              {paymentSteps.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
            <div className="mt-4 flex gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 shrink-0" size={20} />
              <p><strong>Before you confirm:</strong> check that the merchant name shown on your phone is <strong>{merchantName}</strong> and that the amount is exactly <strong>{formatRWF(order.total_rwf)}</strong>.</p>
            </div>
          </div>
        </section>

        <section className="card h-fit p-5 sm:p-6">
          {submitted ? (
            <div className="text-center">
              <Hourglass className="mx-auto text-blue-600" size={40} />
              <h2 className="mt-3 text-lg font-bold">Payment submitted for verification</h2>
              <p className="mt-2 text-sm text-gray-600">We are checking your MoMo transaction. Your order will be confirmed once an administrator verifies it. You will see an update in your order status.</p>
              <Button to={confirmUrl} className="mt-5">View order status</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <h2 className="text-lg font-bold">Payment confirmation</h2>
              {lastRejected && (
                <div className="flex gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-800"><AlertTriangle className="shrink-0" size={20} />
                  <p><strong>Your previous submission was rejected.</strong> Reason: {lastRejected.rejection_reason}. Please submit the correct details.</p></div>
              )}
              <FormError>{err}</FormError>
              <Input label="Order number" value={order.order_number} readOnly />
              <Input label="Phone number you paid from *" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Input label="MoMo transaction ID / reference *" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="From your MTN confirmation SMS" autoCapitalize="characters" />
              <Input label="Amount paid (RWF) *" type="number" inputMode="numeric" min="1" value={amount} onChange={(e) => setAmount(e.target.value)}
                hint={Number(amount) && Number(amount) !== order.total_rwf ? `Order total is ${formatRWF(order.total_rwf)}. A different amount may be rejected.` : undefined} />
              <div>
                <label className="label" htmlFor="shot">Payment screenshot (optional)</label>
                <input id="shot" type="file" accept="image/*" onChange={pickFile} className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" />
                {preview && <img src={preview} alt="Screenshot preview" className="mt-3 max-h-48 rounded-xl border" />}
              </div>
              <Button size="lg" className="w-full" loading={busy}><CheckCircle2 size={18} /> Submit payment details</Button>
              <p className="text-xs text-gray-500">Submitting does not mark your order as paid. An administrator verifies each payment manually.</p>
            </form>
          )}
          {!submitted && (
            <div className="mt-5 border-t pt-4 text-xs text-gray-600">
              <p>Need help? {supportPhone ? <>Call <a className="font-bold text-brand" href={`tel:${supportPhone.replace(/\s/g, '')}`}>{supportPhone}</a> or </> : null}<Link className="font-bold text-brand" to="/contact">contact us</Link>.</p>
              <button onClick={() => setCancelOpen(true)} className="mt-2 font-semibold text-red-600 hover:underline">Cancel this order</button>
            </div>
          )}
        </section>
      </div>
      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel order?" danger confirmLabel="Yes, cancel order" loading={busy}
        message="Your items will be released. Only cancel if you have NOT paid yet." onConfirm={doCancel} />
    </div>
  )
}
