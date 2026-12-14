import { useState } from 'react'
import { Check, Download, Star, Trash2 } from 'lucide-react'
import { PageHead, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import useAsync from '../hooks/useAsync'
import { useToast } from '../context/ToastContext'
import { deleteReview, listMessages, listReviews, listSubscribers, setMessageHandled, setReviewApproved } from '../services/admin'
import { downloadCsv } from '../utils/csv'
import { formatDateTime } from '../lib/format'

export default function Engagement() {
  const toast = useToast()
  const [tab, setTab] = useState('reviews')
  const reviews = useAsync(listReviews, [])
  const messages = useAsync(listMessages, [])
  const subs = useAsync(listSubscribers, [])
  const run = async (fn, reload) => { try { await fn(); reload() } catch (e) { toast.error(e.message) } }
  const tabs = [['reviews', `Reviews${reviews.data ? ` (${reviews.data.filter((r) => !r.is_approved).length} pending)` : ''}`], ['messages', `Messages${messages.data ? ` (${messages.data.filter((m) => !m.is_handled).length} new)` : ''}`], ['subs', 'Newsletter']]
  return (
    <div>
      <PageHead title="Reviews & Messages" subtitle="Approve genuine reviews (shown on the site), answer messages and view subscribers." />
      <div className="mb-4 flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === k ? 'bg-brand text-white' : 'bg-white ring-1 ring-gray-200'}`}>{l}</button>)}</div>
      {tab === 'reviews' && (
        <TableWrap loading={reviews.loading} empty={!reviews.data?.length && 'No reviews yet. Customers can review products after a delivered order.'}>
          <thead><tr><th className="th">Product</th><th className="th">Rating</th><th className="th">Review</th><th className="th">By</th><th className="th">Status</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-gray-100">{reviews.data?.map((r) => (
            <tr key={r.id}><td className="td font-semibold">{r.product?.name}</td><td className="td"><span className="inline-flex items-center gap-1 font-bold"><Star size={14} className="fill-brand-yellow text-brand-yellow" />{r.rating}</span></td>
              <td className="td max-w-xs"><p className="font-semibold">{r.title}</p><p className="text-xs text-gray-600">{r.comment}</p></td><td className="td text-xs">{r.author_name}<br />{formatDateTime(r.created_at)}</td>
              <td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r.is_approved ? 'bg-brand/10 text-brand-dark' : 'bg-amber-100 text-amber-800'}`}>{r.is_approved ? 'Published' : 'Pending'}</span></td>
              <td className="td"><div className="flex justify-end gap-1"><Button size="sm" variant={r.is_approved ? 'outline' : 'primary'} onClick={() => run(() => setReviewApproved(r.id, !r.is_approved), reviews.reload)}>{r.is_approved ? 'Unpublish' : 'Approve'}</Button>
                <button aria-label="Delete" className="rounded p-2 text-red-600 hover:bg-red-50" onClick={() => window.confirm('Delete this review?') && run(() => deleteReview(r.id), reviews.reload)}><Trash2 size={16} /></button></div></td></tr>))}</tbody>
        </TableWrap>)}
      {tab === 'messages' && (
        <TableWrap loading={messages.loading} empty={!messages.data?.length && 'No messages yet.'}>
          <thead><tr><th className="th">From</th><th className="th">Subject / message</th><th className="th">Date</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-gray-100">{messages.data?.map((m) => (
            <tr key={m.id} className={m.is_handled ? 'opacity-60' : ''}><td className="td"><p className="font-bold">{m.name}</p><p className="text-xs">{m.email}</p><p className="text-xs">{m.phone}</p></td>
              <td className="td max-w-md"><p className="font-semibold">{m.subject}</p><p className="whitespace-pre-line text-xs text-gray-700">{m.message}</p></td><td className="td whitespace-nowrap text-xs">{formatDateTime(m.created_at)}</td>
              <td className="td"><Button size="sm" variant="outline" onClick={() => run(() => setMessageHandled(m.id, !m.is_handled), messages.reload)}><Check size={14} /> {m.is_handled ? 'Reopen' : 'Handled'}</Button></td></tr>))}</tbody>
        </TableWrap>)}
      {tab === 'subs' && <>
        <div className="mb-3"><Button size="sm" variant="outline" disabled={!subs.data?.length} onClick={() => downloadCsv('subscribers.csv', subs.data.map((s) => ({ email: s.email, subscribed: s.created_at })))}><Download size={14} /> Export CSV</Button></div>
        <TableWrap loading={subs.loading} empty={!subs.data?.length && 'No subscribers yet.'}>
          <thead><tr><th className="th">Email</th><th className="th">Subscribed</th></tr></thead>
          <tbody className="divide-y divide-gray-100">{subs.data?.map((s) => <tr key={s.id}><td className="td">{s.email}</td><td className="td text-xs">{formatDateTime(s.created_at)}</td></tr>)}</tbody>
        </TableWrap></>}
    </div>
  )
}
