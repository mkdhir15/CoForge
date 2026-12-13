import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { coforgeService } from '../../services/coforgeService'
import { useAuth } from '../auth/authContextStore'
import { ProofOfWorkCard } from '../proof-of-work/ProofOfWorkCard'

export function ProfilePage() {
  const { session, refreshSession } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [appealNote, setAppealNote] = useState('')

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-profile', session?.userId],
    queryFn: () => coforgeService.getMyProfile(),
    enabled: Boolean(session?.isAuthenticated),
  })

  const resubmitMutation = useMutation({
    mutationFn: (note: string) => coforgeService.resubmitVerification(note),
    onSuccess: async () => {
      await refreshSession()
      await queryClient.invalidateQueries({ queryKey: ['my-profile'] })
      setAppealNote('')
      toast.success('Appeal & verification resubmitted!')
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to resubmit verification.')
    },
  })

  const handleResubmit = (event: FormEvent) => {
    event.preventDefault()
    if (appealNote.trim().length < 10) {
      toast.error('Please add at least 10 characters explaining your updated proof.')
      return
    }
    resubmitMutation.mutate(appealNote)
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-zinc-500">
        Loading your profile...
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 daylight-card-shadow">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#059669]" />
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
            Complete Your Role Onboarding
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            You haven’t created a Founder or Builder profile yet. Complete onboarding to unlock
            discovery and matches.
          </p>
          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="mt-6 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Start Onboarding
          </button>
        </div>
      </div>
    )
  }

  const status = profile.verificationStatus

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant={profile.role === 'founder' ? 'equity' : 'lime'}>
            {profile.role === 'founder' ? 'Founder Profile' : 'Builder Profile'}
          </Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
            {profile.role === 'founder' ? profile.startupName : profile.fullName}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </Link>
          {status === 'verified' && (
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <span>Open Discover</span>
            </Link>
          )}
        </div>
      </div>

      {/* Verification Status Banner */}
      {status === 'verified' && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs text-[#059669]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">Verified Profile — Active in Discovery</p>
            <p className="mt-0.5 text-emerald-800">
              Your trust credentials and profile details are verified and visible to matching{' '}
              {profile.role === 'founder' ? 'Builders' : 'Founders'}.
            </p>
          </div>
        </div>
      )}

      {status === 'pending' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Pending Verification</p>
            <p className="mt-0.5 text-amber-800">
              Your profile and verification proof are queued for review. You can update your details
              anytime via Edit Profile.
            </p>
            {profile.verificationNotes && (
              <p className="mt-1.5 font-mono text-[11px] text-amber-900">
                Note: {profile.verificationNotes}
              </p>
            )}
          </div>
        </div>
      )}

      {(status === 'rejected' || status === 'suspended') && (
        <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-xs text-rose-900">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-bold">
                {status === 'rejected' ? 'Verification Rejected' : 'Account Suspended'}
              </p>
              <p className="mt-1 text-rose-800">
                {profile.verificationNotes ||
                  'Additional startup domain, zero-fee pledge, or GitHub proof-of-work verification is required.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleResubmit} className="space-y-3 border-t border-rose-200 pt-4">
            <label className="block text-xs font-semibold text-rose-900">
              Appeal / Resubmit Updated Proof
            </label>
            <textarea
              value={appealNote}
              onChange={(e) => setAppealNote(e.target.value)}
              rows={2}
              placeholder="Provide updated domain, LinkedIn, CIN, or live GitHub deployment link..."
              className="w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={resubmitMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Appeal / Resubmit for Review</span>
              </button>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                <span>Update Onboarding Form</span>
              </Link>
            </div>
          </form>
        </div>
      )}

      {/* Profile Details Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow">
        {profile.role === 'founder' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-200 bg-[#EEF2FF] text-indigo-700">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  {profile.founderName} • {profile.founderTitle}
                </h2>
                <p className="text-xs text-zinc-500">
                  {profile.stage} Stage • {profile.location}
                </p>
              </div>
            </div>

            <p className="text-sm font-semibold text-zinc-900">{profile.oneLinePitch}</p>
            <p className="text-sm text-zinc-600">{profile.description}</p>

            <div className="grid gap-3 rounded-xl border border-zinc-200 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-zinc-500">Domain / LinkedIn Proof</span>
                <p className="mt-1 font-mono font-medium text-zinc-900">
                  {profile.startupDomainOrLinkedin}
                </p>
              </div>
              <div>
                <span className="text-zinc-500">Zero-Fee Pledge</span>
                <p className="mt-1 font-semibold text-[#059669]">
                  {profile.zeroFeePledgeAccepted ? 'Accepted & Signed' : 'Not Accepted'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-zinc-900">{profile.headline}</h2>
                <p className="text-xs text-zinc-500">
                  {profile.commitmentPreference} • {profile.location}
                </p>
              </div>
            </div>

            <p className="text-sm text-zinc-600">{profile.bio}</p>

            <div className="flex flex-wrap gap-1.5">
              {profile.techStack.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 font-mono text-xs font-medium text-zinc-800"
                >
                  {tag}
                </span>
              ))}
            </div>

            <ProofOfWorkCard proofOfWork={profile.proofOfWork} />
          </div>
        )}
      </div>

      {status === 'verified' && (
        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-[#FAFAFA] px-4 py-3 text-xs text-zinc-600">
          <AlertTriangle className="h-4 w-4 text-zinc-400" />
          <span>
            Contact channels (Email, LinkedIn, GitHub, Resume) remain private until a mutual match
            unlocks them.
          </span>
        </div>
      )}
    </div>
  )
}
