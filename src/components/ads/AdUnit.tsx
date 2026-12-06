import React, { useEffect, useRef } from 'react'
import { isValidSlotId } from '../../config/adsenseConfig'
import { useAdSense } from './adsenseContext'

export interface AdUnitProps {
  slotId: string
  format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle'
  fullWidthResponsive?: boolean
  minHeight?: number
  className?: string
  label?: string
}

export const AdUnit: React.FC<AdUnitProps> = ({
  slotId,
  format = 'auto',
  fullWidthResponsive = true,
  minHeight = 90,
  className = '',
  label = 'Advertisement',
}) => {
  const { isConfigured, publisherId, scriptError } = useAdSense()
  const pushedRef = useRef<boolean>(false)

  const canRender = isConfigured && isValidSlotId(slotId) && !scriptError

  useEffect(() => {
    if (!canRender || pushedRef.current) return
    pushedRef.current = true
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] }
      w.adsbygoogle = w.adsbygoogle || []
      w.adsbygoogle.push({})
    } catch {
      // Fail gracefully if AdSense is blocked or already initialized
    }
  }, [canRender, slotId])

  if (!canRender) {
    return null
  }

  return (
    <aside
      aria-label={label}
      className={`glass-surface rounded-2xl p-3 sm:p-4 overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          {label}
        </span>
      </div>
      <div
        className="w-full overflow-hidden rounded-xl"
        style={{ minHeight: `${minHeight}px` }}
      >
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block', minHeight: `${minHeight}px` }}
          data-ad-client={publisherId}
          data-ad-slot={slotId.trim()}
          data-ad-format={format}
          data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
        />
      </div>
    </aside>
  )
}
