import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { LocalVideoConverter } from '../components/tools/LocalVideoConverter'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { FileCode } from 'lucide-react'

export const LocalVideoConverterPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Local Video Converter - YouTube Free Tools"
        description="Convert local video files to WebM, MP4, or extract WAV audio directly inside your browser with zero server uploads."
        canonicalPath="/tools/video-converter"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'Local Video Converter', icon: FileCode },
        ]}
      />
      <LocalVideoConverter />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
      </div>
      <ToolGuideSection toolId="video-converter" />
    </div>
  )
}
