import React, { useEffect } from 'react'

interface SeoHeadProps {
  title: string
  description: string
  canonicalPath: string
}

const DEFAULT_SITE_URL = 'https://youtube-free-tools-liart.vercel.app'

function getCanonicalUrl(path: string): string {
  const configured = (import.meta.env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')
  const base = configured || (typeof window !== 'undefined' ? window.location.origin : DEFAULT_SITE_URL)
  const normalizedPath = path === '/' ? '/' : `/${path.replace(/^\/+/, '')}`
  return `${base}${normalizedPath}`
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export const SeoHead: React.FC<SeoHeadProps> = ({ title, description, canonicalPath }) => {
  useEffect(() => {
    const canonicalUrl = getCanonicalUrl(canonicalPath)
    document.title = title
    upsertMeta('name', 'title', title)
    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'twitter:title', title)
    upsertMeta('property', 'twitter:description', description)
    upsertCanonical(canonicalUrl)
  }, [title, description, canonicalPath])

  return null
}
