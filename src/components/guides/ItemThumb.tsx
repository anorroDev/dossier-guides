import { cn } from '../../lib/cn'
import { ItemSilhouette } from './ItemSilhouette'

interface ItemThumbProps {
  src?: string
  packSrc?: string
  alt: string
  silhouette?: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASSES = {
  xs: 'h-6 w-8 rounded p-0.5',
  sm: 'h-8 w-12 rounded-md p-1',
  md: 'h-10 w-16 rounded-md p-1',
  lg: 'h-32 w-56 rounded-xl p-3',
}

/**
 * Framed DayZ-style inventory slot thumbnail with optional corner pack badge (for ammo boxes)
 * and crisp SVG silhouette fallback when an entity has no render.
 */
export function ItemThumb({ src, packSrc, alt, silhouette, size = 'sm', className }: ItemThumbProps) {
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden border border-[var(--border-default)] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06)_0%,rgba(0,0,0,0.35)_100%)]',
        SIZE_CLASSES[size],
        className
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
        />
      ) : (
        <ItemSilhouette kind={silhouette ?? 'ar'} className={size === 'lg' ? 'h-10 w-32' : undefined} />
      )}

      {packSrc && (
        <img
          src={packSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className={cn(
            'pointer-events-none absolute bottom-0.5 right-0.5 rounded-sm bg-black/55 object-contain p-0.5 ring-1 ring-white/10',
            size === 'lg' ? 'h-10 w-10 bottom-2 right-2' : 'h-4 w-4'
          )}
        />
      )}
    </div>
  )
}
