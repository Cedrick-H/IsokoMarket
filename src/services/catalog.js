import { supabase, unwrap } from '../lib/supabase'
import { PAGE_SIZE } from '../lib/constants'

const PRODUCT_SELECT = '*, category:categories(id,name,slug)'
const clean = (q) => String(q || '').replace(/[,()%*\\:"']/g, ' ').replace(/\s+/g, ' ').trim()

export async function fetchCategories({ includeInactive = false } = {}) {
  let q = supabase.from('categories').select('*').order('sort_order').order('name')
  if (!includeInactive) q = q.eq('is_active', true)
  return unwrap(await q)
}

export async function listProducts({
  search = '', categoryId = null, minPrice = null, maxPrice = null, inStock = false,
  onSale = false, bestSeller = false, featured = false, sort = 'newest', page = 1, pageSize = PAGE_SIZE,
} = {}) {
  let q = supabase.from('products').select(PRODUCT_SELECT, { count: 'exact' }).eq('is_active', true)

  const term = clean(search)
  if (term) {
    const cats = unwrap(await supabase.from('categories').select('id').ilike('name', `%${term}%`).eq('is_active', true))
    const parts = [`name.ilike.%${term}%`, `description.ilike.%${term}%`]
    if (cats.length) parts.push(`category_id.in.(${cats.map((c) => c.id).join(',')})`)
    q = q.or(parts.join(','))
  }
  if (categoryId) q = q.eq('category_id', categoryId)
  if (minPrice != null && minPrice !== '') q = q.gte('effective_price_rwf', Number(minPrice))
  if (maxPrice != null && maxPrice !== '') q = q.lte('effective_price_rwf', Number(maxPrice))
  if (inStock) q = q.gt('stock_quantity', 0)
  if (onSale) q = q.not('discount_price_rwf', 'is', null)
  if (bestSeller) q = q.eq('is_best_seller', true)
  if (featured) q = q.eq('is_featured', true)

  const sorts = {
    newest: ['created_at', false], price_asc: ['effective_price_rwf', true],
    price_desc: ['effective_price_rwf', false], name_asc: ['name', true],
  }
  const [col, asc] = sorts[sort] || sorts.newest
  q = q.order(col, { ascending: asc }).order('id')
  const from = (page - 1) * pageSize
  q = q.range(from, from + pageSize - 1)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  return { items: data || [], total: count || 0, pageSize }
}

export async function getProductBySlug(slug) {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT + ', images:product_images(*)')
    .eq('slug', slug).eq('is_active', true).maybeSingle()
  if (error) throw new Error(error.message)
  if (data?.images) data.images.sort((a, b) => a.sort_order - b.sort_order)
  return data
}

export async function getProductsByIds(ids) {
  if (!ids.length) return []
  return unwrap(await supabase.from('products').select(PRODUCT_SELECT).in('id', ids))
}

export async function relatedProducts(product, limit = 4) {
  if (!product.category_id) return []
  return unwrap(await supabase.from('products').select(PRODUCT_SELECT).eq('is_active', true)
    .eq('category_id', product.category_id).neq('id', product.id).limit(limit))
}

/** Best sellers = real sales first (paid orders), topped up with products flagged by the admin. */
export async function getBestSellers(limit = 8) {
  const { data: sales } = await supabase.rpc('get_best_sellers', { p_limit: limit })
  let items = []
  if (sales?.length) {
    const rows = await getProductsByIds(sales.map((s) => s.product_id))
    const order = new Map(sales.map((s, i) => [s.product_id, i]))
    items = rows.filter((p) => p.is_active).sort((a, b) => order.get(a.id) - order.get(b.id))
  }
  if (items.length < limit) {
    const flagged = unwrap(await supabase.from('products').select(PRODUCT_SELECT).eq('is_active', true)
      .eq('is_best_seller', true).limit(limit))
    const have = new Set(items.map((p) => p.id))
    items = items.concat(flagged.filter((p) => !have.has(p.id))).slice(0, limit)
  }
  return items
}

export async function getProductReviews(productId) {
  return unwrap(await supabase.from('reviews').select('*').eq('product_id', productId).eq('is_approved', true)
    .order('created_at', { ascending: false }).limit(20))
}

export async function getTestimonials(limit = 6) {
  return unwrap(await supabase.from('reviews').select('*, product:products(name,slug)').eq('is_approved', true)
    .gte('rating', 4).not('comment', 'is', null).order('created_at', { ascending: false }).limit(limit))
}

export async function canReview(productId) {
  const { data } = await supabase.rpc('has_purchased', { p_product: productId })
  return Boolean(data)
}

export async function submitReview({ productId, userId, authorName, rating, title, comment }) {
  unwrap(await supabase.from('reviews').insert({
    product_id: productId, user_id: userId, author_name: authorName, rating, title: title || null, comment: comment || null,
  }))
}

export async function subscribeNewsletter(email) {
  unwrap(await supabase.rpc('subscribe_newsletter', { p_email: email }))
}

export async function sendContactMessage(m) {
  unwrap(await supabase.rpc('send_contact_message', {
    p_name: m.name, p_email: m.email, p_phone: m.phone, p_subject: m.subject, p_message: m.message,
  }))
}
