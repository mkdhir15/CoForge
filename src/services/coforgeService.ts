import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { getInitials } from '../lib/utils'
import type {
  AuthSession,
  BuilderOnboardingInput,
  BuilderProfile,
  CommitmentType,
  CompensationType,
  ContactChannels,
  DiscoverFilters,
  FounderOnboardingInput,
  FounderProfile,
  MatchConnection,
  ProofOfWork,
  ReportReason,
  RoleNeeded,
  SafetyReport,
  StartupStage,
  SwipeAction,
  UserRole,
  VerificationStatus,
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
  clearCachedSession(): void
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

interface FounderRow {
  id: string
  founder_name: string
  founder_title: string
  avatar_initials: string
  startup_name: string
  one_line_pitch: string
  description: string
  location: string
  stage: StartupStage
  roles_needed: RoleNeeded[]
  tech_stack: string[]
  compensation_offered: CompensationType[]
  compensation_details: string
  commitment: CommitmentType
  domain_or_cin_proof: string
  website_url: string | null
  zero_fee_pledged: boolean
  verification_status: VerificationStatus
  flag_count: number
  contact: ContactChannels
  created_at: string
}

interface BuilderRow {
  id: string
  full_name: string
  avatar_initials: string
  headline: string
  bio: string
  location: string
  tech_stack: string[]
  roles_open_to: RoleNeeded[]
  commitment: CommitmentType
  compensation_preference: CompensationType[]
  proof_of_work: ProofOfWork
  verification_status: VerificationStatus
  flag_count: number
  contact: ContactChannels
  created_at: string
}

interface MatchRow {
  id: string
  founder_id: string
  builder_id: string
  matched_at: string
  role_context: RoleNeeded
  mutual_note: string
  founder: FounderRow | null
  builder: BuilderRow | null
}

function toFounderProfile(row: FounderRow): FounderProfile {
  return {
    id: row.id,
    role: 'founder',
    founderName: row.founder_name,
    founderTitle: row.founder_title,
    avatarInitials: row.avatar_initials,
    startupName: row.startup_name,
    oneLinePitch: row.one_line_pitch,
    description: row.description,
    location: row.location,
    stage: row.stage,
    rolesNeeded: row.roles_needed,
    techStack: row.tech_stack,
    compensationOffered: row.compensation_offered,
    compensationDetails: row.compensation_details,
    commitment: row.commitment,
    domainOrCinProof: row.domain_or_cin_proof,
    websiteUrl: row.website_url ?? undefined,
    zeroFeePledged: row.zero_fee_pledged,
    verificationStatus: row.verification_status,
    flagCount: row.flag_count,
    contact: row.contact,
    createdAt: row.created_at,
  }
}

function toBuilderProfile(row: BuilderRow): BuilderProfile {
  return {
    id: row.id,
    role: 'builder',
    fullName: row.full_name,
    avatarInitials: row.avatar_initials,
    headline: row.headline,
    bio: row.bio,
    location: row.location,
    techStack: row.tech_stack,
    rolesOpenTo: row.roles_open_to,
    commitment: row.commitment,
    compensationPreference: row.compensation_preference,
    proofOfWork: row.proof_of_work,
    verificationStatus: row.verification_status,
    flagCount: row.flag_count,
    contact: row.contact,
    createdAt: row.created_at,
  }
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

class SupabaseCoforgeRepository implements ICoforgeRepository {
  private cachedSession: AuthSession = structuredClone(SIGNED_OUT_SESSION)

  private getClient() {
    if (!supabase) {
      throw new Error('Supabase client is not configured.')
    }
    return supabase
  }

  async getSession(): Promise<AuthSession> {
    try {
      const client = this.getClient()
      const { data, error } = await client.auth.getSession()
      if (error || !data.session?.user) {
        this.cachedSession = structuredClone(SIGNED_OUT_SESSION)
        return this.cachedSession
      }
      const user = data.session.user

      return this.syncOAuthSession({
        userId: user.id,
        email: user.email ?? '',
        displayName:
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          user.email?.split('@')[0] ??
          'Member',
      })
    } catch {
      this.cachedSession = structuredClone(SIGNED_OUT_SESSION)
      return this.cachedSession
    }
  }

  clearCachedSession(): void {
    this.cachedSession = structuredClone(SIGNED_OUT_SESSION)
  }

  async syncOAuthSession(user: {
    userId: string
    email: string
    displayName: string
  }): Promise<AuthSession> {
    try {
      const client = this.getClient()

      const [founderRes, builderRes] = await Promise.all([
        client.from('founders').select('*').eq('id', user.userId).maybeSingle<FounderRow>(),
        client.from('builders').select('*').eq('id', user.userId).maybeSingle<BuilderRow>(),
      ])

      if (!founderRes.error && founderRes.data) {
        this.cachedSession = {
          isAuthenticated: true,
          role: 'founder',
          userId: founderRes.data.id,
          displayName: founderRes.data.founder_name,
          email: founderRes.data.contact.email || user.email,
          onboardingComplete: true,
        }
        return this.cachedSession
      }

      if (!builderRes.error && builderRes.data) {
        this.cachedSession = {
          isAuthenticated: true,
          role: 'builder',
          userId: builderRes.data.id,
          displayName: builderRes.data.full_name,
          email: builderRes.data.contact.email || user.email,
          onboardingComplete: true,
        }
        return this.cachedSession
      }
    } catch {
      // Gracefully continue with un-onboarded authenticated session if tables aren't migrated yet
    }

    this.cachedSession = {
      isAuthenticated: true,
      role: null,
      userId: user.userId,
      displayName: user.displayName,
      email: user.email,
      onboardingComplete: false,
    }
    return this.cachedSession
  }

  async signOut(): Promise<AuthSession> {
    const client = this.getClient()
    await client.auth.signOut()
    this.cachedSession = structuredClone(SIGNED_OUT_SESSION)
    return this.cachedSession
  }

  async completeBuilderOnboarding(input: BuilderOnboardingInput): Promise<BuilderProfile> {
    const client = this.getClient()
    const { data: userData } = await client.auth.getUser()
    const userId = userData.user?.id
    if (!userId) {
      throw new Error('You must sign in before saving your builder profile.')
    }

    const cleanGh = input.githubUsername.trim().replace(/^@/, '')
    const rowPayload = {
      id: userId,
      full_name: input.fullName.trim(),
      avatar_initials: getInitials(input.fullName),
      headline: input.headline.trim(),
      bio: input.bio.trim(),
      location: input.location.trim(),
      tech_stack: input.techStack,
      roles_open_to: input.rolesOpenTo,
      commitment: input.commitment,
      compensation_preference: input.compensationPreference,
      proof_of_work: {
        githubUsername: cleanGh,
        githubVerified: true,
        topLanguages: input.techStack.slice(0, 3),
        repos: [
          {
            name: `${cleanGh}-featured`,
            description: 'Verified GitHub repository connected during CoForge onboarding.',
            language: input.techStack[0] ?? 'TypeScript',
            stars: 0,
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
      } satisfies ProofOfWork,
      verification_status: 'verified' as const,
      flag_count: 0,
      contact: {
        email: input.email.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        githubUrl: `https://github.com/${cleanGh}`,
        resumeUrl: input.resumeUrl.trim(),
        whatsapp: input.whatsapp?.trim() || undefined,
      } satisfies ContactChannels,
    }

    const { data, error } = await client
      .from('builders')
      .upsert(rowPayload, { onConflict: 'id' })
      .select('*')
      .single<BuilderRow>()

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to save builder profile.')
    }

    const profile = toBuilderProfile(data)
    this.cachedSession = {
      isAuthenticated: true,
      role: 'builder',
      userId: profile.id,
      displayName: profile.fullName,
      email: profile.contact.email,
      onboardingComplete: true,
    }
    return profile
  }

  async completeFounderOnboarding(input: FounderOnboardingInput): Promise<FounderProfile> {
    const client = this.getClient()
    const { data: userData } = await client.auth.getUser()
    const userId = userData.user?.id
    if (!userId) {
      throw new Error('You must sign in before saving your startup profile.')
    }

    const rowPayload = {
      id: userId,
      founder_name: input.founderName.trim(),
      founder_title: input.founderTitle.trim(),
      avatar_initials: getInitials(input.founderName),
      startup_name: input.startupName.trim(),
      one_line_pitch: input.oneLinePitch.trim(),
      description: input.description.trim(),
      location: input.location.trim(),
      stage: input.stage,
      roles_needed: input.rolesNeeded,
      tech_stack: input.techStack,
      compensation_offered: input.compensationOffered,
      compensation_details: input.compensationDetails.trim(),
      commitment: input.commitment,
      domain_or_cin_proof: input.domainOrCinProof.trim(),
      website_url: input.websiteUrl?.trim() || null,
      zero_fee_pledged: input.zeroFeePledged,
      verification_status: 'verified' as const,
      flag_count: 0,
      contact: {
        email: input.email.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        whatsapp: input.whatsapp?.trim() || undefined,
      } satisfies ContactChannels,
    }

    const { data, error } = await client
      .from('founders')
      .upsert(rowPayload, { onConflict: 'id' })
      .select('*')
      .single<FounderRow>()

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to save startup profile.')
    }

    const profile = toFounderProfile(data)
    this.cachedSession = {
      isAuthenticated: true,
      role: 'founder',
      userId: profile.id,
      displayName: profile.founderName,
      email: profile.contact.email,
      onboardingComplete: true,
    }
    return profile
  }

  async getDiscoverFeed(
    role: UserRole,
    filters: DiscoverFilters,
  ): Promise<Array<FounderProfile | BuilderProfile>> {
    try {
      const client = this.getClient()
      const { data: userData } = await client.auth.getUser()
      const actorId = userData.user?.id

      const swipedRes = actorId
        ? await client.from('swipes').select('target_id').eq('actor_id', actorId)
        : { data: [] as Array<{ target_id: string }>, error: null }

      const swipedIds = new Set(
        (!swipedRes.error && swipedRes.data ? swipedRes.data : []).map(
          (s) => s.target_id as string,
        ),
      )
      const stackQuery = filters.techStack.trim().toLowerCase()

      if (role === 'builder') {
        const { data, error } = await client
          .from('founders')
          .select('*')
          .eq('verification_status', 'verified')
          .order('created_at', { ascending: false })

        if (error || !data) return []

        return (data as FounderRow[])
          .map(toFounderProfile)
          .filter((founder) => {
            if (founder.id === actorId || swipedIds.has(founder.id)) return false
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

      const { data, error } = await client
        .from('builders')
        .select('*')
        .eq('verification_status', 'verified')
        .order('created_at', { ascending: false })

      if (error || !data) return []

      return (data as BuilderRow[])
        .map(toBuilderProfile)
        .filter((builder) => {
          if (builder.id === actorId || swipedIds.has(builder.id)) return false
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
    } catch {
      return []
    }
  }

  async recordSwipe(targetId: string, decision: 'pass' | 'interest'): Promise<SwipeResult> {
    const client = this.getClient()
    const session = this.cachedSession.isAuthenticated
      ? this.cachedSession
      : await this.getSession()

    if (!session.isAuthenticated || !session.role) {
      throw new Error('Complete role onboarding before browsing profiles.')
    }

    const { data: swipeRow, error } = await client
      .from('swipes')
      .upsert(
        {
          actor_role: session.role,
          actor_id: session.userId,
          target_id: targetId,
          decision,
        },
        { onConflict: 'actor_id,target_id' },
      )
      .select('*')
      .single<{
        id: string
        actor_role: UserRole
        actor_id: string
        target_id: string
        decision: 'pass' | 'interest'
        created_at: string
      }>()

    if (error || !swipeRow) {
      throw new Error(error?.message ?? 'Failed to record swipe.')
    }

    let newMatch: MatchConnection | null = null
    if (decision === 'interest') {
      const founderId = session.role === 'founder' ? session.userId : targetId
      const builderId = session.role === 'builder' ? session.userId : targetId

      const { data: matchRow } = await client
        .from('matches')
        .select('*, founder:founders(*), builder:builders(*)')
        .eq('founder_id', founderId)
        .eq('builder_id', builderId)
        .maybeSingle<MatchRow>()

      if (matchRow?.founder && matchRow?.builder) {
        newMatch = {
          id: matchRow.id,
          founderId: matchRow.founder_id,
          builderId: matchRow.builder_id,
          matchedAt: matchRow.matched_at,
          roleContext: matchRow.role_context,
          mutualNote: matchRow.mutual_note,
          founder: toFounderProfile(matchRow.founder),
          builder: toBuilderProfile(matchRow.builder),
        }
      }
    }

    return {
      swipe: {
        id: swipeRow.id,
        actorRole: swipeRow.actor_role,
        actorId: swipeRow.actor_id,
        targetId: swipeRow.target_id,
        decision: swipeRow.decision,
        createdAt: swipeRow.created_at,
      },
      newMatch,
    }
  }

  async getMatches(): Promise<MatchConnection[]> {
    try {
      const client = this.getClient()
      const { data, error } = await client
        .from('matches')
        .select('*, founder:founders(*), builder:builders(*)')
        .order('matched_at', { ascending: false })

      if (error || !data) return []

      return (data as MatchRow[])
        .filter((row): row is MatchRow & { founder: FounderRow; builder: BuilderRow } =>
          Boolean(row.founder && row.builder),
        )
        .map((row) => ({
          id: row.id,
          founderId: row.founder_id,
          builderId: row.builder_id,
          matchedAt: row.matched_at,
          roleContext: row.role_context,
          mutualNote: row.mutual_note,
          founder: toFounderProfile(row.founder),
          builder: toBuilderProfile(row.builder),
        }))
    } catch {
      return []
    }
  }

  async submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reason: ReportReason
    details: string
  }): Promise<SafetyReport> {
    const client = this.getClient()
    const session = this.cachedSession.isAuthenticated
      ? this.cachedSession
      : await this.getSession()

    const { data, error } = await client
      .from('safety_reports')
      .insert({
        target_id: params.targetId,
        target_name: params.targetName,
        target_role: params.targetRole,
        reported_by: session.userId,
        reported_by_role: session.role ?? 'builder',
        reason: params.reason,
        details: params.details.trim(),
      })
      .select('*')
      .single<{
        id: string
        target_id: string
        target_name: string
        target_role: UserRole
        reported_by_role: UserRole
        reason: ReportReason
        details: string
        status: 'open' | 'resolved' | 'dismissed'
        created_at: string
      }>()

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to submit safety report.')
    }

    return {
      id: data.id,
      targetId: data.target_id,
      targetName: data.target_name,
      targetRole: data.target_role,
      reportedByRole: data.reported_by_role,
      reason: data.reason,
      details: data.details,
      status: data.status,
      createdAt: data.created_at,
    }
  }
}

class LocalCoforgeRepository implements ICoforgeRepository {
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

  clearCachedSession(): void {
    const state = loadState()
    state.session = structuredClone(SIGNED_OUT_SESSION)
    saveState(state)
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

export const coforgeService: ICoforgeRepository = isSupabaseConfigured
  ? new SupabaseCoforgeRepository()
  : new LocalCoforgeRepository()
