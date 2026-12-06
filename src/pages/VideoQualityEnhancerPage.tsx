import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { VideoQualityEnhancer } from '../components/tools/VideoQualityEnhancer'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd, ContentAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Wand2 } from 'lucide-react'

export const VideoQualityEnhancerPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Video Quality Enhancer (Up to 4K) - YouTube Free Tools"
        description="Upscale and enhance your videos up to 4K UHD using FFmpeg Lanczos scaling or configured Real-ESRGAN AI super-resolution while preserving aspect ratio and audio sync."
        canonicalPath="/tools/video-enhancer"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'Video Quality Enhancer', icon: Wand2 },
        ]}
      />
      <VideoQualityEnhancer />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolTop} />
      </div>
      <ToolGuideSection toolId="video-enhancer" />
      <ContentAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
    </div>
  )
}
