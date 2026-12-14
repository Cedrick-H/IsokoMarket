import { useEffect, useState } from 'react'
import { PageHead, SearchBox, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Pagination from '../components/common/Pagination'
import { FormError } from '../components/common/Feedback'
import { Checkbox, Input, Select } from '../components/common/Fields'
import useAsync from '../hooks/useAsync'
import useDebounce from '../hooks/useDebounce'
import { useToast } from '../context/ToastContext'
import { adjustStock, adminListProducts, listMovements } from '../services/admin'
import { formatDateTime } from '../lib/format'
import { unitShort } from '../lib/constants'

const REASONS = { restock: 'Restock (new stock received)', return: 'Customer return', adjustment: 'Adjustment', correction: 'Stock-take correction' }

export default function Inventory() {
  const toast = useToast()
  const [tab, setTab] = useState('stock')
  const [search, setSearch] = useState('')
  const q = useDebounce(search)
  const [low, setLow] = useState(false)
  const [page, setPage] = useState(1)
  const [mPage, setMPage] = useState(1)
  const [sel, setSel] = useState(null)
  const [mode, setMode] = useState('add')
  const [qty, setQty] = useState('')
  const [reason, setReason] = useState('restock')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const products = useAsync(() => adminListProducts({ search: q, lowStock: low, page, pageSize: 20 }), [q, low, page])
  const moves = useAsync(() => listMovements({ page: mPage }), [mPage])
  useEffect(() => setPage(1), [q, low])

  const open = (p) => { setSel(p); setMode('add'); setQty(''); setReason('restock'); setNote(''); setErr('') }
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    const n = Number(qty)
    if (!Number.isInteger(n) || n < 0 || (mode !== 'set' && n === 0)) return setErr('Enter a whole number greater than zero')
    const delta = mode === 'add' ? n : mode === 'remove' ? -n : n - sel.stock_quantity
    if (delta === 0) return setErr('Stock is already at that level')
    setBusy(true)
    try { const r = await adjustStock(sel.id, delta, mode === 'add' && reason === 'restock' ? 'restock' : reason, note); toast.success(`Stock updated to ${r.stock}`); setSel(null); products.reload(); moves.reload() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const P = products.data; const M = moves.data

  return (
    <div>
      <PageHead title="Inventory" subtitle="Stock levels and a full history of every stock movement." />
      <div className="mb-4 flex gap-2">{[['stock', 'Stock levels'], ['moves', 'Movement history']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === k ? 'bg-brand text-white' : 'bg-white ring-1 ring-gray-200'}`}>{l}</button>)}</div>
      {tab === 'stock' ? <>
        <div className="mb-4 flex flex-wrap items-center gap-3"><SearchBox value={search} onChange={setSearch} placeholder="Search name or SKU" /><Checkbox label="Low stock only" checked={low} onChange={(e) => setLow(e.target.checked)} /></div>
        <TableWrap loading={products.loading} empty={!P?.items.length && 'No products.'}>
          <thead><tr><th className="th">Product</th><th className="th">SKU</th><th className="th">In stock</th><th className="th">Alert at</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-gray-100">{P?.items.map((p) => (
            <tr key={p.id}><td className="td font-bold">{p.name}</td><td className="td text-xs">{p.sku}</td>
              <td className="td"><span className={`font-extrabold ${p.stock_quantity === 0 ? 'text-red-600' : p.stock_quantity <= p.low_stock_threshold ? 'text-amber-600' : ''}`}>{p.stock_quantity}</span> <span className="text-xs text-gray-500">{unitShort(p.unit)}</span></td>
              <td className="td">{p.low_stock_threshold}</td><td className="td"><Button size="sm" variant="outline" onClick={() => open(p)}>Update stock</Button></td></tr>))}</tbody>
        </TableWrap>
        {P && <Pagination page={page} total={P.total} pageSize={P.pageSize} onChange={setPage} />}
      </> : <>
        <TableWrap loading={moves.loading} empty={!M?.items.length && 'No movements yet.'}>
          <thead><tr><th className="th">Date</th><th className="th">Product</th><th className="th">Change</th><th className="th">After</th><th className="th">Reason</th><th className="th">Note</th></tr></thead>
          <tbody className="divide-y divide-gray-100">{M?.items.map((m) => (
            <tr key={m.id}><td className="td whitespace-nowrap text-xs">{formatDateTime(m.created_at)}</td><td className="td font-semibold">{m.product?.name}</td>
              <td className={`td font-extrabold ${m.change > 0 ? 'text-brand' : 'text-red-600'}`}>{m.change > 0 ? `+${m.change}` : m.change}</td><td className="td">{m.quantity_after}</td><td className="td capitalize">{m.reason}</td><td className="td text-xs text-gray-600">{m.note}</td></tr>))}</tbody>
        </TableWrap>
        {M && <Pagination page={mPage} total={M.total} pageSize={M.pageSize} onChange={setMPage} />}
      </>}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Update stock: ${sel?.name || ''}`}>
        {sel && <form onSubmit={submit} className="space-y-4"><FormError>{err}</FormError>
          <p className="text-sm">Current stock: <strong>{sel.stock_quantity} {unitShort(sel.unit)}</strong></p>
          <div className="flex gap-2">{[['add', 'Add'], ['remove', 'Remove'], ['set', 'Set to']].map(([k, l]) => <button type="button" key={k} onClick={() => { setMode(k); setReason(k === 'add' ? 'restock' : 'correction') }} className={`flex-1 rounded-xl px-3 py-2 text-sm font-bold ${mode === k ? 'bg-brand text-white' : 'bg-gray-100'}`}>{l}</button>)}</div>
          <Input label={mode === 'set' ? 'New stock quantity' : 'Quantity'} type="number" min="0" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          <Select label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>{Object.entries(REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setSel(null)}>Cancel</Button><Button loading={busy}>Save</Button></div></form>}
      </Modal>
    </div>
  )
}
