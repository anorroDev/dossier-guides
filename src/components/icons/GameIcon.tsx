import {
  Backpack,
  Biohazard,
  BookOpen,
  Campfire,
  Crosshair,
  Cube,
  Hammer,
  MapTrifold,
  ShieldCheck,
  Skull,
  Sword,
  Wrench,
} from '@phosphor-icons/react'
import type { GameIconId } from '../../types/guide'

interface GameIconProps {
  id: GameIconId
  size?: number
  className?: string
  weight?: 'regular' | 'bold' | 'duotone' | 'fill'
}

export function GameIcon({ id, size = 16, className, weight = 'regular' }: GameIconProps) {
  const props = { size, className, weight, 'aria-hidden': true as const }
  switch (id) {
    case 'crosshair':
      return <Crosshair {...props} />
    case 'shield':
      return <ShieldCheck {...props} />
    case 'biohazard':
      return <Biohazard {...props} />
    case 'hammer':
      return <Hammer {...props} />
    case 'campfire':
      return <Campfire {...props} />
    case 'backpack':
      return <Backpack {...props} />
    case 'skull':
      return <Skull {...props} />
    case 'cube':
      return <Cube {...props} />
    case 'book':
      return <BookOpen {...props} />
    case 'sword':
      return <Sword {...props} />
    case 'wrench':
      return <Wrench {...props} />
    case 'map':
      return <MapTrifold {...props} />
  }
}
