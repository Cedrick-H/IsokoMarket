import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import AnnouncementBar from './AnnouncementBar'
import Header from './Header'
import Footer from './Footer'
import { PageLoader } from '../common/Feedback'
import { useSettings } from '../../context/SettingsContext'

export default function Layout() {
  const { pathname } = useLocation()
  const { whatsapp, storeName } = useSettings()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main className="flex-1"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      <Footer />
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${storeName}, I need help with my order.`)}`}
          target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="fixed bottom-4 right-4 z-30 rounded-full bg-[#25D366] p-3.5 text-white shadow-lift transition hover:scale-105"><MessageCircle /></a>
      )}
    </div>
  )
}
