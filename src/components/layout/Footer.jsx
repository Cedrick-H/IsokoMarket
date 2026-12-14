import { Link } from 'react-router-dom'
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Twitter } from 'lucide-react'
import logo from '../../assets/logo.svg'
import { useSettings } from '../../context/SettingsContext'
import NewsletterForm from '../common/NewsletterForm'

export function MomoBadge({ className = '' }) {
  return <span className={`inline-flex items-center gap-1 rounded-md bg-[#FFCC00] px-2 py-1 text-xs font-extrabold text-black ${className}`}>MTN <span className="rounded bg-black px-1 text-[#FFCC00]">MoMo</span></span>
}

export default function Footer() {
  const s = useSettings()
  const socials = [['facebook', Facebook], ['instagram', Instagram], ['twitter', Twitter]]
  return (
    <footer className="mt-16 bg-brand-dark text-white/90">
      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="inline-block rounded-xl bg-white p-2"><img src={logo} alt={s.storeName} className="h-12" /></div>
          <p className="mt-4 max-w-xs text-sm text-white/75">{s.tagline} Fresh fruits, vegetables, groceries and everyday essentials at affordable prices.</p>
          <div className="mt-4 flex gap-2">
            {socials.filter(([k]) => s.social?.[k]).map(([k, Icon]) => (
              <a key={k} href={s.social[k]} target="_blank" rel="noreferrer" aria-label={k} className="rounded-full bg-white/10 p-2.5 hover:bg-brand-lime hover:text-ink"><Icon size={18} /></a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-brand-lime">Shop</h3>
          <ul className="space-y-2 text-sm">
            {[['/shop', 'All products'], ['/categories', 'Categories'], ['/offers', 'Special offers'], ['/wishlist', 'Wishlist'], ['/cart', 'Cart']].map(([to, l]) => <li key={to}><Link className="hover:text-brand-lime" to={to}>{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-brand-lime">Help</h3>
          <ul className="space-y-2 text-sm">
            {[['/track', 'Track an order'], ['/account/orders', 'My orders'], ['/faq', 'FAQ'], ['/contact', 'Contact us'], ['/about', 'About us'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms & conditions']].map(([to, l]) => <li key={to}><Link className="hover:text-brand-lime" to={to}>{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-brand-lime">Contact</h3>
          <ul className="space-y-3 text-sm">
            {s.address && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-lime" />{s.address}</li>}
            {s.phone && <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-brand-lime" /><a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></li>}
            {s.email && <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-brand-lime" /><a href={`mailto:${s.email}`} className="break-all">{s.email}</a></li>}
            {s.hours && <li className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-brand-lime" />{s.hours}</li>}
          </ul>
          <div className="mt-5"><NewsletterForm compact /></div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/70 sm:flex-row">
          <p>© {new Date().getFullYear()} {s.storeName}. All rights reserved.</p>
          <p className="flex items-center gap-2">We accept <MomoBadge /> merchant code <strong className="text-white">{s.merchantCode}</strong></p>
        </div>
      </div>
    </footer>
  )
}
