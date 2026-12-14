import { supabase, unwrap } from '../lib/supabase'
import { removeImages } from '../lib/images'

const rpc = async (name, args) => unwrap(await supabase.rpc(name, args))
const clean = (q) => String(q || '').replace(/[,()%*\\:"']/g, ' ').trim()

// ---------- dashboard ----------
export const dashboardStats = () => rpc('admin_dashboard_stats')
export const salesSeries = (period, days) => rpc('admin_sales_series', { p_period: period, p_days: days })
export const salesByCategory = (days = 30) => rpc('admin_sales_by_category', { p_days: days })
export const topProducts = (days = 30, limit = 8) => rpc('admin_top_products', { p_days: days, p_limit: limit })
export async function recentOrders(limit = 8) {
  return unwrap(await supabase.from('orders').select('id,order_number,customer_name,total_rwf,order_status,payment_status,created_at')
    .order('created_at', { ascending: false }).limit(limit))
}

// ---------- products ----------
export async function adminListProducts({ search = '', categoryId = '', lowStock = false, page = 1, pageSize = 15 } = {}) {
  let q = supabase.from('products').select('*, category:categories(name)', { count: 'exact' })
  const t = clean(search)
  if (t) q = q.or(`name.ilike.%${t}%,sku.ilike.%${t}%`)
  if (categoryId) q = q.eq('category_id', categoryId)
  q = q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  let items = data || []
  if (lowStock) items = items.filter((p) => p.stock_quantity <= p.low_stock_threshold)
  return { items, total: count || 0, pageSize }
}

export async function adminGetProduct(id) {
  return unwrap(await supabase.from('products').select('*, images:product_images(*)').eq('id', id).single())
}

export async function saveProduct(p) {
  const row = {
    sku: p.sku.trim(), name: p.name.trim(), slug: p.slug.trim(), description: p.description || null,
    category_id: p.category_id || null, price_rwf: Number(p.price_rwf),
    discount_price_rwf: p.discount_price_rwf === '' || p.discount_price_rwf == null ? null : Number(p.discount_price_rwf),
    unit: p.unit, low_stock_threshold: Number(p.low_stock_threshold ?? 10),
    is_featured: !!p.is_featured, is_best_seller: !!p.is_best_seller, is_active: !!p.is_active,
    image_path: p.image_path || null, thumb_path: p.thumb_path || null,
  }
  if (p.id) {
    unwrap(await supabase.from('products').update(row).eq('id', p.id))
    return p.id
  }
  row.stock_quantity = Number(p.stock_quantity || 0)
  return unwrap(await supabase.from('products').insert(row).select('id').single()).id
}

export async function deleteProduct(product) {
  const imgs = unwrap(await supabase.from('product_images').select('path,thumb_path').eq('product_id', product.id))
  unwrap(await supabase.from('products').delete().eq('id', product.id))
  await removeImages('product-images', [product.image_path, product.thumb_path, ...imgs.flatMap((i) => [i.path, i.thumb_path])])
}

export async function addProductImage(productId, { path, thumbPath }, sort = 0) {
  unwrap(await supabase.from('product_images').insert({ product_id: productId, path, thumb_path: thumbPath, sort_order: sort }))
}
export async function deleteProductImage(img) {
  unwrap(await supabase.from('product_images').delete().eq('id', img.id))
  await removeImages('product-images', [img.path, img.thumb_path])
}

// ---------- categories ----------
export async function saveCategory(c) {
  const row = { name: c.name.trim(), slug: c.slug.trim(), description: c.description || null,
    image_path: c.image_path || null, is_active: !!c.is_active, sort_order: Number(c.sort_order || 0) }
  if (c.id) unwrap(await supabase.from('categories').update(row).eq('id', c.id))
  else unwrap(await supabase.from('categories').insert(row))
}
export async function deleteCategory(c) {
  unwrap(await supabase.from('categories').delete().eq('id', c.id))
  await removeImages('category-images', [c.image_path])
}
export async function swapCategoryOrder(a, b) {
  unwrap(await supabase.from('categories').update({ sort_order: b.sort_order }).eq('id', a.id))
  unwrap(await supabase.from('categories').update({ sort_order: a.sort_order }).eq('id', b.id))
}
export async function normalizeCategoryOrder(list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].sort_order !== i + 1) unwrap(await supabase.from('categories').update({ sort_order: i + 1 }).eq('id', list[i].id))
  }
}

// ---------- orders ----------
export async function adminListOrders({ search = '', from = '', to = '', paymentStatus = '', orderStatus = '', deliveryStatus = '', page = 1, pageSize = 15 } = {}) {
  const embed = deliveryStatus ? 'delivery:deliveries!inner(status,driver_name)' : 'delivery:deliveries(status,driver_name)'
  let q = supabase.from('orders').select(`*, ${embed}`, { count: 'exact' })
  const t = clean(search)
  if (t) q = q.or(`order_number.ilike.%${t}%,customer_phone.ilike.%${t}%,customer_name.ilike.%${t}%`)
  if (from) q = q.gte('created_at', new Date(from + 'T00:00:00').toISOString())
  if (to) q = q.lte('created_at', new Date(to + 'T23:59:59').toISOString())
  if (paymentStatus) q = q.eq('payment_status', paymentStatus)
  if (orderStatus) q = q.eq('order_status', orderStatus)
  if (deliveryStatus) q = q.eq('delivery.status', deliveryStatus)
  q = q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  return { items: data || [], total: count || 0, pageSize }
}
export const updateOrderStatus = (orderId, status, note) => rpc('admin_update_order_status', { p_order_id: orderId, p_status: status, p_note: note || null })
export const refundPayment = (orderId, note) => rpc('admin_refund_payment', { p_order_id: orderId, p_note: note || null })
export const releaseExpiredOrders = (hours) => rpc('release_expired_orders', { p_hours: hours })

