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

export type GuideKind = 'table' | 'cards' | 'recipes' | 'checklist'

export type ColumnFormat =
  | 'text'
  | 'number'
  | 'damage' // Crimson badge (e.g. -107)
  | 'durability' // Cobalt badge (e.g. 828 or 186-225)
  | 'capacity' // Slate-indigo badge (e.g. 7 пат)
  | 'tags' // Multi-pill tags (e.g. Авт, Полуавт)
  | 'distance' // Meters with stealth highlight <= 100
  | 'velocity' // m/s
  | 'rpm' // rounds/min
  | 'tier' // Tier badge
  | 'cost' // Resource cost badge (e.g. Sulfur)

export interface TableColumn {
  key: string
  label: string
  shortLabel?: string
  format: ColumnFormat
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  /** Whether higher number is better (green bar) or lower is better (e.g. recoil, sway, noise, raid cost) */
  better?: 'higher' | 'lower' | 'neutral'
  /** Suffix to display next to numeric value (e.g. "м/с", "в/м", "м.") */
  unit?: string
  /** Optional description shown on column header tooltip */
  hint?: string
  /** Whether shown by default (user can toggle hidden columns on) */
  defaultVisible?: boolean
  /** Include in side-by-side comparison modal */
  comparable?: boolean
}

export interface TableFilterPreset {
  id: string
  label: string
  /** Matches row if predicate matches */
  field: string
  operator: 'includes' | 'lte' | 'gte' | 'eq'
  value: string | number
}

export interface TableRowItem {
  id: string
  name: string
  subtitle?: string
  category: string
  /** Visual icon/silhouette hint (e.g. ar, shotgun, smg, pistol, rifle, wall, door) */
  silhouette?: string
  /** Raw values keyed by TableColumn.key */
  values: Record<string, string | number | string[] | undefined>
  /** Optional numeric sort overrides when display value is a range like "186-225" */
  sortValues?: Record<string, number>
  /** Extra tactical details shown in Row Detail Drawer */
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
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  patch?: string
  sourceLabel?: string
  sourceUrl?: string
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
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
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
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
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
  title: string
  shortTitle?: string
  description: string
  icon: GameIconId
  patch?: string
  callouts?: {
    title: string
    body: string
    tone: 'info' | 'warn' | 'danger'
  }[]
  groups: ChecklistGroup[]
}

export type Guide = TableGuide | CardsGuide | RecipesGuide | ChecklistGuide

export interface GamePack {
  id: string
  name: string
  shortCode: string
  genre: string
  version: string
  description: string
  /** Accent hex color tailored to the game's identity */
  accent: string
  icon: GameIconId
  guides: Guide[]
}
