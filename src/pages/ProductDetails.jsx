import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Heart, Minus, Plus, ShoppingCart, Star, Truck, ShieldCheck } from 'lucide-react'
import SafeImg from '../components/common/SafeImg'
import Button from '../components/common/Button'
import QuantitySelector from '../components/products/QuantitySelector'
import ProductGrid from '../components/products/ProductGrid'
import { EmptyState, ErrorBox, PageLoader } from '../components/common/Feedback'
import { Textarea, Input } from '../components/common/Fields'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { canReview, getProductBySlug, getProductReviews, relatedProducts, submitReview } from '../services/catalog'
import { productImg } from '../lib/images'
import { formatDate, formatRWF, percentOff } from '../lib/format'
import { unitShort } from '../lib/constants'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

function ReviewForm({ product, onDone }) {
  const { user, profile } = useAuth()
  const toast = useToast()
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await submitReview({ productId: product.id, userId: user.id, authorName: profile?.full_name || 'Customer', rating, title, comment })
      toast.success('Thank you! Your review will appear after approval.'); onDone()
    } catch (err) { toast.error(/duplicate/i.test(err.message) ? 'You already reviewed this product.' : err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl bg-surface p-4">
      <p className="text-sm font-bold">Write a review</p>
      <div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => (
        <button type="button" key={i} onClick={() => setRating(i)} aria-label={`${i} stars`}><Star size={24} className={i <= rating ? 'fill-brand-yellow text-brand-yellow' : 'text-gray-300'} /></button>
      ))}</div>
      <Input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
      <Textarea placeholder="Tell others about this product" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} required />
      <Button loading={busy}>Submit review</Button>
    </form>
  )
}

