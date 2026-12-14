import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { Checkbox, Input } from '../components/common/Fields'
import Button from '../components/common/Button'
import Modal, { ConfirmDialog } from '../components/common/Modal'
import { FormError, ErrorBox, Spinner } from '../components/common/Feedback'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { changePassword, deleteAddress, listAddresses, saveAddress, updateProfile } from '../services/account'
import { cleanPhone, isValidRwPhone } from '../utils/phone'

function ProfileForm() {
  const { user, profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(profile?.full_name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (name.trim().length < 2) return setErr('Enter your full name')
    if (phone && !isValidRwPhone(phone)) return setErr('Enter a valid phone number')
    setBusy(true)
    try { await updateProfile(user.id, { full_name: name.trim(), phone: cleanPhone(phone) }); await refreshProfile(); toast.success('Profile updated') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="card max-w-xl space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-bold">Profile</h2><FormError>{err}</FormError>
      <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
      <Input label="Phone number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Input label="Email" value={user.email} readOnly hint="Email cannot be changed here." />
      <Button loading={busy}>Save changes</Button>
    </form>
  )
}

function PasswordForm() {
  const toast = useToast()
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (pw.length < 8) return setErr('Password must be at least 8 characters')
    if (pw !== pw2) return setErr('Passwords do not match')
    setBusy(true)
    try { await changePassword(pw); toast.success('Password changed'); setPw(''); setPw2('') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="card max-w-xl space-y-4 p-5 sm:p-6" autoComplete="off">
      <h2 className="text-lg font-bold">Change password</h2><FormError>{err}</FormError>
      <Input label="New password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
      <Input label="Confirm new password" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
      <Button loading={busy}>Update password</Button>
    </form>
  )
}

const EMPTY = { label: 'Home', full_name: '', phone: '', district: '', sector: '', cell: '', village: '', details: '', is_default: false }

function Addresses() {
  const { user } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(listAddresses, [])
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault(); setErr('')
    if (!edit.district.trim()) return setErr('District is required')
    setBusy(true)
    try { await saveAddress(user.id, edit); setEdit(null); toast.success('Address saved'); reload() } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value })
  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Saved addresses</h2><Button size="sm" onClick={() => setEdit({ ...EMPTY })}><Plus size={16} /> Add address</Button></div>
      {!data.length ? <p className="card p-6 text-sm text-gray-600">No saved addresses yet.</p> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a.id} className="card p-4 text-sm">
              <div className="flex items-start justify-between"><p className="flex items-center gap-2 font-bold"><MapPin size={16} className="text-brand" />{a.label}{a.is_default && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand-dark">Default</span>}</p>
                <div className="flex gap-1"><button aria-label="Edit" onClick={() => setEdit(a)} className="rounded p-1.5 hover:bg-gray-100"><Pencil size={15} /></button><button aria-label="Delete" onClick={() => setDel(a)} className="rounded p-1.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button></div></div>
              <p className="mt-2 text-gray-700">{a.full_name} {a.phone}</p>
              <p className="text-gray-600">{[a.district, a.sector, a.cell, a.village].filter(Boolean).join(', ')}</p>{a.details && <p className="text-gray-600">{a.details}</p>}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit address' : 'New address'}>
        {edit && <form onSubmit={save} className="space-y-3"><FormError>{err}</FormError>
          <Input label="Label" value={edit.label} onChange={set('label')} />
          <div className="grid gap-3 sm:grid-cols-2"><Input label="Contact name" value={edit.full_name || ''} onChange={set('full_name')} /><Input label="Phone" value={edit.phone || ''} onChange={set('phone')} /></div>
          <Input label="District *" value={edit.district} onChange={set('district')} />
          <div className="grid gap-3 sm:grid-cols-3"><Input label="Sector" value={edit.sector || ''} onChange={set('sector')} /><Input label="Cell" value={edit.cell || ''} onChange={set('cell')} /><Input label="Village" value={edit.village || ''} onChange={set('village')} /></div>
          <Input label="Details" value={edit.details || ''} onChange={set('details')} />
          <Checkbox label="Make this my default address" checked={edit.is_default} onChange={(e) => setEdit({ ...edit, is_default: e.target.checked })} />
          <Button loading={busy} className="w-full">Save address</Button></form>}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete address?" danger confirmLabel="Delete" loading={busy} message="This saved address will be removed."
        onConfirm={async () => { setBusy(true); try { await deleteAddress(del.id); setDel(null); reload() } catch (x) { toast.error(x.message) } finally { setBusy(false) } }} />
    </div>
  )
}

export default function MyAccount() {
  useSeo({ title: 'My account' })
  const { profile, user } = useAuth()
  const [tab, setTab] = useState('profile')
  const tabs = [['profile', 'Profile'], ['addresses', 'Addresses'], ['password', 'Password']]
  return (
    <div className="container-x py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Hello, {profile?.full_name || user.email}</h1>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link to="/account/orders" className="btn btn-outline btn-sm"><Package size={15} /> My orders</Link>
        <Link to="/wishlist" className="btn btn-outline btn-sm">Wishlist</Link>
        <Link to="/account/notifications" className="btn btn-outline btn-sm">Notifications</Link>
      </div>
      <div className="mt-6 flex gap-1 overflow-x-auto border-b" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-bold ${tab === k ? 'border-brand text-brand' : 'border-transparent text-gray-500'}`}>{l}</button>)}
      </div>
      <div className="mt-6">{tab === 'profile' && <ProfileForm />}{tab === 'addresses' && <Addresses />}{tab === 'password' && <PasswordForm />}</div>
    </div>
  )
}
