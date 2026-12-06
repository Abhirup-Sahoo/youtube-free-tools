import React from 'react'
import { Link } from 'react-router-dom'
import { SeoHead } from '../components/common/SeoHead'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { Info, Shield, Zap, Wand2, ArrowRight } from 'lucide-react'

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen">
      <SeoHead
        title="About Us - YouTube Free Tools"
        description="About YouTube Free Tools: a free, privacy-focused suite of browser-native and cloud-assisted creator utilities for video cropping, audio extraction, thumbnails, and 4K upscaling."
        canonicalPath="/about"
      />
      <Breadcrumb items={[{ label: 'About Us', icon: Info }]} />

      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400">
              <Info className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                About YouTube Free Tools
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Fast, Practical Utilities Built for Video Creators
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            YouTube Free Tools brings everyday video editing, thumbnail framing, link inspection, audio extraction, and 4K quality enhancement into one unified, watermark-free web workspace.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-inset p-4 rounded-2xl space-y-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Zero Sign-Up</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Open any utility directly with no accounts, paywalls, or watermarks.
              </p>
            </div>
            <div className="glass-inset p-4 rounded-2xl space-y-2">
              <Shield className="w-5 h-5 text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Browser-First Privacy</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Crops, audio extraction, and local conversions execute right inside your browser.
              </p>
            </div>
            <div className="glass-inset p-4 rounded-2xl space-y-2">
              <Wand2 className="w-5 h-5 text-red-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Up to 4K UHD</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Dedicated external FFmpeg &amp; Real-ESRGAN architecture for heavy upscaling.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/tools"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-500 transition-colors"
            >
              <span>Browse All Tools</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="glass-pill glass-interactive inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-800 dark:text-white"
            >
              <span>Contact Us</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