export default function ProductDetails() {
  const { slug } = useParams()
  const cart = useCart()
  const wish = useWishlist()
  const toast = useToast()
  const { user } = useAuth()
  const [qty, setQty] = useState(1)
  const [active, setActive] = useState(0)
  const { data: p, loading, error, reload } = useAsync(() => getProductBySlug(slug), [slug])
  const related = useAsync(() => (p ? relatedProducts(p) : Promise.resolve([])), [p?.id])
  const reviews = useAsync(() => (p ? getProductReviews(p.id) : Promise.resolve([])), [p?.id])
  const eligible = useAsync(() => (p && user ? canReview(p.id) : Promise.resolve(false)), [p?.id, user?.id])

  const off = p ? percentOff(p.price_rwf, p.discount_price_rwf) : 0
  const price = p ? (off ? p.discount_price_rwf : p.price_rwf) : 0
  useSeo({
    title: p?.name, description: p?.description?.slice(0, 155) || (p ? `Buy ${p.name} online at ISOKO FRESH MARKET.` : undefined),
    image: p ? productImg(p.image_path) : undefined, type: 'product',
    jsonLd: p ? { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.description || undefined,
      image: productImg(p.image_path) || undefined,
      offers: { '@type': 'Offer', priceCurrency: 'RWF', price: price, availability: p.stock_quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } } : undefined,
  })

  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!p) return <EmptyState title="Product not found" text="This product may no longer be available." action={<Button to="/shop">Back to shop</Button>} />

  const gallery = [{ path: p.image_path }, ...(p.images || []).map((i) => ({ path: i.path }))].filter((i) => i.path)
  const inCart = cart.qtyOf(p.id)
  const remaining = Math.max(0, p.stock_quantity - inCart)
  const out = p.stock_quantity <= 0
  const avg = reviews.data?.length ? reviews.data.reduce((s, r) => s + r.rating, 0) / reviews.data.length : 0

  const add = () => {
    if (qty > remaining) return toast.info(remaining ? `Only ${remaining} more can be added` : 'You already have all available stock in your cart')
    cart.add(p, qty); toast.success(`${qty} × ${p.name} added to cart`); setQty(1)
  }

  return (
    <div className="container-x py-8">
      <nav className="mb-5 text-xs text-gray-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand">Home</Link> / <Link to="/shop" className="hover:text-brand">Shop</Link>
        {p.category && <> / <Link to={`/shop?category=${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link></>} / <span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="card relative aspect-square overflow-hidden"><SafeImg eager src={productImg(gallery[active]?.path)} alt={p.name} className="h-full w-full object-cover" />
            {off > 0 && <span className="absolute left-3 top-3 rounded-full bg-brand-yellow px-3 py-1 text-sm font-extrabold">-{off}%</span>}</div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {gallery.map((g, i) => (
                <button key={g.path} onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${i === active ? 'border-brand' : 'border-transparent'}`}>
                  <SafeImg src={productImg(g.path)} alt="" className="h-full w-full object-cover" /></button>
              ))}
            </div>
          )}
        </div>

        <div>
          {p.category && <Link to={`/shop?category=${p.category.slug}`} className="text-xs font-bold uppercase tracking-wide text-brand">{p.category.name}</Link>}
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{p.name}</h1>
          {avg > 0 && <p className="mt-2 flex items-center gap-1 text-sm"><Star size={16} className="fill-brand-yellow text-brand-yellow" /><strong>{avg.toFixed(1)}</strong><span className="text-gray-500">({reviews.data.length} review{reviews.data.length > 1 ? 's' : ''})</span></p>}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-brand-dark">{formatRWF(price)}</span>
            <span className="text-sm text-gray-500">per {unitShort(p.unit)}</span>
            {off > 0 && <span className="text-lg text-gray-400 line-through">{formatRWF(p.price_rwf)}</span>}
          </div>
          <p className={`mt-3 text-sm font-bold ${out ? 'text-red-600' : p.stock_quantity <= p.low_stock_threshold ? 'text-amber-600' : 'text-brand'}`}>
            {out ? 'Out of stock' : p.stock_quantity <= p.low_stock_threshold ? `Only ${p.stock_quantity} left in stock` : 'In stock'}</p>
          <p className="mt-1 text-xs text-gray-500">SKU: {p.sku}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, remaining)} />
            <Button size="lg" onClick={add} disabled={out || remaining === 0} className="flex-1 sm:flex-none"><ShoppingCart size={18} /> {out ? 'Unavailable' : 'Add to cart'}</Button>
            <button onClick={async () => toast.info((await wish.toggle(p.id)) ? 'Saved to wishlist' : 'Removed from wishlist')} aria-pressed={wish.has(p.id)}
              aria-label="Toggle wishlist" className="rounded-xl border border-gray-300 p-3 hover:border-red-300"><Heart className={wish.has(p.id) ? 'fill-red-500 text-red-500' : ''} /></button>
          </div>
          {inCart > 0 && <p className="mt-2 text-xs text-gray-600">{inCart} already in your cart. <Link to="/cart" className="font-bold text-brand">View cart</Link></p>}

          <div className="mt-6 grid gap-3 rounded-2xl bg-white p-4 text-sm shadow-card sm:grid-cols-2">
            <p className="flex items-center gap-2"><Truck size={18} className="text-brand" /> Delivery to your door</p>
            <p className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand" /> Secure MTN MoMoPay payment</p>
          </div>
          <div className="mt-6"><h2 className="text-lg font-bold">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{p.description || 'No description provided.'}</p></div>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="section-title">Customer reviews</h2>
        {reviews.data?.length ? (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.data.map((r) => (
              <li key={r.id} className="card p-5">
                <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} className={i <= r.rating ? 'fill-brand-yellow text-brand-yellow' : 'text-gray-300'} />)}</div>
                {r.title && <p className="mt-2 font-bold">{r.title}</p>}
                {r.comment && <p className="mt-1 text-sm text-gray-700">{r.comment}</p>}
                <p className="mt-3 text-xs text-gray-500">{r.author_name} · {formatDate(r.created_at)} · Verified buyer</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-gray-500">No reviews yet.</p>}
        {eligible.data && <ReviewForm product={p} onDone={eligible.reload} />}
      </section>

      {related.data?.length > 0 && <section className="mt-14"><h2 className="section-title mb-6">You may also like</h2><ProductGrid products={related.data} /></section>}
    </div>
  )
}
