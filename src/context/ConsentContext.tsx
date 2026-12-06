import React, { useState, useCallback, useEffect } from 'react'
import { ConsentContext, type ConsentChoice } from './consentContextDef'

const CONSENT_STORAGE_KEY = 'ytt_consent_v1'

function readStoredConsent(): ConsentChoice {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY)
    if (raw === 'accepted' || raw === 'essential') return raw
  } catch {
    // Ignore storage access restrictions
  }
  return 'unset'
}

export const ConsentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [consent, setConsent] = useState<ConsentChoice>(() => readStoredConsent())
  const [isPreferencesOpen, setIsPreferencesOpen] = useState<boolean>(false)

  useEffect(() => {
    const w = window as unknown as {
      adsbygoogle?: { requestNonPersonalizedAds?: number }
    }
    if (!w.adsbygoogle) return
    w.adsbygoogle.requestNonPersonalizedAds = consent === 'essential' ? 1 : 0
  }, [consent])

  const persistConsent = useCallback((choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice)
    } catch {
      // Ignore storage access restrictions
    }
    setConsent(choice)
    setIsPreferencesOpen(false)
  }, [])

  const acceptAllCookies = useCallback(() => persistConsent('accepted'), [persistConsent])
  const useEssentialOnly = useCallback(() => persistConsent('essential'), [persistConsent])
  const openPreferences = useCallback(() => setIsPreferencesOpen(true), [])
  const closePreferences = useCallback(() => setIsPreferencesOpen(false), [])

  return (
    <ConsentContext.Provider
      value={{
        consent,
        isPreferencesOpen,
        acceptAllCookies,
        useEssentialOnly,
        openPreferences,
        closePreferences,
      }}
    >
      {children}
    </ConsentContext.Provider>
  )
}
