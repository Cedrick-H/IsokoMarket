import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBasket, Trash2 } from 'lucide-react'
import CartItemRow from '../components/cart/CartItemRow'
import { SummaryRows } from '../components/checkout/OrderSummary'
import Button from '../components/common/Button'
import { EmptyState } from '../components/common/Feedback'
import { useCart } from '../context/CartContext'
import useSeo from '../hooks/useSeo'

export default function Cart() {
  useSeo({ title: 'Shopping cart' })
  const cart = useCart()
  const nav = useNavigate()
  if (!cart.items.length) {
    return <EmptyState icon={ShoppingBasket} title="Your cart is empty" text="Add some fresh products to get started." action={<Button to="/shop">Start shopping</Button>} />
  }
  const hasUnavailable = cart.items.some((i) => i.unavailable)
  return (
    <div className="container-x py-8">
      <div className="mb-6 flex items-end justify-between"><h1 className="text-2xl font-extrabold sm:text-3xl">Shopping cart</h1>
        <button onClick={cart.clear} className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline"><Trash2 size={15} /> Clear cart</button></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="card divide-y">{cart.items.map((i) => <CartItemRow key={i.product_id} item={i} />)}</ul>
        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">Order summary</h2>
          <p className="text-xs text-gray-500">{cart.count} item{cart.count === 1 ? '' : 's'}</p>
          <SummaryRows subtotal={cart.subtotal} savings={cart.savings} delivery={null} total={cart.subtotal} deliveryLabel="Calculated at checkout" />
          {hasUnavailable && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">Remove unavailable items to continue.</p>}
          <Button size="lg" className="w-full" disabled={hasUnavailable || cart.count === 0} onClick={() => nav('/checkout')}>Proceed to checkout</Button>
          <Link to="/shop" className="block text-center text-sm font-semibold text-brand hover:underline">Continue shopping</Link>
          <p className="text-xs text-gray-500">Prices and stock are re-checked when you place your order.</p>
        </aside>
      </div>
    </div>
  )
}
