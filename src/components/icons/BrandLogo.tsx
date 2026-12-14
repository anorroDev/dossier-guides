import { cn } from '../../lib/cn'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  showSubtitle?: boolean
  className?: string
}

/**
 * Custom GameRef (Game Reference) tactical emblem:
 * Chamfered rangefinder frame + reference grid + precision crosshair reticle.
 */
export function BrandLogo({
  size = 'sm',
  showWordmark = true,
  showSubtitle = false,
  className,
}: BrandLogoProps) {
  const iconDim = size === 'lg' ? 'h-10 w-10' : size === 'md' ? 'h-7 w-7' : 'h-6 w-6'
  const textCls = size === 'lg' ? 'text-xl' : size === 'md' ? 'text-sm' : 'text-[13px]'

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconDim, 'shrink-0')}
        aria-hidden="true"
      >
        {/* Chamfered tactical plate */}
        <path
          d="M7 2.5H29L33.5 7V29L29 33.5H7L2.5 29V7L7 2.5Z"
          fill="#14171C"
          stroke="var(--accent)"
          strokeWidth="1.6"
        />
        {/* Inner subtle corner reticle ticks */}
        <path
          d="M8.5 12V8.5H12M24 8.5H27.5V12M27.5 24V27.5H24M12 27.5H8.5V24"
          stroke="var(--accent)"
          strokeOpacity="0.5"
          strokeWidth="1.3"
          strokeLinecap="square"
        />
        {/* Stylized compass/reticle + stacked reference ledger bars */}
        <circle cx="18" cy="18" r="6.5" stroke="#ECEFF4" strokeWidth="1.8" />
        {/* Tactical crosshair notches */}
        <path
          d="M18 8.5V12.5M18 23.5V27.5M8.5 18H12.5M23.5 18H27.5"
          stroke="var(--accent)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Precision center dot */}
        <circle cx="18" cy="18" r="2.2" fill="var(--accent)" />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={cn('font-mono font-bold tracking-wider text-[var(--text-primary)]', textCls)}>
            GAME<span className="text-[var(--accent)]">REF</span>
          </span>
          {showSubtitle && (
            <span className="mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Game Reference
            </span>
          )}
        </span>
      )}
    </span>
  )
}
