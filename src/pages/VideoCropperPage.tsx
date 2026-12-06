import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { VideoCropper } from '../components/tools/VideoCropper'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Video } from 'lucide-react'

export const VideoCropperPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Video Cropper for YouTube & Shorts - YouTube Free Tools"
        description="Crop videos in your browser with an 8-handle interactive frame for 16:9 YouTube, 9:16 Shorts, 1:1 square, and 4:5 portrait."
        canonicalPath="/tools/video-cropper"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'Video Cropper', icon: Video },
        ]}
      />
      <VideoCropper />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
      </div>
      <ToolGuideSection toolId="video-cropper" />
    </div>
  )
}
