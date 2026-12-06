import { useContext } from 'react'
import { ConsentContext } from './consentContextDef'

export function useConsent() {
  return useContext(ConsentContext)
}
