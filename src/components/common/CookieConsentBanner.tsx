import React from 'react'
import { Link } from 'react-router-dom'
import { Cookie, ShieldCheck, X } from 'lucide-react'
import { useConsent } from '../../context/useConsent'
import { ADSENSE_CONFIG } from '../../config/adsenseConfig'

export const CookieConsentBanner: React.FC = () => {
  const {
    consent,
    isPreferencesOpen,
    acceptAllCookies,
    useEssentialOnly,
    closePreferences,
  } = useConsent()

  const showBanner = consent === 'unset' || isPreferencesOpen
  if (!showBanner) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie and Advertising Preferences"
      className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:max-w-lg z-40"
    >
      <div className="glass-surface-elevated rounded-2xl p-4 sm:p-5 space-y-3.5 border border-slate-200/80 dark:border-white/[0.14]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="glass-inset p-2 rounded-xl text-red-600 dark:text-red-400">
              <Cookie className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Cookie &amp; Privacy Preferences
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Manage local preferences and advertising cookies
              </p>
            </div>
          </div>

          {isPreferencesOpen && (
            <button
              type="button"
              onClick={closePreferences}
              aria-label="Close cookie preferences"
              className="glass-pill p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          We use essential local storage for your theme choice and interface preferences.{' '}
          {ADSENSE_CONFIG.isEnabled
            ? 'Google AdSense may use cookies to measure ad delivery and serve personalized or non-personalized ads depending on your consent and regional settings.'
            : 'When advertising is active, third-party ad partners may use cookies subject to your consent.'}{' '}
          Read our{' '}
          <Link
            to="/privacy-policy"
            onClick={closePreferences}
            className="text-red-600 dark:text-red-400 font-semibold hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {consent === 'essential'
                ? 'Current: Essential Only'
                : consent === 'accepted'
                  ? 'Current: All Accepted'
                  : 'Choice not saved yet'}
            </span>
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={useEssentialOnly}
              className="glass-pill glass-interactive px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={acceptAllCookies}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 shadow-sm transition-colors cursor-pointer"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
