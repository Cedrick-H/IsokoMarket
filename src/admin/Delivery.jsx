import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHead, Panel, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal, { ConfirmDialog } from '../components/common/Modal'
import Pagination from '../components/common/Pagination'
import StatusBadge from '../components/common/StatusBadge'
import { FormError } from '../components/common/Feedback'
import { Checkbox, Input, Textarea } from '../components/common/Fields'
import useAsync from '../hooks/useAsync'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { assignDriver, deleteZone, listDeliveries, listZones, saveZone, updateOrderStatus } from '../services/admin'
import { DELIVERY_STATUS } from '../lib/constants'
import { formatRWF } from '../lib/format'

const EMPTY = { name: '', district: '', sector: '', fee_rwf: 2000, estimated_time: '', min_order_rwf: 0, is_active: true, sort_order: 0 }

function Zones() {
  const toast = useToast()
  const { data, loading, reload } = useAsync(listZones, [])
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr('')
    if (!edit.name.trim() || !edit.district.trim()) return setErr('Name and district are required')
    if (!(Number(edit.fee_rwf) >= 0)) return setErr('Enter a valid delivery fee')
    setBusy(true)
    try { await saveZone(edit); toast.success('Zone saved'); setEdit(null); reload() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const toggle = async (z) => { try { await saveZone({ ...z, is_active: !z.is_active }); reload() } catch (x) { toast.error(x.message) } }
  return (
    <Panel title="Delivery zones & fees" actions={<Button size="sm" onClick={() => { setErr(''); setEdit({ ...EMPTY }) }}><Plus size={15} /> Add zone</Button>}>
      <TableWrap loading={loading} empty={!data?.length && 'No zones. Customers cannot check out until you add and enable at least one.'}>
        <thead><tr><th className="th">Zone</th><th className="th">District / sector</th><th className="th">Fee</th><th className="th">ETA</th><th className="th">Min order</th><th className="th">Enabled</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{data?.map((z) => (
          <tr key={z.id}><td className="td font-bold">{z.name}</td><td className="td">{z.district}{z.sector ? ` / ${z.sector}` : ''}</td><td className="td font-semibold">{formatRWF(z.fee_rwf)}</td><td className="td">{z.estimated_time || '-'}</td><td className="td">{formatRWF(z.min_order_rwf)}</td>
            <td className="td"><input type="checkbox" checked={z.is_active} onChange={() => toggle(z)} aria-label={`Enable ${z.name}`} className="h-4 w-4 rounded text-brand" /></td>
            <td className="td"><div className="flex justify-end gap-1"><button aria-label="Edit" className="rounded p-2 hover:bg-gray-100" onClick={() => { setErr(''); setEdit({ ...z, sector: z.sector || '' }) }}><Pencil size={16} /></button><button aria-label="Delete" className="rounded p-2 text-red-600 hover:bg-red-50" onClick={() => setDel(z)}><Trash2 size={16} /></button></div></td></tr>))}</tbody>
      </TableWrap>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit zone' : 'New zone'}>
        {edit && <form onSubmit={save} className="space-y-4"><FormError>{err}</FormError>
          <Input label="Zone name *" value={edit.name} onChange={set('name')} placeholder="e.g. Gasabo - Remera" />
          <div className="grid gap-4 sm:grid-cols-2"><Input label="District *" value={edit.district} onChange={set('district')} /><Input label="Sector (optional)" value={edit.sector} onChange={set('sector')} hint="Leave empty to cover the whole district" /></div>
          <div className="grid gap-4 sm:grid-cols-3"><Input label="Delivery fee (RWF) *" type="number" min="0" value={edit.fee_rwf} onChange={set('fee_rwf')} /><Input label="Minimum order (RWF)" type="number" min="0" value={edit.min_order_rwf} onChange={set('min_order_rwf')} /><Input label="Sort order" type="number" value={edit.sort_order} onChange={set('sort_order')} /></div>
          <Input label="Estimated delivery time" value={edit.estimated_time || ''} onChange={set('estimated_time')} placeholder="e.g. Same day (2-4 hours)" />
          <Checkbox label="Delivery enabled for this zone" checked={edit.is_active} onChange={set('is_active')} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy}>Save zone</Button></div></form>}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger loading={busy} title="Delete zone?" confirmLabel="Delete" message={`Delete “${del?.name}”? Past orders keep their delivery details. You can also just disable it.`}
        onConfirm={async () => { setBusy(true); try { await deleteZone(del.id); setDel(null); reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) } }} />
    </Panel>
  )
}

