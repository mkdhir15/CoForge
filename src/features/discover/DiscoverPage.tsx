import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence } from 'framer-motion'
import { Compass } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { coforgeService } from '../../services/coforgeService'
import type { DiscoverFilters, MatchConnection } from '../../types'
import { useAuth } from '../auth/authContextStore'
import { MutualMatchModal } from '../matches/MutualMatchModal'
import { FilterBar } from './FilterBar'
import { ProfileCard } from './ProfileCard'
import { ReportModal } from './ReportModal'

const INITIAL_FILTERS: DiscoverFilters = {
  stage: 'All',
  commitment: 'All',
  roleType: 'All',
  techStack: '',
  compensation: 'All',
  verifiedOnly: true,
}

export function DiscoverPage() {
  const { session } = useAuth()
  const activeRole = session?.role ?? 'builder'
  const [filters, setFilters] = useState<DiscoverFilters>(INITIAL_FILTERS)
  const [exitDirection, setExitDirection] = useState<'left' | 'right'>('right')
  const [reportTarget, setReportTarget] = useState<{
    id: string
    name: string
    role: 'founder' | 'builder'
  } | null>(null)
  const [celebrationMatch, setCelebrationMatch] = useState<MatchConnection | null>(null)

  const queryClient = useQueryClient()

  const { data: feed = [], isLoading } = useQuery({
    queryKey: ['discover-feed', activeRole, filters],
    queryFn: () => coforgeService.getDiscoverFeed(activeRole, filters),
  })

  const swipeMutation = useMutation({
    mutationFn: ({ targetId, decision }: { targetId: string; decision: 'pass' | 'interest' }) =>
      coforgeService.recordSwipe(targetId, decision),
    onSuccess: async (result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['discover-feed'] })
      await queryClient.invalidateQueries({ queryKey: ['matches'] })

      if (result.newMatch) {
        setCelebrationMatch(result.newMatch)
      } else if (variables.decision === 'interest') {
        toast.success('Invite sent!', {
          description: 'If they reciprocate, direct contact channels unlock automatically.',
        })
      } else {
        toast('Passed — moving to next profile')
      }
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to record decision.')
    },
  })

  const currentProfile = feed[0]

  const handleDecision = (decision: 'pass' | 'interest') => {
    if (!currentProfile || swipeMutation.isPending) return
    setExitDirection(decision === 'interest' ? 'right' : 'left')
    swipeMutation.mutate({ targetId: currentProfile.id, decision })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <Badge
          variant={activeRole === 'builder' ? 'trust' : 'equity'}
          icon={<Compass className="h-3.5 w-3.5" />}
        >
          {activeRole === 'builder'
            ? 'Builder Workspace • Verified Startups'
            : 'Founder Workspace • Proof-of-Work Builders'}
        </Badge>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          {activeRole === 'builder' ? 'Discover Verified Startups' : 'Discover Verified Builders'}
        </h1>
      </div>

      <FilterBar
        viewerRole={activeRole}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        resultCount={feed.length}
      />

      {/* Interactive Card Deck */}
      <div className="mt-6">
        {isLoading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500 daylight-card-shadow">
            Loading verified profiles...
          </div>
        ) : currentProfile ? (
          <AnimatePresence mode="wait">
            <ProfileCard
              key={currentProfile.id}
              profile={currentProfile}
              exitDirection={exitDirection}
              isBusy={swipeMutation.isPending}
              onPass={() => handleDecision('pass')}
              onInterest={() => handleDecision('interest')}
              onReport={() =>
                setReportTarget({
                  id: currentProfile.id,
                  name:
                    currentProfile.role === 'founder'
                      ? `${currentProfile.startupName} (${currentProfile.founderName})`
                      : currentProfile.fullName,
                  role: currentProfile.role,
                })
              }
            />
          </AnimatePresence>
        ) : (
          <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center daylight-card-shadow">
            <h2 className="text-lg font-bold tracking-tight text-zinc-900">
              You’ve reviewed all matching profiles
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
              Clear your active filters to broaden your search or check your unlocked connections in
              Matches.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="rounded-full bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {reportTarget && (
        <ReportModal
          open={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          targetRole={reportTarget.role}
          onReported={() => {
            void queryClient.invalidateQueries({ queryKey: ['discover-feed'] })
          }}
        />
      )}

      <MutualMatchModal
        match={celebrationMatch}
        onClose={() => setCelebrationMatch(null)}
      />
    </div>
  )
}
