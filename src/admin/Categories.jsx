import { useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHead, TableWrap } from '../components/admin/AdminUI'
import { Checkbox, Input, Textarea } from '../components/common/Fields'
import { FormError } from '../components/common/Feedback'
import Button from '../components/common/Button'
import Modal, { ConfirmDialog } from '../components/common/Modal'
import ImageUploader from '../components/common/ImageUploader'
import SafeImg from '../components/common/SafeImg'
import useAsync from '../hooks/useAsync'
import { useToast } from '../context/ToastContext'
import { deleteCategory, normalizeCategoryOrder, saveCategory, swapCategoryOrder } from '../services/admin'
import { fetchCategories } from '../services/catalog'
import { categoryImg, removeImages, uploadOptimizedImage } from '../lib/images'
import { categoryVisual } from '../lib/categoryArt'
import { slugify } from '../lib/format'

export default function Categories() {
  const toast = useToast()
  const { data, loading, reload } = useAsync(() => fetchCategories({ includeInactive: true }), [])
  const [edit, setEdit] = useState(null)
  const [file, setFile] = useState(null)
  const [removed, setRemoved] = useState(false)
  const [del, setDel] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const openNew = () => { setFile(null); setRemoved(false); setErr(''); setEdit({ name: '', slug: '', description: '', is_active: true, sort_order: (data?.length || 0) + 1, image_path: null }) }
  const openEdit = (c) => { setFile(null); setRemoved(false); setErr(''); setEdit({ ...c }) }

  const save = async (e) => {
    e.preventDefault()
    if (!edit.name.trim()) return setErr('Name is required')
    if (!edit.slug.trim()) return setErr('Slug is required')
    setBusy(true); setErr('')
    try {
      const row = { ...edit }
      const old = edit.id ? data.find((c) => c.id === edit.id)?.image_path : null
      if (file) { const up = await uploadOptimizedImage('category-images', file); row.image_path = up.path; if (old) await removeImages('category-images', [old]) }
      else if (removed) { row.image_path = null; if (old) await removeImages('category-images', [old]) }
      await saveCategory(row); toast.success('Category saved'); setEdit(null); reload()
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const move = async (i, dir) => {
    const j = i + dir; if (j < 0 || j >= data.length) return
    try { await normalizeCategoryOrder(data); const fresh = await fetchCategories({ includeInactive: true }); await swapCategoryOrder(fresh[i], fresh[j]); reload() } catch (x) { toast.error(x.message) }
  }

  return (
    <div>
      <PageHead title="Categories" subtitle="Add, edit, reorder and delete categories." actions={<Button onClick={openNew}><Plus size={16} /> Add category</Button>} />
      <TableWrap loading={loading} empty={!data?.length && 'No categories yet.'}>
        <thead><tr><th className="th">Order</th><th className="th">Category</th><th className="th">Status</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {data?.map((c, i) => (
            <tr key={c.id}>
              <td className="td"><div className="flex gap-1"><button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-gray-100 disabled:opacity-30"><ArrowUp size={15} /></button><button aria-label="Move down" disabled={i === data.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-gray-100 disabled:opacity-30"><ArrowDown size={15} /></button></div></td>
              <td className="td"><div className="flex items-center gap-3"><div className="h-11 w-11 overflow-hidden rounded-lg bg-gray-100"><SafeImg src={categoryVisual(c)} alt="" className="h-full w-full object-cover" /></div><div><p className="font-bold">{c.name}</p><p className="text-xs text-gray-500">/{c.slug}</p></div></div></td>
              <td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${c.is_active ? 'bg-brand/10 text-brand-dark' : 'bg-gray-100 text-gray-600'}`}>{c.is_active ? 'Active' : 'Hidden'}</span></td>
              <td className="td"><div className="flex justify-end gap-1"><button aria-label="Edit" className="rounded p-2 hover:bg-gray-100" onClick={() => openEdit(c)}><Pencil size={16} /></button><button aria-label="Delete" className="rounded p-2 text-red-600 hover:bg-red-50" onClick={() => setDel(c)}><Trash2 size={16} /></button></div></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit category' : 'New category'}>
        {edit && <form onSubmit={save} className="space-y-4"><FormError>{err}</FormError>
          <Input label="Name *" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : slugify(e.target.value) })} />
          <Input label="Slug *" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })} />
          <Textarea label="Description" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} rows={2} />
          <ImageUploader label="Category image" value={categoryImg(edit.image_path)} onChange={(f, r) => { setFile(f); setRemoved(r) }} />
          <Checkbox label="Active (visible in shop)" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy}>Save</Button></div></form>}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger loading={busy} title="Delete category?" confirmLabel="Delete"
        message={`“${del?.name}” will be deleted. A category that still has products cannot be deleted: move or delete those products first.`}
        onConfirm={async () => { setBusy(true); try { await deleteCategory(del); toast.success('Category deleted'); setDel(null); reload() } catch (e) { toast.error(e.message); setDel(null) } finally { setBusy(false) } }} />
    </div>
  )
}
