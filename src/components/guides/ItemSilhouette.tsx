import { cn } from '../../lib/cn'

interface ItemSilhouetteProps {
  kind?: string
  className?: string
}

/**
 * Clean vector silhouettes representing weapon classes or structures.
 * Renders crisp at any DPI and adapts to both dark and light themes via currentColor.
 */
export function ItemSilhouette({ kind, className }: ItemSilhouetteProps) {
  const base = cn('shrink-0 text-[var(--text-secondary)] opacity-80', className)

  switch (kind) {
    case 'ar':
      return (
        <svg viewBox="0 0 64 20" className={cn(base, 'h-4 w-12')} fill="currentColor" aria-hidden="true">
          <path d="M2 8.5h11l2-2h18l2 1.5h15v1.4h12v1.3H50v1.3H36l-1.5 1.5h-4.5l1.6 5h-3.2l-1.8-5h-5.2l-1.8 4.4h-2.8l1.2-4.4H13l-3 3.2H2v-2.6l2.4-1.8V8.5zm20-4.2h9v1.4h-9V4.3z" />
        </svg>
      )
    case 'rifle':
      return (
        <svg viewBox="0 0 64 20" className={cn(base, 'h-4 w-12')} fill="currentColor" aria-hidden="true">
          <path d="M2 10.5l10-1.5h14l2-1.5h12v1.2h22v1.3H40v1.4H29l-2 2.4h-4.5l-1.5 2.7h-2.5l.8-2.7H14l-4 3.5H2v-6.8zm22-5.3h12.5v1.6H24V5.2zm3 1.6h1.4v1.1H27V6.8zm5.5 0h1.4v1.1h-1.4V6.8z" />
        </svg>
      )
    case 'shotgun':
      return (
        <svg viewBox="0 0 64 20" className={cn(base, 'h-4 w-12')} fill="currentColor" aria-hidden="true">
          <path d="M2 10.2l11-1.6h12l2-1.1h34v1.6H43v1.2h12v1.5H31l-2.5 2h-7l-4.5 2.5H14l-3.5 1.8H2v-7.9z" />
        </svg>
      )
    case 'smg':
      return (
        <svg viewBox="0 0 64 20" className={cn(base, 'h-4 w-12')} fill="currentColor" aria-hidden="true">
          <path d="M7 8h10v1.2h6l1.5-2h14l1.5 1.6h10v1.4h7v1.3h-7v1.4H39l-1 4.8h-2.8l.8-4.8h-5.8l-1.4 4.2H26l1-4.2h-4l-1.5-1.2H17v1.8H7V8z" />
        </svg>
      )
    case 'pistol':
      return (
        <svg viewBox="0 0 40 20" className={cn(base, 'h-4 w-10')} fill="currentColor" aria-hidden="true">
          <path d="M8 5h22v2.2h3v1.6h-3v1.5H19.5l-.8 2.2h-3l.8-2.2H14l-2.2 6.8H8.4l2.2-8.2H8V5z" />
        </svg>
      )
    case 'wall':
      return (
        <svg viewBox="0 0 28 20" className={cn(base, 'h-4 w-7')} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2" y="3" width="24" height="14" rx="1.5" />
          <path d="M2 7.7h24M2 12.3h24M10 3v4.7M18 7.7v4.6M10 12.3V17" />
        </svg>
      )
    case 'door':
      return (
        <svg viewBox="0 0 28 20" className={cn(base, 'h-4 w-7')} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="6" y="2.5" width="16" height="15" rx="1.5" />
          <circle cx="18.5" cy="10" r="1.2" fill="currentColor" />
          <path d="M3 17.5h22" />
        </svg>
      )
    case 'vest':
      return (
        <svg viewBox="0 0 24 24" className={cn(base, 'h-4 w-4')} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M7 4h3l2 3 2-3h3l2 4-2 2v10H7V10L5 8l2-4z" />
          <path d="M9 12h6M9 16h6" />
        </svg>
      )
    case 'helmet':
      return (
        <svg viewBox="0 0 24 24" className={cn(base, 'h-4 w-4')} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M4 14a8 8 0 0 1 16 0v2H4v-2z" />
          <path d="M4 16l2 3h12l2-3" />
        </svg>
      )
    case 'car':
      return (
        <svg viewBox="0 0 28 20" className={cn(base, 'h-4 w-7')} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M4 12l2.5-5h11l3 5H24v4h-3m-14 0H4v-4h16.5" />
          <circle cx="9" cy="16" r="2" />
          <circle cx="19" cy="16" r="2" />
        </svg>
      )
    default:
      return null
  }
}
