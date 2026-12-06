import { createContext, useContext } from 'react'

export interface AdSenseContextValue {
  isConfigured: boolean
  publisherId: string
  scriptLoaded: boolean
  scriptError: boolean
}

export const AdSenseContext = createContext<AdSenseContextValue>({
  isConfigured: false,
  publisherId: '',
  scriptLoaded: false,
  scriptError: false,
})

export function useAdSense() {
  return useContext(AdSenseContext)
}
