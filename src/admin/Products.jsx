import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, ImagePlus, X } from 'lucide-react'
import { PageHead, SearchBox, TableWrap } from '../components/admin/AdminUI'
import { Checkbox, Input, Select, Textarea } from '../components/common/Fields'
import { FormError } from '../components/common/Feedback'
import Button from '../components/common/Button'
import Modal, { ConfirmDialog } from '../components/common/Modal'
import Pagination from '../components/common/Pagination'
import ImageUploader from '../components/common/ImageUploader'
import SafeImg from '../components/common/SafeImg'
import useAsync from '../hooks/useAsync'
import useDebounce from '../hooks/useDebounce'
import { useToast } from '../context/ToastContext'
import { addProductImage, adminGetProduct, adminListProducts, deleteProduct, deleteProductImage, saveProduct } from '../services/admin'
import { fetchCategories } from '../services/catalog'
import { productImg, removeImages, uploadOptimizedImage } from '../lib/images'
import { formatRWF, slugify } from '../lib/format'
import { UNITS } from '../lib/constants'

const EMPTY = { name: '', slug: '', sku: '', description: '', category_id: '', price_rwf: '', discount_price_rwf: '', unit: 'kg', stock_quantity: 0, low_stock_threshold: 10, is_featured: false, is_best_seller: false, is_active: true }

