import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Check } from 'lucide-react'
import SafeImg from '../common/SafeImg'
import { productImg } from '../../lib/images'
import { formatRWF, percentOff } from '../../lib/format'
import { unitShort } from '../../lib/constants'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useToast } from '../../context/ToastContext'

export default function ProductCard({ product: p }) {
  const cart = useCart()
  const wish = useWishlist()
  const toast = useToast()
  const out = p.stock_quantity <= 0
  const off = percentOff(p.price_rwf, p.discount_price_rwf)
  const price = off ? p.discount_price_rwf : p.price_rwf
  const inCart = cart.qtyOf(p.id)
  const liked = wish.has(p.id)
  const low = !out && p.stock_quantity <= p.low_stock_threshold

  const add = () => {
    if (inCart >= p.stock_quantity) return toast.info(`Only ${p.stock_quantity} available`)
    cart.add(p, 1)
    toast.success(`${p.name} added to cart`)
  }

  return (
    <article className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/product/${p.slug}`} className="relative block aspect-square overflow-hidden bg-surface" aria-label={p.name}>
        <SafeImg src={productImg(p.thumb_path || p.image_path)} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-brand-yellow px-2.5 py-1 text-xs font-extrabold text-ink">-{off}%</span>}
        {out && <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-bold text-gray-700">Out of stock</span>}
      </Link>
      <button onClick={async () => toast.info((await wish.toggle(p.id)) ? 'Saved to wishlist' : 'Removed from wishlist')}
        aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={liked}
        className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow hover:scale-110">
        <Heart size={18} className={liked ? 'fill-red-500 text-red-500' : 'text-gray-600'} />
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {p.category?.name && <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">{p.category.name}</p>}
        <Link to={`/product/${p.slug}`} className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug hover:text-brand">{p.name}</Link>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-extrabold text-brand-dark">{formatRWF(price)}</span>
          {off > 0 && <span className="text-xs text-gray-400 line-through">{formatRWF(p.price_rwf)}</span>}
          <span className="text-xs text-gray-500">/ {unitShort(p.unit)}</span>
        </div>
        {low && <p className="mt-1 text-xs font-semibold text-amber-600">Only {p.stock_quantity} left</p>}
        <button onClick={add} disabled={out} className="btn btn-primary mt-3 w-full py-2.5 text-sm">
          {inCart ? <><Check size={16} /> In cart ({inCart})</> : <><ShoppingCart size={16} /> Add to cart</>}
        </button>
      </div>
    </article>
  )
}
