import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import { FormError } from '../components/common/Feedback'
import { AuthShell } from './Login'
import { useAuth } from '../context/AuthContext'
import useSeo from '../hooks/useSeo'

export default function ForgotPassword() {
  useSeo({ title: 'Forgot password' })
  const { sendReset } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await sendReset(email.trim()); setSent(true) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a link to choose a new password.">
      {sent ? <p className="rounded-xl bg-brand/10 p-4 text-sm text-brand-dark">If an account exists for <strong>{email}</strong>, a reset link is on its way.</p> : (
        <form onSubmit={submit} className="space-y-4"><FormError>{err}</FormError>
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button size="lg" className="w-full" loading={busy}>Send reset link</Button></form>
      )}
      <p className="mt-5 text-center text-sm"><Link to="/login" className="font-bold text-brand">Back to login</Link></p>
    </AuthShell>
  )
}
