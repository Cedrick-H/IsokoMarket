import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, PackageSearch } from 'lucide-react'
import ProductGrid from '../components/products/ProductGrid'
import FilterPanel from '../components/products/FilterPanel'
import Pagination from '../components/common/Pagination'
import Button from '../components/common/Button'
import { EmptyState, ErrorBox, ProductGridSkeleton } from '../components/common/Feedback'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { fetchCategories, listProducts } from '../services/catalog'

const SORTS = [['newest', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['name_asc', 'Name: A to Z']]

export default function Shop({ presetOnSale = false }) {
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const cats = useAsync(() => fetchCategories(), [])
  const f = useMemo(() => ({
    q: params.get('q') || '', category: params.get('category') || '', minPrice: params.get('min') || '', maxPrice: params.get('max') || '',
    inStock: params.get('inStock') || '', onSale: presetOnSale ? '1' : params.get('onSale') || '', bestSeller: params.get('bestSeller') || '',
    featured: params.get('featured') || '', sort: params.get('sort') || 'newest', page: Number(params.get('page') || 1),
  }), [params, presetOnSale])

  const category = cats.data?.find((c) => c.slug === f.category)
  const title = presetOnSale ? 'Special Offers' : category?.name || (f.q ? `Results for “${f.q}”` : 'Shop all products')
  useSeo({ title, description: category?.description || `Browse ${title.toLowerCase()} at ISOKO FRESH MARKET. Fresh groceries delivered in Rwanda.` })

  const key = JSON.stringify([f, category?.id, cats.loading])
  const products = useAsync(() => {
    if (f.category && cats.loading) return Promise.resolve(null)
    return listProducts({
      search: f.q, categoryId: category?.id || (f.category ? '00000000-0000-0000-0000-000000000000' : null), minPrice: f.minPrice, maxPrice: f.maxPrice,
      inStock: !!f.inStock, onSale: !!f.onSale, bestSeller: !!f.bestSeller, featured: !!f.featured, sort: f.sort, page: f.page,
    })
  }, [key])

  useEffect(() => { setDrawer(false) }, [params])

  const update = (patch, resetPage = true) => {
    const map = { category: 'category', minPrice: 'min', maxPrice: 'max', inStock: 'inStock', onSale: 'onSale', bestSeller: 'bestSeller', sort: 'sort', page: 'page', q: 'q' }
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v == null) next.delete(map[k]); else next.set(map[k], v) })
    if (resetPage && !('page' in patch)) next.delete('page')
    setParams(next)
  }
  const reset = () => setParams(f.q ? { q: f.q } : {})
  const res = products.data
  const filters = <FilterPanel categories={cats.data || []} filters={f} onChange={update} onReset={reset} />

  return (
    <div className="container-x py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          {res && <p className="mt-1 text-sm text-gray-600">{res.total} product{res.total === 1 ? '' : 's'} found</p>}
          {category?.description && <p className="mt-1 max-w-2xl text-sm text-gray-600">{category.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal size={16} /> Filters</Button>
          <label className="sr-only" htmlFor="sort">Sort products</label>
          <select id="sort" value={f.sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })} className="input !w-auto !py-2">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block"><div className="card sticky top-24 p-5">{filters}</div></aside>
        <div>
          {products.loading || (!res && !products.error) ? <ProductGridSkeleton count={8} /> : products.error ? <ErrorBox message={products.error} onRetry={products.reload} />
            : res?.items.length ? (<><ProductGrid products={res.items} /><Pagination page={f.page} total={res.total} pageSize={res.pageSize} onChange={(p) => update({ page: p > 1 ? p : '' }, false)} /></>)
            : <EmptyState icon={PackageSearch} title="No products found" text="Try a different search or clear some filters." action={<Button onClick={reset}>Clear filters</Button>} />}
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 w-5/6 max-w-sm overflow-y-auto bg-white p-5 shadow-lift">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Filters</h2><button onClick={() => setDrawer(false)} aria-label="Close filters"><X /></button></div>
            {filters}
          </div>
        </div>
      )}
    </div>
  )
}
