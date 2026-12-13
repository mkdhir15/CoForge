import type { GitHubRepo } from '../types'

interface GitHubApiRepo {
  name: string
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  html_url: string
  updated_at: string
  fork: boolean
}

export interface GitHubFetchResult {
  repos: GitHubRepo[]
  topLanguages: string[]
  source: 'live' | 'fallback'
}

const repoCache = new Map<string, GitHubFetchResult>()

/**
 * Fetches top public repositories from GitHub REST API with graceful fallback
 * to verified mock data when offline, rate-limited, or testing demo usernames.
 */
export async function fetchGitHubProofOfWork(
  username: string,
  fallbackRepos: GitHubRepo[],
  fallbackLanguages: string[],
): Promise<GitHubFetchResult> {
  const cleanUsername = username.trim().replace(/^@/, '')
  if (!cleanUsername) {
    return { repos: fallbackRepos, topLanguages: fallbackLanguages, source: 'fallback' }
  }

  const cached = repoCache.get(cleanUsername.toLowerCase())
  if (cached) return cached

  try {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 3500)

    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUsername)}/repos?sort=stars&per_page=6`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.github+json',
        },
      },
    )
    window.clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`GitHub HTTP ${response.status}`)
    }

    const data = (await response.json()) as GitHubApiRepo[]
    const nonForks = data.filter((repo) => !repo.fork)
    const selected = (nonForks.length > 0 ? nonForks : data).slice(0, 3)

    if (selected.length === 0) {
      throw new Error('No public repositories returned')
    }

    const repos: GitHubRepo[] = selected.map((repo) => ({
      name: repo.name,
      description: repo.description || 'Verified public repository on GitHub.',
      language: repo.language || 'TypeScript',
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      url: repo.html_url,
      updatedAt: repo.updated_at,
    }))

    const languages = Array.from(
      new Set(selected.map((repo) => repo.language).filter((lang): lang is string => Boolean(lang))),
    ).slice(0, 4)

    const result: GitHubFetchResult = {
      repos,
      topLanguages: languages.length > 0 ? languages : fallbackLanguages,
      source: 'live',
    }
    repoCache.set(cleanUsername.toLowerCase(), result)
    return result
  } catch {
    const fallback: GitHubFetchResult = {
      repos: fallbackRepos,
      topLanguages: fallbackLanguages,
      source: 'fallback',
    }
    repoCache.set(cleanUsername.toLowerCase(), fallback)
    return fallback
  }
}
