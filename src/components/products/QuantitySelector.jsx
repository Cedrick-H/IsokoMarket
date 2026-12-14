import { Minus, Plus } from 'lucide-react'

export default function QuantitySelector({ value, onChange, max = 99, size = 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  return (
    <div className="inline-flex items-center rounded-xl border border-gray-300 bg-white">
      <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)} className={`${s} grid place-items-center rounded-l-xl hover:bg-brand/10 disabled:opacity-40`}><Minus size={16} /></button>
      <span className="min-w-8 px-2 text-center text-sm font-bold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)} className={`${s} grid place-items-center rounded-r-xl hover:bg-brand/10 disabled:opacity-40`}><Plus size={16} /></button>
    </div>
  )
}
