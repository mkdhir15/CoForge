import { getInitials } from '../lib/utils'
import type {
  AuthSession,
  BuilderOnboardingInput,
  BuilderProfile,
  DiscoverFilters,
  FounderOnboardingInput,
  FounderProfile,
  MatchConnection,
  ReportReason,
  RoleNeeded,
  SafetyReport,
  SwipeAction,
  UserRole,
} from '../types'
import {
  INITIAL_BUILDERS,
  INITIAL_FOUNDERS,
  INITIAL_MATCHES,
  INITIAL_REPORTS,
  RECIPROCAL_INTEREST_FOR_BUILDER,
  RECIPROCAL_INTEREST_FOR_FOUNDER,
  SIGNED_OUT_SESSION,
} from './mockData'

const STORAGE_KEY = 'coforge_app_state_v2'

interface AppDatabaseState {
  session: AuthSession
  founders: FounderProfile[]
  builders: BuilderProfile[]
  swipes: SwipeAction[]
  matches: MatchConnection[]
  reports: SafetyReport[]
}

export interface SwipeResult {
  swipe: SwipeAction
  newMatch: MatchConnection | null
}

export interface ICoforgeRepository {
  getSession(): Promise<AuthSession>
  syncOAuthSession(user: {
    userId: string
    email: string
    displayName: string
  }): Promise<AuthSession>
  signOut(): Promise<AuthSession>
  completeBuilderOnboarding(input: BuilderOnboardingInput): Promise<BuilderProfile>
  completeFounderOnboarding(input: FounderOnboardingInput): Promise<FounderProfile>
  getDiscoverFeed(
    role: UserRole,
    filters: DiscoverFilters,
  ): Promise<Array<FounderProfile | BuilderProfile>>
  recordSwipe(targetId: string, decision: 'pass' | 'interest'): Promise<SwipeResult>
  getMatches(): Promise<MatchConnection[]>
  submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reason: ReportReason
    details: string
  }): Promise<SafetyReport>
}

function createInitialState(): AppDatabaseState {
  return {
    session: structuredClone(SIGNED_OUT_SESSION),
    founders: structuredClone(INITIAL_FOUNDERS),
    builders: structuredClone(INITIAL_BUILDERS),
    swipes: [],
    matches: structuredClone(INITIAL_MATCHES),
    reports: structuredClone(INITIAL_REPORTS),
  }
}

function loadState(): AppDatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const fresh = createInitialState()
      saveState(fresh)
      return fresh
    }
    return JSON.parse(raw) as AppDatabaseState
  } catch {
    return createInitialState()
  }
}

