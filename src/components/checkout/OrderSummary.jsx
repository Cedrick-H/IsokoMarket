import SafeImg from '../common/SafeImg'
import { productImg } from '../../lib/images'
import { formatRWF } from '../../lib/format'

export function SummaryRows({ subtotal, discount = 0, delivery, total, savings = 0, deliveryLabel }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-gray-600">Subtotal</dt><dd className="font-semibold">{formatRWF(subtotal)}</dd></div>
      {savings > 0 && <div className="flex justify-between text-brand"><dt>Product savings (already applied)</dt><dd className="font-semibold">{formatRWF(savings)}</dd></div>}
      {discount > 0 && <div className="flex justify-between text-brand"><dt>Coupon discount</dt><dd className="font-semibold">-{formatRWF(discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-gray-600">Delivery</dt><dd className="font-semibold">{delivery == null ? (deliveryLabel || 'Calculated at checkout') : formatRWF(delivery)}</dd></div>
      <div className="flex justify-between border-t pt-3 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-brand-dark">{formatRWF(total)}</dd></div>
    </dl>
  )
}

export function OrderItemsList({ items }) {
  return (
    <ul className="divide-y">
      {items.map((i) => (
        <li key={i.id || i.product_id} className="flex items-center gap-3 py-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface"><SafeImg src={productImg(i.image || i.image_path)} alt="" className="h-full w-full object-cover" /></div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm font-semibold">{i.name || i.product_name}</p>
            <p className="text-xs text-gray-500">{i.quantity} × {formatRWF(i.unitPrice ?? i.unit_price_rwf)}</p>
          </div>
          <p className="text-sm font-bold">{formatRWF((i.unitPrice ?? i.unit_price_rwf) * i.quantity)}</p>
        </li>
      ))}
    </ul>
  )
}
