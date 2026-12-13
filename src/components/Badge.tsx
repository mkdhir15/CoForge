import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export type BadgeVariant = 'trust' | 'lime' | 'equity' | 'neutral' | 'warning' | 'danger'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
  icon?: ReactNode
}

const variantClasses: Record<BadgeVariant, string> = {
  trust: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]',
  lime: 'border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]',
  equity: 'border-indigo-200 bg-[#EEF2FF] text-indigo-700',
  neutral: 'border-zinc-200 bg-[#F4F4F5] text-zinc-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
}

export function Badge({ children, variant = 'neutral', className, icon }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-tight',
        variantClasses[variant],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}
