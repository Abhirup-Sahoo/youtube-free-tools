import React, { useEffect, useState } from 'react'
import { ADSENSE_CONFIG } from '../../config/adsenseConfig'
import { useConsent } from '../../context/useConsent'
import { AdSenseContext } from './adsenseContext'

const ADSENSE_SCRIPT_SELECTOR =
  'script[data-ytt-adsense="true"], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'

export const AdSenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { consent } = useConsent()
  const [scriptLoaded, setScriptLoaded] = useState<boolean>(false)
  const [scriptError, setScriptError] = useState<boolean>(false)

  useEffect(() => {
    if (!ADSENSE_CONFIG.isEnabled) return

    const w = window as unknown as {
      adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number }
    }
    w.adsbygoogle = w.adsbygoogle || []
    w.adsbygoogle.requestNonPersonalizedAds = consent === 'essential' ? 1 : 0

    const existing = document.querySelector<HTMLScriptElement>(ADSENSE_SCRIPT_SELECTOR)
    if (existing) {
      return
    }

    const script = document.createElement('script')
    script.async = true
    script.src = `${ADSENSE_CONFIG.scriptBaseUrl}?client=${encodeURIComponent(ADSENSE_CONFIG.publisherId)}`
    script.crossOrigin = 'anonymous'
    script.dataset.yttAdsense = 'true'

    const handleLoad = () => {
      script.dataset.loaded = 'true'
      setScriptLoaded(true)
    }

    const handleError = () => {
      script.dataset.error = 'true'
      setScriptError(true)
    }

    script.addEventListener('load', handleLoad, { once: true })
    script.addEventListener('error', handleError, { once: true })
    document.head.appendChild(script)

    return () => {
      script.removeEventListener('load', handleLoad)
      script.removeEventListener('error', handleError)
    }
  }, [consent])

  return (
    <AdSenseContext.Provider
      value={{
        isConfigured: ADSENSE_CONFIG.isEnabled,
        publisherId: ADSENSE_CONFIG.publisherId,
        scriptLoaded,
        scriptError,
      }}
    >
      {children}
    </AdSenseContext.Provider>
  )
}
