import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { getProductsByIds } from '../services/catalog'
import { effectivePrice } from '../lib/format'
import { isConfigured } from '../lib/supabase'

const KEY = 'isoko_cart_v1'
const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)

const snapshot = (p) => ({
  product_id: p.id, slug: p.slug, name: p.name, unit: p.unit,
  price: p.price_rwf, discount: p.discount_price_rwf ?? null, image: p.thumb_path || p.image_path || null,
  stock: p.stock_quantity, unavailable: false,
})

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}

function reducer(state, a) {
  switch (a.type) {
    case 'add': {
      const found = state.find((i) => i.product_id === a.item.product_id)
      const max = a.item.stock
      if (found) return state.map((i) => i.product_id === found.product_id ? { ...i, ...a.item, quantity: Math.min(i.quantity + a.qty, max) } : i)
      return [...state, { ...a.item, quantity: Math.min(a.qty, max) }]
    }
    case 'set': return state.map((i) => i.product_id === a.id ? { ...i, quantity: Math.max(1, Math.min(a.qty, i.stock || 1)) } : i)
    case 'remove': return state.filter((i) => i.product_id !== a.id)
    case 'clear': return []
    case 'sync': return a.items
    default: return state
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, undefined, load)
  const syncing = useRef(false)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ } }, [items])

  // keep tabs in sync
  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY) dispatch({ type: 'sync', items: load() }) }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /** Re-read prices/stock from Supabase (display only: the server re-validates at checkout). */
  const refresh = useCallback(async () => {
    if (!isConfigured || syncing.current) return
    const current = load()
    if (!current.length) return
    syncing.current = true
    try {
      const fresh = await getProductsByIds(current.map((i) => i.product_id))
      const map = new Map(fresh.map((p) => [p.id, p]))
      const next = current.map((i) => {
        const p = map.get(i.product_id)
        if (!p || !p.is_active) return { ...i, unavailable: true }
        const s = snapshot(p)
        return { ...i, ...s, quantity: Math.max(1, Math.min(i.quantity, s.stock || 1)), unavailable: s.stock <= 0 }
      })
      dispatch({ type: 'sync', items: next })
    } catch { /* offline: keep what we have */ } finally { syncing.current = false }
  }, [])
  useEffect(() => { refresh() }, [refresh])

  const api = useMemo(() => {
    const priced = items.map((i) => ({ ...i, unitPrice: i.discount != null && i.discount < i.price ? i.discount : i.price }))
    const subtotal = priced.reduce((s, i) => s + (i.unavailable ? 0 : i.unitPrice * i.quantity), 0)
    const savings = priced.reduce((s, i) => s + (i.unavailable ? 0 : (i.price - i.unitPrice) * i.quantity), 0)
    return {
      items: priced, refresh,
      count: priced.reduce((s, i) => s + (i.unavailable ? 0 : i.quantity), 0),
      subtotal, savings,
      has: (id) => items.some((i) => i.product_id === id),
      qtyOf: (id) => items.find((i) => i.product_id === id)?.quantity || 0,
      add: (product, qty = 1) => dispatch({ type: 'add', item: snapshot(product), qty }),
      setQty: (id, qty) => dispatch({ type: 'set', id, qty }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
      effectivePrice,
    }
  }, [items, refresh])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
