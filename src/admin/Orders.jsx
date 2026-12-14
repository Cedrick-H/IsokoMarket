import { useEffect, useState } from 'react'
import { Eye, Printer } from 'lucide-react'
import { PageHead, SearchBox, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Pagination from '../components/common/Pagination'
import StatusBadge from '../components/common/StatusBadge'
import { FormError, Spinner } from '../components/common/Feedback'
import OrderTimeline from '../components/checkout/OrderTimeline'
import { OrderItemsList, SummaryRows } from '../components/checkout/OrderSummary'
import { Textarea } from '../components/common/Fields'
import Receipt, { printReceipt } from '../components/admin/Receipt'
import useAsync from '../hooks/useAsync'
import useDebounce from '../hooks/useDebounce'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { adminListOrders, refundPayment, updateOrderStatus, releaseExpiredOrders } from '../services/admin'
import { getOrderDetails } from '../services/orders'
import { signedScreenshotUrl } from '../lib/images'
import { DELIVERY_STATUS, ORDER_STATUS, PAYMENT_STATUS } from '../lib/constants'
import { formatDateTime, formatRWF } from '../lib/format'

const NEXT = { confirmed: ['processing'], processing: ['ready_for_delivery'], ready_for_delivery: ['out_for_delivery'], out_for_delivery: ['delivered'] }

function OrderDetail({ number, onChanged, onClose }) {
  const { isAdmin } = useAuth()
  const s = useSettings()
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => getOrderDetails(number), [number])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [shots, setShots] = useState({})
  useEffect(() => {
    (data?.submissions || []).filter((x) => x.screenshot_path).forEach((x) => signedScreenshotUrl(x.screenshot_path).then((u) => setShots((p) => ({ ...p, [x.id]: u }))).catch(() => {}))
  }, [data])
  if (loading) return <div className="grid place-items-center p-10"><Spinner /></div>
  if (error || !data) return <FormError>{error || 'Order not found'}</FormError>
  const { order, items, history, submissions, delivery } = data
  const act = async (fn, okMsg) => {
    setErr(''); setBusy(true)
    try { await fn(); toast.success(okMsg); setNote(''); await reload(); onChanged() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const closed = ['cancelled', 'delivered'].includes(order.order_status)
  const next = order.payment_status === 'paid' ? NEXT[order.order_status] || [] : []

  return (
    <div>
      <div className="space-y-4">
        <Receipt order={order} items={items} store={s} />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-lg font-extrabold">{order.order_number}</p><p className="text-xs text-gray-500">{formatDateTime(order.created_at)}</p></div>
          <div className="flex gap-2"><StatusBadge status={order.order_status} /><StatusBadge kind="payment" status={order.payment_status} /></div>
        </div>
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div><p className="font-bold">Customer</p><p>{order.customer_name}</p><p>{order.customer_phone}</p>{order.customer_email && <p>{order.customer_email}</p>}<p className="text-xs text-gray-500">{order.user_id ? 'Registered customer' : 'Guest checkout'}</p></div>
          <div><p className="font-bold">Delivery</p><p>{order.delivery_zone_name} · {[order.district, order.sector, order.cell, order.village].filter(Boolean).join(', ')}</p><p>{order.address_details}</p>{order.delivery_instructions && <p className="italic text-gray-500">“{order.delivery_instructions}”</p>}{delivery?.driver_name && <p>Driver: {delivery.driver_name} {delivery.driver_phone}</p>}</div>
        </div>
        <OrderItemsList items={items} />
        <div className="max-w-xs sm:ml-auto"><SummaryRows subtotal={order.subtotal_rwf} discount={order.discount_rwf} delivery={order.delivery_fee_rwf} total={order.total_rwf} />{order.coupon_code && <p className="mt-1 text-xs text-gray-500">Coupon: {order.coupon_code}</p>}</div>
      </div>

      <div className="no-print mt-6 space-y-5">
        {submissions.length > 0 && (
          <div><p className="mb-2 text-sm font-bold">Payment submissions</p>
            <ul className="space-y-2">{submissions.map((x) => (
              <li key={x.id} className="rounded-xl border p-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono font-bold">{x.transaction_ref}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${x.status === 'approved' ? 'bg-brand text-white' : x.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800'}`}>{x.status}</span></div>
                <p className="text-xs text-gray-600">{x.phone} · {formatRWF(x.amount_paid_rwf)}{x.amount_paid_rwf !== order.total_rwf && <b className="text-red-600"> (order total {formatRWF(order.total_rwf)})</b>} · {formatDateTime(x.created_at)}</p>
                {x.rejection_reason && <p className="text-xs text-red-600">Reason: {x.rejection_reason}</p>}
                {shots[x.id] && <a href={shots[x.id]} target="_blank" rel="noreferrer" className="mt-2 inline-block"><img src={shots[x.id]} alt="Payment screenshot" className="max-h-32 rounded-lg border" /></a>}
              </li>))}</ul>
            {isAdmin && order.payment_status === 'submitted' && <p className="mt-2 text-xs text-gray-500">Approve or reject it in <b>Payments</b>.</p>}
          </div>
        )}
        <div><p className="mb-2 text-sm font-bold">Progress</p><OrderTimeline order={order} history={history} /></div>
        <FormError>{err}</FormError>
        {!closed && (
          <div className="space-y-3 rounded-xl bg-gray-50 p-4">
            <Textarea label="Note (optional, saved to history / used as cancellation reason)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {next.map((st) => <Button key={st} size="sm" loading={busy} onClick={() => act(() => updateOrderStatus(order.id, st, note), `Marked ${ORDER_STATUS[st].label}`)}>Mark: {ORDER_STATUS[st].label}</Button>)}
              {order.payment_status !== 'paid' && <p className="self-center text-xs text-gray-500">Payment must be verified before the order can progress.</p>}
              <Button size="sm" variant="danger" loading={busy} onClick={() => window.confirm('Cancel this order and return the stock?') && act(() => updateOrderStatus(order.id, 'cancelled', note || 'Cancelled by staff'), 'Order cancelled')}>Cancel order</Button>
            </div>
          </div>
        )}
        {isAdmin && order.payment_status === 'paid' && order.order_status === 'cancelled' && (
          <Button size="sm" variant="outline" loading={busy} onClick={() => window.confirm('Mark this payment as refunded? (Send the money back via MoMo first.)') && act(() => refundPayment(order.id, note), 'Marked as refunded')}>Mark payment as refunded</Button>
        )}
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Close</Button><Button variant="outline" onClick={printReceipt}><Printer size={16} /> Print receipt</Button></div>
      </div>
    </div>
  )
}

export default function Orders() {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const { raw } = useSettings()
  const [f, setF] = useState({ search: '', from: '', to: '', paymentStatus: '', orderStatus: '', deliveryStatus: '' })
  const search = useDebounce(f.search)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const list = useAsync(() => adminListOrders({ ...f, search, page }), [search, f.from, f.to, f.paymentStatus, f.orderStatus, f.deliveryStatus, page])
  useEffect(() => setPage(1), [search, f.from, f.to, f.paymentStatus, f.orderStatus, f.deliveryStatus])
  const r = list.data
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const release = async () => {
    const h = Number(raw?.unpaid_order_hours || 24)
    if (!window.confirm(`Cancel all unpaid orders older than ${h} hours and return their stock?`)) return
    try { const n = await releaseExpiredOrders(h); toast.success(`${n} unpaid order(s) released`); list.reload() } catch (e) { toast.error(e.message) }
  }
  return (
    <div>
      <PageHead title="Orders" subtitle="Search, review and update customer orders." actions={isAdmin && <Button variant="outline" size="sm" onClick={release}>Release unpaid orders</Button>} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SearchBox value={f.search} onChange={(v) => setF({ ...f, search: v })} placeholder="Order no. / phone / name" />
        <div><label className="text-xs font-bold text-gray-500">From</label><input type="date" className="input !py-2" value={f.from} onChange={set('from')} /></div>
        <div><label className="text-xs font-bold text-gray-500">To</label><input type="date" className="input !py-2" value={f.to} onChange={set('to')} /></div>
        <select className="input !w-auto" value={f.orderStatus} onChange={set('orderStatus')} aria-label="Order status"><option value="">All order statuses</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select className="input !w-auto" value={f.paymentStatus} onChange={set('paymentStatus')} aria-label="Payment status"><option value="">All payment statuses</option>{Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select className="input !w-auto" value={f.deliveryStatus} onChange={set('deliveryStatus')} aria-label="Delivery status"><option value="">All delivery statuses</option>{Object.entries(DELIVERY_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
      </div>
      <TableWrap loading={list.loading} empty={!r?.items.length && 'No orders match your filters.'}>
        <thead><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Total</th><th className="th">Order</th><th className="th">Payment</th><th className="th">Delivery</th><th className="th">Date</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{r?.items.map((o) => (
          <tr key={o.id}><td className="td font-bold text-brand-dark">{o.order_number}</td><td className="td">{o.customer_name}<br /><span className="text-xs text-gray-500">{o.customer_phone}</span></td><td className="td font-semibold">{formatRWF(o.total_rwf)}</td>
            <td className="td"><StatusBadge status={o.order_status} /></td><td className="td"><StatusBadge kind="payment" status={o.payment_status} /></td>
            <td className="td">{o.delivery ? <StatusBadge kind="delivery" status={o.delivery.status} /> : '-'}</td><td className="td whitespace-nowrap text-xs">{formatDateTime(o.created_at)}</td>
            <td className="td"><button aria-label="View order" onClick={() => setOpen(o.order_number)} className="rounded p-2 hover:bg-gray-100"><Eye size={16} /></button></td></tr>))}</tbody>
      </TableWrap>
      {r && <Pagination page={page} total={r.total} pageSize={r.pageSize} onChange={setPage} />}
      <Modal open={!!open} onClose={() => setOpen(null)} wide title="Order details">{open && <OrderDetail number={open} onChanged={list.reload} onClose={() => setOpen(null)} />}</Modal>
    </div>
  )
}
