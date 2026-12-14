import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchSettings } from '../services/settings'
import { DEFAULT_MERCHANT_CODE, DEFAULT_PAYMENT_STEPS } from '../lib/constants'
import { isConfigured } from '../lib/supabase'

const Ctx = createContext(null)
export const useSettings = () => useContext(Ctx)

export function SettingsProvider({ children }) {
  const [raw, setRaw] = useState({})
  const [loaded, setLoaded] = useState(false)
  const load = useCallback(async () => {
    if (!isConfigured) { setLoaded(true); return }
    try { setRaw(await fetchSettings()) } catch { /* keep defaults */ }
    setLoaded(true)
  }, [])
  useEffect(() => { load() }, [load])

  const value = useMemo(() => ({
    loaded, reload: load, raw,
    storeName: raw.store_name || 'ISOKO FRESH MARKET',
    tagline: raw.tagline || 'Freshness Delivered to Your Door.',
    email: raw.contact_email || '',
    phone: raw.contact_phone || '',
    whatsapp: raw.whatsapp_number || '',
    address: raw.business_address || '',
    hours: raw.opening_hours || '',
    announcement: raw.announcement || '',
    social: raw.social_links || {},
    merchantCode: raw.momo_merchant_code || DEFAULT_MERCHANT_CODE,
    merchantName: raw.momo_merchant_name || 'ISOKO FRESH MARKET',
    paymentSteps: Array.isArray(raw.payment_instructions) && raw.payment_instructions.length ? raw.payment_instructions : DEFAULT_PAYMENT_STEPS,
    deliveryInfo: raw.delivery_info || '',
  }), [raw, loaded, load])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
