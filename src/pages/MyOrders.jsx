import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { listMyOrders } from '../services/orders'
import { EmptyState, ErrorBox, PageLoader } from '../components/common/Feedback'
import StatusBadge from '../components/common/StatusBadge'
import Button from '../components/common/Button'
import { formatDate, formatRWF } from '../lib/format'

export default function MyOrders() {
  useSeo({ title: 'My orders' })
  const { data, loading, error, reload } = useAsync(listMyOrders, [])
  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  return (
    <div className="container-x max-w-4xl py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">My orders</h1>
      {!data.length ? <EmptyState icon={ShoppingBag} title="No orders yet" text="When you place an order it will show up here." action={<Button to="/shop">Start shopping</Button>} /> : (
        <ul className="mt-6 space-y-4">
          {data.map((o) => (
            <li key={o.id}><Link to={`/account/orders/${o.order_number}`} className="card block p-4 transition hover:shadow-lift sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><p className="font-extrabold text-brand-dark">{o.order_number}</p><p className="text-xs text-gray-500">{formatDate(o.created_at)} · {o.items?.length || 0} item(s)</p></div>
                <p className="font-extrabold">{formatRWF(o.total_rwf)}</p>
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-gray-600">{o.items?.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}</p>
              <div className="mt-3 flex flex-wrap gap-2"><StatusBadge status={o.order_status} /><StatusBadge kind="payment" status={o.payment_status} /></div>
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  )
}
