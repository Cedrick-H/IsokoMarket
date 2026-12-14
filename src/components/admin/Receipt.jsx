import { createPortal } from 'react-dom'
import { formatDateTime, formatRWF } from '../../lib/format'

/** Printable receipt rendered outside the (scrollable) modal so it prints cleanly. */
export function printReceipt() {
  document.body.classList.add('printing-receipt')
  const done = () => { document.body.classList.remove('printing-receipt'); window.removeEventListener('afterprint', done) }
  window.addEventListener('afterprint', done)
  window.print()
}

export default function Receipt({ order, items, store }) {
  return createPortal(
    <div className="print-portal p-8 font-sans text-sm text-black">
      <div className="flex items-start justify-between border-b pb-4">
        <div><h1 className="text-2xl font-extrabold">{store.storeName}</h1><p>{store.address}</p><p>{store.phone} · {store.email}</p></div>
        <div className="text-right"><p className="text-lg font-bold">RECEIPT</p><p>{order.order_number}</p><p>{formatDateTime(order.created_at)}</p></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div><p className="font-bold">Customer</p><p>{order.customer_name}</p><p>{order.customer_phone}</p></div>
        <div><p className="font-bold">Deliver to</p><p>{[order.district, order.sector, order.cell, order.village].filter(Boolean).join(', ')}</p><p>{order.address_details}</p></div>
      </div>
      <table className="mt-5 w-full border-collapse">
        <thead><tr className="border-b-2 text-left"><th className="py-2">Item</th><th>Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.id} className="border-b"><td className="py-2">{i.product_name}</td><td>{i.quantity}</td><td className="text-right">{formatRWF(i.unit_price_rwf)}</td><td className="text-right">{formatRWF(i.line_total_rwf)}</td></tr>)}</tbody>
      </table>
      <div className="ml-auto mt-4 w-64 space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><span>{formatRWF(order.subtotal_rwf)}</span></p>
        {order.discount_rwf > 0 && <p className="flex justify-between"><span>Discount</span><span>-{formatRWF(order.discount_rwf)}</span></p>}
        <p className="flex justify-between"><span>Delivery</span><span>{formatRWF(order.delivery_fee_rwf)}</span></p>
        <p className="flex justify-between border-t pt-1 text-base font-extrabold"><span>Total</span><span>{formatRWF(order.total_rwf)}</span></p>
        <p className="flex justify-between"><span>Payment</span><span className="uppercase">{order.payment_status.replace('_', ' ')}</span></p>
      </div>
      <p className="mt-10 text-center text-xs">Thank you for shopping with {store.storeName}.</p>
    </div>,
    document.body,
  )
}
