import React from 'react'
import { ADSENSE_CONFIG } from '../../config/adsenseConfig'
import { AdUnit } from './AdUnit'

interface SlotAdProps {
  slotId?: string
  className?: string
}

export const HeaderBannerAd: React.FC<SlotAdProps> = ({
  slotId = ADSENSE_CONFIG.slots.headerBanner,
  className = '',
}) => {
  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 ${className}`}>
      <AdUnit slotId={slotId} format="horizontal" fullWidthResponsive minHeight={90} />
    </div>
  )
}

export const ContentAd: React.FC<SlotAdProps> = ({
  slotId = ADSENSE_CONFIG.slots.content,
  className = '',
}) => {
  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 ${className}`}>
      <AdUnit slotId={slotId} format="auto" fullWidthResponsive minHeight={120} />
    </div>
  )
}

export const SidebarAd: React.FC<SlotAdProps> = ({
  slotId = ADSENSE_CONFIG.slots.sidebar,
  className = '',
}) => {
  return <AdUnit slotId={slotId} format="vertical" fullWidthResponsive minHeight={250} className={className} />
}

export const FooterAd: React.FC<SlotAdProps> = ({
  slotId = ADSENSE_CONFIG.slots.footer,
  className = '',
}) => {
  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 ${className}`}>
      <AdUnit slotId={slotId} format="horizontal" fullWidthResponsive minHeight={90} />
    </div>
  )
}
