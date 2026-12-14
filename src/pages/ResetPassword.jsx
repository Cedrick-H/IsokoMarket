import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import { FormError, PageLoader } from '../components/common/Feedback'
import { AuthShell } from './Login'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { changePassword } from '../services/account'
import useSeo from '../hooks/useSeo'

export default function ResetPassword() {
  useSeo({ title: 'Choose a new password' })
  const { user, initializing } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (initializing) return <PageLoader />
  if (!user) return <AuthShell title="Link expired"><p className="text-sm text-gray-600">This reset link is invalid or has expired.</p><Button to="/forgot-password" className="mt-4">Request a new link</Button></AuthShell>
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (pw.length < 8) return setErr('Password must be at least 8 characters')
    if (pw !== pw2) return setErr('Passwords do not match')
    setBusy(true)
    try { await changePassword(pw); toast.success('Password updated'); nav('/account', { replace: true }) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={submit} className="space-y-4"><FormError>{err}</FormError>
        <Input label="New password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        <Input label="Confirm new password" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
        <Button size="lg" className="w-full" loading={busy}>Update password</Button></form>
      <p className="mt-5 text-center text-sm"><Link to="/" className="font-bold text-brand">Back to store</Link></p>
    </AuthShell>
  )
}
