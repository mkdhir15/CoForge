import { useNavigate } from 'react-router-dom'
import { ArrowRight, HeartHandshake, LockOpen, Sparkles } from 'lucide-react'
import { Badge } from '../../components/Badge'
import { Modal } from '../../components/Modal'
import type { MatchConnection } from '../../types'

interface MutualMatchModalProps {
  match: MatchConnection | null
  onClose: () => void
}

export function MutualMatchModal({ match, onClose }: MutualMatchModalProps) {
  const navigate = useNavigate()

  if (!match) return null

  return (
    <Modal
      open={Boolean(match)}
      onClose={onClose}
      title="Mutual Match! Contact Unlocked"
      subtitle="Both sides opted in. Direct contact channels are now unlocked."
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-[#BEF264] shadow-sm">
            <HeartHandshake className="h-6 w-6" />
          </div>

          <Badge variant="lime" icon={<Sparkles className="h-3 w-3" />}>
            {match.roleContext} Connection
          </Badge>

          <div className="mt-4 flex items-center justify-center gap-3 text-sm font-bold text-zinc-900">
            <span className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 shadow-2xs">
              {match.founder.startupName}
            </span>
            <span className="text-[#059669]">×</span>
            <span className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 shadow-2xs">
              {match.builder.fullName}
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-zinc-600">{match.mutualNote}</p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-zinc-700">
          <LockOpen className="h-4 w-4 shrink-0 text-[#059669]" />
          <span>Email, LinkedIn, GitHub, Resume & WhatsApp are unlocked on your Matches page.</span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50"
          >
            Keep Discovering
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate('/matches')
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            <span>Open Contact Channels</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </Modal>
  )
}
