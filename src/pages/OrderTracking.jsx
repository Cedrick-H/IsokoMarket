import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Truck } from 'lucide-react'
import useOrder from '../hooks/useOrder'
import useSeo from '../hooks/useSeo'
import { EmptyState, ErrorBox, PageLoader } from '../components/common/Feedback'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import StatusBadge from '../components/common/StatusBadge'
import OrderTimeline from '../components/checkout/OrderTimeline'
import { OrderItemsList, SummaryRows } from '../components/checkout/OrderSummary'
import { ConfirmDialog } from '../components/common/Modal'
import { cancelMyOrder } from '../services/orders'
import { useToast } from '../context/ToastContext'
import { useSettings } from '../context/SettingsContext'
import { formatDateTime } from '../lib/format'

export function TrackForm() {
  useSeo({ title: 'Track your order' })
  const nav = useNavigate()
  const [num, setNum] = useState('')
  const [tok, setTok] = useState('')
  return (
    <div className="container-x max-w-md py-12">
      <div className="card p-6">
        <Truck className="text-brand" size={32} />
        <h1 className="mt-3 text-2xl font-extrabold">Track your order</h1>
        <p className="mt-1 text-sm text-gray-600">Enter your order number and the tracking code shown when you placed the order. Logged-in customers can find orders under <Link to="/account/orders" className="font-bold text-brand">My Orders</Link>.</p>
        <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); nav(`/track/${num.trim().toUpperCase()}${tok.trim() ? `?t=${tok.trim()}` : ''}`) }}>
          <Input label="Order number" placeholder="ISOKO-20261210-0001" value={num} onChange={(e) => setNum(e.target.value)} required />
          <Input label="Tracking code (guests)" placeholder="Code from your order link" value={tok} onChange={(e) => setTok(e.target.value)} />
          <Button className="w-full">Track order</Button>
        </form>
      </div>
    </div>
  )
}

export default function OrderTracking() {
  useSeo({ title: 'Order tracking' })
  const { orderNumber } = useParams()
  const { data, loading, error, reload, token } = useOrder(orderNumber)
  const toast = useToast()
  const { phone, whatsapp } = useSettings()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <EmptyState title="We couldn't find that order" text="Check the order number and tracking code, or log in if you ordered with an account." action={<Button to="/track">Try again</Button>} />
  const { order, items, history, delivery } = data
  const q = token ? `?t=${token}` : ''
  const canCancel = order.order_status === 'pending_payment' && ['pending_payment', 'rejected'].includes(order.payment_status)
  const cancel = async () => {
    setBusy(true)
    try { await cancelMyOrder(order.order_number, token); toast.success('Order cancelled'); setCancelOpen(false); reload() } catch (e) { toast.error(e.message); setCancelOpen(false) } finally { setBusy(false) }
  }
  return (
    <div className="container-x max-w-5xl py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-sm text-gray-500">Order</p><h1 className="text-2xl font-extrabold">{order.order_number}</h1><p className="text-xs text-gray-500">Placed {formatDateTime(order.created_at)}</p></div>
        <div className="flex flex-wrap gap-2"><StatusBadge kind="order" status={order.order_status} /><StatusBadge kind="payment" status={order.payment_status} /></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6"><h2 className="mb-4 font-bold">Order progress</h2><OrderTimeline order={order} history={history} /></section>
          <section className="card p-5"><h2 className="mb-1 font-bold">Items</h2><OrderItemsList items={items} /></section>
        </div>
        <div className="space-y-6">
          <section className="card p-5"><h2 className="mb-3 font-bold">Summary</h2>
            <SummaryRows subtotal={order.subtotal_rwf} discount={order.discount_rwf} delivery={order.delivery_fee_rwf} total={order.total_rwf} /></section>
          <section className="card p-5 text-sm"><h2 className="mb-2 font-bold">Delivery</h2>
            <p>{order.customer_name}, {order.customer_phone}</p>
            <p className="text-gray-600">{[order.district, order.sector, order.cell, order.village].filter(Boolean).join(', ')}. {order.address_details}</p>
            {delivery?.driver_name && <p className="mt-2">Driver: <strong>{delivery.driver_name}</strong>{delivery.driver_phone && <> · <a className="font-bold text-brand" href={`tel:${delivery.driver_phone}`}>{delivery.driver_phone}</a></>}</p>}
          </section>
          {['pending_payment', 'rejected'].includes(order.payment_status) && order.order_status !== 'cancelled' && <Button to={`/payment/${order.order_number}${q}`} className="w-full">Pay with MoMo</Button>}
          <section className="card p-5 text-sm"><h2 className="mb-2 font-bold">Need help?</h2>
            <p className="text-gray-600">Contact support about this order.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {phone && <a className="btn btn-outline btn-sm" href={`tel:${phone.replace(/\s/g, '')}`}>Call</a>}
              {whatsapp && <a className="btn btn-outline btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello, I need help with order ${order.order_number}`)}`}>WhatsApp</a>}
              <Link className="btn btn-ghost btn-sm" to="/contact">Message</Link>
            </div>
            {canCancel && <button onClick={() => setCancelOpen(true)} className="mt-4 text-xs font-semibold text-red-600 hover:underline">Cancel this order</button>}
          </section>
        </div>
      </div>
      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel order?" danger loading={busy} confirmLabel="Yes, cancel" message="Only cancel if you have not paid. Your items will be released." onConfirm={cancel} />
    </div>
  )
}
