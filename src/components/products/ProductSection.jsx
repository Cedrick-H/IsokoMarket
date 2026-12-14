import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ProductGrid from './ProductGrid'
import { ProductGridSkeleton, ErrorBox } from '../common/Feedback'

export default function ProductSection({ title, subtitle, to, loading, error, products, onRetry, emptyText }) {
  return (
    <section className="container-x py-10 sm:py-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div><h2 className="section-title">{title}</h2>{subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}</div>
        {to && <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand hover:underline">View all <ArrowRight size={16} /></Link>}
      </div>
      {loading ? <ProductGridSkeleton count={4} /> : error ? <ErrorBox message={error} onRetry={onRetry} />
        : products?.length ? <ProductGrid products={products} />
        : <p className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-card">{emptyText || 'Nothing here yet. Check back soon.'}</p>}
    </section>
  )
}
