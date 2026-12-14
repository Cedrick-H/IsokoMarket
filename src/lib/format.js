const nf = new Intl.NumberFormat('en-RW', { maximumFractionDigits: 0 })
export const formatRWF = (n) => `RWF ${nf.format(Number(n) || 0)}`
export const formatNumber = (n) => nf.format(Number(n) || 0)

export const formatDate = (d, opts) =>
  d ? new Intl.DateTimeFormat('en-GB', opts || { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d)) : '-'
export const formatDateTime = (d) =>
  d ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d)) : '-'

export const slugify = (s) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export const percentOff = (price, discount) =>
  discount && discount < price ? Math.round(((price - discount) / price) * 100) : 0

export const effectivePrice = (p) => (p.discount_price_rwf != null && p.discount_price_rwf < p.price_rwf ? p.discount_price_rwf : p.price_rwf)

export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`
  return formatDate(d)
}
