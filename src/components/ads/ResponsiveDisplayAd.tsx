import React from 'react'
import { AdUnit, type AdUnitProps } from './AdUnit'

export const ResponsiveDisplayAd: React.FC<Omit<AdUnitProps, 'format' | 'fullWidthResponsive'>> = (props) => {
  return <AdUnit {...props} format="auto" fullWidthResponsive minHeight={props.minHeight ?? 100} />
}
