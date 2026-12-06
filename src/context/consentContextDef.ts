import { createContext } from 'react'

export type ConsentChoice = 'unset' | 'accepted' | 'essential'

export interface ConsentContextValue {
  consent: ConsentChoice
  isPreferencesOpen: boolean
  acceptAllCookies: () => void
  useEssentialOnly: () => void
  openPreferences: () => void
  closePreferences: () => void
}

export const ConsentContext = createContext<ConsentContextValue>({
  consent: 'unset',
  isPreferencesOpen: false,
  acceptAllCookies: () => {},
  useEssentialOnly: () => {},
  openPreferences: () => {},
  closePreferences: () => {},
})
