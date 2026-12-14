import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import SafeImg from '../common/SafeImg'
import QuantitySelector from '../products/QuantitySelector'
import { productImg } from '../../lib/images'
import { formatRWF } from '../../lib/format'
import { unitShort } from '../../lib/constants'
import { useCart } from '../../context/CartContext'

export default function CartItemRow({ item }) {
  const cart = useCart()
  const hasDiscount = item.unitPrice < item.price
  return (
    <li className={`flex gap-3 p-3 sm:gap-4 sm:p-4 ${item.unavailable ? 'opacity-60' : ''}`}>
      <Link to={`/product/${item.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface sm:h-24 sm:w-24">
        <SafeImg src={productImg(item.image)} alt={item.name} className="h-full w-full object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-2">
          <Link to={`/product/${item.slug}`} className="line-clamp-2 text-sm font-bold hover:text-brand">{item.name}</Link>
          <button onClick={() => cart.remove(item.product_id)} aria-label={`Remove ${item.name}`} className="h-fit rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={18} /></button>
        </div>
        <p className="text-xs text-gray-500">
          {formatRWF(item.unitPrice)} / {unitShort(item.unit)}
          {hasDiscount && <span className="ml-2 text-gray-400 line-through">{formatRWF(item.price)}</span>}
        </p>
        {item.unavailable ? <p className="mt-1 text-xs font-bold text-red-600">No longer available. Please remove it.</p> : (
          <div className="mt-auto flex items-end justify-between pt-2">
            <QuantitySelector size="sm" value={item.quantity} max={item.stock} onChange={(q) => cart.setQty(item.product_id, q)} />
            <p className="text-sm font-extrabold text-brand-dark">{formatRWF(item.unitPrice * item.quantity)}</p>
          </div>
        )}
        {!item.unavailable && item.quantity >= item.stock && <p className="mt-1 text-xs text-amber-600">Maximum available stock ({item.stock}) reached</p>}
      </div>
    </li>
  )
}
