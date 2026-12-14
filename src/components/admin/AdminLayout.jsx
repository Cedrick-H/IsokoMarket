import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, Navigate } from 'react-router-dom'
import { Boxes, CreditCard, LayoutDashboard, LogOut, Menu, MessageSquare, Package, Settings, ShoppingBag, Tags, Ticket, Truck, Users, X, ExternalLink } from 'lucide-react'
import logo from '../../assets/logo.svg'
import { useAuth } from '../../context/AuthContext'
import { PageLoader } from '../common/Feedback'

const ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, admin: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, admin: true },
  { to: '/admin/products', label: 'Products', icon: Package, admin: true },
  { to: '/admin/categories', label: 'Categories', icon: Tags, admin: true },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes, admin: true },
  { to: '/admin/delivery', label: 'Delivery', icon: Truck },
  { to: '/admin/customers', label: 'Customers', icon: Users, admin: true },
  { to: '/admin/promotions', label: 'Promotions', icon: Ticket, admin: true },
  { to: '/admin/feedback', label: 'Reviews & Messages', icon: MessageSquare, admin: true },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings, admin: true },
]

export default function AdminLayout() {
  const { isAdmin, profile, user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const items = ITEMS.filter((i) => !i.admin || isAdmin)
  const allowed = items.some((i) => (i.end ? loc.pathname === i.to : loc.pathname.startsWith(i.to)))
  if (!allowed) return <Navigate to={isAdmin ? '/admin' : '/admin/orders'} replace />

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand text-white' : 'text-white/80 hover:bg-white/10'}`}>
          <i.icon size={18} />{i.label}</NavLink>
      ))}
    </nav>
  )
  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-brand-dark lg:flex">
        <div className="m-4 rounded-xl bg-white p-2"><img src={logo} alt="ISOKO FRESH MARKET" className="mx-auto h-10" /></div>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-brand-dark">
            <div className="flex items-center justify-between p-4"><span className="font-extrabold text-white">Admin</span><button onClick={() => setOpen(false)} aria-label="Close menu" className="text-white"><X /></button></div>{nav}</aside></div>
      )}
      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-white px-4">
          <button className="rounded-lg p-2 hover:bg-gray-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <p className="text-sm font-bold">{isAdmin ? 'Administrator' : 'Staff'}<span className="ml-2 hidden font-normal text-gray-500 sm:inline">{profile?.full_name || user?.email}</span></p>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/" className="btn btn-ghost btn-sm"><ExternalLink size={14} /> View store</Link>
            <button onClick={signOut} className="btn btn-ghost btn-sm text-red-600"><LogOut size={14} /> Log out</button>
          </div>
        </header>
        <main className="p-4 sm:p-6"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      </div>
    </div>
  )
}
