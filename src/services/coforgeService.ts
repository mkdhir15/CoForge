import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { getInitials } from '../lib/utils'
import type {
  AuthSession,
  BuilderCommitment,
  BuilderOnboardingInput,
  BuilderProfile,
  CommitmentType,
  CompensationType,
  ContactChannels,
  DiscoverFilters,
  FounderOnboardingInput,
  FounderProfile,
  MatchConnection,
  MatchOutcome,
  ModerationAction,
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

const STORAGE_KEY = 'coforge_app_state_v3'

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
  getMyProfile(): Promise<FounderProfile | BuilderProfile | null>
  completeBuilderOnboarding(input: BuilderOnboardingInput): Promise<BuilderProfile>
  completeFounderOnboarding(input: FounderOnboardingInput): Promise<FounderProfile>
  resubmitVerification(appealNote: string): Promise<void>
  getDiscoverFeed(
    role: UserRole,
    filters: DiscoverFilters,
  ): Promise<Array<FounderProfile | BuilderProfile>>
  recordSwipe(targetId: string, decision: 'pass' | 'interest'): Promise<SwipeResult>
  getMatches(): Promise<MatchConnection[]>
  updateMatchOutcome(matchId: string, outcome: MatchOutcome): Promise<MatchConnection | null>
  submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reportCategory: ReportReason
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
  startup_domain_or_linkedin: string
  website_url: string | null
  zero_fee_pledge_accepted: boolean
  verification_status: VerificationStatus
  verification_notes: string | null
  flag_count: number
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
  commitment_preference: BuilderCommitment
  compensation_preference: CompensationType[]
  proof_of_work_url: string
  resume_url: string | null
  proof_of_work: ProofOfWork
  verification_status: VerificationStatus
  verification_notes: string | null
  flag_count: number
  created_at: string
}

interface PrivateContactRow {
  user_id: string
  email: string
  linkedin_url: string
  github_url: string | null
  resume_url: string | null
  whatsapp: string | null
}

interface MatchRow {
  id: string
  founder_id: string
  builder_id: string
  matched_at: string
  role_context: RoleNeeded
  mutual_note: string
  contact_unlocked: boolean
  checkin_48h_sent: boolean
  match_outcome: MatchOutcome
  founder: FounderRow | null
  builder: BuilderRow | null
}

function toContactChannels(row: PrivateContactRow | undefined): ContactChannels | undefined {
  if (!row) return undefined
  return {
    email: row.email,
    linkedinUrl: row.linkedin_url,
    githubUrl: row.github_url ?? undefined,
    resumeUrl: row.resume_url ?? undefined,
    whatsapp: row.whatsapp ?? undefined,
  }
}

function toFounderProfile(
  row: FounderRow,
  contact?: ContactChannels,
): FounderProfile {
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
    startupDomainOrLinkedin: row.startup_domain_or_linkedin,
    websiteUrl: row.website_url ?? undefined,
    zeroFeePledgeAccepted: row.zero_fee_pledge_accepted,
    verificationStatus: row.verification_status,
    verificationNotes: row.verification_notes ?? undefined,
    flagCount: row.flag_count,
    contact,
    createdAt: row.created_at,
  }
}

function toBuilderProfile(
  row: BuilderRow,
  contact?: ContactChannels,
): BuilderProfile {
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
    commitmentPreference: row.commitment_preference,
    compensationPreference: row.compensation_preference,
    proofOfWorkUrl: row.proof_of_work_url,
    resumeUrl: row.resume_url ?? undefined,
    proofOfWork: row.proof_of_work,
    verificationStatus: row.verification_status,
    verificationNotes: row.verification_notes ?? undefined,
    flagCount: row.flag_count,
    contact,
    createdAt: row.created_at,
  }
}

