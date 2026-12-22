import { cn } from '@/lib/utils'

interface BrandMarkProps {
  compact?: boolean
  dark?: boolean
  className?: string
}

/**
 * Custom text-and-shield brand mark for the independent hackathon prototype.
 * Does NOT use the official Paytm logo.
 */
export function BrandMark({ compact = false, dark = false, className }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={dark ? '#0070E0' : '#002970'} />
        <path
          d="M32 12L48 18.5V31C48 41 41 49.5 32 52.8C23 49.5 16 41 16 31V18.5L32 12Z"
          fill={dark ? '#002970' : '#0070E0'}
        />
        <path
          d="M24 32.5L29.5 38L40.5 26.5"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="46.5" cy="17.5" r="5" fill="#00BAF2" />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div
            className={cn(
              'font-display text-[17px] font-extrabold tracking-tight',
              dark ? 'text-white' : 'text-[#002970]',
            )}
          >
            Paytm{' '}
            <span className={dark ? 'text-[#5FD3FF]' : 'text-[#0070E0]'}>
              WalletWise
            </span>
          </div>
          <p
            className={cn(
              'mt-0.5 text-[10px] font-semibold uppercase tracking-wider',
              dark ? 'text-sky-200/80' : 'text-slate-400',
            )}
          >
            Hackathon Prototype
          </p>
        </div>
      )}
    </div>
  )
}
