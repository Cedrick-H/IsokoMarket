import { Search } from 'lucide-react'
import { Spinner } from '../common/Feedback'

export const PageHead = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold">{title}</h1>{subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}</div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
)

export const Panel = ({ title, actions, children, className = '' }) => (
  <section className={`rounded-2xl border border-gray-200 bg-white ${className}`}>
    {(title || actions) && <div className="flex items-center justify-between gap-2 border-b px-5 py-3"><h2 className="font-bold">{title}</h2>{actions}</div>}
    <div className="p-5">{children}</div>
  </section>
)

export const TableWrap = ({ loading, empty, children }) => (
  <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
    {loading ? <div className="grid place-items-center p-10"><Spinner /></div> : empty ? <p className="p-10 text-center text-sm text-gray-500">{empty}</p> : <table className="w-full min-w-[640px] divide-y divide-gray-100">{children}</table>}
  </div>
)

export const SearchBox = ({ value, onChange, placeholder = 'Search…' }) => (
  <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
    <input className="input !pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
  </div>
)

export const Stat = ({ icon: Icon, label, value, tone = 'brand' }) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-4">
    <div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
      <span className={`rounded-lg p-2 ${tone === 'amber' ? 'bg-amber-100 text-amber-700' : tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-brand/10 text-brand'}`}><Icon size={16} /></span></div>
    <p className="mt-2 text-2xl font-extrabold">{value}</p>
  </div>
)
