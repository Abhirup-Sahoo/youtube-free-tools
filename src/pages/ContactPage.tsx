import React, { useState } from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { Mail, Copy, Check, MessageSquare } from 'lucide-react'

const SUPPORT_EMAIL = 'support@youtubefreetools.com'

export const ContactPage: React.FC = () => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Contact Us - YouTube Free Tools"
        description="Contact YouTube Free Tools for creator support, bug reports, feature requests, or privacy inquiries."
        canonicalPath="/contact"
      />
      <Breadcrumb items={[{ label: 'Contact Us', icon: Mail }]} />

      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Contact Us
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Creator Support, Bug Reports &amp; Privacy Inquiries
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Have feedback on an existing tool, found a bug, or want to request a new YouTube creator utility? Reach out directly via email and include your browser version or steps to reproduce if reporting an issue.
          </p>

          <div className="glass-inset p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Direct Support Email
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-base sm:text-lg font-mono font-bold text-red-600 dark:text-red-400 hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="glass-pill glass-interactive inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Email'}</span>
              </button>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=YouTube%20Free%20Tools%20Inquiry`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Send Email</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
