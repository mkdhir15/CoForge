import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Flag,
  HeartHandshake,
  Lock,
  LockOpen,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { GitHubIcon, LinkedInIcon } from '../../components/BrandIcons'
import { fadeUpVariants, staggerContainerVariants } from '../../lib/motion'
import { cn, formatShortDate } from '../../lib/utils'
import { coforgeService } from '../../services/coforgeService'
import type { MatchOutcome } from '../../types'
import { useAuth } from '../auth/authContextStore'
import { ReportModal } from '../discover/ReportModal'

const OUTCOME_OPTIONS: Array<{ value: MatchOutcome; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'intro_call_held', label: 'Intro Call Held' },
  { value: 'trial_sprint_started', label: 'Trial Sprint Started' },
  { value: 'partnership_formed', label: 'Partnership Formed' },
  { value: 'no_response', label: 'No Response' },
]

export function MatchesPage() {
  const { session } = useAuth()
  const activeRole = session?.role ?? 'builder'
  const queryClient = useQueryClient()

  const [reportTarget, setReportTarget] = useState<{
    id: string
    name: string
    role: 'founder' | 'builder'
  } | null>(null)

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => coforgeService.getMatches(),
  })

  const outcomeMutation = useMutation({
    mutationFn: ({ matchId, outcome }: { matchId: string; outcome: MatchOutcome }) =>
      coforgeService.updateMatchOutcome(matchId, outcome),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      toast.success('Match check-in outcome saved!')
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to save outcome.')
    },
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
            Contacts unlock only after both sides swipe right. Log your 48-hour connection check-in
            below.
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
            Head to Discover and invite startups or builders to unlock direct contact channels.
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
            const contact = match.contactUnlocked ? counterpart.contact : undefined
            const whatsappDigits = contact?.whatsapp?.replace(/[^0-9]/g, '')
            const counterpartName =
              activeRole === 'builder'
                ? `${match.founder.startupName} (${match.founder.founderName})`
                : match.builder.fullName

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
                          ? `${match.founder.founderName} (${match.founder.stage})`
                          : match.builder.headline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                      {match.contactUnlocked ? 'Contact Unlocked' : 'Locked'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          id: counterpart.id,
                          name: counterpartName,
                          role: counterpart.role,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Flag className="h-3 w-3" />
                      <span>Report</span>
                    </button>
                  </div>
                </div>

                <p className="mt-4 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-zinc-700">
                  {match.mutualNote}
                </p>

                {/* Direct Contact Channels (strictly unlocked only when contactUnlocked && contact exist) */}
                {contact ? (
                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
                ) : (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-200 bg-[#FAFAFA] px-4 py-3 text-xs text-zinc-500">
                    <Lock className="h-4 w-4" />
                    <span>Contact channels unlock once mutual verification completes.</span>
                  </div>
                )}

                {/* 48-Hour Check-In & Outcome Capture */}
                <div className="mt-5 rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                      {match.checkin48hSent ? (
                        <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                      ) : (
                        <Clock className="h-4 w-4 text-amber-600" />
                      )}
                      <span>48-Hour Check-In: Did you connect? Log your match progress</span>
                    </div>

                    <span className="font-mono text-[11px] font-medium text-zinc-500">
                      Status:{' '}
                      <strong className="text-zinc-900">
                        {OUTCOME_OPTIONS.find((o) => o.value === match.matchOutcome)?.label ??
                          'Pending'}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {OUTCOME_OPTIONS.map((opt) => {
                      const active = match.matchOutcome === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={outcomeMutation.isPending}
                          onClick={() =>
                            outcomeMutation.mutate({ matchId: match.id, outcome: opt.value })
                          }
                          className={cn(
                            'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                            active
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50',
                          )}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      )}

      {reportTarget && (
        <ReportModal
          open={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          targetRole={reportTarget.role}
        />
      )}
    </div>
  )
}
