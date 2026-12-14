// Generates public/sitemap.xml from your live catalogue.
// Usage:  SITE_URL=https://yourdomain.com VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run sitemap
import { writeFileSync } from 'node:fs'

const site = (process.env.SITE_URL || 'https://YOUR-DOMAIN.com').replace(/\/$/, '')
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
const staticPaths = ['/', '/shop', '/categories', '/offers', '/about', '/contact', '/faq', '/privacy', '/terms']

async function rest(path) {
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!r.ok) throw new Error(`Supabase request failed: ${r.status}`)
  return r.json()
}

let paths = [...staticPaths]
if (url && key) {
  const products = await rest('products?select=slug,updated_at&is_active=eq.true')
  paths = paths.concat(products.map((p) => `/product/${p.slug}`))
  const cats = await rest('categories?select=slug&is_active=eq.true')
  paths = paths.concat(cats.map((c) => `/shop?category=${c.slug}`))
} else {
  console.warn('Supabase env vars missing: sitemap will only contain static pages.')
}
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
  .map((p) => `  <url><loc>${site}${p.replace(/&/g, '&amp;')}</loc></url>`)
  .join('\n')}\n</urlset>\n`
writeFileSync('public/sitemap.xml', xml)
console.log(`Wrote public/sitemap.xml with ${paths.length} URLs`)
