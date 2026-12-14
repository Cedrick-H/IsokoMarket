import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { PageHead, SearchBox, TableWrap } from '../components/admin/AdminUI'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import StatusBadge from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Feedback'
import useAsync from '../hooks/useAsync'
import { customerOrders, listCustomers } from '../services/admin'
import { downloadCsv } from '../utils/csv'
import { formatDate, formatRWF } from '../lib/format'

function History({ c }) {
  const { data, loading } = useAsync(() => customerOrders(c.id), [c.id])
  return (
    <div className="space-y-3 text-sm">
      <p>{c.email}<br />{c.phone || 'No phone'}</p>
      {loading ? <Spinner /> : !data.length ? <p className="text-gray-500">No orders yet.</p> : (
        <ul className="divide-y">{data.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><p className="font-bold text-brand-dark">{o.order_number}</p><p className="text-xs text-gray-500">{formatDate(o.created_at)}</p></div>
            <div className="flex items-center gap-2"><StatusBadge status={o.order_status} /><span className="font-semibold">{formatRWF(o.total_rwf)}</span></div></li>))}</ul>)}
    </div>
  )
}

export default function Customers() {
  const { data, loading } = useAsync(listCustomers, [])
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const rows = useMemo(() => (data || []).filter((c) => `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase())), [data, q])
  return (
    <div>
      <PageHead title="Customers" subtitle="Registered customers. Guest orders appear under Orders." actions={<Button variant="outline" size="sm" disabled={!rows.length} onClick={() => downloadCsv('customers.csv', rows.map((c) => ({ name: c.full_name, email: c.email, phone: c.phone, orders: c.orders_count, total_spent_rwf: c.total_spent, joined: c.created_at })))}><Download size={15} /> Export CSV</Button>} />
      <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="Search name, email or phone" /></div>
      <TableWrap loading={loading} empty={!rows.length && 'No customers found.'}>
        <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th><th className="th">Orders</th><th className="th">Total spent</th><th className="th">Joined</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">{rows.map((c) => (
          <tr key={c.id}><td className="td font-bold">{c.full_name || '-'}</td><td className="td">{c.email}</td><td className="td">{c.phone || '-'}</td><td className="td">{c.orders_count}</td><td className="td">{formatRWF(c.total_spent)}</td><td className="td text-xs">{formatDate(c.created_at)}</td>
            <td className="td"><Button size="sm" variant="outline" onClick={() => setSel(c)}>Orders</Button></td></tr>))}</tbody>
      </TableWrap>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.full_name || 'Customer'}>{sel && <History c={sel} />}</Modal>
    </div>
  )
}
