import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { addWishlistItem, ensureWishlist, fetchWishlistIds, removeWishlistItem } from '../services/account'

const KEY = 'isoko_wishlist_v1'
const Ctx = createContext(null)
export const useWishlist = () => useContext(Ctx)

const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

export function WishlistProvider({ children }) {
  const { user, initializing } = useAuth()
  const [ids, setIds] = useState(readLocal)
  const wishlistId = useRef(null)

  useEffect(() => {
    if (initializing) return
    let active = true
    ;(async () => {
      if (!user) { wishlistId.current = null; setIds(readLocal()); return }
      try {
        const local = readLocal()
        const wid = await ensureWishlist(user.id)
        wishlistId.current = wid
        for (const pid of local) await addWishlistItem(wid, pid) // merge guest wishlist on login
        if (local.length) localStorage.removeItem(KEY)
        const { ids: remote } = await fetchWishlistIds(user.id)
        if (active) setIds(remote)
      } catch { /* keep local */ }
    })()
    return () => { active = false }
  }, [user, initializing])

  const toggle = useCallback(async (productId) => {
    const has = ids.includes(productId)
    const next = has ? ids.filter((x) => x !== productId) : [...ids, productId]
    setIds(next)
    try {
      if (user && wishlistId.current) {
        if (has) await removeWishlistItem(wishlistId.current, productId)
        else await addWishlistItem(wishlistId.current, productId)
      } else localStorage.setItem(KEY, JSON.stringify(next))
    } catch { setIds(ids) }
    return !has
  }, [ids, user])

  const value = useMemo(() => ({ ids, count: ids.length, has: (id) => ids.includes(id), toggle }), [ids, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
