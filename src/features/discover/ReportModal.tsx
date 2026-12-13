import { useState, type FormEvent } from 'react'
import { AlertTriangle, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '../../components/Modal'
import { cn } from '../../lib/utils'
import { coforgeService } from '../../services/coforgeService'
import type { ReportReason, UserRole } from '../../types'

interface ReportModalProps {
  open: boolean
  onClose: () => void
  targetId: string
  targetName: string
  targetRole: UserRole
  onReported?: () => void
}

const REASONS: Array<{ value: ReportReason; label: string; description: string }> = [
  {
    value: 'fee_demand',
    label: 'Demanding Upfront Money / Fee (Zero-Fee Violation)',
    description: 'Requested upfront application, training, or onboarding fees.',
  },
  {
    value: 'spam_or_fake',
    label: 'Fake Profile or Spam',
    description: 'Automated spam, impersonation, or synthetic profile activity.',
  },
  {
    value: 'harassment',
    label: 'Harassment or Abusive Behavior',
    description: 'Hostile, discriminatory, or unprofessional conduct.',
  },
  {
    value: 'misrepresentation',
    label: 'Misleading Startup / Proof-of-Work Details',
    description: 'Inaccurate startup funding/domain claims or fabricated repositories.',
  },
]

export function ReportModal({
  open,
  onClose,
  targetId,
  targetName,
  targetRole,
  onReported,
}: ReportModalProps) {
  const [reportCategory, setReportCategory] = useState<ReportReason>('fee_demand')
  const [details, setDetails] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (details.trim().length < 10) {
      toast.error('Please add at least 10 characters explaining what happened.')
      return
    }
    setIsSubmitting(true)
    try {
      await coforgeService.submitReport({
        targetId,
        targetName,
        targetRole,
        reportCategory,
        details,
      })
      toast.success('Safety report submitted', {
        description: 'Our trust & safety queue has logged this report.',
      })
      setDetails('')
      onReported?.()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report Trust & Safety Issue"
      subtitle={`Target: ${targetName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>
            CoForge enforces strict zero-fee and proof-of-work integrity standards. Verified
            violations result in account suspension or permanent ban.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-700">Report Category</label>
          {REASONS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setReportCategory(item.value)}
              className={cn(
                'w-full rounded-xl border p-3 text-left transition',
                reportCategory === item.value
                  ? 'border-rose-400 bg-rose-50/70'
                  : 'border-zinc-200 bg-[#FAFAFA] hover:border-zinc-300',
              )}
            >
              <div className="text-xs font-semibold text-zinc-900">{item.label}</div>
              <div className="mt-0.5 text-[11px] text-zinc-600">{item.description}</div>
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
            Evidence / Context *
          </label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
            placeholder="Share details of the issue..."
            className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Submit Report</span>
          </button>
        </div>
      </form>
    </Modal>
  )
}