function saveState(state: AppDatabaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

const delay = (ms = 90) => new Promise((resolve) => window.setTimeout(resolve, ms))

class CoforgeRepository implements ICoforgeRepository {
  async getSession(): Promise<AuthSession> {
    await delay(30)
    return loadState().session
  }

  async syncOAuthSession(user: {
    userId: string
    email: string
    displayName: string
  }): Promise<AuthSession> {
    await delay(40)
    const state = loadState()
    const matchingFounder = state.founders.find(
      (f) => f.id === user.userId || f.contact.email.toLowerCase() === user.email.toLowerCase(),
    )
    const matchingBuilder = state.builders.find(
      (b) => b.id === user.userId || b.contact.email.toLowerCase() === user.email.toLowerCase(),
    )

    if (matchingFounder) {
      state.session = {
        isAuthenticated: true,
        role: 'founder',
        userId: matchingFounder.id,
        displayName: matchingFounder.founderName,
        email: matchingFounder.contact.email,
        onboardingComplete: true,
      }
    } else if (matchingBuilder) {
      state.session = {
        isAuthenticated: true,
        role: 'builder',
        userId: matchingBuilder.id,
        displayName: matchingBuilder.fullName,
        email: matchingBuilder.contact.email,
        onboardingComplete: true,
      }
    } else {
      state.session = {
        isAuthenticated: true,
        role: null,
        userId: user.userId,
        displayName: user.displayName,
        email: user.email,
        onboardingComplete: false,
      }
    }

    saveState(state)
    return state.session
  }

  async signOut(): Promise<AuthSession> {
    await delay(40)
    const state = loadState()
    state.session = structuredClone(SIGNED_OUT_SESSION)
    saveState(state)
    return state.session
  }

  async completeBuilderOnboarding(input: BuilderOnboardingInput): Promise<BuilderProfile> {
    await delay(150)
    const state = loadState()
    const cleanGh = input.githubUsername.trim().replace(/^@/, '')
    const userId = state.session.userId || `builder-${Date.now()}`

    const newBuilder: BuilderProfile = {
      id: userId,
      role: 'builder',
      fullName: input.fullName.trim(),
      avatarInitials: getInitials(input.fullName),
      headline: input.headline.trim(),
      bio: input.bio.trim(),
      location: input.location.trim(),
      techStack: input.techStack,
      rolesOpenTo: input.rolesOpenTo,
      commitment: input.commitment,
      compensationPreference: input.compensationPreference,
      proofOfWork: {
        githubUsername: cleanGh,
        githubVerified: true,
        topLanguages: input.techStack.slice(0, 3),
        contributionsLastYear: 640,
        repos: [
          {
            name: `${cleanGh}-core-engine`,
            description: 'Featured repository imported during CoForge builder verification.',
            language: input.techStack[0] ?? 'TypeScript',
            stars: 42,
            forks: 6,
            url: `https://github.com/${cleanGh}`,
          },
        ],
        liveDemoUrls: [
          { label: 'Primary Live Project', url: input.liveProjectUrl.trim() },
          ...(input.portfolioUrl?.trim()
            ? [{ label: 'Portfolio', url: input.portfolioUrl.trim() }]
            : []),
        ],
        resumeUrl: input.resumeUrl.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
      },
      verificationStatus: 'verified',
      flagCount: 0,
      contact: {
        email: input.email.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        githubUrl: `https://github.com/${cleanGh}`,
        resumeUrl: input.resumeUrl.trim(),
        whatsapp: input.whatsapp?.trim() || undefined,
      },
      createdAt: new Date().toISOString(),
    }

    state.builders = [newBuilder, ...state.builders.filter((b) => b.id !== userId)]
    state.session = {
      isAuthenticated: true,
      role: 'builder',
      userId,
      displayName: newBuilder.fullName,
      email: newBuilder.contact.email,
      onboardingComplete: true,
    }
    saveState(state)
    return newBuilder
  }

  async completeFounderOnboarding(input: FounderOnboardingInput): Promise<FounderProfile> {
    await delay(150)
    const state = loadState()
    const userId = state.session.userId || `founder-${Date.now()}`

    const newFounder: FounderProfile = {
      id: userId,
      role: 'founder',
      founderName: input.founderName.trim(),
      founderTitle: input.founderTitle.trim(),
      avatarInitials: getInitials(input.founderName),
      startupName: input.startupName.trim(),
      oneLinePitch: input.oneLinePitch.trim(),
      description: input.description.trim(),
      location: input.location.trim(),
      stage: input.stage,
      rolesNeeded: input.rolesNeeded,
      techStack: input.techStack,
      compensationOffered: input.compensationOffered,
      compensationDetails: input.compensationDetails.trim(),
      commitment: input.commitment,
      domainOrCinProof: input.domainOrCinProof.trim(),
      websiteUrl: input.websiteUrl?.trim() || undefined,
      zeroFeePledged: input.zeroFeePledged,
      verificationStatus: 'verified',
      flagCount: 0,
      contact: {
        email: input.email.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        whatsapp: input.whatsapp?.trim() || undefined,
      },
      createdAt: new Date().toISOString(),
    }

    state.founders = [newFounder, ...state.founders.filter((f) => f.id !== userId)]
    state.session = {
      isAuthenticated: true,
      role: 'founder',
      userId,
      displayName: newFounder.founderName,
      email: newFounder.contact.email,
      onboardingComplete: true,
    }
    saveState(state)
    return newFounder
  }

  async getDiscoverFeed(
    role: UserRole,
    filters: DiscoverFilters,
  ): Promise<Array<FounderProfile | BuilderProfile>> {
    await delay(80)
    const state = loadState()
    const swipedIds = new Set(
      state.swipes.filter((s) => s.actorRole === role).map((s) => s.targetId),
    )

    const stackQuery = filters.techStack.trim().toLowerCase()

    if (role === 'builder') {
      return state.founders.filter((founder) => {
        if (founder.verificationStatus !== 'verified') return false
        if (swipedIds.has(founder.id)) return false
        if (filters.stage !== 'All' && founder.stage !== filters.stage) return false
        if (filters.roleType !== 'All' && !founder.rolesNeeded.includes(filters.roleType)) {
          return false
        }
        if (
          filters.compensation !== 'All' &&
          !founder.compensationOffered.includes(filters.compensation)
        ) {
          return false
        }
        if (
          stackQuery &&
          !founder.techStack.some((t) => t.toLowerCase().includes(stackQuery)) &&
          !founder.startupName.toLowerCase().includes(stackQuery)
        ) {
          return false
        }
        return true
      })
    }

    return state.builders.filter((builder) => {
      if (builder.verificationStatus === 'suspended' || builder.verificationStatus === 'rejected') {
        return false
      }
      if (swipedIds.has(builder.id)) return false
      if (filters.roleType !== 'All' && !builder.rolesOpenTo.includes(filters.roleType)) {
        return false
      }
      if (
        filters.compensation !== 'All' &&
        !builder.compensationPreference.includes(filters.compensation)
      ) {
        return false
      }
      if (
        stackQuery &&
        !builder.techStack.some((t) => t.toLowerCase().includes(stackQuery)) &&
        !builder.fullName.toLowerCase().includes(stackQuery)
      ) {
        return false
      }
      return true
    })
  }

  async recordSwipe(targetId: string, decision: 'pass' | 'interest'): Promise<SwipeResult> {
    await delay(120)
    const state = loadState()
    const { role, userId } = state.session
    if (!role) {
      throw new Error('Complete role onboarding before browsing profiles.')
    }

    const swipe: SwipeAction = {
      id: `swipe-${Date.now()}`,
      actorRole: role,
      actorId: userId,
      targetId,
      decision,
      createdAt: new Date().toISOString(),
    }

    state.swipes = [
      ...state.swipes.filter((s) => !(s.actorRole === role && s.targetId === targetId)),
      swipe,
    ]

    let newMatch: MatchConnection | null = null

    if (decision === 'interest') {
      const reciprocated =
        role === 'builder'
          ? RECIPROCAL_INTEREST_FOR_BUILDER.has(targetId)
          : RECIPROCAL_INTEREST_FOR_FOUNDER.has(targetId)

      if (reciprocated) {
        const activeFounder =
          role === 'founder'
            ? state.founders.find((f) => f.id === userId) ?? state.founders[0]
            : state.founders.find((f) => f.id === targetId)

        const activeBuilder =
          role === 'builder'
            ? state.builders.find((b) => b.id === userId) ?? state.builders[0]
            : state.builders.find((b) => b.id === targetId)

        if (activeFounder && activeBuilder) {
          const alreadyMatched = state.matches.some(
            (m) => m.founderId === activeFounder.id && m.builderId === activeBuilder.id,
          )

          if (!alreadyMatched) {
            const sharedRole: RoleNeeded =
              activeFounder.rolesNeeded.find((r) => activeBuilder.rolesOpenTo.includes(r)) ??
              activeFounder.rolesNeeded[0] ??
              'Early Hire'

            newMatch = {
              id: `match-${Date.now()}`,
              founderId: activeFounder.id,
              builderId: activeBuilder.id,
              matchedAt: new Date().toISOString(),
              roleContext: sharedRole,
              mutualNote: `Mutual interest confirmed between ${activeFounder.startupName} and ${activeBuilder.fullName}. Direct contact channels unlocked.`,
              founder: activeFounder,
              builder: activeBuilder,
            }
            state.matches = [newMatch, ...state.matches]
          }
        }
      }
    }

    saveState(state)
    return { swipe, newMatch }
  }

  async getMatches(): Promise<MatchConnection[]> {
    await delay(70)
    const state = loadState()
    return state.matches
  }

  async submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reason: ReportReason
    details: string
  }): Promise<SafetyReport> {
    await delay(120)
    const state = loadState()

    const report: SafetyReport = {
      id: `report-${Date.now()}`,
      targetId: params.targetId,
      targetName: params.targetName,
      targetRole: params.targetRole,
      reportedByRole: state.session.role ?? 'builder',
      reason: params.reason,
      details: params.details.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    }

    state.reports = [report, ...state.reports]

    if (params.targetRole === 'founder') {
      state.founders = state.founders.map((f) => {
        if (f.id !== params.targetId) return f
        const nextFlags = f.flagCount + 1
        return {
          ...f,
          flagCount: nextFlags,
          verificationStatus: nextFlags >= 2 ? 'suspended' : f.verificationStatus,
        }
      })
    } else {
      state.builders = state.builders.map((b) => {
        if (b.id !== params.targetId) return b
        const nextFlags = b.flagCount + 1
        return {
          ...b,
          flagCount: nextFlags,
          verificationStatus: nextFlags >= 3 ? 'suspended' : b.verificationStatus,
        }
      })
    }

    saveState(state)
    return report
  }
}

export const coforgeService: ICoforgeRepository = new CoforgeRepository()