function Deliveries() {
  const toast = useToast()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const list = useAsync(() => listDeliveries({ status, page }), [status, page])
  useEffect(() => setPage(1), [status])
  const [sel, setSel] = useState(null)
  const [f, setF] = useState({ driver_name: '', driver_phone: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const r = list.data
  const open = (d) => { setSel(d); setF({ driver_name: d.driver_name || '', driver_phone: d.driver_phone || '', notes: d.notes || '' }) }
  const run = async (fn, msg) => { setBusy(true); try { await fn(); toast.success(msg); setSel(null); list.reload() } catch (x) { toast.error(x.message) } finally { setBusy(false) } }
  const canMove = sel && sel.order.payment_status === 'paid'
  return (
    <Panel title="Deliveries" actions={<select className="input !w-auto !py-1.5" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter"><option value="">All</option>{Object.entries(DELIVERY_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>}>
      <TableWrap loading={list.loading} empty={!r?.items.length && 'No deliveries.'}>
        <thead><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Area</th><th className="th">Driver</th><th className="th">Status</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{r?.items.map((d) => (
          <tr key={d.id}><td className="td font-bold text-brand-dark">{d.order.order_number}</td><td className="td">{d.order.customer_name}<br /><span className="text-xs text-gray-500">{d.order.customer_phone}</span></td><td className="td text-xs">{[d.order.district, d.order.sector].filter(Boolean).join(', ')}</td>
            <td className="td">{d.driver_name || <span className="text-gray-400">Unassigned</span>}</td><td className="td"><StatusBadge kind="delivery" status={d.status} /></td><td className="td"><Button size="sm" variant="outline" onClick={() => open(d)}>Manage</Button></td></tr>))}</tbody>
      </TableWrap>
      {r && <Pagination page={page} total={r.total} pageSize={r.pageSize} onChange={setPage} />}
      <Modal open={!!sel} onClose={() => setSel(null)} title={`Delivery ${sel?.order.order_number || ''}`}>
        {sel && <div className="space-y-4 text-sm">
          <p>{sel.order.customer_name} · {sel.order.customer_phone}<br /><span className="text-gray-600">{sel.order.address_details}</span></p>
          <Input label="Delivery person" value={f.driver_name} onChange={(e) => setF({ ...f, driver_name: e.target.value })} />
          <Input label="Delivery person phone" value={f.driver_phone} onChange={(e) => setF({ ...f, driver_phone: e.target.value })} />
          <Textarea label="Notes" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          <div className="flex flex-wrap gap-2">
            <Button loading={busy} onClick={() => run(() => assignDriver(sel, f), 'Delivery updated')}>Save assignment</Button>
            {canMove && sel.order.order_status === 'ready_for_delivery' && <Button variant="outline" loading={busy} onClick={() => run(() => updateOrderStatus(sel.order.id, 'out_for_delivery'), 'Out for delivery')}>Mark out for delivery</Button>}
            {canMove && sel.order.order_status === 'out_for_delivery' && <Button variant="outline" loading={busy} onClick={() => run(() => updateOrderStatus(sel.order.id, 'delivered'), 'Marked delivered')}>Mark delivered</Button>}
          </div>
          {!canMove && <p className="text-xs text-gray-500">Delivery status can change once payment is verified and the order is ready.</p>}
        </div>}
      </Modal>
    </Panel>
  )
}

export default function Delivery() {
  const { isAdmin } = useAuth()
  return (
    <div className="space-y-6">
      <PageHead title="Delivery" subtitle="Configure delivery areas and fees, assign delivery staff and track deliveries." />
      <Deliveries />
      {isAdmin && <Zones />}
    </div>
  )
}
