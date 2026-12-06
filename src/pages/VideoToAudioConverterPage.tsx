import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { VideoToAudioConverter } from '../components/tools/VideoToAudioConverter'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Music } from 'lucide-react'

export const VideoToAudioConverterPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Convert Video to Audio (MP3, WAV, M4A) - YouTube Free Tools"
        description="Extract MP3, lossless WAV, or M4A audio from your local video files 100% client-side in your browser."
        canonicalPath="/tools/video-to-audio"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'Convert Video to Audio', icon: Music },
        ]}
      />
      <VideoToAudioConverter />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
      </div>
      <ToolGuideSection toolId="video-to-audio" />
    </div>
  )
}
