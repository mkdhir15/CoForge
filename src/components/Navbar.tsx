import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  Code2,
  Compass,
  HeartHandshake,
  LogIn,
  LogOut,
  Menu,
  UserPlus,
  X,
} from 'lucide-react'
import { useAuth } from '../features/auth/authContextStore'
import { cn } from '../lib/utils'

const navItems = [
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/matches', label: 'Matches', icon: HeartHandshake },
  { to: '/onboarding', label: 'Profile', icon: UserPlus },
]

export function Navbar() {
  const { session, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const isAuthenticated = Boolean(session?.isAuthenticated)

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left Brand (cleanly aligned, zero clipping/overlap) */}
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <img
            src="/logo.png"
            alt="CoForge"
            className="h-9 w-9 shrink-0 rounded-xl object-contain transition group-hover:scale-[1.03]"
          />
          <span className="whitespace-nowrap text-lg font-bold tracking-tight text-zinc-900">
            CoForge
          </span>
        </Link>

        {/* Centered Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-zinc-900 text-white shadow-sm'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
                )
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right Auth Actions (No Demo Switcher, No Fake Profile Pill) */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {isAuthenticated && session ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-zinc-900">
                {session.role === 'founder' ? (
                  <Briefcase className="h-3.5 w-3.5 text-indigo-600" />
                ) : (
                  <Code2 className="h-3.5 w-3.5 text-[#059669]" />
                )}
                <span>{session.displayName}</span>
                {session.role && (
                  <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
                    {session.role}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  void signOut()
                  navigate('/')
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                <span>Get Started</span>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-700 md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 md:hidden">
          <div className="grid grid-cols-3 gap-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold',
                    isActive
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 bg-[#FAFAFA] text-zinc-700',
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          {isAuthenticated && session ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3 py-2 text-xs">
              <span className="font-semibold text-zinc-900">
                {session.displayName} {session.role ? `(${session.role})` : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  void signOut()
                  navigate('/')
                }}
                className="font-semibold text-rose-600"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-zinc-900 py-2.5 text-xs font-semibold text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In with Google or GitHub</span>
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
