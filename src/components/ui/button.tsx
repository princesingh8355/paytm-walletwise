import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985]',
  {
    variants: {
      variant: {
        default: 'bg-[#0070E0] text-white shadow-sm hover:bg-[#0058B3] shadow-[#0070E0]/20',
        navy: 'bg-[#002970] text-white shadow-sm hover:bg-[#0B1F3A]',
        secondary: 'bg-[#EBF4FC] text-[#0058B3] hover:bg-[#DCEBFA]',
        outline: 'border border-slate-200 bg-white text-[#0B1F3A] hover:bg-slate-50 hover:border-slate-300',
        ghost: 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]',
        danger: 'bg-[#DC2626] text-white shadow-sm hover:bg-[#B91C1C]',
        dangerOutline: 'border border-red-200 bg-red-50/70 text-[#DC2626] hover:bg-red-100',
        success: 'bg-[#0F9D58] text-white shadow-sm hover:bg-[#0B8043]',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-lg',
        default: 'h-10 px-4 py-2',
        lg: 'h-11 px-5 text-[15px]',
        icon: 'h-9 w-9 p-0 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
