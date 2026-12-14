import { supabase, unwrap } from '../lib/supabase'

export async function updateProfile(userId, { full_name, phone }) {
  unwrap(await supabase.from('profiles').update({ full_name, phone }).eq('id', userId))
}

export async function changePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(error.message)
}

export async function listAddresses() {
  return unwrap(await supabase.from('addresses').select('*').order('is_default', { ascending: false }).order('created_at'))
}
export async function saveAddress(userId, a) {
  const row = { ...a, user_id: userId }
  if (row.is_default) await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId)
  if (a.id) unwrap(await supabase.from('addresses').update(row).eq('id', a.id))
  else { delete row.id; unwrap(await supabase.from('addresses').insert(row)) }
}
export async function deleteAddress(id) {
  unwrap(await supabase.from('addresses').delete().eq('id', id))
}

// wishlist (logged-in users)
export async function fetchWishlistIds(userId) {
  const w = unwrap(await supabase.from('wishlists').select('id').eq('user_id', userId).maybeSingle())
  if (!w) return { wishlistId: null, ids: [] }
  const items = unwrap(await supabase.from('wishlist_items').select('product_id').eq('wishlist_id', w.id))
  return { wishlistId: w.id, ids: items.map((i) => i.product_id) }
}
export async function ensureWishlist(userId) {
  const existing = unwrap(await supabase.from('wishlists').select('id').eq('user_id', userId).maybeSingle())
  if (existing) return existing.id
  return unwrap(await supabase.from('wishlists').insert({ user_id: userId }).select('id').single()).id
}
export async function addWishlistItem(wishlistId, productId) {
  const { error } = await supabase.from('wishlist_items').insert({ wishlist_id: wishlistId, product_id: productId })
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message)
}
export async function removeWishlistItem(wishlistId, productId) {
  unwrap(await supabase.from('wishlist_items').delete().eq('wishlist_id', wishlistId).eq('product_id', productId))
}

// notifications
export async function listNotifications(limit = 100) {
  return unwrap(await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(limit))
}
export async function unreadCount() {
  const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false)
  return count || 0
}
export async function markRead(ids) {
  if (!ids.length) return
  unwrap(await supabase.from('notifications').update({ is_read: true }).in('id', ids))
}
export async function deleteNotification(id) {
  unwrap(await supabase.from('notifications').delete().eq('id', id))
}
