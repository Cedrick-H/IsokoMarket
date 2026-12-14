import { supabase } from './supabase'

/** Public URL for an object in a public bucket. Falls back to a local placeholder. */
export function publicUrl(bucket, path) {
  if (!path) return null
  if (/^https?:\/\//.test(path) || path.startsWith('/') || path.startsWith('data:')) return path
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
export const productImg = (path) => publicUrl('product-images', path)
export const categoryImg = (path) => publicUrl('category-images', path)
export const bannerImg = (path) => publicUrl('banners', path)

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a valid image')) }
    img.src = url
  })
}

async function resizeToBlob(img, maxSide, quality) {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
  const w = Math.round(img.width * scale)
  const h = Math.round(img.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(img, 0, 0, w, h)
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/webp', quality))
}

const rand = () => Math.random().toString(36).slice(2, 10)

/**
 * Compress in the browser (free image optimisation) and upload a large + thumbnail version.
 * Returns { path, thumbPath }.
 */
export async function uploadOptimizedImage(bucket, file, folder = '') {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file')
  if (file.size > 12 * 1024 * 1024) throw new Error('Image is too large (max 12 MB before compression)')
  const img = await loadImage(file)
  const [large, thumb] = await Promise.all([resizeToBlob(img, 1200, 0.82), resizeToBlob(img, 400, 0.78)])
  const base = `${folder ? folder + '/' : ''}${Date.now()}-${rand()}`
  const path = `${base}.webp`
  const thumbPath = `${base}-thumb.webp`
  const opts = { contentType: 'image/webp', cacheControl: '31536000', upsert: false }
  const a = await supabase.storage.from(bucket).upload(path, large, opts)
  if (a.error) throw new Error(a.error.message)
  const b = await supabase.storage.from(bucket).upload(thumbPath, thumb, opts)
  if (b.error) throw new Error(b.error.message)
  return { path, thumbPath }
}

export async function removeImages(bucket, paths) {
  const list = paths.filter(Boolean)
  if (!list.length) return
  await supabase.storage.from(bucket).remove(list)
}

/** Payment screenshots: private bucket, compressed, path = <orderId>/<file>. */
export async function uploadPaymentScreenshot(orderId, file) {
  if (!file.type.startsWith('image/')) throw new Error('Screenshot must be an image')
  const img = await loadImage(file)
  const blob = await resizeToBlob(img, 1400, 0.8)
  const path = `${orderId}/${Date.now()}-${rand()}.webp`
  const { error } = await supabase.storage.from('payment-screenshots').upload(path, blob, { contentType: 'image/webp' })
  if (error) throw new Error('Could not upload the screenshot: ' + error.message)
  return path
}

export async function signedScreenshotUrl(path) {
  const { data, error } = await supabase.storage.from('payment-screenshots').createSignedUrl(path, 300)
  if (error) throw new Error(error.message)
  return data.signedUrl
}
