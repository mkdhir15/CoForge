import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, Smartphone, X } from 'lucide-react'
import { toast } from 'sonner'
import { SAAS_EASE } from '../lib/motion'

const DISMISS_KEY = 'coforge_android_banner_dismissed'

export function AppDownloadBanner() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === 'true'
    } catch {
      return false
    }
  })

  const handleDismiss = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISS_KEY, 'true')
    } catch {
      // ignore
    }
  }

  const handleGetApp = () => {
    toast.success('CoForge for Android (Flutter Beta v1.0) queued!', {
      description: 'Early-access APK & Play Store test link is ready in our mobile beta channel.',
    })
  }

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: SAAS_EASE }}
          className="overflow-hidden border-b border-zinc-200 bg-[#F8FAFC]"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2.5 text-zinc-700">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]">
                <Smartphone className="h-3.5 w-3.5" />
              </span>
              <p className="leading-snug">
                <span className="font-semibold text-zinc-900">CoForge for Android</span>
                <span className="hidden text-zinc-600 sm:inline">
                  {' '}
                  — Swipe verified founders & builders on mobile with instant match push alerts.
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleGetApp}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1 font-medium text-white transition hover:bg-zinc-800"
              >
                <Download className="h-3 w-3" />
                <span>Get APK</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss Android app banner"
                className="rounded-md p-1 text-zinc-500 transition hover:bg-zinc-200/70 hover:text-zinc-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
