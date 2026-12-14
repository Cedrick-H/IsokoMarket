import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import { FormError } from '../components/common/Feedback'
import { AuthShell } from './Login'
import { useAuth } from '../context/AuthContext'
import { isEmail, isValidRwPhone, cleanPhone } from '../utils/phone'
import useSeo from '../hooks/useSeo'

export default function Register() {
  useSeo({ title: 'Create account' })
  const { user, signUp } = useAuth()
  const loc = useLocation()
  const [f, setF] = useState({ fullName: '', phone: '', email: '', password: '', confirm: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  if (user) return <Navigate to={loc.state?.from || '/account'} replace />
  if (done) return (
    <AuthShell title="Check your email">
      <div className="text-center"><MailCheck className="mx-auto text-brand" size={44} />
        <p className="mt-3 text-sm text-gray-700">We sent a confirmation link to <strong>{f.email}</strong>. Open it, then log in.</p>
        <Button to="/login" className="mt-5">Go to login</Button></div>
    </AuthShell>
  )
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (f.fullName.trim().length < 2) return setErr('Enter your full name')
    if (!isValidRwPhone(f.phone)) return setErr('Enter a valid phone number, e.g. 0788 123 456')
    if (!isEmail(f.email)) return setErr('Enter a valid email address')
    if (f.password.length < 8) return setErr('Password must be at least 8 characters')
    if (f.password !== f.confirm) return setErr('Passwords do not match')
    setBusy(true)
    try {
      const r = await signUp({ email: f.email.trim(), password: f.password, fullName: f.fullName.trim(), phone: cleanPhone(f.phone) })
      if (r.needsConfirmation) setDone(true)
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Create your account" subtitle="Save addresses, track orders and build a wishlist.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError>{err}</FormError>
        <Input label="Full name" value={f.fullName} onChange={set('fullName')} autoComplete="name" />
        <Input label="Phone number" type="tel" value={f.phone} onChange={set('phone')} placeholder="07XX XXX XXX" autoComplete="tel" />
        <Input label="Email" type="email" value={f.email} onChange={set('email')} autoComplete="email" />
        <Input label="Password" type="password" value={f.password} onChange={set('password')} autoComplete="new-password" hint="At least 8 characters" />
        <Input label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" />
        <Button size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
      <p className="mt-5 text-center text-sm">Already have an account? <Link to="/login" state={loc.state} className="font-bold text-brand">Log in</Link></p>
    </AuthShell>
  )
}
