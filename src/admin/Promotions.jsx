import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHead, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal, { ConfirmDialog } from '../components/common/Modal'
import { FormError } from '../components/common/Feedback'
import { Checkbox, Input, Select } from '../components/common/Fields'
import useAsync from '../hooks/useAsync'
import { useToast } from '../context/ToastContext'
import { deleteCoupon, listCoupons, saveCoupon } from '../services/admin'
import { formatDate, formatRWF } from '../lib/format'

const toLocal = (d) => (d ? new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')
const EMPTY = { code: '', description: '', discount_type: 'percent', discount_value: 10, min_purchase_rwf: 0, max_discount_rwf: '', starts_at: '', ends_at: '', usage_limit: '', per_user_limit: 1, is_active: true }

export default function Promotions() {
  const toast = useToast()
  const { data, loading, reload } = useAsync(listCoupons, [])
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr('')
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(edit.code.trim())) return setErr('Code must be 3-20 letters, numbers, - or _')
    if (!(Number(edit.discount_value) > 0)) return setErr('Discount value must be greater than zero')
    if (edit.discount_type === 'percent' && Number(edit.discount_value) > 100) return setErr('Percentage cannot exceed 100')
    if (edit.starts_at && edit.ends_at && new Date(edit.ends_at) <= new Date(edit.starts_at)) return setErr('End date must be after the start date')
    setBusy(true)
    try { await saveCoupon(edit); toast.success('Coupon saved'); setEdit(null); reload() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const status = (c) => {
    if (!c.is_active) return ['Disabled', 'bg-gray-100 text-gray-600']
    if (c.ends_at && new Date(c.ends_at) < new Date()) return ['Expired', 'bg-red-100 text-red-700']
    if (c.starts_at && new Date(c.starts_at) > new Date()) return ['Scheduled', 'bg-blue-100 text-blue-800']
    if (c.usage_limit && c.used_count >= c.usage_limit) return ['Used up', 'bg-amber-100 text-amber-800']
    return ['Active', 'bg-brand/10 text-brand-dark']
  }
  return (
    <div>
      <PageHead title="Promotions" subtitle="Coupon codes customers enter at checkout. For product discounts, set a discount price on the product." actions={<Button onClick={() => { setErr(''); setEdit({ ...EMPTY }) }}><Plus size={16} /> New coupon</Button>} />
      <TableWrap loading={loading} empty={!data?.length && 'No coupons yet.'}>
        <thead><tr><th className="th">Code</th><th className="th">Discount</th><th className="th">Min purchase</th><th className="th">Valid</th><th className="th">Used</th><th className="th">Status</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{data?.map((c) => { const [l, cls] = status(c); return (
          <tr key={c.id}><td className="td font-mono font-extrabold">{c.code}</td><td className="td">{c.discount_type === 'percent' ? `${c.discount_value}%${c.max_discount_rwf ? ` (max ${formatRWF(c.max_discount_rwf)})` : ''}` : formatRWF(c.discount_value)}</td>
            <td className="td">{formatRWF(c.min_purchase_rwf)}</td><td className="td text-xs">{c.starts_at ? formatDate(c.starts_at) : 'Now'} → {c.ends_at ? formatDate(c.ends_at) : 'No end'}</td>
            <td className="td">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td><td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cls}`}>{l}</span></td>
            <td className="td"><div className="flex justify-end gap-1"><button aria-label="Edit" className="rounded p-2 hover:bg-gray-100" onClick={() => { setErr(''); setEdit({ ...c, starts_at: toLocal(c.starts_at), ends_at: toLocal(c.ends_at), max_discount_rwf: c.max_discount_rwf ?? '', usage_limit: c.usage_limit ?? '' }) }}><Pencil size={16} /></button><button aria-label="Delete" className="rounded p-2 text-red-600 hover:bg-red-50" onClick={() => setDel(c)}><Trash2 size={16} /></button></div></td></tr>) })}</tbody>
      </TableWrap>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit coupon' : 'New coupon'}>
        {edit && <form onSubmit={save} className="space-y-4"><FormError>{err}</FormError>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Code *" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} className="uppercase" />
            <Select label="Type" value={edit.discount_type} onChange={set('discount_type')}><option value="percent">Percentage (%)</option><option value="fixed">Fixed amount (RWF)</option></Select>
            <Input label={edit.discount_type === 'percent' ? 'Percent off *' : 'Amount off (RWF) *'} type="number" min="1" value={edit.discount_value} onChange={set('discount_value')} />
            <Input label="Minimum purchase (RWF)" type="number" min="0" value={edit.min_purchase_rwf} onChange={set('min_purchase_rwf')} />
            {edit.discount_type === 'percent' && <Input label="Maximum discount (RWF)" type="number" min="1" value={edit.max_discount_rwf} onChange={set('max_discount_rwf')} hint="Optional cap" />}
            <Input label="Starts" type="datetime-local" value={edit.starts_at} onChange={set('starts_at')} />
            <Input label="Ends" type="datetime-local" value={edit.ends_at} onChange={set('ends_at')} />
            <Input label="Total usage limit" type="number" min="1" value={edit.usage_limit} onChange={set('usage_limit')} hint="Empty = unlimited" />
            <Input label="Uses per customer" type="number" min="1" value={edit.per_user_limit} onChange={set('per_user_limit')} hint="Enforced for logged-in customers" />
          </div>
          <Input label="Description" value={edit.description || ''} onChange={set('description')} />
          <Checkbox label="Active" checked={edit.is_active} onChange={set('is_active')} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy}>Save coupon</Button></div></form>}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger loading={busy} title="Delete coupon?" confirmLabel="Delete" message={`Delete ${del?.code}? Orders that used it keep their discount.`}
        onConfirm={async () => { setBusy(true); try { await deleteCoupon(del.id); setDel(null); reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) } }} />
    </div>
  )
}
