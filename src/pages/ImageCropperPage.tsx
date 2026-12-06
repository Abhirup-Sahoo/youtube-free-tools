import React, { useEffect } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { ImageCropper } from '../components/tools/ImageCropper'
import { ToolGuideSection } from '../components/sections/ToolGuideSection'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { ResponsiveDisplayAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'
import { Image } from 'lucide-react'

export const ImageCropperPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Image & Thumbnail Cropper - YouTube Free Tools"
        description="Crop and resize YouTube thumbnails, channel art, and community images in-browser with 8-handle precision, zoom, rotation, and flip controls."
        canonicalPath="/tools/image-cropper"
      />
      <Breadcrumb
        items={[
          { label: 'Tools', href: '/tools' },
          { label: 'Image Cropper', icon: Image },
        ]}
      />
      <ImageCropper />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <ResponsiveDisplayAd slotId={ADSENSE_CONFIG.slots.toolBottom} />
      </div>
      <ToolGuideSection toolId="image-cropper" />
    </div>
  )
}
