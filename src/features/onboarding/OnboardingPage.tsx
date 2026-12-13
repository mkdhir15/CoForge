import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Badge } from '../../components/Badge'
import { cn } from '../../lib/utils'
import { coforgeService } from '../../services/coforgeService'
import type {
  BuilderCommitment,
  CommitmentType,
  CompensationType,
  RoleNeeded,
  StartupStage,
  UserRole,
} from '../../types'
import { useAuth } from '../auth/authContextStore'

const PENDING_ROLE_KEY = 'coforge_pending_oauth_role'

const TECH_PRESETS = [
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'Python',
  'FastAPI',
  'Rust',
  'Go',
  'Flutter',
  'PostgreSQL',
  'Supabase',
  'Tailwind',
  'Kubernetes',
]

const ROLE_OPTIONS: RoleNeeded[] = ['Co-founder', 'Early Hire', 'Intern']
const COMP_OPTIONS: CompensationType[] = ['Equity', 'Paid', 'Stipend']
const STAGE_OPTIONS: StartupStage[] = ['Idea', 'MVP', 'Early Traction', 'Funded']
const BUILDER_COMMITMENT_OPTIONS: BuilderCommitment[] = [
  'Co-Founder / Equity',
  'Part-Time Sprint',
  'Full-Time Founding Role',
]

const builderSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  headline: z.string().min(8, 'Add a concise headline (min 8 chars)'),
  bio: z.string().min(20, 'Describe what you have shipped (min 20 chars)'),
  location: z.string().min(2, 'Enter city or Remote'),
  techStack: z.array(z.string()).min(1, 'Select at least 1 tech stack tag'),
  rolesOpenTo: z.array(z.enum(['Co-founder', 'Intern', 'Early Hire'])).min(1, 'Select at least 1 role'),
  commitmentPreference: z.enum([
    'Co-Founder / Equity',
    'Part-Time Sprint',
    'Full-Time Founding Role',
  ]),
  compensationPreference: z
    .array(z.enum(['Equity', 'Stipend', 'Paid']))
    .min(1, 'Select at least 1 compensation type'),
  githubUsername: z.string().min(2, 'GitHub username is required for Proof-of-Work'),
  proofOfWorkUrl: z.string().url('Enter a valid GitHub / live project URL (https://...)'),
  portfolioUrl: z.union([z.literal(''), z.string().url('Enter a valid URL')]).optional(),
  resumeUrl: z.string().url('Enter a valid resume link (https://...)'),
  linkedinUrl: z.string().url('Enter a valid LinkedIn URL (https://...)'),
  email: z.string().email('Enter a valid contact email'),
  whatsapp: z.string().optional(),
})

type BuilderFormValues = z.infer<typeof builderSchema>

const founderSchema = z.object({
  founderName: z.string().min(2, 'Enter founder name'),
  founderTitle: z.string().min(2, 'Enter your title (e.g. Founder & CEO)'),
  startupName: z.string().min(2, 'Enter startup name'),
  oneLinePitch: z.string().min(12, 'Add a crisp one-line pitch (min 12 chars)'),
  description: z.string().min(20, 'Describe your product & traction (min 20 chars)'),
  location: z.string().min(2, 'Enter city or Remote'),
  stage: z.enum(['Idea', 'MVP', 'Early Traction', 'Funded']),
  rolesNeeded: z.array(z.enum(['Co-founder', 'Intern', 'Early Hire'])).min(1, 'Pick at least 1 role'),
  techStack: z.array(z.string()).min(1, 'Pick at least 1 tech stack tag'),
  compensationOffered: z
    .array(z.enum(['Equity', 'Stipend', 'Paid']))
    .min(1, 'Select at least 1 compensation option'),
  compensationDetails: z.string().min(4, 'Specify salary, stipend, or equity band'),
  commitment: z.enum(['Full-time', 'Part-time']),
  startupDomainOrLinkedin: z
    .string()
    .min(5, 'Provide startup domain or company LinkedIn verification URL'),
  websiteUrl: z.union([z.literal(''), z.string().url('Enter a valid website URL')]).optional(),
  email: z.string().email('Enter your founder work email'),
  linkedinUrl: z.string().url('Enter your LinkedIn URL'),
  whatsapp: z.string().optional(),
  zeroFeePledgeAccepted: z
    .boolean()
    .refine((val) => val === true, {
      message: 'You must accept the Zero-Fee Pledge before submitting.',
    }),
})

