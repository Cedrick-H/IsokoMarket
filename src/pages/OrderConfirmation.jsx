import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Clock, Printer, XCircle } from 'lucide-react'
import useOrder from '../hooks/useOrder'
import useSeo from '../hooks/useSeo'
import { EmptyState, ErrorBox, PageLoader } from '../components/common/Feedback'
import Button from '../components/common/Button'
import StatusBadge from '../components/common/StatusBadge'
import { OrderItemsList, SummaryRows } from '../components/checkout/OrderSummary'
import { useSettings } from '../context/SettingsContext'
import { formatDateTime } from '../lib/format'

export default function OrderConfirmation() {
  useSeo({ title: 'Order confirmation' })
  const { orderNumber } = useParams()
  const { data, loading, error, reload, token } = useOrder(orderNumber)
  const { phone, email, storeName } = useSettings()
  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <EmptyState title="Order not found" action={<Button to="/track">Track an order</Button>} />
  const { order, items } = data
  const q = token ? `?t=${token}` : ''
  const paid = order.payment_status === 'paid'
  const submitted = order.payment_status === 'submitted'
  const cancelled = order.order_status === 'cancelled'
  const Icon = cancelled ? XCircle : paid ? CheckCircle2 : Clock
  const tone = cancelled ? 'text-red-600' : paid ? 'text-brand' : 'text-amber-500'
  const headline = cancelled ? 'Order cancelled' : paid ? 'Payment verified. Order confirmed!' : submitted ? 'Order received. Payment awaiting verification' : 'Order received. Payment pending'
  const text = cancelled ? 'This order was cancelled.' : paid ? 'Thank you! We are preparing your order.'
    : submitted ? 'We received your MoMo transaction reference. An administrator will verify it and confirm your order.'
    : 'Your order is reserved. Please complete payment with MTN MoMoPay so we can confirm it.'

  return (
    <div className="container-x max-w-3xl py-10">
      <div className="print-area">
        <div className="card p-6 text-center sm:p-8">
          <Icon className={`mx-auto ${tone}`} size={56} />
          <h1 className="mt-3 text-2xl font-extrabold">{headline}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">{text}</p>
          <p className="mt-4 text-sm text-gray-500">Order number</p>
          <p className="text-2xl font-black tracking-wide text-brand-dark">{order.order_number}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2"><StatusBadge kind="order" status={order.order_status} /><StatusBadge kind="payment" status={order.payment_status} /></div>
          <p className="mt-2 text-xs text-gray-500">Placed {formatDateTime(order.created_at)}</p>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="card p-5"><h2 className="mb-2 font-bold">Delivery details</h2>
            <p className="text-sm">{order.customer_name}<br />{order.customer_phone}</p>
            <p className="mt-2 text-sm text-gray-600">{[order.district, order.sector, order.cell, order.village].filter(Boolean).join(', ')}<br />{order.address_details}</p>
            {order.delivery_instructions && <p className="mt-2 text-xs italic text-gray-500">“{order.delivery_instructions}”</p>}
            {data.delivery?.driver_name && <p className="mt-2 text-xs">Driver: <strong>{data.delivery.driver_name}</strong> {data.delivery.driver_phone}</p>}
          </div>
          <div className="card p-5"><h2 className="mb-2 font-bold">Summary</h2>
            <SummaryRows subtotal={order.subtotal_rwf} discount={order.discount_rwf} delivery={order.delivery_fee_rwf} total={order.total_rwf} /></div>
        </div>
        <div className="card mt-5 p-5"><h2 className="mb-1 font-bold">Items</h2><OrderItemsList items={items} /></div>
        <p className="mt-4 hidden text-center text-xs text-gray-500 print:block">{storeName} · Thank you for shopping with us</p>
      </div>

      <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
        {!paid && !submitted && !cancelled && <Button to={`/payment/${order.order_number}${q}`}>Pay with MoMo</Button>}
        <Button variant="outline" to={token ? `/track/${order.order_number}${q}` : `/account/orders/${order.order_number}`}>Track order</Button>
        <Button variant="ghost" onClick={() => window.print()}><Printer size={16} /> Print</Button>
        <Button variant="ghost" to="/shop">Continue shopping</Button>
      </div>
      <p className="no-print mt-6 text-center text-xs text-gray-500">Need help? {phone && <>Call {phone}. </>}{email && <>Email <a className="font-semibold text-brand" href={`mailto:${email}`}>{email}</a>. </>}<Link to="/contact" className="font-semibold text-brand">Contact us</Link></p>
      {!!token && <p className="no-print mx-auto mt-4 max-w-md rounded-xl bg-amber-50 p-3 text-center text-xs text-amber-900">Guest order: save this page's link to track your order later. Anyone with the link can view it.</p>}
    </div>
  )
}
