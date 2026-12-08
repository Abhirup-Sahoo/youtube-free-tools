import React from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ToolsSection } from '../components/sections/ToolsSection'
import { ContentAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Wrench } from 'lucide-react'

export const ToolsDirectoryPage: React.FC = () => {
  return (
    <div className="min-h-screen">
      <SeoHead
        title="All Creator Tools - YouTube Free Tools"
        description="Browse all free YouTube creator tools: 4K Video Quality Enhancer, YouTube Link Analyzer, Video Cropper, Image Cropper, Video to Audio, and Local Video Converter."
        canonicalPath="/tools"
      />
      <Breadcrumb items={[{ label: 'All Tools', icon: Wrench }]} />
      <ToolsSection headingAs="h1" />
      <ContentAd slotId={ADSENSE_CONFIG.slots.content} />
    </div>
  )
}
