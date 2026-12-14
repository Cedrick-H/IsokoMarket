import { useSearchParams } from 'react-router-dom'
import useAsync from './useAsync'
import { getOrderDetails } from '../services/orders'
import { getGuestToken, rememberGuestOrder } from '../lib/guestOrders'
import { useAuth } from '../context/AuthContext'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Loads one order the current visitor is allowed to see (owner login or guest token). */
export default function useOrder(orderNumber) {
  const [params] = useSearchParams()
  const { initializing, user } = useAuth()
  const urlToken = params.get('t')
  const token = (urlToken && UUID.test(urlToken) ? urlToken : null) || getGuestToken(orderNumber)
  if (urlToken && UUID.test(urlToken)) rememberGuestOrder(orderNumber, urlToken)
  const state = useAsync(async () => {
    if (initializing) return undefined
    const d = await getOrderDetails(orderNumber, token)
    return d || null
  }, [orderNumber, token, initializing, user?.id])
  return { ...state, loading: state.loading || initializing, token }
}
