import { useState } from 'react'
import { Checkbox, Input } from '../common/Fields'
import Button from '../common/Button'

export default function FilterPanel({ categories, filters, onChange, onReset }) {
  const [min, setMin] = useState(filters.minPrice || '')
  const [max, setMax] = useState(filters.maxPrice || '')
  const applyPrice = (e) => { e.preventDefault(); onChange({ minPrice: min, maxPrice: max }) }
  const presets = [['Under 1,000', '', 1000], ['1,000 - 5,000', 1000, 5000], ['5,000 - 20,000', 5000, 20000], ['Over 20,000', 20000, '']]
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-gray-500">Categories</h3>
        <ul className="space-y-1">
          <li><button onClick={() => onChange({ category: '' })} className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold ${!filters.category ? 'bg-brand text-white' : 'hover:bg-brand/10'}`}>All products</button></li>
          {categories.map((c) => (
            <li key={c.id}><button onClick={() => onChange({ category: c.slug })} className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold ${filters.category === c.slug ? 'bg-brand text-white' : 'hover:bg-brand/10'}`}>{c.name}</button></li>
          ))}
        </ul>
      </div>
      <form onSubmit={applyPrice}>
        <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-gray-500">Price (RWF)</h3>
        <div className="flex gap-2"><Input type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price" /><Input type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" /></div>
        <Button size="sm" variant="outline" className="mt-2 w-full">Apply price</Button>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {presets.map(([l, a, b]) => (
            <button type="button" key={l} onClick={() => { setMin(a); setMax(b); onChange({ minPrice: a, maxPrice: b }) }} className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold hover:border-brand hover:text-brand">{l}</button>
          ))}
        </div>
      </form>
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wide text-gray-500">Show only</h3>
        <Checkbox label="In stock" checked={!!filters.inStock} onChange={(e) => onChange({ inStock: e.target.checked ? '1' : '' })} />
        <Checkbox label="On discount" checked={!!filters.onSale} onChange={(e) => onChange({ onSale: e.target.checked ? '1' : '' })} />
        <Checkbox label="Best sellers" checked={!!filters.bestSeller} onChange={(e) => onChange({ bestSeller: e.target.checked ? '1' : '' })} />
      </div>
      <Button variant="ghost" size="sm" className="w-full" onClick={() => { setMin(''); setMax(''); onReset() }}>Clear all filters</Button>
    </div>
  )
}
