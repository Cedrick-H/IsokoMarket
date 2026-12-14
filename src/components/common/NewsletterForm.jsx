import { useState } from 'react'
import { Send } from 'lucide-react'
import { subscribeNewsletter } from '../../services/catalog'
import { useToast } from '../../context/ToastContext'
import { isEmail } from '../../utils/phone'

export default function NewsletterForm({ compact = false }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const submit = async (e) => {
    e.preventDefault()
    if (!isEmail(email)) return toast.error('Please enter a valid email address')
    setBusy(true)
    try { await subscribeNewsletter(email); toast.success('Thanks for subscribing!'); setEmail('') }
    catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="flex w-full gap-2">
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" aria-label="Email for newsletter"
        className={`min-w-0 flex-1 rounded-xl border-0 px-4 py-2.5 text-sm text-ink placeholder:text-gray-500 focus:ring-2 focus:ring-brand-lime ${compact ? '' : 'py-3'}`} />
      <button disabled={busy} className="btn btn-yellow shrink-0" aria-label="Subscribe"><Send size={16} />{!compact && 'Subscribe'}</button>
    </form>
  )
}
