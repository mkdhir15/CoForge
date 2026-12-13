import { motion } from 'framer-motion'
import {
  Building2,
  Check,
  Clock,
  Flag,
  Globe,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { Badge } from '../../components/Badge'
import { springCardPhysics } from '../../lib/motion'
import type { BuilderProfile, FounderProfile } from '../../types'
import { ProofOfWorkCard } from '../proof-of-work/ProofOfWorkCard'

interface ProfileCardProps {
  profile: FounderProfile | BuilderProfile
  exitDirection: 'left' | 'right'
  isBusy: boolean
  onPass: () => void
  onInterest: () => void
  onReport: () => void
}

export function ProfileCard({
  profile,
  exitDirection,
  isBusy,
  onPass,
  onInterest,
  onReport,
}: ProfileCardProps) {
  const isFounder = profile.role === 'founder'

  return (
    <motion.article
      key={profile.id}
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{
        opacity: 0,
        x: exitDirection === 'right' ? 220 : -220,
        rotate: exitDirection === 'right' ? 6 : -6,
        transition: { duration: 0.25 },
      }}
      transition={springCardPhysics}
      className="rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow sm:p-7"
    >
      {isFounder ? (
        <FounderCardBody profile={profile} />
      ) : (
        <BuilderCardBody profile={profile} />
      )}

      {/* Action Bar */}
      <div className="mt-6 flex flex-col gap-3 border-t border-zinc-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onReport}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
        >
          <Flag className="h-3.5 w-3.5" />
          <span>Report Issue</span>
        </button>

        <div className="flex flex-1 items-center justify-end gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onPass}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-50 sm:flex-none"
          >
            <X className="h-4 w-4 text-zinc-500" />
            <span>Pass</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onInterest}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-50 sm:flex-none"
          >
            <Check className="h-4 w-4 text-[#BEF264]" />
            <span>{isFounder ? 'Invite / Swipe Right' : 'Invite Builder'}</span>
          </button>
        </div>
      </div>
    </motion.article>
  )
}

function FounderCardBody({ profile }: { profile: FounderProfile }) {
  return (
    <div>
      {/* Trust Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge
          variant={profile.verificationStatus === 'verified' ? 'trust' : 'warning'}
          icon={<ShieldCheck className="h-3.5 w-3.5" />}
        >
          {profile.verificationStatus === 'verified' ? 'Verified Startup' : 'Pending Verification'}
        </Badge>
        <div className="flex items-center gap-2">
          <Badge variant="lime">{profile.stage}</Badge>
          <Badge variant="neutral" icon={<Clock className="h-3 w-3" />}>
            {profile.commitment}
          </Badge>
        </div>
      </div>

      {/* Identity */}
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-zinc-200 bg-[#F4F4F5] font-mono text-base font-bold text-zinc-900">
            {profile.avatarInitials}
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
              {profile.startupName}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <span>
                {profile.founderName} ({profile.founderTitle})
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {profile.location}
              </span>
            </p>
          </div>
        </div>

        {profile.websiteUrl && (
          <a
            href={profile.websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50"
          >
            <Globe className="h-3.5 w-3.5 text-[#059669]" />
            <span>Website</span>
          </a>
        )}
      </div>

      {/* Pitch & Description */}
      <p className="mt-5 text-base font-semibold leading-snug text-zinc-900">
        {profile.oneLinePitch}
      </p>
      <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">{profile.description}</p>

      {/* Roles & Stack */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-[#F8FAFC] p-3.5">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Roles Needed
          </p>
          <div className="flex flex-wrap gap-1.5">
            {profile.rolesNeeded.map((role) => (
              <Badge key={role} variant={role === 'Co-founder' ? 'equity' : 'neutral'}>
                {role}
              </Badge>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-[#F8FAFC] p-3.5">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Core Stack
          </p>
          <div className="flex flex-wrap gap-1.5">
            {profile.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-800"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Compensation & Domain Proof */}
      <div className="mt-4 grid gap-3 rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4 text-xs sm:grid-cols-2">
        <div>
          <span className="font-medium text-zinc-500">Compensation Offered</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {profile.compensationOffered.map((c) => (
              <Badge key={c} variant={c === 'Equity' ? 'equity' : 'trust'}>
                {c}
              </Badge>
            ))}
          </div>
          <p className="mt-1.5 font-mono text-xs font-semibold text-[#059669]">
            {profile.compensationDetails}
          </p>
        </div>

        <div>
          <span className="inline-flex items-center gap-1 font-medium text-zinc-500">
            <Building2 className="h-3.5 w-3.5" />
            <span>Domain / LinkedIn Proof</span>
          </span>
          <p className="mt-1.5 font-mono text-xs font-medium text-zinc-800">
            {profile.startupDomainOrLinkedin}
          </p>
        </div>
      </div>
    </div>
  )
}

function BuilderCardBody({ profile }: { profile: BuilderProfile }) {
  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {profile.rolesOpenTo.map((role) => (
            <Badge
              key={role}
              variant={role === 'Co-founder' ? 'equity' : 'neutral'}
              icon={role === 'Co-founder' ? <Sparkles className="h-3 w-3" /> : undefined}
            >
              {role}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="lime" icon={<Clock className="h-3 w-3" />}>
            {profile.commitmentPreference}
          </Badge>
          {profile.compensationPreference.map((c) => (
            <Badge key={c} variant={c === 'Equity' ? 'equity' : 'trust'}>
              {c}
            </Badge>
          ))}
        </div>
      </div>

      {/* Identity */}
      <div className="mt-5 flex items-center gap-3.5">
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-zinc-900 font-mono text-base font-bold text-[#BEF264]">
          {profile.avatarInitials}
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">{profile.fullName}</h2>
          <p className="mt-0.5 text-sm font-semibold text-[#059669]">{profile.headline}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-500">
            <MapPin className="h-3 w-3" />
            <span>{profile.location}</span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-zinc-600">{profile.bio}</p>

      {/* Stack Tags */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {profile.techStack.map((tech) => (
          <span
            key={tech}
            className="rounded-md border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 font-mono text-xs font-medium text-zinc-800"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Embedded GitHub Proof-of-Work Card */}
      <div className="mt-5">
        <ProofOfWorkCard proofOfWork={profile.proofOfWork} />
      </div>
    </div>
  )
}
