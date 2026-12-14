import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, total, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  const nums = []
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i)
  const go = (p) => { onChange(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={16} /> Prev</button>
      {nums[0] > 1 && <><button className="btn btn-ghost btn-sm" onClick={() => go(1)}>1</button><span className="px-1">…</span></>}
      {nums.map((n) => (
        <button key={n} onClick={() => go(n)} aria-current={n === page ? 'page' : undefined}
          className={`btn btn-sm ${n === page ? 'btn-primary' : 'btn-ghost'}`}>{n}</button>
      ))}
      {nums[nums.length - 1] < pages && <><span className="px-1">…</span><button className="btn btn-ghost btn-sm" onClick={() => go(pages)}>{pages}</button></>}
      <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => go(page + 1)}>Next <ChevronRight size={16} /></button>
    </nav>
  )
}