// ---------- payments ----------
export async function listSubmissions({ status = '', page = 1, pageSize = 15 } = {}) {
  let q = supabase.from('payment_submissions')
    .select('*, order:orders(order_number,customer_name,customer_phone,total_rwf,payment_status,order_status)', { count: 'exact' })
  if (status) q = q.eq('status', status)
  q = q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  return { items: data || [], total: count || 0, pageSize }
}
export const reviewPayment = (id, approve, reason) => rpc('admin_review_payment', { p_submission_id: id, p_approve: approve, p_reason: reason || null })

// ---------- customers ----------
export const listCustomers = () => rpc('admin_customers')
export async function customerOrders(userId) {
  return unwrap(await supabase.from('orders').select('id,order_number,total_rwf,order_status,payment_status,created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }))
}

// ---------- inventory ----------
export async function listMovements({ productId = '', page = 1, pageSize = 20 } = {}) {
  let q = supabase.from('inventory_movements').select('*, product:products(name,sku)', { count: 'exact' })
  if (productId) q = q.eq('product_id', productId)
  q = q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  return { items: data || [], total: count || 0, pageSize }
}
export const adjustStock = (productId, delta, reason, note) => rpc('admin_adjust_stock', { p_product_id: productId, p_delta: delta, p_reason: reason, p_note: note || null })

// ---------- promotions ----------
export async function listCoupons() {
  return unwrap(await supabase.from('coupons').select('*').order('created_at', { ascending: false }))
}
export async function saveCoupon(c) {
  const row = {
    code: c.code.trim().toUpperCase(), description: c.description || null, discount_type: c.discount_type,
    discount_value: Number(c.discount_value), min_purchase_rwf: Number(c.min_purchase_rwf || 0),
    max_discount_rwf: c.max_discount_rwf ? Number(c.max_discount_rwf) : null,
    starts_at: c.starts_at ? new Date(c.starts_at).toISOString() : null,
    ends_at: c.ends_at ? new Date(c.ends_at).toISOString() : null,
    usage_limit: c.usage_limit ? Number(c.usage_limit) : null,
    per_user_limit: Number(c.per_user_limit || 1), is_active: !!c.is_active,
  }
  if (c.id) unwrap(await supabase.from('coupons').update(row).eq('id', c.id))
  else unwrap(await supabase.from('coupons').insert(row))
}
export async function deleteCoupon(id) { unwrap(await supabase.from('coupons').delete().eq('id', id)) }

// ---------- delivery ----------
export async function listZones() {
  return unwrap(await supabase.from('delivery_zones').select('*').order('sort_order').order('name'))
}
export async function saveZone(z) {
  const row = { name: z.name.trim(), district: z.district.trim(), sector: z.sector?.trim() || null,
    fee_rwf: Number(z.fee_rwf || 0), estimated_time: z.estimated_time || null,
    min_order_rwf: Number(z.min_order_rwf || 0), is_active: !!z.is_active, sort_order: Number(z.sort_order || 0) }
  if (z.id) unwrap(await supabase.from('delivery_zones').update(row).eq('id', z.id))
  else unwrap(await supabase.from('delivery_zones').insert(row))
}
export async function deleteZone(id) { unwrap(await supabase.from('delivery_zones').delete().eq('id', id)) }

export async function listDeliveries({ status = '', page = 1, pageSize = 15 } = {}) {
  let q = supabase.from('deliveries')
    .select('*, order:orders!inner(id,order_number,customer_name,customer_phone,district,sector,address_details,order_status,payment_status)', { count: 'exact' })
    .neq('order.order_status', 'cancelled')
  if (status) q = q.eq('status', status)
  q = q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  return { items: data || [], total: count || 0, pageSize }
}
export async function assignDriver(delivery, { driver_name, driver_phone, notes }) {
  const patch = { driver_name: driver_name || null, driver_phone: driver_phone || null, notes: notes || null }
  if (driver_name && delivery.status === 'pending') { patch.status = 'assigned'; patch.assigned_at = new Date().toISOString() }
  unwrap(await supabase.from('deliveries').update(patch).eq('id', delivery.id))
}

// ---------- engagement ----------
export async function listReviews() {
  return unwrap(await supabase.from('reviews').select('*, product:products(name)').order('created_at', { ascending: false }).limit(200))
}
export async function setReviewApproved(id, approved) { unwrap(await supabase.from('reviews').update({ is_approved: approved }).eq('id', id)) }
export async function deleteReview(id) { unwrap(await supabase.from('reviews').delete().eq('id', id)) }
export async function listMessages() {
  return unwrap(await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200))
}
export async function setMessageHandled(id, handled) { unwrap(await supabase.from('contact_messages').update({ is_handled: handled }).eq('id', id)) }
export async function listSubscribers() {
  return unwrap(await supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }))
}
