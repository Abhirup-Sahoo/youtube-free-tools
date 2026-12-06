import React from 'react'
import { SeoHead } from '../components/common/SeoHead'
import { Breadcrumb } from '../components/common/Breadcrumb'
import { Shield, Cookie, ExternalLink, Settings } from 'lucide-react'
import { useConsent } from '../context/useConsent'

export const PrivacyPolicyPage: React.FC = () => {
  const { consent, openPreferences } = useConsent()

  return (
    <div className="min-h-screen">
      <SeoHead
        title="Privacy Policy - YouTube Free Tools"
        description="Learn how YouTube Free Tools handles client-side media processing, temporary cloud uploads, Google AdSense advertising cookies, and your privacy controls."
        canonicalPath="/privacy-policy"
      />
      <Breadcrumb items={[{ label: 'Privacy Policy', icon: Shield }]} />

      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Last updated: December 2026 • YouTube Free Tools
              </p>
            </div>
          </div>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              1. Privacy-First Media Processing
            </h2>
            <p>
              YouTube Free Tools is designed to minimize data collection. We do not require account registration, passwords, or payment details to use any creator utility.
            </p>
            <p>
              Our client-side tools (Video Cropper, Image Cropper, Video to Audio, and Local Video Converter) process your files directly inside your browser using Web APIs. Your local media files are not uploaded to our servers by these tools.
            </p>
            <p>
              When using the cloud-assisted Video Quality Enhancer (when backend processing is enabled), files are uploaded via short-lived signed object storage URLs solely to perform your requested enhancement and are removed automatically per the retention window.
            </p>
          </section>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              2. Google AdSense &amp; Advertising Cookies
            </h2>
            <p>
              We use Google AdSense to support keeping YouTube Free Tools free for creators. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites on the internet.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to you based on your visit to YouTube Free Tools and/or other sites on the Internet.
              </li>
              <li>
                You may opt out of personalized advertising by visiting{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-600 dark:text-red-400 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  Google Ads Settings
                  <ExternalLink className="w-3 h-3" />
                </a>
                .
              </li>
              <li>
                Alternatively, you can opt out of some third-party vendors&apos; uses of cookies for personalized advertising by visiting{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-600 dark:text-red-400 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  aboutads.info
                  <ExternalLink className="w-3 h-3" />
                </a>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              3. Local Storage &amp; Your Consent Choices
            </h2>
            <p>
              We store your theme preference (<code className="font-mono text-xs">ytt_theme</code>) and cookie preference (<code className="font-mono text-xs">ytt_consent_v1</code>) locally in your browser. Where required for visitors in the EEA, UK, or Switzerland, personalized ad serving is governed by Google-certified IAB Transparency &amp; Consent Framework (TCF) messaging configured in AdSense.
            </p>

            <div className="glass-inset p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <Cookie className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>
                  Current preference:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {consent === 'accepted'
                      ? 'All cookies accepted'
                      : consent === 'essential'
                        ? 'Essential only (non-personalized ads requested)'
                        : 'Not set yet'}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={openPreferences}
                className="glass-pill glass-interactive inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-red-500" />
                <span>Manage Cookie Preferences</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
