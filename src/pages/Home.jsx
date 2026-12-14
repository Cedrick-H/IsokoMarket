import { Link } from 'react-router-dom'
import { ArrowRight, BadgePercent, CreditCard, Leaf, ShoppingBasket, Star, Truck } from 'lucide-react'
import heroImg from '../assets/images/hero-sugarcane-juice.jpg'
import vegImg from '../assets/images/fruits-vegetables.jpg'
import SafeImg from '../components/common/SafeImg'
import ProductSection from '../components/products/ProductSection'
import NewsletterForm from '../components/common/NewsletterForm'
import { Skeleton } from '../components/common/Feedback'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { fetchCategories, getBestSellers, getTestimonials, listProducts } from '../services/catalog'
import { categoryVisual } from '../lib/categoryArt'
import { formatDate } from '../lib/format'

const WHY = [
  { icon: Leaf, title: 'Fresh & quality products', text: 'Carefully selected produce and groceries, checked before every delivery.' },
  { icon: BadgePercent, title: 'Affordable prices', text: 'Fair everyday prices and regular offers for your family budget.' },
  { icon: ShoppingBasket, title: 'Convenient online shopping', text: 'Order anytime from your phone or computer. No queues, no stress.' },
  { icon: CreditCard, title: 'Secure payment', text: 'Pay with MTN MoMoPay. Every payment is verified by our team.' },
  { icon: Truck, title: 'Reliable delivery', text: 'Track your order from confirmation to your doorstep.' },
]

function Stars({ n }) {
  return <div className="flex gap-0.5" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} className={i <= n ? 'fill-brand-yellow text-brand-yellow' : 'text-gray-300'} />)}</div>
}

export default function Home() {
  useSeo({ title: null, description: 'Shop fresh fruits, vegetables, groceries and everyday essentials at affordable prices. Pay with MTN MoMoPay and get delivery in Rwanda.' })
  const cats = useAsync(() => fetchCategories(), [])
  const featured = useAsync(() => listProducts({ featured: true, pageSize: 8 }).then((r) => r.items), [])
  const best = useAsync(() => getBestSellers(8), [])
  const offers = useAsync(() => listProducts({ onSale: true, pageSize: 4, sort: 'newest' }).then((r) => r.items), [])
  const reviews = useAsync(() => getTestimonials(3), [])

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-brand-dark">
        <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" fetchpriority="high" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-dark via-brand-dark/85 to-transparent" />
        <div className="container-x relative grid items-center gap-8 py-16 sm:py-24 lg:grid-cols-2 lg:py-32">
          <div className="max-w-xl animate-fadeUp text-white">
            <span className="inline-block rounded-full bg-brand-lime/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-lime">Online supermarket · Rwanda</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">Freshness Delivered to Your Door.</h1>
            <p className="mt-5 text-base text-white/85 sm:text-lg">Shop fresh fruits, vegetables, groceries and everyday essentials at affordable prices.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn btn-yellow btn-lg">Shop Now <ArrowRight size={18} /></Link>
              <Link to="/categories" className="btn btn-lg border border-white/60 text-white hover:bg-white hover:text-brand-dark">Explore Categories</Link>
            </div>
          </div>
          <div className="hidden justify-self-end lg:block">
            <div className="relative w-[26rem] rotate-2 overflow-hidden rounded-3xl border-8 border-white/90 shadow-lift">
              <img src={vegImg} alt="Fresh fruits and vegetables" className="aspect-[4/3] w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-x py-10 sm:py-14">
        <div className="mb-6 flex items-end justify-between"><h2 className="section-title">Shop by category</h2><Link to="/categories" className="text-sm font-bold text-brand hover:underline">All categories</Link></div>
        {cats.loading ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square" />)}</div> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {(cats.data || []).map((c) => {
              const img = categoryVisual(c)
              return (
                <Link key={c.id} to={`/shop?category=${c.slug}`} className="group relative aspect-square overflow-hidden rounded-2xl bg-brand/10 shadow-card">
                  {img ? <SafeImg src={img} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <div className="grid h-full place-items-center text-brand/40"><Leaf size={40} /></div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <span className="absolute inset-x-3 bottom-3 text-sm font-bold leading-tight text-white">{c.name}</span>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <ProductSection title="Featured products" subtitle="Handpicked for freshness and value" to="/shop?featured=1" {...featured} products={featured.data}
        onRetry={featured.reload} emptyText="Featured products will appear here once they are added in the admin dashboard." />

      {/* SPECIAL OFFERS */}
      <section className="bg-brand/5 py-4">
        <div className="container-x">
          <div className="mt-8 overflow-hidden rounded-3xl bg-gradient-to-r from-brand to-brand-dark p-6 text-white sm:p-10">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div><p className="text-sm font-bold uppercase tracking-widest text-brand-lime">Special offers</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Fresh savings, every week</h2><p className="mt-2 max-w-md text-sm text-white/80">Discounted fruits, vegetables and groceries. Prices shown are what you pay.</p></div>
              <Link to="/offers" className="btn btn-yellow shrink-0">See all offers <ArrowRight size={16} /></Link>
            </div>
          </div>
          <ProductSection title="On offer now" {...offers} products={offers.data} onRetry={offers.reload} emptyText="No special offers right now. New deals are added regularly." />
        </div>
      </section>

      <ProductSection title="Best sellers" subtitle="What our customers buy the most" to="/shop?bestSeller=1" {...best} products={best.data} onRetry={best.reload}
        emptyText="Best sellers are calculated from real orders and will appear after your first sales." />

      {/* WHY CHOOSE US */}
      <section className="container-x py-10 sm:py-14">
        <h2 className="section-title text-center">Why choose ISOKO FRESH MARKET</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WHY.map((w) => (
            <div key={w.title} className="card p-5 text-center transition hover:-translate-y-1 hover:shadow-lift">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand"><w.icon /></div>
              <h3 className="text-sm font-extrabold">{w.title}</h3><p className="mt-2 text-xs leading-relaxed text-gray-600">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS (only genuine, approved reviews) */}
      {reviews.data?.length > 0 && (
        <section className="bg-white py-12">
          <div className="container-x">
            <h2 className="section-title text-center">What our customers say</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.data.map((r) => (
                <figure key={r.id} className="card p-6">
                  <Stars n={r.rating} />
                  <blockquote className="mt-3 text-sm leading-relaxed text-gray-700">“{r.comment}”</blockquote>
                  <figcaption className="mt-4 text-sm"><strong>{r.author_name}</strong>{r.product?.name && <span className="text-gray-500"> · {r.product.name}</span>}<span className="block text-xs text-gray-400">{formatDate(r.created_at)}</span></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NEWSLETTER */}
      <section className="container-x py-12">
        <div className="rounded-3xl bg-brand-dark px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Get fresh offers in your inbox</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/80">Subscribe for promotions and new arrivals. No spam, unsubscribe anytime.</p>
          <div className="mx-auto mt-6 max-w-md"><NewsletterForm /></div>
        </div>
      </section>
    </>
  )
}
