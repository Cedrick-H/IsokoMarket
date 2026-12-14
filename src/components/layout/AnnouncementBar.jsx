import { Truck } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

export default function AnnouncementBar() {
  const { announcement } = useSettings()
  if (!announcement) return null
  return (
    <div className="bg-brand-dark px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
      <span className="inline-flex items-center gap-2"><Truck size={15} className="text-brand-lime" />{announcement}</span>
    </div>
  )
}