function stripContactForDiscovery<T extends FounderProfile | BuilderProfile>(profile: T): T {
  const clone = structuredClone(profile)
  delete clone.contact
  return clone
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

const delay = (ms = 80) => new Promise((resolve) => window.setTimeout(resolve, ms))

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
          email: user.email,
          onboardingComplete: true,
          verificationStatus: founderRes.data.verification_status,
        }
        return this.cachedSession
      }

      if (!builderRes.error && builderRes.data) {
        this.cachedSession = {
          isAuthenticated: true,
          role: 'builder',
          userId: builderRes.data.id,
          displayName: builderRes.data.full_name,
          email: user.email,
          onboardingComplete: true,
          verificationStatus: builderRes.data.verification_status,
        }
        return this.cachedSession
      }
    } catch {
      // Gracefully continue with un-onboarded authenticated session
    }

    this.cachedSession = {
      isAuthenticated: true,
      role: null,
      userId: user.userId,
      displayName: user.displayName,
      email: user.email,
      onboardingComplete: false,
      verificationStatus: null,
    }
    return this.cachedSession
  }

  async signOut(): Promise<AuthSession> {
    const client = this.getClient()
    await client.auth.signOut()
    this.cachedSession = structuredClone(SIGNED_OUT_SESSION)
    return this.cachedSession
  }

  async getMyProfile(): Promise<FounderProfile | BuilderProfile | null> {
    try {
      const client = this.getClient()
      const { data: userData } = await client.auth.getUser()
      const userId = userData.user?.id
      if (!userId) return null

      const [founderRes, builderRes, contactRes] = await Promise.all([
        client.from('founders').select('*').eq('id', userId).maybeSingle<FounderRow>(),
        client.from('builders').select('*').eq('id', userId).maybeSingle<BuilderRow>(),
        client
          .from('private_contacts')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle<PrivateContactRow>(),
      ])

      const contact = toContactChannels(contactRes.data ?? undefined)
      if (founderRes.data) return toFounderProfile(founderRes.data, contact)
      if (builderRes.data) return toBuilderProfile(builderRes.data, contact)
      return null
    } catch {
      return null
    }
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
      commitment_preference: input.commitmentPreference,
      compensation_preference: input.compensationPreference,
      proof_of_work_url: input.proofOfWorkUrl.trim(),
      resume_url: input.resumeUrl.trim(),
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
          { label: 'Primary Live Project', url: input.proofOfWorkUrl.trim() },
          ...(input.portfolioUrl?.trim()
            ? [{ label: 'Portfolio', url: input.portfolioUrl.trim() }]
            : []),
        ],
        resumeUrl: input.resumeUrl.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
      } satisfies ProofOfWork,
      verification_status: 'verified' as const,
      flag_count: 0,
    }

    const contactPayload = {
      user_id: userId,
      email: input.email.trim(),
      linkedin_url: input.linkedinUrl.trim(),
      github_url: `https://github.com/${cleanGh}`,
      resume_url: input.resumeUrl.trim(),
      whatsapp: input.whatsapp?.trim() || null,
    }

    const [{ data, error }, { error: contactError }] = await Promise.all([
      client.from('builders').upsert(rowPayload, { onConflict: 'id' }).select('*').single<BuilderRow>(),
      client.from('private_contacts').upsert(contactPayload, { onConflict: 'user_id' }),
    ])

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to save builder profile.')
    }
    if (contactError) {
      throw new Error(contactError.message)
    }

    const profile = toBuilderProfile(data, {
      email: contactPayload.email,
      linkedinUrl: contactPayload.linkedin_url,
      githubUrl: contactPayload.github_url,
      resumeUrl: contactPayload.resume_url,
      whatsapp: contactPayload.whatsapp ?? undefined,
    })

    this.cachedSession = {
      isAuthenticated: true,
      role: 'builder',
      userId: profile.id,
      displayName: profile.fullName,
      email: contactPayload.email,
      onboardingComplete: true,
      verificationStatus: profile.verificationStatus,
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
      startup_domain_or_linkedin: input.startupDomainOrLinkedin.trim(),
      website_url: input.websiteUrl?.trim() || null,
      zero_fee_pledge_accepted: input.zeroFeePledgeAccepted,
      verification_status: 'verified' as const,
      flag_count: 0,
    }

    const contactPayload = {
      user_id: userId,
      email: input.email.trim(),
      linkedin_url: input.linkedinUrl.trim(),
      github_url: null,
      resume_url: null,
      whatsapp: input.whatsapp?.trim() || null,
    }

    const [{ data, error }, { error: contactError }] = await Promise.all([
      client.from('founders').upsert(rowPayload, { onConflict: 'id' }).select('*').single<FounderRow>(),
      client.from('private_contacts').upsert(contactPayload, { onConflict: 'user_id' }),
    ])

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to save startup profile.')
    }
    if (contactError) {
      throw new Error(contactError.message)
    }

    const profile = toFounderProfile(data, {
      email: contactPayload.email,
      linkedinUrl: contactPayload.linkedin_url,
      whatsapp: contactPayload.whatsapp ?? undefined,
    })

    this.cachedSession = {
      isAuthenticated: true,
      role: 'founder',
      userId: profile.id,
      displayName: profile.founderName,
      email: contactPayload.email,
      onboardingComplete: true,
      verificationStatus: profile.verificationStatus,
    }
    return profile
  }

  async resubmitVerification(appealNote: string): Promise<void> {
    const client = this.getClient()
    const session = this.cachedSession.isAuthenticated
      ? this.cachedSession
      : await this.getSession()

    if (!session.userId || !session.role) {
      throw new Error('Sign in and complete onboarding first.')
    }

    const table = session.role === 'founder' ? 'founders' : 'builders'
    const { error } = await client
      .from(table)
      .update({
        verification_status: 'pending',
        verification_notes: appealNote.trim() || 'Resubmitted for verification review.',
      })
      .eq('id', session.userId)

    if (error) throw new Error(error.message)
    this.cachedSession = { ...session, verificationStatus: 'pending' }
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
        let query = client.from('founders').select('*').order('created_at', { ascending: false })
        if (filters.verifiedOnly) {
          query = query.eq('verification_status', 'verified')
        }
        if (filters.stage !== 'All') {
          query = query.eq('stage', filters.stage)
        }
        if (filters.roleType !== 'All') {
          query = query.contains('roles_needed', [filters.roleType])
        }
        if (filters.compensation !== 'All') {
          query = query.contains('compensation_offered', [filters.compensation])
        }

        const { data, error } = await query
        if (error || !data) return []

        return (data as FounderRow[])
          .map((row) => toFounderProfile(row))
          .filter((founder) => {
            if (founder.id === actorId || swipedIds.has(founder.id)) return false
            if (
              stackQuery &&
              !founder.techStack.some((t) => t.toLowerCase().includes(stackQuery)) &&
              !founder.startupName.toLowerCase().includes(stackQuery) &&
              !founder.startupDomainOrLinkedin.toLowerCase().includes(stackQuery)
            ) {
              return false
            }
            return true
          })
      }

      let query = client.from('builders').select('*').order('created_at', { ascending: false })
      if (filters.verifiedOnly) {
        query = query.eq('verification_status', 'verified')
      }
      if (filters.commitment !== 'All') {
        query = query.eq('commitment_preference', filters.commitment)
      }
      if (filters.roleType !== 'All') {
        query = query.contains('roles_open_to', [filters.roleType])
      }
      if (filters.compensation !== 'All') {
        query = query.contains('compensation_preference', [filters.compensation])
      }

      const { data, error } = await query
      if (error || !data) return []

      return (data as BuilderRow[])
        .map((row) => toBuilderProfile(row))
        .filter((builder) => {
          if (builder.id === actorId || swipedIds.has(builder.id)) return false
          if (
            stackQuery &&
            !builder.techStack.some((t) => t.toLowerCase().includes(stackQuery)) &&
            !builder.fullName.toLowerCase().includes(stackQuery) &&
            !builder.headline.toLowerCase().includes(stackQuery)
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
        const { data: contactRows } = await client
          .from('private_contacts')
          .select('*')
          .in('user_id', [matchRow.founder_id, matchRow.builder_id])

        const contactsMap = new Map<string, ContactChannels>()
        for (const cRow of (contactRows ?? []) as PrivateContactRow[]) {
          const parsed = toContactChannels(cRow)
          if (parsed) contactsMap.set(cRow.user_id, parsed)
        }

        newMatch = {
          id: matchRow.id,
          founderId: matchRow.founder_id,
          builderId: matchRow.builder_id,
          matchedAt: matchRow.matched_at,
          roleContext: matchRow.role_context,
          mutualNote: matchRow.mutual_note,
          contactUnlocked: matchRow.contact_unlocked,
          checkin48hSent: matchRow.checkin_48h_sent,
          matchOutcome: matchRow.match_outcome,
          founder: toFounderProfile(matchRow.founder, contactsMap.get(matchRow.founder_id)),
          builder: toBuilderProfile(matchRow.builder, contactsMap.get(matchRow.builder_id)),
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

      const validRows = (data as MatchRow[]).filter(
        (row): row is MatchRow & { founder: FounderRow; builder: BuilderRow } =>
          Boolean(row.founder && row.builder),
      )

      const userIds = Array.from(
        new Set(validRows.flatMap((r) => [r.founder_id, r.builder_id])),
      )

      const contactsMap = new Map<string, ContactChannels>()
      if (userIds.length > 0) {
        const { data: contactRows } = await client
          .from('private_contacts')
          .select('*')
          .in('user_id', userIds)
        for (const cRow of (contactRows ?? []) as PrivateContactRow[]) {
          const parsed = toContactChannels(cRow)
          if (parsed) contactsMap.set(cRow.user_id, parsed)
        }
      }

      return validRows.map((row) => ({
        id: row.id,
        founderId: row.founder_id,
        builderId: row.builder_id,
        matchedAt: row.matched_at,
        roleContext: row.role_context,
        mutualNote: row.mutual_note,
        contactUnlocked: row.contact_unlocked,
        checkin48hSent: row.checkin_48h_sent,
        matchOutcome: row.match_outcome,
        founder: toFounderProfile(row.founder, contactsMap.get(row.founder_id)),
        builder: toBuilderProfile(row.builder, contactsMap.get(row.builder_id)),
      }))
    } catch {
      return []
    }
  }

  async updateMatchOutcome(
    matchId: string,
    outcome: MatchOutcome,
  ): Promise<MatchConnection | null> {
    const client = this.getClient()
    const { data, error } = await client
      .from('matches')
      .update({ match_outcome: outcome, checkin_48h_sent: true })
      .eq('id', matchId)
      .select('*, founder:founders(*), builder:builders(*)')
      .maybeSingle<MatchRow>()

    if (error) throw new Error(error.message)
    if (!data?.founder || !data?.builder) return null

    const { data: contactRows } = await client
      .from('private_contacts')
      .select('*')
      .in('user_id', [data.founder_id, data.builder_id])

    const contactsMap = new Map<string, ContactChannels>()
    for (const cRow of (contactRows ?? []) as PrivateContactRow[]) {
      const parsed = toContactChannels(cRow)
      if (parsed) contactsMap.set(cRow.user_id, parsed)
    }

    return {
      id: data.id,
      founderId: data.founder_id,
      builderId: data.builder_id,
      matchedAt: data.matched_at,
      roleContext: data.role_context,
      mutualNote: data.mutual_note,
      contactUnlocked: data.contact_unlocked,
      checkin48hSent: data.checkin_48h_sent,
      matchOutcome: data.match_outcome,
      founder: toFounderProfile(data.founder, contactsMap.get(data.founder_id)),
      builder: toBuilderProfile(data.builder, contactsMap.get(data.builder_id)),
    }
  }

  async submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reportCategory: ReportReason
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
        report_category: params.reportCategory,
        details: params.details.trim(),
        moderation_action: 'none',
      })
      .select('*')
      .single<{
        id: string
        target_id: string
        target_name: string
        target_role: UserRole
        reported_by_role: UserRole
        report_category: ReportReason
        details: string
        status: 'open' | 'resolved' | 'dismissed'
        moderation_action: ModerationAction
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
      reportCategory: data.report_category,
      details: data.details,
      status: data.status,
      moderationAction: data.moderation_action,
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
      (f) => f.id === user.userId || f.contact?.email.toLowerCase() === user.email.toLowerCase(),
    )
    const matchingBuilder = state.builders.find(
      (b) => b.id === user.userId || b.contact?.email.toLowerCase() === user.email.toLowerCase(),
    )

    if (matchingFounder) {
      state.session = {
        isAuthenticated: true,
        role: 'founder',
        userId: matchingFounder.id,
        displayName: matchingFounder.founderName,
        email: matchingFounder.contact?.email ?? user.email,
        onboardingComplete: true,
        verificationStatus: matchingFounder.verificationStatus,
      }
    } else if (matchingBuilder) {
      state.session = {
        isAuthenticated: true,
        role: 'builder',
        userId: matchingBuilder.id,
        displayName: matchingBuilder.fullName,
        email: matchingBuilder.contact?.email ?? user.email,
        onboardingComplete: true,
        verificationStatus: matchingBuilder.verificationStatus,
      }
    } else {
      state.session = {
        isAuthenticated: true,
        role: null,
        userId: user.userId,
        displayName: user.displayName,
        email: user.email,
        onboardingComplete: false,
        verificationStatus: null,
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

  async getMyProfile(): Promise<FounderProfile | BuilderProfile | null> {
    await delay(40)
    const state = loadState()
    if (!state.session.isAuthenticated) return null
    return (
      state.founders.find((f) => f.id === state.session.userId) ??
      state.builders.find((b) => b.id === state.session.userId) ??
      null
    )
  }

  async completeBuilderOnboarding(input: BuilderOnboardingInput): Promise<BuilderProfile> {
    await delay(120)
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
      commitmentPreference: input.commitmentPreference,
      compensationPreference: input.compensationPreference,
      proofOfWorkUrl: input.proofOfWorkUrl.trim(),
      resumeUrl: input.resumeUrl.trim(),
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
          { label: 'Primary Live Project', url: input.proofOfWorkUrl.trim() },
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
      email: input.email.trim(),
      onboardingComplete: true,
      verificationStatus: 'verified',
    }
    saveState(state)
    return newBuilder
  }

  async completeFounderOnboarding(input: FounderOnboardingInput): Promise<FounderProfile> {
    await delay(120)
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
      startupDomainOrLinkedin: input.startupDomainOrLinkedin.trim(),
      websiteUrl: input.websiteUrl?.trim() || undefined,
      zeroFeePledgeAccepted: input.zeroFeePledgeAccepted,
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
      email: input.email.trim(),
      onboardingComplete: true,
      verificationStatus: 'verified',
    }
    saveState(state)
    return newFounder
  }

  async resubmitVerification(appealNote: string): Promise<void> {
    await delay(80)
    const state = loadState()
    if (state.session.role === 'founder') {
      state.founders = state.founders.map((f) =>
        f.id === state.session.userId
          ? { ...f, verificationStatus: 'pending', verificationNotes: appealNote }
          : f,
      )
    } else if (state.session.role === 'builder') {
      state.builders = state.builders.map((b) =>
        b.id === state.session.userId
          ? { ...b, verificationStatus: 'pending', verificationNotes: appealNote }
          : b,
      )
    }
    state.session = { ...state.session, verificationStatus: 'pending' }
    saveState(state)
  }

  async getDiscoverFeed(
    role: UserRole,
    filters: DiscoverFilters,
  ): Promise<Array<FounderProfile | BuilderProfile>> {
    await delay(70)
    const state = loadState()
    const swipedIds = new Set(
      state.swipes.filter((s) => s.actorRole === role).map((s) => s.targetId),
    )

    const stackQuery = filters.techStack.trim().toLowerCase()

    if (role === 'builder') {
      return state.founders
        .filter((founder) => {
          if (founder.verificationStatus === 'suspended' || founder.verificationStatus === 'rejected') {
            return false
          }
          if (filters.verifiedOnly && founder.verificationStatus !== 'verified') return false
          if (swipedIds.has(founder.id) || founder.id === state.session.userId) return false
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
            !founder.startupName.toLowerCase().includes(stackQuery) &&
            !founder.startupDomainOrLinkedin.toLowerCase().includes(stackQuery)
          ) {
            return false
          }
          return true
        })
        .map(stripContactForDiscovery)
    }

    return state.builders
      .filter((builder) => {
        if (builder.verificationStatus === 'suspended' || builder.verificationStatus === 'rejected') {
          return false
        }
        if (filters.verifiedOnly && builder.verificationStatus !== 'verified') return false
        if (swipedIds.has(builder.id) || builder.id === state.session.userId) return false
        if (filters.commitment !== 'All' && builder.commitmentPreference !== filters.commitment) {
          return false
        }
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
      .map(stripContactForDiscovery)
  }

  async recordSwipe(targetId: string, decision: 'pass' | 'interest'): Promise<SwipeResult> {
    await delay(100)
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
              mutualNote: `Mutual interest confirmed between ${activeFounder.startupName} and ${activeBuilder.fullName}. Contact details unlocked.`,
              contactUnlocked: true,
              checkin48hSent: false,
              matchOutcome: 'pending',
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
    await delay(60)
    const state = loadState()
    return state.matches
  }

  async updateMatchOutcome(
    matchId: string,
    outcome: MatchOutcome,
  ): Promise<MatchConnection | null> {
    await delay(80)
    const state = loadState()
    let updated: MatchConnection | null = null
    state.matches = state.matches.map((m) => {
      if (m.id !== matchId) return m
      updated = { ...m, matchOutcome: outcome, checkin48hSent: true }
      return updated
    })
    saveState(state)
    return updated
  }

  async submitReport(params: {
    targetId: string
    targetName: string
    targetRole: UserRole
    reportCategory: ReportReason
    details: string
  }): Promise<SafetyReport> {
    await delay(100)
    const state = loadState()

    const report: SafetyReport = {
      id: `report-${Date.now()}`,
      targetId: params.targetId,
      targetName: params.targetName,
      targetRole: params.targetRole,
      reportedByRole: state.session.role ?? 'builder',
      reportCategory: params.reportCategory,
      details: params.details.trim(),
      status: 'open',
      moderationAction: 'none',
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
