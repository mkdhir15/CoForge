import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Compass, HeartHandshake, UserCircle2 } from 'lucide-react'
import { AppDownloadBanner } from '../components/AppDownloadBanner'
import { Navbar } from '../components/Navbar'
import { SmoothScroll } from '../components/SmoothScroll'
import { cn } from '../lib/utils'

const mobileTabs = [
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/matches', label: 'Matches', icon: HeartHandshake },
  { to: '/profile', label: 'Profile', icon: UserCircle2 },
]

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const isLanding = location.pathname === '/'

  return (
    <SmoothScroll enabled={isLanding}>
      <div className="flex min-h-screen flex-col bg-white text-zinc-900">
        <AppDownloadBanner />
        <Navbar />
        <main className="flex-1 pb-20 md:pb-0">{children}</main>
        <footer className="hidden border-t border-zinc-200 bg-[#FAFAFA] py-6 text-center text-xs text-zinc-500 md:block">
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

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="safe-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 pt-2 backdrop-blur-md md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
            {mobileTabs.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition',
                    isActive
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:text-zinc-900',
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </SmoothScroll>
  )
}
