import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-[#EBF4FC] text-[#0058B3]',
        navy: 'bg-[#002970] text-white',
        success: 'bg-[#E7F6EE] text-[#0B7A43]',
        warning: 'bg-[#FEF3C7] text-[#B45309]',
        danger: 'bg-[#FEE2E2] text-[#B91C1C]',
        neutral: 'bg-slate-100 text-slate-600',
        sky: 'bg-sky-50 text-sky-700 border border-sky-200/70',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
