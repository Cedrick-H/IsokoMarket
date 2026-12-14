import { Bell, CheckCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { deleteNotification, listNotifications, markRead } from '../services/account'
import { EmptyState, ErrorBox, PageLoader } from '../components/common/Feedback'
import Button from '../components/common/Button'
import { timeAgo } from '../lib/format'
import { useToast } from '../context/ToastContext'

const ping = () => window.dispatchEvent(new Event('notifications-changed'))

export default function Notifications() {
  useSeo({ title: 'Notifications' })
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => listNotifications(), [])
  if (loading) return <PageLoader />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  const unread = data.filter((n) => !n.is_read)
  const act = async (fn) => { try { await fn(); await reload(); ping() } catch (e) { toast.error(e.message) } }
  return (
    <div className="container-x max-w-3xl py-8">
      <div className="mb-6 flex items-center justify-between gap-3"><h1 className="text-2xl font-extrabold sm:text-3xl">Notifications</h1>
        {unread.length > 0 && <Button variant="outline" size="sm" onClick={() => act(() => markRead(unread.map((n) => n.id)))}><CheckCheck size={16} /> Mark all read</Button>}</div>
      <p className="mb-4 text-xs text-gray-500">In-app updates about your orders and payments. Email and WhatsApp alerts are not active yet.</p>
      {!data.length ? <EmptyState icon={Bell} title="No notifications yet" text="Order and payment updates will appear here." /> : (
        <ul className="space-y-3">
          {data.map((n) => (
            <li key={n.id} className={`card flex items-start gap-3 p-4 ${n.is_read ? '' : 'border-l-4 !border-l-brand bg-brand/5'}`}>
              <Bell size={18} className="mt-0.5 shrink-0 text-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{n.title}</p><p className="text-sm text-gray-700">{n.message}</p>
                <p className="mt-1 text-xs text-gray-400">{timeAgo(n.created_at)}</p>
                {n.order_id && <Link to="/account/orders" className="mt-1 inline-block text-xs font-bold text-brand">View my orders</Link>}
              </div>
              <div className="flex flex-col gap-1">
                {!n.is_read && <button onClick={() => act(() => markRead([n.id]))} aria-label="Mark read" className="rounded p-1.5 hover:bg-gray-100"><CheckCheck size={16} /></button>}
                <button onClick={() => act(() => deleteNotification(n.id))} aria-label="Delete" className="rounded p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
