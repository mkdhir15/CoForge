import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '../../lib/utils'
import type {
  CompensationType,
  DiscoverFilters,
  RoleNeeded,
  StartupStage,
  UserRole,
} from '../../types'

interface FilterBarProps {
  viewerRole: UserRole
  filters: DiscoverFilters
  onChange: (next: DiscoverFilters) => void
  onReset: () => void
  resultCount: number
}

const STAGES: Array<StartupStage | 'All'> = ['All', 'Idea', 'MVP', 'Traction']
const ROLES: Array<RoleNeeded | 'All'> = ['All', 'Co-founder', 'Early Hire', 'Intern']
const COMPENSATIONS: Array<CompensationType | 'All'> = ['All', 'Paid', 'Equity', 'Stipend']

export function FilterBar({
  viewerRole,
  filters,
  onChange,
  onReset,
  resultCount,
}: FilterBarProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 daylight-card-shadow sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669]" />
          <span>
            {viewerRole === 'builder'
              ? 'Filter Verified Startups'
              : 'Filter GitHub-Verified Builders'}
          </span>
          <span className="rounded-full border border-[#BEF264] bg-[#D9F99D] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1A2E05]">
            {resultCount} available
          </span>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 transition hover:text-zinc-900"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Clear Filters</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Tech Stack / Name
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              value={filters.techStack}
              onChange={(e) => onChange({ ...filters, techStack: e.target.value })}
              placeholder="Rust, React, Python..."
              className="w-full rounded-xl border border-zinc-200 bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Role Type
          </label>
          <select
            value={filters.roleType}
            onChange={(e) =>
              onChange({ ...filters, roleType: e.target.value as RoleNeeded | 'All' })
            }
            className="w-full rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Roles' : r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Compensation
          </label>
          <select
            value={filters.compensation}
            onChange={(e) =>
              onChange({ ...filters, compensation: e.target.value as CompensationType | 'All' })
            }
            className="w-full rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
          >
            {COMPENSATIONS.map((comp) => (
              <option key={comp} value={comp}>
                {comp === 'All' ? 'All Compensation' : comp}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Startup Stage {viewerRole === 'founder' ? '(Startups Only)' : ''}
          </label>
          <div className="flex rounded-xl border border-zinc-200 bg-[#F4F4F5] p-0.5">
            {STAGES.map((st) => (
              <button
                key={st}
                type="button"
                disabled={viewerRole === 'founder'}
                onClick={() => onChange({ ...filters, stage: st })}
                className={cn(
                  'flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
                  filters.stage === st
                    ? 'bg-zinc-900 text-white shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900',
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
