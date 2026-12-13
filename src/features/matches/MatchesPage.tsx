import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Compass,
  Copy,
  ExternalLink,
  FileText,
  HeartHandshake,
  LockOpen,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { GitHubIcon, LinkedInIcon } from '../../components/BrandIcons'
import { fadeUpVariants, staggerContainerVariants } from '../../lib/motion'
import { formatShortDate } from '../../lib/utils'
import { coforgeService } from '../../services/coforgeService'
import { useAuth } from '../auth/authContextStore'

export function MatchesPage() {
  const { session } = useAuth()
  const activeRole = session?.role ?? 'builder'

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => coforgeService.getMatches(),
  })

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} copied to clipboard`, { description: value })
    } catch {
      toast.info(`${label}: ${value}`)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="trust" icon={<LockOpen className="h-3.5 w-3.5" />}>
            Double Opt-In • Direct Contact Unlocked
          </Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
            Mutual Matches ({matches.length})
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            No noisy in-app chat in V1. Reach out directly via unlocked Email, LinkedIn, GitHub,
            Resume, or WhatsApp.
          </p>
        </div>

        <Link
          to="/discover"
          className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 shadow-2xs transition hover:bg-zinc-50"
        >
          <Compass className="h-3.5 w-3.5 text-[#059669]" />
          <span>Back to Discover</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500 daylight-card-shadow">
          Loading mutual matches...
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center daylight-card-shadow">
          <HeartHandshake className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-3 text-lg font-bold tracking-tight text-zinc-900">
            No mutual matches yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-600">
            Head to Discover and express interest in startups or builders to unlock direct contact
            channels.
          </p>
          <Link
            to="/discover"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Open Discover Feed
          </Link>
        </div>
      ) : (
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-5"
        >
          {matches.map((match) => {
            const counterpart = activeRole === 'builder' ? match.founder : match.builder
            const contact = counterpart.contact
            const whatsappDigits = contact.whatsapp?.replace(/[^0-9]/g, '')

            return (
              <motion.div
                key={match.id}
                variants={fadeUpVariants}
                className="rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow transition hover:border-zinc-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 font-mono text-sm font-bold text-[#BEF264]">
                      {counterpart.avatarInitials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                          {match.founder.startupName} × {match.builder.fullName}
                        </h2>
                        <Badge variant={match.roleContext === 'Co-founder' ? 'equity' : 'lime'}>
                          {match.roleContext}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Matched {formatShortDate(match.matchedAt)} •{' '}
                        {activeRole === 'builder'
                          ? `${match.founder.founderName} (${match.founder.stage} Stage)`
                          : match.builder.headline}
                      </p>
                    </div>
                  </div>

                  <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                    Contact Unlocked
                  </Badge>
                </div>

                <p className="mt-4 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-zinc-700">
                  {match.mutualNote}
                </p>

                {/* Direct Contact Channels */}
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Email */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5">
                    <a
                      href={`mailto:${contact.email}`}
                      className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-800 hover:text-zinc-950"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[#059669]" />
                      <span className="truncate font-mono">{contact.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopy('Email', contact.email)}
                      aria-label="Copy email"
                      className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* LinkedIn */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5">
                    <a
                      href={contact.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-800 hover:text-zinc-950"
                    >
                      <LinkedInIcon className="h-4 w-4 shrink-0 text-sky-600" />
                      <span className="truncate">LinkedIn Profile</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopy('LinkedIn URL', contact.linkedinUrl)}
                      aria-label="Copy LinkedIn URL"
                      className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* GitHub */}
                  {contact.githubUrl && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5">
                      <a
                        href={contact.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-800 hover:text-zinc-950"
                      >
                        <GitHubIcon className="h-4 w-4 shrink-0 text-zinc-900" />
                        <span className="truncate">GitHub Profile</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopy('GitHub URL', contact.githubUrl!)}
                        aria-label="Copy GitHub URL"
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Resume */}
                  {contact.resumeUrl && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5">
                      <a
                        href={contact.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-800 hover:text-zinc-950"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                        <span className="truncate">Verified Resume</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopy('Resume URL', contact.resumeUrl!)}
                        aria-label="Copy Resume URL"
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* WhatsApp */}
                  {contact.whatsapp && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5">
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-800 hover:text-zinc-950"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0 text-[#059669]" />
                        <span className="truncate font-mono">{contact.whatsapp}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopy('WhatsApp', contact.whatsapp!)}
                        aria-label="Copy WhatsApp number"
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
