import { useState } from 'react'
import { ImageOff } from 'lucide-react'

/** Lazy image with a graceful fallback so a missing file never breaks a layout. */
export default function SafeImg({ src, alt = '', className = '', eager = false, ...p }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div className={`flex items-center justify-center bg-brand/5 text-brand/40 ${className}`} role="img" aria-label={alt}><ImageOff size={28} /></div>
  }
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} className={className} {...p} />
}
