import { useQuery } from '@tanstack/react-query'
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderGit2,
  GitFork,
  Globe,
  Star,
} from 'lucide-react'
import { Badge } from '../../components/Badge'
import { GitHubIcon } from '../../components/BrandIcons'
import { fetchGitHubProofOfWork } from '../../lib/github'
import { cn } from '../../lib/utils'
import type { ProofOfWork } from '../../types'

interface ProofOfWorkCardProps {
  proofOfWork: ProofOfWork
  compact?: boolean
  className?: string
}

const languageDotColor: Record<string, string> = {
  TypeScript: 'bg-sky-500',
  JavaScript: 'bg-amber-500',
  Rust: 'bg-orange-500',
  Python: 'bg-emerald-500',
  Go: 'bg-cyan-500',
  Dart: 'bg-indigo-500',
  Swift: 'bg-rose-500',
}

export function ProofOfWorkCard({
  proofOfWork,
  compact = false,
  className,
}: ProofOfWorkCardProps) {
  const { data } = useQuery({
    queryKey: ['github-pow', proofOfWork.githubUsername],
    queryFn: () =>
      fetchGitHubProofOfWork(
        proofOfWork.githubUsername,
        proofOfWork.repos,
        proofOfWork.topLanguages,
      ),
    staleTime: 1000 * 60 * 10,
    initialData: {
      repos: proofOfWork.repos,
      topLanguages: proofOfWork.topLanguages,
      source: 'fallback' as const,
    },
  })

  const reposToDisplay = compact ? data.repos.slice(0, 2) : data.repos.slice(0, 3)

  return (
    <div
      className={cn(
        'rounded-xl border border-zinc-200 bg-[#F8FAFC] p-4',
        className,
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge
            variant="trust"
            icon={<CheckCircle2 className="h-3 w-3 text-[#059669]" />}
          >
            GitHub Verified
          </Badge>
          <a
            href={`https://github.com/${proofOfWork.githubUsername}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-zinc-700 transition hover:text-zinc-950"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            <span>@{proofOfWork.githubUsername}</span>
          </a>
        </div>

        <div className="flex items-center gap-2">
          {proofOfWork.contributionsLastYear && (
            <span className="font-mono text-[11px] text-zinc-500">
              {proofOfWork.contributionsLastYear.toLocaleString()} commits/yr
            </span>
          )}
          <span
            className={cn(
              'rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
              data.source === 'live'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                : 'border-zinc-200 bg-white text-zinc-600',
            )}
          >
            {data.source === 'live' ? 'Live API' : 'Verified Snapshot'}
          </span>
        </div>
      </div>

      {/* Top Languages */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Languages:
        </span>
        {data.topLanguages.map((lang) => (
          <span
            key={lang}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-800"
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                languageDotColor[lang] ?? 'bg-emerald-500',
              )}
            />
            {lang}
          </span>
        ))}
      </div>

      {/* Repositories */}
      <div className="mt-3.5 space-y-2">
        {reposToDisplay.map((repo) => (
          <a
            key={repo.name}
            href={repo.url}
            target="_blank"
            rel="noreferrer"
            className="group block rounded-xl border border-zinc-200 bg-white p-3 transition hover:border-zinc-400 hover:shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                <FolderGit2 className="h-3.5 w-3.5 text-[#059669]" />
                <span className="font-mono">{repo.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                  {repo.stars}
                </span>
                {typeof repo.forks === 'number' && (
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3 w-3 text-zinc-400" />
                    {repo.forks}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-600">
              {repo.description}
            </p>
          </a>
        ))}
      </div>

      {/* Live Demo & Resume Badges */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3">
        {proofOfWork.liveDemoUrls.map((demo) => (
          <a
            key={demo.url}
            href={demo.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-800 transition hover:border-zinc-400 hover:bg-zinc-50"
          >
            <Globe className="h-3 w-3 text-[#059669]" />
            <span>{demo.label}</span>
            <ExternalLink className="h-3 w-3 text-zinc-400" />
          </a>
        ))}

        {proofOfWork.resumeUrl && (
          <a
            href={proofOfWork.resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
          >
            <FileText className="h-3 w-3" />
            <span>Verified Resume</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
        )}
      </div>
    </div>
  )
}
