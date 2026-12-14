import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, CheckCircle2, Clock, CreditCard, Package, ShoppingBag, TrendingUp, Users } from 'lucide-react'
import { PageHead, Panel, Stat, TableWrap } from '../components/admin/AdminUI'
import { ErrorBox, PageLoader } from '../components/common/Feedback'
import StatusBadge from '../components/common/StatusBadge'
import useAsync from '../hooks/useAsync'
import { dashboardStats, recentOrders, salesByCategory, salesSeries, topProducts } from '../services/admin'
import { formatDate, formatNumber, formatRWF } from '../lib/format'

const COLORS = ['#168447', '#A5D65A', '#F5C542', '#105C35', '#6BBF7A', '#C9A227', '#4C9F70', '#8DB600']
const PERIODS = { day: { label: 'Daily', days: 14 }, week: { label: 'Weekly', days: 84 }, month: { label: 'Monthly', days: 365 } }

export default function Dashboard() {
  const [period, setPeriod] = useState('day')
  const stats = useAsync(dashboardStats, [])
  const series = useAsync(() => salesSeries(period, PERIODS[period].days), [period])
  const cats = useAsync(() => salesByCategory(30), [])
  const top = useAsync(() => topProducts(30, 8), [])
  const recent = useAsync(() => recentOrders(8), [])

  if (stats.loading) return <PageLoader />
  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />
  const s = stats.data
  const chartData = (series.data || []).map((r) => ({ ...r, label: formatDate(r.bucket, { day: '2-digit', month: 'short' }) }))

  return (
    <div>
      <PageHead title="Dashboard" subtitle="Revenue counts only payments verified as Paid." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={TrendingUp} label="Total revenue" value={formatRWF(s.total_revenue)} />
        <Stat icon={ShoppingBag} label="Total orders" value={formatNumber(s.total_orders)} />
        <Stat icon={Users} label="Customers" value={formatNumber(s.total_customers)} />
        <Stat icon={Package} label="Products" value={formatNumber(s.total_products)} />
        <Stat icon={Clock} label="Pending orders" value={formatNumber(s.pending_orders)} tone="amber" />
        <Stat icon={CreditCard} label="Pending payments" value={formatNumber(s.pending_payments)} tone="amber" />
        <Stat icon={CheckCircle2} label="Completed deliveries" value={formatNumber(s.completed_deliveries)} />
        <Stat icon={AlertTriangle} label="Low stock" value={formatNumber(s.low_stock)} tone="red" />
      </div>
      {s.pending_payments > 0 && <Link to="/admin/payments" className="mt-4 block rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{s.pending_payments} payment submission(s) need verification →</Link>}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Sales" actions={
          <div className="flex gap-1">{Object.entries(PERIODS).map(([k, v]) => <button key={k} onClick={() => setPeriod(k)} className={`rounded-lg px-3 py-1 text-xs font-bold ${period === k ? 'bg-brand text-white' : 'bg-gray-100'}`}>{v.label}</button>)}</div>}>
          {series.loading ? <p className="py-16 text-center text-sm text-gray-500">Loading…</p> : !chartData.length ? <p className="py-16 text-center text-sm text-gray-500">No paid orders in this period yet.</p> : (
            <div className="h-72"><ResponsiveContainer><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#eee" /><XAxis dataKey="label" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
              <Tooltip formatter={(v, n) => (n === 'revenue' ? formatRWF(v) : v)} /><Line type="monotone" dataKey="revenue" name="revenue" stroke="#168447" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title="Sales by category (30 days)">
          {!cats.data?.length ? <p className="py-16 text-center text-sm text-gray-500">No data yet.</p> : (
            <div className="h-72"><ResponsiveContainer><PieChart><Pie data={cats.data} dataKey="revenue" nameKey="category" outerRadius={90} label={false}>{cats.data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie>
              <Tooltip formatter={(v) => formatRWF(v)} /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title="Best-selling products (30 days)" className="xl:col-span-1">
          {!top.data?.length ? <p className="py-10 text-center text-sm text-gray-500">No sales yet.</p> : (
            <div className="h-72"><ResponsiveContainer><BarChart data={top.data} layout="vertical" margin={{ left: 10 }}><CartesianGrid strokeDasharray="3 3" stroke="#eee" /><XAxis type="number" fontSize={12} />
              <YAxis type="category" dataKey="name" width={110} fontSize={11} tickFormatter={(v) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)} /><Tooltip /><Bar dataKey="quantity" name="Units sold" fill="#168447" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title="Recent orders" className="xl:col-span-2" actions={<Link to="/admin/orders" className="text-xs font-bold text-brand">View all</Link>}>
          <TableWrap loading={recent.loading} empty={!recent.data?.length && 'No orders yet.'}>
            <thead><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Total</th><th className="th">Status</th><th className="th">Payment</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{recent.data?.map((o) => (
              <tr key={o.id}><td className="td font-bold text-brand-dark">{o.order_number}</td><td className="td">{o.customer_name}</td><td className="td">{formatRWF(o.total_rwf)}</td>
                <td className="td"><StatusBadge status={o.order_status} /></td><td className="td"><StatusBadge kind="payment" status={o.payment_status} /></td></tr>))}</tbody>
          </TableWrap>
        </Panel>
      </div>
    </div>
  )
}
