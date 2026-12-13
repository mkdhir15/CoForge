import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { AppDownloadBanner } from '../components/AppDownloadBanner'
import { Navbar } from '../components/Navbar'
import { SmoothScroll } from '../components/SmoothScroll'

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const isLanding = location.pathname === '/'

  return (
    <SmoothScroll enabled={isLanding}>
      <div className="flex min-h-screen flex-col bg-white text-zinc-900">
        <AppDownloadBanner />
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 bg-[#FAFAFA] py-6 text-center text-xs text-zinc-500">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
            <span className="inline-flex items-center gap-2 font-medium text-zinc-700">
              <img src="/logo.png" alt="CoForge" className="h-6 w-6 rounded-md object-contain" />
              <span>CoForge • Verified Startup & Proof-of-Work Builder Marketplace</span>
            </span>
            <span className="text-xs text-zinc-500">
              © {new Date().getFullYear()} CoForge. Built for high-trust builders & founders.
            </span>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  )
}
