import type { GamePack, TableGuide } from '../types/guide'

export type AppRoute =
  | { view: 'home' }
  | { view: 'entity'; gameId: string; entityId: string }
  | { view: 'guide'; gameId: string; guideId: string; category?: string; rowId?: string }

// Friendly short slugs for DayZ weapon categories (e.g. #/g/dayz/t/assault-rifles)
const WEAPON_CAT_TO_SLUG: Record<string, string> = {
  ar: 'assault-rifles',
  rifle: 'rifles',
  shotgun: 'shotguns',
  smg: 'smgs',
  pistol: 'pistols',
  special: 'special-weapons',
}

const SLUG_TO_WEAPON_CAT: Record<string, string> = Object.fromEntries(
  Object.entries(WEAPON_CAT_TO_SLUG).map(([cat, slug]) => [slug, cat])
)

export function toGuideSlug(gameId: string, guideId: string): string {
  const prefix = `${gameId}-`
  return guideId.startsWith(prefix) ? guideId.slice(prefix.length) : guideId
}

export function buildHashUrl(route: AppRoute): string {
  if (route.view === 'home') return '#/'
  if (route.view === 'entity') {
    return `#/g/${encodeURIComponent(route.gameId)}/i/${encodeURIComponent(route.entityId)}`
  }

  const slug = toGuideSlug(route.gameId, route.guideId)

  // Special short URL for DayZ weapon class tabs when no row drawer is open
  if (
    route.gameId === 'dayz' &&
    route.guideId === 'dayz-weapons' &&
    route.category &&
    route.category !== 'all' &&
    !route.rowId &&
    WEAPON_CAT_TO_SLUG[route.category]
  ) {
    return `#/g/dayz/t/${WEAPON_CAT_TO_SLUG[route.category]}`
  }

  if (route.rowId) {
    return `#/g/${encodeURIComponent(route.gameId)}/t/${encodeURIComponent(slug)}/${encodeURIComponent(route.rowId)}`
  }
  if (route.category && route.category !== 'all') {
    return `#/g/${encodeURIComponent(route.gameId)}/t/${encodeURIComponent(slug)}/${encodeURIComponent(route.category)}`
  }
  return `#/g/${encodeURIComponent(route.gameId)}/t/${encodeURIComponent(slug)}`
}

export function parseHashUrl(hash: string, games: GamePack[]): AppRoute {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '')
  if (!cleaned) return { view: 'home' }

  const parts = cleaned.split('/').map((p) => decodeURIComponent(p))
  if (parts[0] !== 'g' || !parts[1]) return { view: 'home' }

  const game = games.find((g) => g.id === parts[1])
  if (!game) return { view: 'home' }

  // Entity direct URL: #/g/<gameId>/i/<entityId>
  if ((parts[2] === 'i' || parts[2] === 'item' || parts[2] === 'e') && parts[3]) {
    const ent = game.entities?.find((e) => e.id === parts[3])
    if (ent) {
      return { view: 'entity', gameId: game.id, entityId: ent.id }
    }
  }

  // Table / Guide / Map URL: #/g/<gameId>/t/<slug>[/<categoryOrRowId>]
  if ((parts[2] === 't' || parts[2] === 'm') && parts[3]) {
    const slug = parts[3]

    // 1. Check friendly DayZ weapon class alias (e.g. assault-rifles -> dayz-weapons + cat ar)
    if (game.id === 'dayz' && SLUG_TO_WEAPON_CAT[slug]) {
      return {
        view: 'guide',
        gameId: game.id,
        guideId: 'dayz-weapons',
        category: SLUG_TO_WEAPON_CAT[slug],
      }
    }

    // 2. Match guide by exact id or stripped slug (e.g. "weapons" -> "dayz-weapons")
    const guide = game.guides.find(
      (g) => g.id === slug || toGuideSlug(game.id, g.id) === slug
    )
    if (guide) {
      const sub = parts[4]
      if (sub && guide.kind === 'table') {
        const tbl = guide as TableGuide
        // Check if sub is a category id
        if (tbl.categories.some((c) => c.id === sub)) {
          return { view: 'guide', gameId: game.id, guideId: guide.id, category: sub }
        }
        // Check if sub is a row id (either entity or non-entity row)
        const row = tbl.rows.find((r) => r.id === sub)
        if (row) {
          if (row.entityId && game.entities?.some((e) => e.id === row.entityId)) {
            return { view: 'entity', gameId: game.id, entityId: row.entityId }
          }
          return { view: 'guide', gameId: game.id, guideId: guide.id, rowId: row.id }
        }
      }
      return { view: 'guide', gameId: game.id, guideId: guide.id }
    }
  }

  // Fallback: #/g/<gameId> opens first guide of that game
  const fallbackGuide = game.guides.find((g) => g.kind !== 'map') ?? game.guides[0]
  return { view: 'guide', gameId: game.id, guideId: fallbackGuide.id }
}
