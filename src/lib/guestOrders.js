// Guests keep a private tracking token per order in this browser so they can come back to it.
const KEY = 'isoko_guest_orders_v1'
export function rememberGuestOrder(orderNumber, token) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}')
    all[orderNumber] = token
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch { /* storage unavailable */ }
}
export function getGuestToken(orderNumber) {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}')[orderNumber] || null } catch { return null }
}
export function listGuestOrders() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
