import type { EntityTypeSchema, GameEntity } from '../types/guide'

export interface RelationGroup {
  id: string
  label: string
  direction: 'forward' | 'reverse'
  /** Optional sub-group label (e.g. attachment slot: Прицелы, Глушители, Приклады...) */
  subGroups?: { label: string; items: GameEntity[] }[]
  items: GameEntity[]
}

export interface EntityGraph {
  byId: Map<string, GameEntity>
  typesById: Map<string, EntityTypeSchema>
  getRelations: (entityId: string) => RelationGroup[]
}

const ATTACHMENT_SLOT_ORDER = ['optic', 'muzzle', 'buttstock', 'handguard', 'light', 'bayonet', 'wrap']
const ATTACHMENT_SLOT_LABELS: Record<string, string> = {
  optic: 'Прицелы',
  muzzle: 'Дуло и глушители',
  buttstock: 'Приклады',
  handguard: 'Цевья',
  light: 'Фонари',
  bayonet: 'Штыки',
  wrap: 'Обмотка',
}

export function buildEntityGraph(
  entities: GameEntity[] = [],
  entityTypes: EntityTypeSchema[] = []
): EntityGraph {
  const byId = new Map<string, GameEntity>()
  const typesById = new Map<string, EntityTypeSchema>()

  for (const t of entityTypes) typesById.set(t.id, t)
  for (const e of entities) byId.set(e.id, e)

  // Precompute reverse index: targetId -> Map<reverseLabel, Set<sourceEntityId>>
  const reverseMap = new Map<string, Map<string, GameEntity[]>>()

  const addReverse = (targetId: string, label: string, source: GameEntity) => {
    let byLabel = reverseMap.get(targetId)
    if (!byLabel) {
      byLabel = new Map()
      reverseMap.set(targetId, byLabel)
    }
    let list = byLabel.get(label)
    if (!list) {
      list = []
      byLabel.set(label, list)
    }
    if (!list.some((x) => x.id === source.id)) {
      list.push(source)
    }
  }

  for (const entity of entities) {
    const schema = typesById.get(entity.type)
    if (!schema) continue
    for (const field of schema.fields) {
      if (field.kind === 'refList' && field.reverseLabel) {
        const val = entity.fields[field.id]
        if (Array.isArray(val)) {
          for (const targetId of val) {
            if (typeof targetId === 'string' && byId.has(targetId)) {
              addReverse(targetId, field.reverseLabel, entity)
            }
          }
        }
      } else if (field.kind === 'ingredients' && field.reverseLabel) {
        const val = entity.fields[field.id]
        if (Array.isArray(val)) {
          for (const ing of val) {
            const targetId = typeof ing === 'object' && ing !== null ? (ing as { item?: string }).item : undefined
            if (typeof targetId === 'string' && byId.has(targetId)) {
              addReverse(targetId, field.reverseLabel, entity)
            }
          }
        }
      }
    }
  }

  const getRelations = (entityId: string): RelationGroup[] => {
    const entity = byId.get(entityId)
    if (!entity) return []
    const schema = typesById.get(entity.type)
    const groups: RelationGroup[] = []

    // 1. Forward references (e.g. Weapon -> Ammo, Magazines; Attachment -> Fits weapons)
    if (schema) {
      for (const field of schema.fields) {
        if (field.kind === 'refList') {
          const raw = entity.fields[field.id]
          if (Array.isArray(raw) && raw.length > 0) {
            const items = raw
              .map((id) => (typeof id === 'string' ? byId.get(id) : undefined))
              .filter(Boolean) as GameEntity[]
            if (items.length > 0) {
              groups.push({
                id: `fwd:${field.id}`,
                label: field.label,
                direction: 'forward',
                items,
              })
            }
          }
        } else if (field.kind === 'ingredients') {
          const raw = entity.fields[field.id]
          if (Array.isArray(raw) && raw.length > 0) {
            const items = raw
              .map((ing) => {
                const id = typeof ing === 'object' && ing !== null ? (ing as { item?: string }).item : undefined
                return id ? byId.get(id) : undefined
              })
              .filter(Boolean) as GameEntity[]
            if (items.length > 0) {
              groups.push({
                id: `fwd:${field.id}`,
                label: field.label,
                direction: 'forward',
                items,
              })
            }
          }
        }
      }
    }

    // 2. Reverse references (e.g. Weapon <- Attachments; Ammo <- Weapons, Magazines)
    const revByLabel = reverseMap.get(entityId)
    if (revByLabel) {
      for (const [label, items] of revByLabel.entries()) {
        // Special smart grouping for Attachments on a Weapon: group by slot (Optics, Muzzle, Stock, etc.)
        const allAttachments = items.every((i) => i.type === 'attachment')
        if (allAttachments && items.length > 0) {
          const bySlot = new Map<string, GameEntity[]>()
          for (const att of items) {
            const slot = String(att.fields.slot ?? 'other')
            const list = bySlot.get(slot) ?? []
            list.push(att)
            bySlot.set(slot, list)
          }
          const subGroups = ATTACHMENT_SLOT_ORDER.filter((s) => bySlot.has(s)).map((slot) => ({
            label: ATTACHMENT_SLOT_LABELS[slot] ?? slot,
            items: bySlot.get(slot)!,
          }))
          // Append any unknown slots
          for (const [slot, list] of bySlot.entries()) {
            if (!ATTACHMENT_SLOT_ORDER.includes(slot)) {
              subGroups.push({ label: slot, items: list })
            }
          }
          groups.push({
            id: `rev:${label}`,
            label,
            direction: 'reverse',
            items,
            subGroups,
          })
        } else {
          groups.push({
            id: `rev:${label}`,
            label,
            direction: 'reverse',
            items,
          })
        }
      }
    }

    return groups
  }

  return { byId, typesById, getRelations }
}