type FounderFormValues = z.infer<typeof founderSchema>

function toggleArrayItem<T extends string>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
}

const inputClasses =
  'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none'

function getSavedPendingRole(): UserRole | null {
  try {
    const val = window.localStorage.getItem(PENDING_ROLE_KEY)
    return val === 'founder' || val === 'builder' ? val : null
  } catch {
    return null
  }
}

export function OnboardingPage() {
  const [searchParams] = useSearchParams()
  const { session, refreshSession } = useAuth()

  const lockedRole = session?.onboardingComplete ? session.role : null
  const paramRole =
    searchParams.get('role') === 'founder'
      ? 'founder'
      : searchParams.get('role') === 'builder'
        ? 'builder'
        : null

  const initialRole: UserRole =
    lockedRole ?? paramRole ?? getSavedPendingRole() ?? 'builder'

  const [role, setRole] = useState<UserRole>(initialRole)
  const [customTag, setCustomTag] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const builderForm = useForm<BuilderFormValues>({
    resolver: zodResolver(builderSchema),
    defaultValues: {
      fullName: session?.displayName ?? '',
      headline: '',
      bio: '',
      location: 'Bengaluru, IN (Remote)',
      techStack: ['TypeScript', 'React'],
      rolesOpenTo: ['Early Hire'],
      commitmentPreference: 'Full-Time Founding Role',
      compensationPreference: ['Paid', 'Equity'],
      githubUsername: '',
      proofOfWorkUrl: '',
      portfolioUrl: '',
      resumeUrl: '',
      linkedinUrl: '',
      email: session?.email ?? '',
      whatsapp: '',
    },
  })

  const founderForm = useForm<FounderFormValues>({
    resolver: zodResolver(founderSchema),
    defaultValues: {
      founderName: session?.displayName ?? '',
      founderTitle: 'Founder & CEO',
      startupName: '',
      oneLinePitch: '',
      description: '',
      location: 'Bengaluru, IN',
      stage: 'MVP',
      rolesNeeded: ['Early Hire'],
      techStack: ['TypeScript', 'React'],
      compensationOffered: ['Paid', 'Equity'],
      compensationDetails: '',
      commitment: 'Full-time',
      startupDomainOrLinkedin: '',
      websiteUrl: '',
      email: session?.email ?? '',
      linkedinUrl: '',
      whatsapp: '',
      zeroFeePledgeAccepted: false,
    },
  })

  const builderTechStack = useWatch({ control: builderForm.control, name: 'techStack' })
  const builderRolesOpenTo = useWatch({ control: builderForm.control, name: 'rolesOpenTo' })
  const builderCommitmentPref = useWatch({
    control: builderForm.control,
    name: 'commitmentPreference',
  })
  const builderCompPref = useWatch({
    control: builderForm.control,
    name: 'compensationPreference',
  })

  const founderTechStack = useWatch({ control: founderForm.control, name: 'techStack' })
  const founderStage = useWatch({ control: founderForm.control, name: 'stage' })
  const founderRolesNeeded = useWatch({ control: founderForm.control, name: 'rolesNeeded' })
  const founderCompOffered = useWatch({
    control: founderForm.control,
    name: 'compensationOffered',
  })
  const founderCommitment = useWatch({ control: founderForm.control, name: 'commitment' })

  const activeTechStack = role === 'builder' ? builderTechStack : founderTechStack

  const handleToggleTech = (tag: string) => {
    if (role === 'builder') {
      builderForm.setValue('techStack', toggleArrayItem(builderForm.getValues('techStack'), tag), {
        shouldValidate: true,
      })
    } else {
      founderForm.setValue('techStack', toggleArrayItem(founderForm.getValues('techStack'), tag), {
        shouldValidate: true,
      })
    }
  }

  const handleAddCustomTech = () => {
    const clean = customTag.trim()
    if (!clean) return
    if (role === 'builder') {
      const current = builderForm.getValues('techStack')
      if (!current.includes(clean)) {
        builderForm.setValue('techStack', [...current, clean], { shouldValidate: true })
      }
    } else {
      const current = founderForm.getValues('techStack')
      if (!current.includes(clean)) {
        founderForm.setValue('techStack', [...current, clean], { shouldValidate: true })
      }
    }
    setCustomTag('')
  }

  const clearPendingRole = () => {
    try {
      window.localStorage.removeItem(PENDING_ROLE_KEY)
    } catch {
      // ignore
    }
  }

  const onSubmitBuilder = async (values: BuilderFormValues) => {
    await coforgeService.completeBuilderOnboarding(values)
    clearPendingRole()
    await refreshSession()
    await queryClient.invalidateQueries()
    toast.success('Builder Proof-of-Work profile saved!')
    navigate('/discover')
  }

  const onSubmitFounder = async (values: FounderFormValues) => {
    await coforgeService.completeFounderOnboarding(values)
    clearPendingRole()
    await refreshSession()
    await queryClient.invalidateQueries()
    toast.success(`${values.startupName} verified & published!`)
    navigate('/discover')
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            {lockedRole
              ? `${lockedRole === 'founder' ? 'Founder' : 'Builder'} Profile`
              : 'Role Onboarding & Trust Gate'}
          </Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
            {role === 'builder' ? 'Your Proof-of-Work Profile' : 'Your Startup & Trust Pledge'}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            {role === 'builder'
              ? 'Anchor your profile with GitHub repositories, live builds, commitment preference, and resume.'
              : 'Provide startup domain/LinkedIn proof and accept our Zero-Fee Pledge to connect with builders.'}
          </p>
        </div>

        {!lockedRole && (
          <div className="flex items-center rounded-full border border-zinc-200 bg-[#F4F4F5] p-1">
            <button
              type="button"
              onClick={() => setRole('builder')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition',
                role === 'builder'
                  ? 'bg-[#D9F99D] text-[#1A2E05] shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900',
              )}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Builder</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('founder')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition',
                role === 'founder'
                  ? 'bg-zinc-900 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900',
              )}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Founder</span>
            </button>
          </div>
        )}
      </div>

      {role === 'builder' ? (
        <form
          onSubmit={builderForm.handleSubmit(onSubmitBuilder)}
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Full Name *
              </label>
              <input
                {...builderForm.register('fullName')}
                placeholder="e.g. Aarohi Kulkarni"
                className={inputClasses}
              />
              {builderForm.formState.errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Location *</label>
              <input
                {...builderForm.register('location')}
                placeholder="Bengaluru, IN (Remote)"
                className={inputClasses}
              />
              {builderForm.formState.errors.location && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.location.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Headline *</label>
            <input
              {...builderForm.register('headline')}
              placeholder="e.g. Founding Systems Engineer • Rust, TypeScript & Postgres"
              className={inputClasses}
            />
            {builderForm.formState.errors.headline && (
              <p className="mt-1 text-xs text-rose-600">
                {builderForm.formState.errors.headline.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
              What You’ve Shipped (Bio) *
            </label>
            <textarea
              {...builderForm.register('bio')}
              rows={3}
              placeholder="Highlight concrete systems, scale metrics, or products you shipped..."
              className={inputClasses}
            />
            {builderForm.formState.errors.bio && (
              <p className="mt-1 text-xs text-rose-600">
                {builderForm.formState.errors.bio.message}
              </p>
            )}
          </div>

          {/* Tech Stack Tags */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-700">
              Tech Stack Chips *
            </label>
            <div className="flex flex-wrap gap-2">
              {TECH_PRESETS.map((tag) => {
                const active = activeTechStack.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTech(tag)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition',
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-[#F8FAFC] text-zinc-700 hover:border-zinc-300',
                    )}
                  >
                    {tag}
                  </button>
                )
              })}
              {activeTechStack
                .filter((t) => !TECH_PRESETS.includes(t))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => handleToggleTech(custom)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 py-1 font-mono text-xs font-medium text-white"
                  >
                    <span>{custom}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomTech()
                  }
                }}
                placeholder="Add custom stack tag (e.g. GraphQL)"
                className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomTech}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-[#F4F4F5] px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-200/70"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
            {builderForm.formState.errors.techStack && (
              <p className="mt-1 text-xs text-rose-600">
                {builderForm.formState.errors.techStack.message}
              </p>
            )}
          </div>

          {/* Commitment Preference */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-700">
              Commitment Preference *
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              {BUILDER_COMMITMENT_OPTIONS.map((item) => {
                const selected = builderCommitmentPref === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      builderForm.setValue('commitmentPreference', item, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition',
                      selected
                        ? 'border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300',
                    )}
                  >
                    {item}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Roles & Compensation */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Roles Open To *
              </label>
              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((item) => {
                  const selected = builderRolesOpenTo.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        builderForm.setValue(
                          'rolesOpenTo',
                          toggleArrayItem(builderForm.getValues('rolesOpenTo'), item),
                          { shouldValidate: true },
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-indigo-300 bg-[#EEF2FF] text-indigo-700'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
              {builderForm.formState.errors.rolesOpenTo && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.rolesOpenTo.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Compensation Pref *
              </label>
              <div className="flex flex-wrap gap-2">
                {COMP_OPTIONS.map((item) => {
                  const selected = builderCompPref.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        builderForm.setValue(
                          'compensationPreference',
                          toggleArrayItem(builderForm.getValues('compensationPreference'), item),
                          { shouldValidate: true },
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
              {builderForm.formState.errors.compensationPreference && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.compensationPreference.message}
                </p>
              )}
            </div>
          </div>

          {/* Proof-of-Work & Contact Links */}
          <div className="grid gap-4 border-t border-zinc-200 pt-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                GitHub Username *
              </label>
              <input
                {...builderForm.register('githubUsername')}
                placeholder="e.g. your-github-handle"
                className={cn(inputClasses, 'font-mono')}
              />
              {builderForm.formState.errors.githubUsername && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.githubUsername.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Proof-of-Work URL (GitHub / Live Project) *
              </label>
              <input
                {...builderForm.register('proofOfWorkUrl')}
                placeholder="https://my-shipped-project.vercel.app"
                className={inputClasses}
              />
              {builderForm.formState.errors.proofOfWorkUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.proofOfWorkUrl.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Resume URL *
              </label>
              <input
                {...builderForm.register('resumeUrl')}
                placeholder="https://drive.google.com/..."
                className={inputClasses}
              />
              {builderForm.formState.errors.resumeUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.resumeUrl.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                LinkedIn URL *
              </label>
              <input
                {...builderForm.register('linkedinUrl')}
                placeholder="https://linkedin.com/in/username"
                className={inputClasses}
              />
              {builderForm.formState.errors.linkedinUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.linkedinUrl.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Portfolio URL (Optional)
              </label>
              <input
                {...builderForm.register('portfolioUrl')}
                placeholder="https://yourname.dev"
                className={inputClasses}
              />
              {builderForm.formState.errors.portfolioUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.portfolioUrl.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Contact Email *
              </label>
              <input
                {...builderForm.register('email')}
                placeholder="you@domain.dev"
                className={inputClasses}
              />
              {builderForm.formState.errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {builderForm.formState.errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={builderForm.formState.isSubmitting}
              className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4 text-[#BEF264]" />
              <span>Save Builder Profile</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={founderForm.handleSubmit(onSubmitFounder)}
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Founder Name *
              </label>
              <input
                {...founderForm.register('founderName')}
                placeholder="e.g. Priya Nair"
                className={inputClasses}
              />
              {founderForm.formState.errors.founderName && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.founderName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Your Title *
              </label>
              <input
                {...founderForm.register('founderTitle')}
                placeholder="Founder & CEO"
                className={inputClasses}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Startup Name *
              </label>
              <input
                {...founderForm.register('startupName')}
                placeholder="e.g. HyperScale AI"
                className={inputClasses}
              />
              {founderForm.formState.errors.startupName && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.startupName.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Pitch / Tagline *
              </label>
              <input
                {...founderForm.register('oneLinePitch')}
                placeholder="What are you building in 10 words?"
                className={inputClasses}
              />
              {founderForm.formState.errors.oneLinePitch && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.oneLinePitch.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Location *</label>
              <input
                {...founderForm.register('location')}
                placeholder="Bengaluru, IN (Hybrid)"
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
              Product & Traction Context *
            </label>
            <textarea
              {...founderForm.register('description')}
              rows={3}
              placeholder="Share users, revenue, pilot partners, or technical challenges builders will own..."
              className={inputClasses}
            />
            {founderForm.formState.errors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {founderForm.formState.errors.description.message}
              </p>
            )}
          </div>

          {/* Stage, Roles, Commitment, Compensation */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Startup Stage *
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STAGE_OPTIONS.map((st) => {
                  const selected = founderStage === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => founderForm.setValue('stage', st, { shouldValidate: true })}
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {st}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Roles Needed *
              </label>
              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((item) => {
                  const selected = founderRolesNeeded.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        founderForm.setValue(
                          'rolesNeeded',
                          toggleArrayItem(founderForm.getValues('rolesNeeded'), item),
                          { shouldValidate: true },
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-indigo-300 bg-[#EEF2FF] text-indigo-700'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
              {founderForm.formState.errors.rolesNeeded && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.rolesNeeded.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Compensation Offered *
              </label>
              <div className="flex flex-wrap gap-2">
                {COMP_OPTIONS.map((item) => {
                  const selected = founderCompOffered.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        founderForm.setValue(
                          'compensationOffered',
                          toggleArrayItem(founderForm.getValues('compensationOffered'), item),
                          { shouldValidate: true },
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-700">
                Commitment *
              </label>
              <div className="flex gap-2">
                {(['Full-time', 'Part-time'] as CommitmentType[]).map((item) => {
                  const selected = founderCommitment === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        founderForm.setValue('commitment', item, { shouldValidate: true })
                      }
                      className={cn(
                        'flex-1 rounded-lg border py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]'
                          : 'border-zinc-200 bg-white text-zinc-600',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Tech Stack Tags */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-700">Tech Stack *</label>
            <div className="flex flex-wrap gap-2">
              {TECH_PRESETS.map((tag) => {
                const active = activeTechStack.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTech(tag)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition',
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-[#F8FAFC] text-zinc-700 hover:border-zinc-300',
                    )}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Verification & Contact */}
          <div className="grid gap-4 border-t border-zinc-200 pt-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Role / Equity & Compensation Offer *
              </label>
              <input
                {...founderForm.register('compensationDetails')}
                placeholder="e.g. ₹18L–₹25L + 1.5% ESOP"
                className={inputClasses}
              />
              {founderForm.formState.errors.compensationDetails && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.compensationDetails.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Startup Domain or Company LinkedIn *
              </label>
              <input
                {...founderForm.register('startupDomainOrLinkedin')}
                placeholder="e.g. https://startup.in or linkedin.com/company/..."
                className={cn(inputClasses, 'font-mono')}
              />
              {founderForm.formState.errors.startupDomainOrLinkedin && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.startupDomainOrLinkedin.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Work Contact Email *
              </label>
              <input
                {...founderForm.register('email')}
                placeholder="founder@startup.in"
                className={inputClasses}
              />
              {founderForm.formState.errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Founder LinkedIn URL *
              </label>
              <input
                {...founderForm.register('linkedinUrl')}
                placeholder="https://linkedin.com/in/founder"
                className={inputClasses}
              />
              {founderForm.formState.errors.linkedinUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {founderForm.formState.errors.linkedinUrl.message}
                </p>
              )}
            </div>
          </div>

          {/* Mandatory Zero-Fee Pledge Trust Gate */}
          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                {...founderForm.register('zeroFeePledgeAccepted')}
                className="mt-1 h-4 w-4 rounded border-emerald-400 text-[#059669] focus:ring-[#059669]"
              />
              <div className="text-xs leading-relaxed text-zinc-700">
                <span className="font-bold text-[#059669]">Mandatory Zero-Fee Trust Gate:</span>{' '}
                I pledge never to charge builders any application, training, or onboarding fees.
              </div>
            </label>
            {founderForm.formState.errors.zeroFeePledgeAccepted && (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {founderForm.formState.errors.zeroFeePledgeAccepted.message}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={founderForm.formState.isSubmitting}
              className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4 text-[#BEF264]" />
              <span>Save Startup Profile</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
