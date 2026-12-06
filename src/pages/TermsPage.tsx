import React from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { FileText } from 'lucide-react'

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen">
      <SeoHead
        title="Terms and Conditions - YouTube Free Tools"
        description="Read the Terms and Conditions for using YouTube Free Tools utilities, media ownership guidelines, and independent platform disclosures."
        canonicalPath="/terms"
      />
      <Breadcrumb items={[{ label: 'Terms and Conditions', icon: FileText }]} />

      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Terms and Conditions
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Acceptable Use &amp; Service Guidelines
              </p>
            </div>
          </div>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              1. Acceptable Use &amp; Content Rights
            </h2>
            <p>
              By accessing YouTube Free Tools, you agree to process only videos, images, audio files, and media links that you own, created, or have explicit legal permission to edit or inspect.
            </p>
            <p>
              You must comply with all applicable copyright laws and YouTube&apos;s Terms of Service when using any creator utility on this platform.
            </p>
          </section>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              2. No Affiliation With YouTube or Google
            </h2>
            <p>
              YouTube Free Tools is an independent web utility suite and is not affiliated with, endorsed by, sponsored by, or officially connected with YouTube, Google LLC, or Alphabet Inc.
            </p>
          </section>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              3. Service Availability &amp; Disclaimers
            </h2>
            <p>
              All utilities are provided &quot;as is&quot; without warranties of uninterrupted uptime or lossless upscaling beyond source media constraints. Cloud enhancement availability depends on configured external processing infrastructure.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
