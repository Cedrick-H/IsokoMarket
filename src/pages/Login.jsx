import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import { FormError } from '../components/common/Feedback'
import { useAuth } from '../context/AuthContext'
import useSeo from '../hooks/useSeo'

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="container-x flex min-h-[70vh] items-center justify-center py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

export default function Login() {
  useSeo({ title: 'Log in' })
  const { user, signIn } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const dest = loc.state?.from || '/account'
  if (user) return <Navigate to={dest} replace />
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await signIn(f); nav(dest, { replace: true }) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your orders, addresses and wishlist.">
      <form onSubmit={submit} className="space-y-4">
        <FormError>{err}</FormError>
        <Input label="Email" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <div className="text-right"><Link to="/forgot-password" className="text-xs font-bold text-brand">Forgot password?</Link></div>
        <Button size="lg" className="w-full" loading={busy}>Log in</Button>
      </form>
      <p className="mt-5 text-center text-sm">New here? <Link to="/register" state={loc.state} className="font-bold text-brand">Create an account</Link></p>
    </AuthShell>
  )
}
