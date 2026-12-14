import { Check, X } from 'lucide-react'
import { ORDER_FLOW, ORDER_STATUS } from '../../lib/constants'
import { formatDateTime } from '../../lib/format'

export default function OrderTimeline({ order, history = [] }) {
  if (order.order_status === 'cancelled') {
    const h = history.filter((x) => x.status === 'cancelled').pop()
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-red-800">
        <X className="mt-0.5 shrink-0" />
        <div><p className="font-bold">Order cancelled</p>{order.cancel_reason && <p className="text-sm">{order.cancel_reason}</p>}{h && <p className="mt-1 text-xs">{formatDateTime(h.created_at)}</p>}</div>
      </div>
    )
  }
  const current = ORDER_FLOW.indexOf(order.order_status)
  const at = (s) => history.filter((h) => h.status === s).pop()?.created_at
  return (
    <ol className="relative space-y-0">
      {ORDER_FLOW.map((s, i) => {
        const done = i < current || order.order_status === 'delivered'
        const now = i === current && order.order_status !== 'delivered'
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < ORDER_FLOW.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-1rem)] w-0.5 ${done ? 'bg-brand' : 'bg-gray-200'}`} />}
            <span className={`z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${done ? 'border-brand bg-brand text-white' : now ? 'border-brand bg-white text-brand ring-4 ring-brand/20' : 'border-gray-300 bg-white text-gray-400'}`}>
              {done ? <Check size={16} /> : i + 1}
            </span>
            <div><p className={`text-sm font-bold ${done || now ? 'text-ink' : 'text-gray-400'}`}>{ORDER_STATUS[s].label}</p>
              {at(s) && <p className="text-xs text-gray-500">{formatDateTime(at(s))}</p>}</div>
          </li>
        )
      })}
    </ol>
  )
}
