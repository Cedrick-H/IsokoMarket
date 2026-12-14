import { supabase, unwrap } from '../lib/supabase'

export async function fetchDeliveryZones() {
  return unwrap(await supabase.from('delivery_zones').select('*').eq('is_active', true).order('sort_order').order('name'))
}

export async function validateCoupon(code, subtotal) {
  return unwrap(await supabase.rpc('validate_coupon', { p_code: code, p_subtotal: subtotal }))
}

/** Server re-prices everything. The client only sends product ids + quantities. */
export async function createOrder({ items, customer, zoneId, couponCode, idempotencyKey }) {
  return unwrap(await supabase.rpc('create_order', {
    p_items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
    p_customer: customer,
    p_zone_id: zoneId,
    p_coupon_code: couponCode || null,
    p_idempotency_key: idempotencyKey,
  }))
}

export async function getOrderDetails(orderNumber, token = null) {
  return unwrap(await supabase.rpc('get_order_details', { p_order_number: orderNumber, p_token: token || null }))
}

export async function submitPayment({ orderNumber, token, phone, reference, amount, screenshotPath }) {
  return unwrap(await supabase.rpc('submit_payment', {
    p_order_number: orderNumber, p_token: token || null, p_phone: phone, p_ref: reference,
    p_amount: Number(amount), p_screenshot: screenshotPath || null,
  }))
}

export async function cancelMyOrder(orderNumber, token) {
  return unwrap(await supabase.rpc('cancel_my_order', { p_order_number: orderNumber, p_token: token || null }))
}

export async function listMyOrders() {
  return unwrap(await supabase.from('orders').select('*, items:order_items(product_name,quantity)')
    .order('created_at', { ascending: false }))
}
