import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { PageHead, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Pagination from '../components/common/Pagination'
import StatusBadge from '../components/common/StatusBadge'
import { FormError } from '../components/common/Feedback'
import { Textarea } from '../components/common/Fields'
import useAsync from '../hooks/useAsync'
import { useToast } from '../context/ToastContext'
import { listSubmissions, reviewPayment } from '../services/admin'
import { signedScreenshotUrl } from '../lib/images'
import { formatDateTime, formatRWF } from '../lib/format'

export default function Payments() {
  const toast = useToast()
  const [status, setStatus] = useState('submitted')
  const [page, setPage] = useState(1)
  const list = useAsync(() => listSubmissions({ status, page }), [status, page])
  useEffect(() => setPage(1), [status])
  const [sel, setSel] = useState(null)
  const [shot, setShot] = useState(null)
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const r = list.data

  const open = (s) => {
    setSel(s); setReason(''); setErr(''); setShot(null)
    if (s.screenshot_path) signedScreenshotUrl(s.screenshot_path).then(setShot).catch(() => setShot('error'))
  }
  const act = async (approve) => {
    if (!approve && !reason.trim()) return setErr('Please enter a rejection reason for the customer')
    setBusy(true); setErr('')
    try { await reviewPayment(sel.id, approve, reason); toast.success(approve ? 'Payment approved. Order confirmed.' : 'Payment rejected'); setSel(null); list.reload() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const mismatch = sel && sel.amount_paid_rwf !== sel.order?.total_rwf

  return (
    <div>
      <PageHead title="Payments" subtitle="Verify each MoMo submission against your MTN merchant statement (code 003080) before approving." />
      <div className="mb-4 flex flex-wrap gap-2">
        {[['submitted', 'Awaiting verification'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All history']].map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${status === k ? 'bg-brand text-white' : 'bg-white ring-1 ring-gray-200'}`}>{l}</button>))}
      </div>
      <TableWrap loading={list.loading} empty={!r?.items.length && 'Nothing here.'}>
        <thead><tr><th className="th">Order</th><th className="th">MoMo reference</th><th className="th">Paid</th><th className="th">Order total</th><th className="th">Phone</th><th className="th">Status</th><th className="th">Submitted</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{r?.items.map((s) => (
          <tr key={s.id}><td className="td font-bold text-brand-dark">{s.order?.order_number}</td><td className="td font-mono">{s.transaction_ref}</td>
            <td className={`td font-semibold ${s.amount_paid_rwf !== s.order?.total_rwf ? 'text-red-600' : ''}`}>{formatRWF(s.amount_paid_rwf)}</td><td className="td">{formatRWF(s.order?.total_rwf)}</td><td className="td">{s.phone}</td>
            <td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${s.status === 'approved' ? 'bg-brand text-white' : s.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800'}`}>{s.status}</span></td>
            <td className="td whitespace-nowrap text-xs">{formatDateTime(s.created_at)}</td><td className="td"><Button size="sm" variant={s.status === 'submitted' ? 'primary' : 'outline'} onClick={() => open(s)}>{s.status === 'submitted' ? 'Review' : 'View'}</Button></td></tr>))}</tbody>
      </TableWrap>
      {r && <Pagination page={page} total={r.total} pageSize={r.pageSize} onChange={setPage} />}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Payment for ${sel?.order?.order_number || ''}`}>
        {sel && <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div><dt className="text-xs font-bold text-gray-500">Customer</dt><dd>{sel.order?.customer_name}</dd></div>
            <div><dt className="text-xs font-bold text-gray-500">Customer phone (order)</dt><dd>{sel.order?.customer_phone}</dd></div>
            <div><dt className="text-xs font-bold text-gray-500">MoMo transaction ID</dt><dd className="font-mono font-bold">{sel.transaction_ref}</dd></div>
            <div><dt className="text-xs font-bold text-gray-500">Paid from</dt><dd>{sel.phone}</dd></div>
            <div><dt className="text-xs font-bold text-gray-500">Amount paid</dt><dd className="font-bold">{formatRWF(sel.amount_paid_rwf)}</dd></div>
            <div><dt className="text-xs font-bold text-gray-500">Order total</dt><dd className="font-bold">{formatRWF(sel.order?.total_rwf)}</dd></div>
          </dl>
          {mismatch && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">The submitted amount does not match the order total.</p>}
          <StatusBadge kind="payment" status={sel.order?.payment_status} />
          {sel.screenshot_path && (shot === 'error' ? <p className="text-red-600">Could not load screenshot.</p> : shot ? <a href={shot} target="_blank" rel="noreferrer"><img src={shot} alt="Payment screenshot" className="max-h-72 rounded-xl border" /></a> : <p className="text-gray-500">Loading screenshot…</p>)}
          {sel.rejection_reason && <p className="text-red-600">Rejected: {sel.rejection_reason}</p>}
          {sel.status === 'submitted' && <>
            <FormError>{err}</FormError>
            <Textarea label="Rejection reason (shown to customer)" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Transaction ID not found in our MoMo statement" />
            <div className="flex flex-wrap justify-end gap-2"><Button variant="danger" loading={busy} onClick={() => act(false)}><X size={16} /> Reject</Button><Button loading={busy} onClick={() => act(true)}><Check size={16} /> Approve payment</Button></div>
            <p className="text-xs text-gray-500">Only approve after you have seen this transaction in your MTN merchant records.</p></>}
        </div>}
      </Modal>
    </div>
  )
}
