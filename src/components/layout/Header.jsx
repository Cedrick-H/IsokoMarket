import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, Heart, LogOut, Menu, Package, Search, Settings, ShoppingCart, User, X, LayoutDashboard } from 'lucide-react'
import logo from '../../assets/logo.svg'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useSettings } from '../../context/SettingsContext'
import { unreadCount } from '../../services/account'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/categories', label: 'Categories' },
  { to: '/offers', label: 'Special Offers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

function useUnread(user) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!user) { setN(0); return undefined }
    let stop = false
    const tick = () => unreadCount().then((c) => !stop && setN(c)).catch(() => {})
    tick()
    const id = setInterval(tick, 60000)
    window.addEventListener('notifications-changed', tick)
    return () => { stop = true; clearInterval(id); window.removeEventListener('notifications-changed', tick) }
  }, [user])
  return n
}

function IconLink({ to, label, count, children }) {
  return (
    <Link to={to} aria-label={label} className="relative rounded-xl p-2.5 text-ink transition hover:bg-brand/10">
      {children}
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1 text-[11px] font-extrabold text-ink">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}

export default function Header() {
  const { user, profile, isStaff, signOut } = useAuth()
  const { count } = useCart()
  const wishlist = useWishlist()
  const { storeName } = useSettings()
  const unread = useUnread(user)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const submit = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
    setSearchOpen(false); setOpen(false)
  }

  const searchForm = (
    <form onSubmit={submit} role="search" className="relative w-full">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fruits, vegetables, groceries…"
        aria-label="Search products" className="w-full rounded-full border border-gray-200 bg-surface py-2.5 pl-5 pr-12 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
      <button aria-label="Search" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-brand p-2 text-white hover:bg-brand-dark"><Search size={16} /></button>
    </form>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-3 lg:h-20 lg:gap-6">
        <button className="rounded-xl p-2 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
        <Link to="/" className="shrink-0" aria-label={`${storeName} home`}>
          <img src={logo} alt={storeName} className="h-10 w-auto lg:h-14" />
        </Link>
        <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand/10 text-brand-dark' : 'text-ink hover:text-brand'}`}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="mx-2 hidden max-w-md flex-1 md:block">{searchForm}</div>
        <div className="ml-auto flex items-center gap-0.5">
          <button className="rounded-xl p-2.5 hover:bg-brand/10 md:hidden" aria-label="Search" onClick={() => setSearchOpen((s) => !s)}><Search size={22} /></button>
          <IconLink to="/wishlist" label="Wishlist" count={wishlist.count}><Heart size={22} /></IconLink>
          {user && <IconLink to="/account/notifications" label="Notifications" count={unread}><Bell size={22} /></IconLink>}
          <div className="relative" ref={menuRef}>
            <button onClick={() => (user ? setMenu((m) => !m) : navigate('/login'))} aria-label="Account" aria-expanded={menu}
              className="rounded-xl p-2.5 hover:bg-brand/10"><User size={22} /></button>
            {menu && user && (
              <div className="absolute right-0 top-12 w-60 animate-fadeUp overflow-hidden rounded-2xl border bg-white py-2 shadow-lift">
                <div className="border-b px-4 pb-2 text-sm"><p className="truncate font-bold">{profile?.full_name || 'My account'}</p><p className="truncate text-xs text-gray-500">{user.email}</p></div>
                {[{ to: '/account', icon: Settings, label: 'My Account' }, { to: '/account/orders', icon: Package, label: 'My Orders' },
                  { to: '/account/notifications', icon: Bell, label: 'Notifications' }].map((i) => (
                  <Link key={i.to} to={i.to} onClick={() => setMenu(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-brand/5"><i.icon size={16} />{i.label}</Link>
                ))}
                {isStaff && <Link to="/admin" onClick={() => setMenu(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand/5"><LayoutDashboard size={16} />Admin dashboard</Link>}
                <button onClick={() => { setMenu(false); signOut().then(() => navigate('/')) }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />Log out</button>
              </div>
            )}
          </div>
          <IconLink to="/cart" label={`Cart, ${count} items`} count={count}><ShoppingCart size={22} /></IconLink>
        </div>
      </div>
      {searchOpen && <div className="container-x pb-3 md:hidden">{searchForm}</div>}

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-4/5 max-w-xs animate-fadeUp flex-col bg-white p-5 shadow-lift">
            <div className="mb-6 flex items-center justify-between">
              <img src={logo} alt={storeName} className="h-10" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 hover:bg-gray-100"><X /></button>
            </div>
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
                  className={({ isActive }) => `rounded-xl px-4 py-3 text-base font-semibold ${isActive ? 'bg-brand/10 text-brand-dark' : ''}`}>{n.label}</NavLink>
              ))}
              <NavLink to="/track" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-base font-semibold">Track an order</NavLink>
              <NavLink to="/faq" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-base font-semibold">FAQ</NavLink>
            </nav>
            <div className="mt-auto flex gap-2 pt-6">
              {user ? <Link to="/account" onClick={() => setOpen(false)} className="btn btn-primary flex-1">My account</Link>
                : <><Link to="/login" onClick={() => setOpen(false)} className="btn btn-outline flex-1">Log in</Link><Link to="/register" onClick={() => setOpen(false)} className="btn btn-primary flex-1">Sign up</Link></>}
            </div>
          </aside>
        </div>
      )}
    </header>
  )
}
