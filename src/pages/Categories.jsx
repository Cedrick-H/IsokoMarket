import { Link } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { fetchCategories } from '../services/catalog'
import { categoryVisual } from '../lib/categoryArt'
import SafeImg from '../components/common/SafeImg'
import { ErrorBox, Skeleton } from '../components/common/Feedback'

export default function Categories() {
  useSeo({ title: 'Categories', description: 'Browse all grocery categories: fruits, vegetables, meat, dairy, bakery, beverages and more.' })
  const { data, loading, error, reload } = useAsync(() => fetchCategories(), [])
  return (
    <div className="container-x py-10">
      <h1 className="text-2xl font-extrabold sm:text-3xl">All categories</h1>
      <p className="mt-1 text-sm text-gray-600">Find exactly what you need.</p>
      {error ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {loading ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)
            : data.map((c) => (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
                <div className="aspect-[4/3] overflow-hidden bg-brand/10">
                  {categoryVisual(c) ? <SafeImg src={categoryVisual(c)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    : <div className="grid h-full place-items-center text-brand/40"><Leaf size={44} /></div>}
                </div>
                <div className="p-4"><h2 className="font-bold">{c.name}</h2>{c.description && <p className="mt-1 line-clamp-2 text-xs text-gray-600">{c.description}</p>}</div>
              </Link>
            ))}
        </div>
      )}
    </div>
  )
}
