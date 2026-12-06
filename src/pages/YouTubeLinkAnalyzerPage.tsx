import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { YouTubeLinkAnalyzer } from '../components/tools/YouTubeLinkAnalyzer'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Search } from 'lucide-react'

export const YouTubeLinkAnalyzerPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="YouTube Link Analyzer - YouTube Free Tools"
        description="Inspect YouTube video metadata, preview HD thumbnails, generate responsive embed codes, and inspect direct authorized media."
        canonicalPath="/tools/youtube-analyzer"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'YouTube Link Analyzer', icon: Search },
        ]}
      />
      <YouTubeLinkAnalyzer />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
      </div>
      <ToolGuideSection toolId="youtube-analyzer" />
    </div>
  )
}
