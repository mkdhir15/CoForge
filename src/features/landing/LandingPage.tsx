import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  FolderGit2,
  GitBranch,
  HeartHandshake,
  LockOpen,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
} from 'lucide-react'
import { Badge } from '../../components/Badge'
import { Modal } from '../../components/Modal'
import { fadeUpVariants, SAAS_EASE, staggerContainerVariants } from '../../lib/motion'
import { cn } from '../../lib/utils'
import { INITIAL_BUILDERS, INITIAL_FOUNDERS } from '../../services/mockData'
import { useAuth } from '../auth/authContextStore'
import { ProofOfWorkCard } from '../proof-of-work/ProofOfWorkCard'

const showcaseFounders = INITIAL_FOUNDERS.slice(0, 3)
const showcaseBuilders = INITIAL_BUILDERS.slice(0, 3)

export function LandingPage() {
  const [showcaseTab, setShowcaseTab] = useState<'founders' | 'builders'>('founders')
  const [apkModalOpen, setApkModalOpen] = useState(false)
  const [checkingApk, setCheckingApk] = useState(false)
  const { session } = useAuth()
  const navigate = useNavigate()

  const handleRoleEntry = (role: 'founder' | 'builder') => {
    if (!session?.isAuthenticated) {
      navigate(`/auth?mode=signup&role=${role}`)
      return
    }
    if (!session.onboardingComplete) {
      navigate(`/onboarding?role=${role}`)
      return
    }
    navigate('/discover')
  }

  const handleDownloadApk = async () => {
    setCheckingApk(true)
    try {
      const response = await fetch('/downloads/coforge-android.apk', { method: 'HEAD' })
      const contentType = response.headers.get('content-type') ?? ''
      if (response.ok && !contentType.includes('text/html')) {
        const anchor = document.createElement('a')
        anchor.href = '/downloads/coforge-android.apk'
        anchor.download = 'coforge-android.apk'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        return
      }
      setApkModalOpen(true)
    } catch {
      setApkModalOpen(true)
    } finally {
      setCheckingApk(false)
    }
  }

  return (
    <div className="bg-white text-zinc-900">
      {/* Spacious Remote-Inspired Daylight Hero with Left Editorial Illustration */}
      <section className="daylight-hero-glow border-b border-zinc-200/80 pb-20 pt-12 sm:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left /person.png Illustration */}
            <motion.div
              initial={{ opacity: 1, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, ease: SAAS_EASE }}
              className="hidden justify-center md:flex lg:col-span-3"
            >
              <img
                src="/person.png"
                alt="Verified builder holding laptop"
                className="max-h-[360px] w-auto object-contain select-none"
              />
            </motion.div>

            {/* Centered Editorial Headline & CTAs */}
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
              className="mx-auto max-w-3xl text-center lg:col-span-6"
            >
              <motion.div variants={fadeUpVariants} className="mb-6 flex justify-center">
                <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  Zero-Fee Pledge • Verified Startup & Builder Matchmaking
                </Badge>
              </motion.div>

              <motion.h1
                variants={fadeUpVariants}
                className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl lg:leading-[1.08]"
              >
                Where Verified Founders Meet{' '}
                <span className="relative inline-block rounded-xl bg-[#D9F99D] px-2.5 py-0.5 text-[#1A2E05]">
                  Proof-of-Work Builders
                </span>
              </motion.h1>

              <motion.p
                variants={fadeUpVariants}
                className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg"
              >
                Skip unverified resumes and cold spam. CoForge pairs domain-verified, zero-fee
                startups with engineers and designers backed by real GitHub code—unlocking direct
                contact only on mutual match.
              </motion.p>

              {/* Primary Create Account / Sign In + Role CTAs */}
              <motion.div
                variants={fadeUpVariants}
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap"
              >
                <button
                  type="button"
                  onClick={() => handleRoleEntry('builder')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 sm:w-auto"
                >
                  <Code2 className="h-4 w-4 text-[#BEF264]" />
                  <span>Create Account (Builder)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleEntry('founder')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-6 py-3.5 text-sm font-semibold text-zinc-900 shadow-xs transition hover:bg-zinc-50 sm:w-auto"
                >
                  <Briefcase className="h-4 w-4 text-zinc-700" />
                  <span>Create Account (Founder)</span>
                </button>

                <Link
                  to="/auth?mode=signin"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <span>Sign In</span>
                </Link>
              </motion.div>

              {/* Android APK Download Action */}
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  disabled={checkingApk}
                  onClick={() => void handleDownloadApk()}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-60"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[#059669]" />
                  <span>Download Android App (APK)</span>
                  <Download className="h-3.5 w-3.5 text-zinc-500" />
                </button>
              </div>

              {/* Compact Mobile Illustration */}
              <div className="mt-8 flex justify-center md:hidden">
                <img
                  src="/person.png"
                  alt="Verified builder holding laptop"
                  className="max-h-56 w-auto object-contain select-none"
                />
              </div>
            </motion.div>

            {/* Right Breathing Spacer */}
            <div className="hidden lg:col-span-3 lg:block" aria-hidden="true" />
          </div>

          {/* Live Trust Pillars Strip */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200 bg-white/90 p-4 text-center shadow-2xs">
              <p className="font-mono text-sm font-bold text-[#059669]">100% Zero-Fee Pledge</p>
              <p className="mt-1 text-xs text-zinc-600">Founders pledge ₹0 applicant fees</p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white/90 p-4 text-center shadow-2xs">
              <p className="font-mono text-sm font-bold text-zinc-900">Verified Proof-of-Work</p>
              <p className="mt-1 text-xs text-zinc-600">GitHub repos, live builds & resumes</p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white/90 p-4 text-center shadow-2xs">
              <p className="font-mono text-sm font-bold text-indigo-700">Mutual Contact Unlock</p>
              <p className="mt-1 text-xs text-zinc-600">Contacts hidden until both swipe right</p>
            </div>
          </div>

          {/* Hero Showcase Window (Remote App Preview Frame) */}
          <motion.div
            initial={{ opacity: 1, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: SAAS_EASE }}
            className="mx-auto mt-12 max-w-6xl rounded-2xl border border-zinc-200 bg-white shadow-xl"
          >
            {/* Window Top Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-zinc-200 bg-[#FAFAFA] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                </div>
                <span className="font-mono text-xs font-medium text-zinc-500">
                  coforge.app / discover
                </span>
                <Badge variant="lime">Verified Network</Badge>
              </div>

              <div className="flex items-center rounded-full border border-zinc-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setShowcaseTab('founders')}
                  className={cn(
                    'rounded-full px-3.5 py-1 text-xs font-semibold transition',
                    showcaseTab === 'founders'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-900',
                  )}
                >
                  Verified Startups
                </button>
                <button
                  type="button"
                  onClick={() => setShowcaseTab('builders')}
                  className={cn(
                    'rounded-full px-3.5 py-1 text-xs font-semibold transition',
                    showcaseTab === 'builders'
                      ? 'bg-[#D9F99D] text-[#1A2E05]'
                      : 'text-zinc-600 hover:text-zinc-900',
                  )}
                >
                  Proof-of-Work Builders
                </button>
              </div>
            </div>

            {/* Showcase Content */}
            <div className="p-5 sm:p-7">
              {showcaseTab === 'founders' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-zinc-900">
                        Verified Startups Hiring Early Builders
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Domain and LinkedIn-verified startups actively recruiting co-founders,
                        early hires, and engineering interns.
                      </p>
                    </div>
                    <Link
                      to="/discover"
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#059669]" />
                      <span>Browse Feed</span>
                    </Link>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-zinc-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-zinc-200 bg-[#F8FAFC] font-mono text-[11px] uppercase text-zinc-500">
                        <tr>
                          <th className="px-4 py-3">Startup</th>
                          <th className="px-4 py-3">Stage & Roles</th>
                          <th className="px-4 py-3">Stack</th>
                          <th className="px-4 py-3">Compensation</th>
                          <th className="px-4 py-3 text-right">Verification</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 bg-white">
                        {showcaseFounders.map((startup) => (
                          <tr key={startup.id} className="transition hover:bg-[#FAFAFA]">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-[#F4F4F5] font-mono text-xs font-bold text-zinc-900">
                                  {startup.avatarInitials}
                                </div>
                                <div>
                                  <div className="font-semibold text-zinc-900">
                                    {startup.startupName}
                                  </div>
                                  <div className="text-[11px] text-zinc-500">
                                    {startup.founderName} • {startup.location}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1.5">
                                <Badge variant="neutral">{startup.stage}</Badge>
                                {startup.rolesNeeded.map((role) => (
                                  <Badge
                                    key={role}
                                    variant={role === 'Co-founder' ? 'equity' : 'neutral'}
                                  >
                                    {role}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1">
                                {startup.techStack.slice(0, 3).map((tech) => (
                                  <span
                                    key={tech}
                                    className="rounded-md border border-zinc-200 bg-[#F4F4F5] px-2 py-0.5 font-mono text-[11px] text-zinc-700"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[11px] font-medium text-zinc-800">
                              {startup.compensationDetails}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <Badge
                                variant="trust"
                                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                              >
                                Verified Startup
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-5">
                    {showcaseBuilders.map((builder, idx) => (
                      <div
                        key={builder.id}
                        className={cn(
                          'rounded-xl border p-4 transition',
                          idx === 0
                            ? 'border-zinc-900 bg-[#FAFAFA] shadow-xs'
                            : 'border-zinc-200 bg-white',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 font-mono text-xs font-bold text-[#BEF264]">
                              {builder.avatarInitials}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-zinc-900">
                                {builder.fullName}
                              </p>
                              <p className="text-[11px] text-zinc-500">{builder.location}</p>
                            </div>
                          </div>
                          {idx === 0 && <Badge variant="lime">Featured Proof</Badge>}
                        </div>
                        <p className="mt-2.5 text-xs text-zinc-600">{builder.headline}</p>
                      </div>
                    ))}
                  </div>
                  <div className="lg:col-span-7">
                    <ProofOfWorkCard proofOfWork={showcaseBuilders[0].proofOfWork} compact />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3-Column Feature Cards */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <Badge variant="lime" className="mb-3">
              How Mutual Unlock Works
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
              High-signal matching built around shipped code & verified startups
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-[#FAFAFA] p-8 daylight-card-shadow">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-[#BEF264]">
                  <GitBranch className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-zinc-900">
                  1. Proof-of-Work First
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Builders connect real GitHub repositories and live project demos—never inflated
                  self-rated skill percentage bars.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-900">
                    <FolderGit2 className="h-3.5 w-3.5 text-[#059669]" />
                    edge-ledger-wasm
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-600">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                    342
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 font-mono text-[10px] text-zinc-700">
                    Rust • WASM
                  </span>
                  <Badge variant="trust" icon={<CheckCircle2 className="h-3 w-3" />}>
                    GitHub Verified
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-[#FAFAFA] p-8 daylight-card-shadow">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-[#EEF2FF] text-indigo-700">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-zinc-900">
                  2. Double Opt-In Unlock
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Personal Email, LinkedIn, and direct contact links stay hidden until both Founder
                  and Builder swipe right.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-900">
                    Kairo Compute × Ananya
                  </span>
                  <Badge variant="lime">Matched</Badge>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-zinc-600">
                  <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-[#F8FAFC] px-2 py-0.5">
                    <LockOpen className="h-3 w-3 text-[#059669]" />
                    Email
                  </span>
                  <span className="rounded-md border border-zinc-200 bg-[#F8FAFC] px-2 py-0.5">
                    LinkedIn
                  </span>
                  <span className="rounded-md border border-zinc-200 bg-[#F8FAFC] px-2 py-0.5">
                    WhatsApp
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-[#FAFAFA] p-8 daylight-card-shadow">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-zinc-900">
                  3. Outcome Check-Ins
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Track intro calls, trial sprints, and partnerships formed with 48-hour check-ins
                  and instant safety reporting.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-900">48h Check-In</span>
                  <Badge variant="trust">Intro Call Held</Badge>
                </div>
                <p className="mt-2 font-mono text-[11px] text-zinc-500">
                  Outcome logged • Trust score updated
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="border-t border-zinc-200 bg-[#F8FAFC] py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D9F99D] px-3 py-1 text-xs font-semibold text-[#1A2E05]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Join CoForge Today</span>
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
              Create your verified account and match with high-signal builders or startups.
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/auth?mode=signup"
              className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              <BadgeCheck className="h-4 w-4 text-[#BEF264]" />
              <span>Create Account</span>
            </Link>
            <Link
              to="/auth?mode=signin"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Android APK Fallback Instructions Modal */}
      <Modal
        open={apkModalOpen}
        onClose={() => setApkModalOpen(false)}
        title="CoForge Android APK"
        subtitle="Build or install the Capacitor Android package locally"
      >
        <div className="space-y-4 text-xs text-zinc-700">
          <p className="leading-relaxed">
            The compiled APK file (<code className="font-mono">/downloads/coforge-android.apk</code>
            ) has not been uploaded to static hosting yet. You can generate and install the APK
            directly from this Capacitor project:
          </p>
          <div className="rounded-xl border border-zinc-200 bg-[#F8FAFC] p-3.5 font-mono text-[11px] text-zinc-900">
            <p>npm run build</p>
            <p>npx cap sync android</p>
            <p>npx cap open android</p>
          </div>
          <p className="text-zinc-500">
            In Android Studio, select <strong>Build → Build Bundle(s) / APK(s) → Build APK</strong>{' '}
            and place the generated APK at <code className="font-mono">public/downloads/coforge-android.apk</code>.
          </p>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setApkModalOpen(false)}
              className="rounded-full bg-zinc-900 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Got it
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
