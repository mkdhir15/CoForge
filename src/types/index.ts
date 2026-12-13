export type UserRole = 'founder' | 'builder'

export type StartupStage = 'Idea' | 'MVP' | 'Early Traction' | 'Funded'

export type RoleNeeded = 'Co-founder' | 'Intern' | 'Early Hire'

export type CommitmentType = 'Full-time' | 'Part-time'

export type BuilderCommitment =
  | 'Co-Founder / Equity'
  | 'Part-Time Sprint'
  | 'Full-Time Founding Role'

export type CompensationType = 'Equity' | 'Stipend' | 'Paid'

export type VerificationStatus = 'verified' | 'pending' | 'rejected' | 'suspended'

export type MatchOutcome =
  | 'pending'
  | 'intro_call_held'
  | 'trial_sprint_started'
  | 'partnership_formed'
  | 'no_response'

export type ReportReason =
  | 'fee_demand'
  | 'spam_or_fake'
  | 'harassment'
  | 'misrepresentation'

export type ModerationAction = 'none' | 'warning' | 'suspended' | 'banned'

export interface GitHubRepo {
  name: string
  description: string
  language: string
  stars: number
  forks?: number
  url: string
  updatedAt?: string
}

export interface LiveDemoLink {
  label: string
  url: string
}

export interface ProofOfWork {
  githubUsername: string
  githubVerified: boolean
  topLanguages: string[]
  repos: GitHubRepo[]
  liveDemoUrls: LiveDemoLink[]
  resumeUrl?: string
  linkedinUrl: string
  contributionsLastYear?: number
}

export interface ContactChannels {
  email: string
  linkedinUrl: string
  githubUrl?: string
  resumeUrl?: string
  whatsapp?: string
}

export interface FounderProfile {
  id: string
  role: 'founder'
  founderName: string
  founderTitle: string
  avatarInitials: string
  startupName: string
  oneLinePitch: string
  description: string
  location: string
  stage: StartupStage
  rolesNeeded: RoleNeeded[]
  techStack: string[]
  compensationOffered: CompensationType[]
  compensationDetails: string
  commitment: CommitmentType
  startupDomainOrLinkedin: string
  websiteUrl?: string
  zeroFeePledgeAccepted: boolean
  verificationStatus: VerificationStatus
  verificationNotes?: string
  flagCount: number
  contact?: ContactChannels
  createdAt: string
}

export interface BuilderProfile {
  id: string
  role: 'builder'
  fullName: string
  avatarInitials: string
  headline: string
  bio: string
  location: string
  techStack: string[]
  rolesOpenTo: RoleNeeded[]
  commitmentPreference: BuilderCommitment
  compensationPreference: CompensationType[]
  proofOfWorkUrl: string
  resumeUrl?: string
  proofOfWork: ProofOfWork
  verificationStatus: VerificationStatus
  verificationNotes?: string
  flagCount: number
  contact?: ContactChannels
  createdAt: string
}

export type DiscoverFilters = {
  stage: StartupStage | 'All'
  commitment: BuilderCommitment | 'All'
  roleType: RoleNeeded | 'All'
  techStack: string
  compensation: CompensationType | 'All'
  verifiedOnly: boolean
}

export interface SwipeAction {
  id: string
  actorRole: UserRole
  actorId: string
  targetId: string
  decision: 'pass' | 'interest'
  createdAt: string
}

export interface MatchConnection {
  id: string
  founderId: string
  builderId: string
  matchedAt: string
  roleContext: RoleNeeded
  mutualNote: string
  contactUnlocked: boolean
  checkin48hSent: boolean
  matchOutcome: MatchOutcome
  founder: FounderProfile
  builder: BuilderProfile
}

export interface SafetyReport {
  id: string
  targetId: string
  targetName: string
  targetRole: UserRole
  reportedByRole: UserRole
  reportCategory: ReportReason
  details: string
  status: 'open' | 'resolved' | 'dismissed'
  moderationAction: ModerationAction
  createdAt: string
}

export interface AuthSession {
  isAuthenticated: boolean
  role: UserRole | null
  userId: string
  displayName: string
  email: string
  onboardingComplete: boolean
  verificationStatus?: VerificationStatus | null
}

export interface BuilderOnboardingInput {
  fullName: string
  headline: string
  bio: string
  location: string
  techStack: string[]
  rolesOpenTo: RoleNeeded[]
  commitmentPreference: BuilderCommitment
  compensationPreference: CompensationType[]
  githubUsername: string
  proofOfWorkUrl: string
  portfolioUrl?: string
  resumeUrl: string
  linkedinUrl: string
  email: string
  whatsapp?: string
}

export interface FounderOnboardingInput {
  founderName: string
  founderTitle: string
  startupName: string
  oneLinePitch: string
  description: string
  location: string
  stage: StartupStage
  rolesNeeded: RoleNeeded[]
  techStack: string[]
  compensationOffered: CompensationType[]
  compensationDetails: string
  commitment: CommitmentType
  startupDomainOrLinkedin: string
  websiteUrl?: string
  zeroFeePledgeAccepted: boolean
  email: string
  linkedinUrl: string
  whatsapp?: string
}
