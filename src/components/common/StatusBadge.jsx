import { ORDER_STATUS, PAYMENT_STATUS, DELIVERY_STATUS } from '../../lib/constants'

const tones = {
  green: 'bg-brand/10 text-brand-dark', darkgreen: 'bg-brand text-white', amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-blue-100 text-blue-800', red: 'bg-red-100 text-red-700', gray: 'bg-gray-100 text-gray-700',
}
const maps = { order: ORDER_STATUS, payment: PAYMENT_STATUS, delivery: DELIVERY_STATUS }

export default function StatusBadge({ kind = 'order', status }) {
  const s = maps[kind][status] || { label: status, tone: 'gray' }
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tones[s.tone]}`}>{s.label}</span>
}
