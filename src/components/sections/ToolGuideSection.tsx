import React from 'react'
import { HelpCircle, ListChecks } from 'lucide-react'
import { TOOL_GUIDES } from '../../config/toolGuides'

interface ToolGuideSectionProps {
  toolId: keyof typeof TOOL_GUIDES
}

export const ToolGuideSection: React.FC<ToolGuideSectionProps> = ({ toolId }) => {
  const guide = TOOL_GUIDES[toolId]
  if (!guide) return null

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
      <div className="glass-surface rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-red-500" />
            <span>{guide.heading}</span>
          </h2>
          <ol className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {guide.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-red-500" />
            <span>Frequently Asked Questions</span>
          </h2>
          <div className="space-y-3">
            {guide.faqs.map((faq) => (
              <div key={faq.q} className="glass-inset p-4 rounded-2xl space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{faq.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
