import React from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { HeroSection } from '../components/sections/HeroSection'
import { ToolsSection } from '../components/sections/ToolsSection'
import { AboutSection } from '../components/sections/AboutSection'
import { HeaderBannerAd, ContentAd, FooterAd } from '../components/ads'
import { ADSENSE_CONFIG } from '../config/adsenseConfig'

export const HomePage: React.FC = () => {
  return (
    <div className="w-full">
      <SeoHead
        title="YouTube Free Tools - Free Tools for YouTube Creators"
        description="Free browser-native and cloud-assisted creator utilities: 4K Video Quality Enhancer, YouTube Link Analyzer, Video Cropper, Image Cropper, Video to Audio, and Local Video Converter."
        canonicalPath="/"
      />
      <HeaderBannerAd slotId={ADSENSE_CONFIG.slots.headerBanner} />
      <HeroSection />
      <ToolsSection />
      <ContentAd slotId={ADSENSE_CONFIG.slots.content} />
      <AboutSection />
      <FooterAd slotId={ADSENSE_CONFIG.slots.footer} />
    </div>
  )
}
