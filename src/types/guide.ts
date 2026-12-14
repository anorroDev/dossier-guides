export type GameIconId =
  | 'crosshair'
  | 'shield'
  | 'biohazard'
  | 'hammer'
  | 'campfire'
  | 'backpack'
  | 'skull'
  | 'cube'
  | 'book'
  | 'sword'
  | 'wrench'
  | 'map'

export type GuideKind = 'table' | 'cards' | 'recipes' | 'checklist' | 'map'

export type ColumnFormat =
  | 'text'
  | 'number'
  | 'damage' // Crimson badge (e.g. -107 or 107)
  | 'durability' // Cobalt badge (e.g. 828 or 186-225)
  | 'capacity' // Slate-indigo badge (e.g. 7 пат)
  | 'tags' // Multi-pill tags (e.g. Авт, Полуавт)
  | 'distance' // Meters with stealth highlight <= 100
  | 'velocity' // m/s
  | 'rpm' // rounds/min
  | 'tier' // Tier badge
  | 'cost' // Resource cost badge (e.g. Sulfur)
  | 'weight' // kg
  | 'boolean' // Да / —

export interface TableColumn {
  key: string
  label: string
  shortLabel?: string
  format: ColumnFormat
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  better?: 'higher' | 'lower' | 'neutral'
  unit?: string
  hint?: string
  defaultVisible?: boolean
  comparable?: boolean
}

export interface TableFilterPreset {
  id: string
  label: string
  field: string
  operator: 'includes' | 'lte' | 'gte' | 'eq' | 'truthy'
  value?: string | number
}

export interface TableRowItem {
  id: string
  /** Optional link to full EntityDetailView */
  entityId?: string
  name: string
  aliases?: string[]
  subtitle?: string
  category: string
  /** Real WebP render path (e.g. "./media/dayz/m4-a1.webp") */
  image?: string
  /** Optional corner mini-badge image (e.g. ammo box render) */
  packImage?: string
  /** Fallback vector silhouette */
  silhouette?: string
  /** Raw values keyed by TableColumn.key */
  values: Record<string, string | number | boolean | string[] | null | undefined>
  /** Optional numeric sort overrides (e.g. range "186-225") */
  sortValues?: Record<string, number>
  /** Extra details for non-entity rows (e.g. Rust) */
  details?: {
    summary?: string
    pros?: string[]
    cons?: string[]
    spawn?: string
    attachments?: string[]
    tip?: string
  }
}

export interface TableGuide {
  id: string
  kind: 'table'
  section?: string
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  /** Optional item thumbnail used in sidebar instead of generic icon */
  iconImage?: string
  patch?: string
  sourceLabel?: string
  sourceUrl?: string
  /** Whether damage numbers are prefixed with "-" (classic DayZ style) */
  negativeDamagePrefix?: boolean
  categories: { id: string; label: string }[]
  columns: TableColumn[]
  quickFilters?: TableFilterPreset[]
  defaultSort?: { key: string; direction: 'asc' | 'desc' }
  rows: TableRowItem[]
}

export interface ReferenceCardItem {
  id: string
  title: string
  category: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  badges?: string[]
  fields: { label: string; value: string; tone?: 'default' | 'good' | 'warn' | 'danger' }[]
  tip?: string
}

export interface CardsGuide {
  id: string
  kind: 'cards'
  section?: string
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  iconImage?: string
  patch?: string
  categories: { id: string; label: string }[]
  items: ReferenceCardItem[]
}

export interface RecipeItem {
  id: string
  result: string
  category: string
  ingredients: { name: string; qty?: string; consumed?: boolean }[]
  tool?: string
  time?: string
  note?: string
  tags?: string[]
}

export interface RecipesGuide {
  id: string
  kind: 'recipes'
  section?: string
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  iconImage?: string
  patch?: string
  categories: { id: string; label: string }[]
  recipes: RecipeItem[]
}

export interface ChecklistGroup {
  id: string
  title: string
  items: {
    id: string
    label: string
    detail?: string
    required?: boolean
  }[]
}

export interface ChecklistGuide {
  id: string
  kind: 'checklist'
  section?: string
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  iconImage?: string
  patch?: string
  callouts?: {
    title: string
    body: string
    tone: 'info' | 'warn' | 'danger'
  }[]
  groups: ChecklistGroup[]
}

export interface MapGuide {
  id: string
  kind: 'map'
  section?: string
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  iconImage?: string
  patch?: string
  worldSize: number
  zonesUrl: string
  basemaps: {
    id: string
    label: string
    url: string
  }[]
}

export type Guide = TableGuide | CardsGuide | RecipesGuide | ChecklistGuide | MapGuide

// ==================== Bi-directional Entity Graph Schemas ====================

export interface EntityFieldOption {
  id: string
  label: string
  short?: string
}

export interface EntityFieldSchema {
  id: string
  label: string
  kind: 'text' | 'number' | 'range' | 'enum' | 'enumList' | 'refList' | 'ingredients' | 'boolean' | 'markdown'
  group?: string
  required?: boolean
  unit?: string
  precision?: number
  better?: 'higher' | 'lower'
  multiplierField?: string
  to?: string[]
  reverseLabel?: string
  description?: string
  options?: EntityFieldOption[]
}

export interface EntityTypeSchema {
  id: string
  label: string
  groups?: { id: string; label: string }[]
  fields: EntityFieldSchema[]
  summaryFields?: string[]
}

export interface GameEntity {
  id: string
  type: string
  name: string
  aliases?: string[]
  code?: string
  image?: string
  packImage?: string
  imageSource?: string
  summary?: string
  fields: Record<string, unknown>
  fieldNotes?: Record<string, string>
  status?: string
  gameVersion?: string
  checkedAt?: string
  sources?: { source: string; url?: string; note?: string }[]
  /** Primary table guide id this entity belongs to */
  primaryGuideId?: string
}

export interface GameSection {
  id: string
  title: string
}

export interface GamePack {
  id: string
  name: string
  shortCode: string
  genre: string
  version: string
  description: string
  accent: string
  icon: GameIconId
  /** Official transparent brand logo (rendered white in dark mode, auto-inverted in light mode) */
  logo?: string
  sections?: GameSection[]
  guides: Guide[]
  /** Full entity catalog for rich item pages & bi-directional relations */
  entities?: GameEntity[]
  entityTypes?: EntityTypeSchema[]
}
