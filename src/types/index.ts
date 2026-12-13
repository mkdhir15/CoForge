export type UserRole = 'founder' | 'builder'

export type StartupStage = 'Idea' | 'MVP' | 'Traction'

export type RoleNeeded = 'Co-founder' | 'Intern' | 'Early Hire'

export type CommitmentType = 'Full-time' | 'Part-time'

export type CompensationType = 'Equity' | 'Stipend' | 'Paid'

export type VerificationStatus = 'verified' | 'pending' | 'rejected' | 'suspended'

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
  domainOrCinProof: string
  websiteUrl?: string
  zeroFeePledged: boolean
  verificationStatus: VerificationStatus
  flagCount: number
  contact: ContactChannels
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
  commitment: CommitmentType
  compensationPreference: CompensationType[]
  proofOfWork: ProofOfWork
  verificationStatus: VerificationStatus
  flagCount: number
  contact: ContactChannels
  createdAt: string
}

export type DiscoverFilters = {
  stage: StartupStage | 'All'
  roleType: RoleNeeded | 'All'
  techStack: string
  compensation: CompensationType | 'All'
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
  founder: FounderProfile
  builder: BuilderProfile
}

export type ReportReason = 'fee_demand' | 'fake_credentials' | 'harassment' | 'other'

export interface SafetyReport {
  id: string
  targetId: string
  targetName: string
  targetRole: UserRole
  reportedByRole: UserRole
  reason: ReportReason
  details: string
  status: 'open' | 'resolved' | 'dismissed'
  createdAt: string
}

export interface AuthSession {
  isAuthenticated: boolean
  role: UserRole | null
  userId: string
  displayName: string
  email: string
  onboardingComplete: boolean
}

export interface BuilderOnboardingInput {
  fullName: string
  headline: string
  bio: string
  location: string
  techStack: string[]
  rolesOpenTo: RoleNeeded[]
  commitment: CommitmentType
  compensationPreference: CompensationType[]
  githubUsername: string
  liveProjectUrl: string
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
  domainOrCinProof: string
  websiteUrl?: string
  zeroFeePledged: boolean
  email: string
  linkedinUrl: string
  whatsapp?: string
}