function ProductForm({ initial, categories, onClose, onSaved }) {
  const toast = useToast()
  const [p, setP] = useState(initial)
  const [file, setFile] = useState(null)
  const [removed, setRemoved] = useState(false)
  const [extra, setExtra] = useState(initial.images || [])
  const [slugTouched, setSlugTouched] = useState(!!initial.id)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setP((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const validate = () => {
    if (!p.name.trim()) return 'Product name is required'
    if (!p.sku.trim()) return 'SKU is required'
    if (!p.slug.trim()) return 'Slug is required'
    if (!(Number(p.price_rwf) >= 0) || p.price_rwf === '') return 'Enter a valid regular price'
    if (p.discount_price_rwf !== '' && p.discount_price_rwf != null && !(Number(p.discount_price_rwf) < Number(p.price_rwf))) return 'Discount price must be lower than the regular price'
    if (!p.id && !(Number(p.stock_quantity) >= 0)) return 'Stock cannot be negative'
    return ''
  }

  const save = async (e) => {
    e.preventDefault()
    const v = validate(); if (v) return setErr(v)
    setErr(''); setBusy(true)
    try {
      const row = { ...p }
      const oldMain = [initial.image_path, initial.thumb_path]
      if (file) { const up = await uploadOptimizedImage('product-images', file, 'main'); row.image_path = up.path; row.thumb_path = up.thumbPath }
      else if (removed) { row.image_path = null; row.thumb_path = null }
      const id = await saveProduct(row)
      if ((file || removed) && initial.id) await removeImages('product-images', oldMain)
      toast.success(p.id ? 'Product updated' : 'Product created')
      if (!p.id) { const fresh = await adminGetProduct(id); setP(fresh); setExtra([]); setFile(null); setRemoved(false); toast.info('You can now add more images.'); onSaved(false) }
      else onSaved(true)
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  const addExtra = async (e) => {
    const files = [...(e.target.files || [])]; e.target.value = ''
    if (!files.length || !p.id) return
    setBusy(true)
    try {
      for (let i = 0; i < files.length; i++) {
        const up = await uploadOptimizedImage('product-images', files[i], 'extra')
        await addProductImage(p.id, up, extra.length + i)
      }
      setExtra((await adminGetProduct(p.id)).images || []); toast.success('Images added')
    } catch (x) { toast.error(x.message) } finally { setBusy(false) }
  }
  const delExtra = async (img) => {
    try { await deleteProductImage(img); setExtra((x) => x.filter((i) => i.id !== img.id)) } catch (x) { toast.error(x.message) }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <FormError>{err}</FormError>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Product name *" value={p.name} onChange={(e) => { const name = e.target.value; setP((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) })) }} />
        <Input label="URL slug *" value={p.slug} onChange={(e) => { setSlugTouched(true); setP({ ...p, slug: slugify(e.target.value) }) }} />
        <Input label="SKU *" value={p.sku} onChange={set('sku')} />
        <Select label="Category" value={p.category_id || ''} onChange={set('category_id')}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Input label="Regular price (RWF) *" type="number" min="0" value={p.price_rwf} onChange={set('price_rwf')} />
        <Input label="Discount price (RWF)" type="number" min="0" value={p.discount_price_rwf ?? ''} onChange={set('discount_price_rwf')} hint="Leave empty for no discount" />
        <Select label="Unit of measurement" value={p.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</Select>
        <Input label="Low-stock alert at" type="number" min="0" value={p.low_stock_threshold} onChange={set('low_stock_threshold')} />
        {p.id ? <Input label="Current stock" value={p.stock_quantity} readOnly hint="Change stock from Inventory so every movement is tracked." />
          : <Input label="Opening stock" type="number" min="0" value={p.stock_quantity} onChange={set('stock_quantity')} />}
      </div>
      <Textarea label="Description" rows={4} value={p.description || ''} onChange={set('description')} />
      <div className="flex flex-wrap gap-5">
        <Checkbox label="Active (visible in shop)" checked={p.is_active} onChange={set('is_active')} />
        <Checkbox label="Featured" checked={p.is_featured} onChange={set('is_featured')} />
        <Checkbox label="Best seller (manual flag)" checked={p.is_best_seller} onChange={set('is_best_seller')} />
      </div>
      <ImageUploader label="Main image" value={productImg(p.image_path)} hint="Automatically compressed to WebP before upload." onChange={(f, r) => { setFile(f); setRemoved(r) }} />
      {p.id ? (
        <div>
          <span className="label">Additional images</span>
          <div className="flex flex-wrap gap-3">
            {extra.map((img) => (
              <div key={img.id} className="relative h-20 w-20 overflow-hidden rounded-xl border"><SafeImg src={productImg(img.thumb_path || img.path)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => delExtra(img)} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-white p-1 text-red-600 shadow"><X size={12} /></button></div>
            ))}
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-gray-300 text-gray-400 hover:border-brand hover:text-brand"><ImagePlus />
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={addExtra} /></label>
          </div>
        </div>
      ) : <p className="text-xs text-gray-500">Save the product first to add additional images.</p>}
      <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="ghost" onClick={onClose}>Close</Button><Button loading={busy}>{p.id ? 'Save changes' : 'Create product'}</Button></div>
    </form>
  )
}

export default function Products() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const q = useDebounce(search)
  const [category, setCategory] = useState('')
  const [low, setLow] = useState(false)
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const cats = useAsync(() => fetchCategories({ includeInactive: true }), [])
  const list = useAsync(() => adminListProducts({ search: q, categoryId: category, lowStock: low, page }), [q, category, low, page])
  useEffect(() => setPage(1), [q, category, low])

  const open = async (p) => { try { setEdit(p ? await adminGetProduct(p.id) : { ...EMPTY }) } catch (e) { toast.error(e.message) } }
  const r = list.data

  return (
    <div>
      <PageHead title="Products" subtitle="Add products, set discounts and feature items." actions={<Button onClick={() => open(null)}><Plus size={16} /> Add product</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name or SKU" />
        <select className="input !w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <Checkbox label="Low stock only" checked={low} onChange={(e) => setLow(e.target.checked)} />
      </div>
      <TableWrap loading={list.loading} empty={!r?.items.length && 'No products found.'}>
        <thead><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th">Status</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {r?.items.map((p) => (
            <tr key={p.id}>
              <td className="td"><div className="flex items-center gap-3"><div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-gray-100"><SafeImg src={productImg(p.thumb_path || p.image_path)} alt="" className="h-full w-full object-cover" /></div>
                <div><p className="font-bold">{p.name}</p><p className="text-xs text-gray-500">{p.sku}</p></div></div></td>
              <td className="td">{p.category?.name || '-'}</td>
              <td className="td">{p.discount_price_rwf != null ? <><span className="font-bold text-brand-dark">{formatRWF(p.discount_price_rwf)}</span> <span className="text-xs text-gray-400 line-through">{formatRWF(p.price_rwf)}</span></> : formatRWF(p.price_rwf)}</td>
              <td className={`td font-bold ${p.stock_quantity <= p.low_stock_threshold ? 'text-red-600' : ''}`}>{p.stock_quantity}</td>
              <td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.is_active ? 'bg-brand/10 text-brand-dark' : 'bg-gray-100 text-gray-600'}`}>{p.is_active ? 'Active' : 'Hidden'}</span>{p.is_featured && <span className="ml-1 rounded-full bg-brand-yellow/30 px-2 py-0.5 text-xs font-bold">Featured</span>}</td>
              <td className="td"><div className="flex justify-end gap-1"><button aria-label="Edit" className="rounded p-2 hover:bg-gray-100" onClick={() => open(p)}><Pencil size={16} /></button><button aria-label="Delete" className="rounded p-2 text-red-600 hover:bg-red-50" onClick={() => setDel(p)}><Trash2 size={16} /></button></div></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      {r && <Pagination page={page} total={r.total} pageSize={r.pageSize} onChange={setPage} />}

      <Modal open={!!edit} onClose={() => setEdit(null)} wide title={edit?.id ? 'Edit product' : 'New product'}>
        {edit && <ProductForm key={edit.id || 'new'} initial={edit} categories={cats.data || []} onClose={() => setEdit(null)} onSaved={(close) => { list.reload(); if (close) setEdit(null) }} />}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger loading={busy} title="Delete product?" confirmLabel="Delete"
        message={`“${del?.name}” will be permanently removed. Past orders keep their item details. To just hide it, edit it and untick Active.`}
        onConfirm={async () => { setBusy(true); try { await deleteProduct(del); toast.success('Product deleted'); setDel(null); list.reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) } }} />
    </div>
  )
}
