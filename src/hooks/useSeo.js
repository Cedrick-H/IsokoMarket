import { useEffect } from 'react'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', content)
}

/** Lightweight SEO: title, description, Open Graph, canonical, optional JSON-LD. */
export default function useSeo({ title, description, image, type = 'website', jsonLd } = {}) {
  useEffect(() => {
    const full = title ? `${title} | ISOKO FRESH MARKET` : 'ISOKO FRESH MARKET | Online Supermarket in Rwanda'
    document.title = full
    const desc = description || 'Fresh fruits, vegetables, groceries and everyday essentials delivered in Rwanda. Pay with MTN MoMoPay.'
    setMeta('name', 'description', desc)
    setMeta('property', 'og:title', full)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:url', window.location.href)
    if (image) setMeta('property', 'og:image', image)
    let link = document.head.querySelector('link[rel="canonical"]')
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
    link.href = window.location.origin + window.location.pathname
    let script = document.getElementById('seo-jsonld')
    if (jsonLd) {
      if (!script) { script = document.createElement('script'); script.type = 'application/ld+json'; script.id = 'seo-jsonld'; document.head.appendChild(script) }
      script.textContent = JSON.stringify(jsonLd)
    } else if (script) script.remove()
  }, [title, description, image, type, jsonLd])
}
