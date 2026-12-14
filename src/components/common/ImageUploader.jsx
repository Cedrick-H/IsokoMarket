import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'

/**
 * Pick an image, preview it before upload, and let the parent upload on save.
 * value: existing public URL (or null).  onChange(file|null, removed:boolean)
 */
export default function ImageUploader({ label = 'Image', value, onChange, hint }) {
  const [preview, setPreview] = useState(null)
  const [removed, setRemoved] = useState(false)
  const input = useRef(null)
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const pick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { alert('Please choose a JPG, PNG or WebP image'); return }
    setPreview(URL.createObjectURL(f)); setRemoved(false); onChange(f, false)
  }
  const clear = () => { setPreview(null); setRemoved(true); onChange(null, true); if (input.current) input.current.value = '' }
  const shown = preview || (removed ? null : value)

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">
          {shown ? <img src={shown} alt="Preview" className="h-full w-full object-cover" /> : <ImagePlus className="text-gray-400" />}
        </div>
        <div className="space-y-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-dark" />
          {shown && <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><Trash2 size={14} /> Remove image</button>}
          {hint && <p className="text-xs text-gray-500">{hint}</p>}
        </div>
      </div>
    </div>
  )
}
