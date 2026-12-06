const PUBLISHER_ID_REGEX = /^ca-pub-\d{16}$/
const SLOT_ID_REGEX = /^\d{6,20}$/

const rawPublisherId = (import.meta.env.VITE_ADSENSE_PUBLISHER_ID ?? '').trim()

export function isValidPublisherId(value: string): boolean {
  return PUBLISHER_ID_REGEX.test(value.trim())
}

export function isValidSlotId(value: string | undefined): value is string {
  return typeof value === 'string' && SLOT_ID_REGEX.test(value.trim())
}

export function extractPubIdForAdsTxt(publisherId: string): string | null {
  if (!isValidPublisherId(publisherId)) return null
  return publisherId.replace(/^ca-/, '')
}

export const ADSENSE_CONFIG = {
  publisherId: isValidPublisherId(rawPublisherId) ? rawPublisherId : '',
  isEnabled: isValidPublisherId(rawPublisherId),
  scriptBaseUrl: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',
  googleCertificationAuthorityId: 'f08c47fec0942fa0',
  slots: {
    headerBanner: (import.meta.env.VITE_ADSENSE_SLOT_HEADER ?? '').trim(),
    content: (import.meta.env.VITE_ADSENSE_SLOT_CONTENT ?? '').trim(),
    sidebar: (import.meta.env.VITE_ADSENSE_SLOT_SIDEBAR ?? '').trim(),
    footer: (import.meta.env.VITE_ADSENSE_SLOT_FOOTER ?? '').trim(),
    toolTop: (import.meta.env.VITE_ADSENSE_SLOT_TOOL_TOP ?? '').trim(),
    toolBottom: (import.meta.env.VITE_ADSENSE_SLOT_TOOL_BOTTOM ?? '').trim(),
  },
} as const
