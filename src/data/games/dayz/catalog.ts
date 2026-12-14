import type { EntityTypeSchema, GameEntity, MapGuide, TableGuide, TableRowItem } from '../../../types/guide'
import rawAmmo from './raw/entities/ammo.json'
import rawAttachments from './raw/entities/attachments.json'
import rawExplosives from './raw/entities/explosives.json'
import rawItems from './raw/entities/items.json'
import rawMagazines from './raw/entities/magazines.json'
import rawMelee from './raw/entities/melee.json'
import rawWeapons from './raw/entities/weapons.json'
import rawEntityTypes from './raw/entity-types.json'

function resolveMedia(path?: string): string | undefined {
  if (!path) return undefined
  // Raw JSON stores "media/ka-m.webp" -> we serve from "./media/dayz/ka-m.webp"
  const file = path.replace(/^media\//, '')
  return `./media/dayz/${file}`
}

const GUIDE_BY_TYPE: Record<string, string> = {
  weapon: 'dayz-weapons',
  ammo: 'dayz-ammo',
  magazine: 'dayz-magazines',
  attachment: 'dayz-attachments',
  melee: 'dayz-melee',
  explosive: 'dayz-explosives',
  item: 'dayz-fire-items',
}

function hydrateEntities(rawList: unknown[]): GameEntity[] {
  return rawList.map((raw) => {
    const e = raw as GameEntity
    return {
      ...e,
      image: resolveMedia(e.image),
      packImage: resolveMedia(e.packImage),
      primaryGuideId: GUIDE_BY_TYPE[e.type] ?? 'dayz-weapons',
    }
  })
}

export const dayzEntityTypes: EntityTypeSchema[] = (rawEntityTypes as { types: EntityTypeSchema[] }).types

const weaponEntities = hydrateEntities(rawWeapons.entities)
const ammoEntities = hydrateEntities(rawAmmo.entities)
const magazineEntities = hydrateEntities(rawMagazines.entities)
const attachmentEntities = hydrateEntities(rawAttachments.entities)
const meleeEntities = hydrateEntities(rawMelee.entities)
const explosiveEntities = hydrateEntities(rawExplosives.entities)
const itemEntities = hydrateEntities(rawItems.entities)

export const dayzEntities: GameEntity[] = [
  ...weaponEntities,
  ...ammoEntities,
  ...magazineEntities,
  ...attachmentEntities,
  ...meleeEntities,
  ...explosiveEntities,
  ...itemEntities,
]

const entityById = new Map<string, GameEntity>(dayzEntities.map((e) => [e.id, e]))

// Lookup helpers
const FIRE_MODE_SHORT: Record<string, string> = {
  auto: 'Авт',
  semi: 'Полуавт',
  burst: 'Очередь',
  single: 'Одиноч',
  double: 'Двойной',
  bolt: 'Затвор',
  pump: 'Помпа',
}

const WEAPON_CLASS_TO_CAT: Record<string, string> = {
  'assault-rifle': 'ar',
  'semi-auto-rifle': 'rifle',
  'bolt-action-rifle': 'rifle',
  'lever-action-rifle': 'rifle',
  'break-action-rifle': 'rifle',
  shotgun: 'shotgun',
  smg: 'smg',
  pistol: 'pistol',
  crossbow: 'special',
  launcher: 'special',
}

const WEAPON_CLASS_SILHOUETTE: Record<string, string> = {
  'assault-rifle': 'ar',
  'semi-auto-rifle': 'rifle',
  'bolt-action-rifle': 'rifle',
  'lever-action-rifle': 'rifle',
  'break-action-rifle': 'rifle',
  shotgun: 'shotgun',
  smg: 'smg',
  pistol: 'pistol',
  crossbow: 'rifle',
  launcher: 'shotgun',
}

const SLOT_LABELS: Record<string, string> = {
  optic: 'Прицел',
  muzzle: 'Дуло',
  buttstock: 'Приклад',
  handguard: 'Цевьё',
  light: 'Фонарь',
  bayonet: 'Штык',
  wrap: 'Обмотка',
}

const ITEM_CAT_LABELS: Record<string, string> = {
  kindling: 'Растопка',
  fuel: 'Топливо',
  ignition: 'Розжиг',
  material: 'Материал',
  tool: 'Инструмент',
  structure: 'Постройка',
  medical: 'Медицина',
}

const TRIGGER_LABELS: Record<string, string> = {
  throw: 'Бросок',
  tripwire: 'Растяжка',
  remote: 'Детонатор',
  step: 'Нажим',
}

function formatRange(val: unknown): { display: string | number | null; sort?: number } {
  if (!val || typeof val !== 'object') return { display: null }
  const r = val as { min?: number; max?: number }
  if (typeof r.min === 'number' && typeof r.max === 'number') {
    if (r.min === r.max) return { display: r.min, sort: r.min }
    return { display: `${r.min}-${r.max}`, sort: Math.round((r.min + r.max) / 2) }
  }
  return { display: null }
}

// ==================== 1. WEAPONS TABLE (59) ====================
const weaponRows: TableRowItem[] = weaponEntities.map((w) => {
  const f = w.fields
  const ammoIds = Array.isArray(f.ammo) ? (f.ammo as string[]) : []
  const magIds = Array.isArray(f.magazines) ? (f.magazines as string[]) : []
  const calibers = ammoIds
    .map((id) => {
      const a = entityById.get(id)
      return a ? String(a.fields.caliber ?? a.name) : id
    })
    .filter((v, idx, arr) => arr.indexOf(v) === idx)

  const dur = formatRange(f.durability)
  const fireModes = Array.isArray(f.fireModes)
    ? (f.fireModes as string[]).map((m) => FIRE_MODE_SHORT[m] ?? m)
    : []

  // Compute max magazine capacity or internal capacity
  const magCaps = magIds
    .map((id) => Number(entityById.get(id)?.fields.capacity ?? 0))
    .filter((n) => n > 0)
  const internalCap = typeof f.internalCapacity === 'number' ? f.internalCapacity : null
  const capDisplay =
    magCaps.length > 0
      ? Math.min(...magCaps) === Math.max(...magCaps)
        ? Math.max(...magCaps)
        : `${Math.min(...magCaps)}-${Math.max(...magCaps)}`
      : internalCap ?? 1
  const capSort = magCaps.length > 0 ? Math.max(...magCaps) : internalCap ?? 1

  const wClass = String(f.class ?? 'assault-rifle')
  return {
    id: w.id,
    entityId: w.id,
    name: w.name,
    aliases: w.aliases,
    subtitle: w.summary ? (w.summary.length > 68 ? `${w.summary.slice(0, 68)}…` : w.summary) : undefined,
    category: WEAPON_CLASS_TO_CAT[wClass] ?? 'special',
    image: w.image,
    silhouette: WEAPON_CLASS_SILHOUETTE[wClass] ?? 'ar',
    values: {
      caliber: calibers.join(', ') || '—',
      damage: typeof f.damage === 'number' ? f.damage : null,
      durability: dur.display,
      sway: typeof f.sway === 'number' ? f.sway : null,
      recoilV: typeof f.recoilVertical === 'number' ? f.recoilVertical : null,
      recoilH: typeof f.recoilHorizontal === 'number' ? f.recoilHorizontal : null,
      fireModes,
      noise: typeof f.audibility === 'number' ? f.audibility : null,
      velocity: typeof f.muzzleVelocity === 'number' ? f.muzzleVelocity : null,
      rpm: typeof f.rpm === 'number' ? f.rpm : null,
      magCap: capDisplay,
      weight: typeof f.weight === 'number' ? f.weight : null,
      zeroingMax: typeof f.zeroingOpticMax === 'number' ? f.zeroingOpticMax : null,
    },
    sortValues: {
      ...(dur.sort !== undefined ? { durability: dur.sort } : {}),
      magCap: capSort,
    },
  }
})

export const dayzWeaponsTable: TableGuide = {
  id: 'dayz-weapons',
  kind: 'table',
  section: 'weapons',
  title: 'Огнестрельное оружие',
  shortTitle: 'Огнестрельное оружие',
  description:
    'Все 59 стволов DayZ с игровыми рендерами: урон, отдача, баллистика, долговечность, магазины и обвесы. Нажмите на любой ствол, чтобы открыть полную карточку с патронами, магазинами и совместимыми прицелами.',
  icon: 'crosshair',
  iconImage: './media/dayz/m4-a1.webp',
  patch: 'DayZ 1.30',
  negativeDamagePrefix: true,
  categories: [
    { id: 'all', label: 'Всё оружие' },
    { id: 'ar', label: 'Автоматы' },
    { id: 'rifle', label: 'Винтовки' },
    { id: 'shotgun', label: 'Дробовики' },
    { id: 'smg', label: 'ПП' },
    { id: 'pistol', label: 'Пистолеты' },
    { id: 'special', label: 'Арбалет / M79' },
  ],
  quickFilters: [
    { id: 'oneshot', label: 'Урон ≥ 100', field: 'damage', operator: 'gte', value: 100 },
    { id: 'silent', label: 'Тихие (≤ 100 м)', field: 'noise', operator: 'lte', value: 100 },
    { id: 'auto', label: 'Автоматический', field: 'fireModes', operator: 'includes', value: 'Авт' },
    { id: 'double', label: 'Двойной / Очередь', field: 'fireModes', operator: 'includes', value: 'Двойной' },
    { id: 'fast', label: 'Пуля ≥ 800 м/с', field: 'velocity', operator: 'gte', value: 800 },
  ],
  defaultSort: { key: 'damage', direction: 'desc' },
  columns: [
    { key: 'caliber', label: 'Калибр', format: 'text', align: 'left', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'damage', label: 'Урон из 100', shortLabel: 'Урон', format: 'damage', align: 'center', sortable: true, better: 'higher', hint: 'Урон здоровью в упор (100 HP — смерть без брони)', defaultVisible: true, comparable: true },
    { key: 'durability', label: 'Долговечность', shortLabel: 'Прочн.', format: 'durability', align: 'center', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'sway', label: 'Раскачивание', shortLabel: 'Раскач.', format: 'number', align: 'right', sortable: true, better: 'lower', defaultVisible: true, comparable: true },
    { key: 'recoilV', label: 'Верт. отдача', shortLabel: 'Отд. V', format: 'number', align: 'right', sortable: true, better: 'lower', defaultVisible: true, comparable: true },
    { key: 'recoilH', label: 'Гориз. отдача', shortLabel: 'Отд. H', format: 'number', align: 'right', sortable: true, better: 'lower', defaultVisible: true, comparable: true },
    { key: 'fireModes', label: 'Режим стрельбы', shortLabel: 'Режимы', format: 'tags', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'noise', label: 'Слышимость', shortLabel: 'Шум', format: 'distance', align: 'right', sortable: true, better: 'lower', unit: 'м', defaultVisible: true, comparable: true },
    { key: 'velocity', label: 'Скорость пули', shortLabel: 'Пуля', format: 'velocity', align: 'right', sortable: true, better: 'higher', unit: 'м/с', defaultVisible: true, comparable: true },
    { key: 'rpm', label: 'Скорострельность', shortLabel: 'Темп', format: 'rpm', align: 'right', sortable: true, better: 'higher', unit: 'в/м', defaultVisible: true, comparable: true },
    { key: 'magCap', label: 'Магазин', shortLabel: 'Маг.', format: 'capacity', align: 'center', sortable: true, better: 'higher', unit: 'пат', defaultVisible: true, comparable: true },
    { key: 'weight', label: 'Вес', shortLabel: 'Вес', format: 'weight', align: 'right', sortable: true, better: 'lower', unit: 'кг', defaultVisible: false, comparable: true },
    { key: 'zeroingMax', label: 'Пристрелка (оптика)', shortLabel: 'Пристр.', format: 'number', align: 'right', sortable: true, better: 'higher', unit: 'м', defaultVisible: false, comparable: true },
  ],
  rows: weaponRows,
}

// ==================== 2. AMMO TABLE (23) ====================
const ammoRows: TableRowItem[] = ammoEntities.map((a) => {
  const f = a.fields
  const cal = String(f.caliber ?? '')
  let cat = 'rifle'
  if (/12ga/i.test(cal)) cat = 'shotgun'
  else if (/9x19|\.380|\.45|\.22|\.357/i.test(cal)) cat = 'pistol'
  else if (/bolt|40mm|flare/i.test(cal) || /bolt|40mm|flare/i.test(a.name)) cat = 'special'

  const pellets = typeof f.pellets === 'number' ? f.pellets : null
  const dmgHealth = typeof f.damageHealth === 'number' ? f.damageHealth : null
  const totalHealth = dmgHealth !== null && pellets ? dmgHealth * pellets : dmgHealth

  return {
    id: a.id,
    entityId: a.id,
    name: a.name,
    aliases: a.aliases,
    subtitle: pellets ? `${pellets} дробин × ${dmgHealth} урон` : a.summary?.slice(0, 64),
    category: cat,
    image: a.image,
    packImage: a.packImage,
    values: {
      caliber: cal || '—',
      damageHealth: dmgHealth !== null ? (pellets ? `${dmgHealth}×${pellets}` : dmgHealth) : null,
      damageBlood: typeof f.damageBlood === 'number' ? f.damageBlood : null,
      damageShock: typeof f.damageShock === 'number' ? f.damageShock : null,
      velocity: typeof f.velocity === 'number' ? f.velocity : null,
      stack: typeof f.stack === 'number' ? f.stack : null,
      weight: typeof f.weight === 'number' ? f.weight : null,
    },
    sortValues: {
      ...(totalHealth !== null ? { damageHealth: totalHealth } : {}),
    },
  }
})

export const dayzAmmoTable: TableGuide = {
  id: 'dayz-ammo',
  kind: 'table',
  section: 'weapons',
  title: 'Патроны и боеприпасы',
  shortTitle: 'Патроны',
  description:
    'Все 23 вида боеприпасов DayZ: урон здоровью, крови и шоком, начальная скорость, стак и вес. Кликните по патрону, чтобы увидеть все совместимые стволы и магазины.',
  icon: 'crosshair',
  iconImage: './media/dayz/ammo-762x39.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Все патроны' },
    { id: 'rifle', label: 'Винтовочные / Автоматные' },
    { id: 'pistol', label: 'Пистолетные / ПП' },
    { id: 'shotgun', label: '12 калибр' },
    { id: 'special', label: 'Болты / 40 мм' },
  ],
  quickFilters: [
    { id: 'high-dmg', label: 'Урон ≥ 100', field: 'damageHealth', operator: 'gte', value: 100 },
    { id: 'high-shock', label: 'Шок ≥ 100', field: 'damageShock', operator: 'gte', value: 100 },
    { id: 'fast', label: 'Скорость ≥ 700 м/с', field: 'velocity', operator: 'gte', value: 700 },
  ],
  defaultSort: { key: 'damageHealth', direction: 'desc' },
  columns: [
    { key: 'caliber', label: 'Калибр', format: 'text', align: 'left', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'damageHealth', label: 'Урон здоровью', shortLabel: 'Здоровье', format: 'damage', align: 'center', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'damageBlood', label: 'Урон крови', shortLabel: 'Кровь', format: 'number', align: 'right', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'damageShock', label: 'Урон шоком', shortLabel: 'Шок', format: 'durability', align: 'center', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'velocity', label: 'Нач. скорость', shortLabel: 'Скорость', format: 'velocity', align: 'right', sortable: true, better: 'higher', unit: 'м/с', defaultVisible: true, comparable: true },
    { key: 'stack', label: 'В стаке', shortLabel: 'Стак', format: 'capacity', align: 'center', sortable: true, better: 'higher', unit: 'шт', defaultVisible: true, comparable: true },
    { key: 'weight', label: 'Вес патрона', shortLabel: 'Вес', format: 'weight', align: 'right', sortable: true, better: 'lower', unit: 'кг', defaultVisible: true, comparable: true },
  ],
  rows: ammoRows,
}

// ==================== 3. MAGAZINES TABLE (47) ====================
const magazineRows: TableRowItem[] = magazineEntities.map((m) => {
  const f = m.fields
  const cap = typeof f.capacity === 'number' ? f.capacity : 0
  const ammoIds = Array.isArray(f.ammo) ? (f.ammo as string[]) : []
  const ammoNames = ammoIds.map((id) => String(entityById.get(id)?.fields.caliber ?? entityById.get(id)?.name ?? id))
  const fitsWeapons = weaponEntities
    .filter((w) => Array.isArray(w.fields.magazines) && (w.fields.magazines as string[]).includes(m.id))
    .map((w) => w.name)

  let cat = 'medium'
  if (cap >= 40) cat = 'large'
  else if (cap <= 15) cat = 'small'

  return {
    id: m.id,
    entityId: m.id,
    name: m.name,
    aliases: m.aliases,
    subtitle: fitsWeapons.length ? `Для: ${fitsWeapons.slice(0, 3).join(', ')}${fitsWeapons.length > 3 ? ` +${fitsWeapons.length - 3}` : ''}` : m.summary,
    category: cat,
    image: m.image,
    values: {
      capacity: cap,
      caliber: ammoNames.join(', ') || '—',
      weaponsCount: fitsWeapons.length,
      weaponsList: fitsWeapons.slice(0, 4),
    },
  }
})

export const dayzMagazinesTable: TableGuide = {
  id: 'dayz-magazines',
  kind: 'table',
  section: 'weapons',
  title: 'Магазины',
  shortTitle: 'Магазины',
  description:
    'Все 47 сменных магазинов DayZ: ёмкость, калибр и к какому оружию подходят. Кликните на магазин, чтобы открыть список совместимых стволов.',
  icon: 'backpack',
  iconImage: './media/dayz/ka-m-drum.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Все магазины' },
    { id: 'large', label: 'Увеличенные / Барабаны (40+)' },
    { id: 'medium', label: 'Стандартные (16–39)' },
    { id: 'small', label: 'Малые / Пистолетные (≤ 15)' },
  ],
  defaultSort: { key: 'capacity', direction: 'desc' },
  columns: [
    { key: 'capacity', label: 'Ёмкость', shortLabel: 'Ёмкость', format: 'capacity', align: 'center', sortable: true, better: 'higher', unit: 'пат', defaultVisible: true, comparable: true },
    { key: 'caliber', label: 'Калибр', format: 'text', align: 'left', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'weaponsList', label: 'Подходит к оружию', shortLabel: 'Оружие', format: 'tags', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: false },
    { key: 'weaponsCount', label: 'Стволов', shortLabel: 'Стволов', format: 'number', align: 'right', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
  ],
  rows: magazineRows,
}

// ==================== 4. ATTACHMENTS TABLE (52) ====================
const attachmentRows: TableRowItem[] = attachmentEntities.map((att) => {
  const f = att.fields
  const slot = String(f.slot ?? 'optic')
  const fitsIds = Array.isArray(f.fits) ? (f.fits as string[]) : []
  const fitsNames = fitsIds.map((id) => entityById.get(id)?.name ?? id)

  return {
    id: att.id,
    entityId: att.id,
    name: att.name,
    aliases: att.aliases,
    subtitle: fitsNames.length ? `Подходит к: ${fitsNames.slice(0, 3).join(', ')}${fitsNames.length > 3 ? ` +${fitsNames.length - 3}` : ''}` : att.summary,
    category: slot,
    image: att.image,
    values: {
      slot: SLOT_LABELS[slot] ?? slot,
      zoom: typeof f.zoom === 'string' ? f.zoom : '—',
      batteries: Boolean(f.batteries),
      nightVision: Boolean(f.nightVision),
      weight: typeof f.weight === 'number' ? f.weight : null,
      size: typeof f.size === 'string' ? f.size : '—',
      fitsCount: fitsIds.length,
    },
  }
})

export const dayzAttachmentsTable: TableGuide = {
  id: 'dayz-attachments',
  kind: 'table',
  section: 'weapons',
  title: 'Обвесы, прицелы и глушители',
  shortTitle: 'Обвес',
  description:
    'Все 52 модуля: прицелы (включая ПНВ), глушители, приклады, цевья, фонари, штыки и обмотка. Кликните на любой обвес, чтобы увидеть все стволы, на которые он ставится.',
  icon: 'wrench',
  iconImage: './media/dayz/atog-6x48-scope.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Весь обвес' },
    { id: 'optic', label: 'Прицелы' },
    { id: 'muzzle', label: 'Дуло / Глушители' },
    { id: 'buttstock', label: 'Приклады' },
    { id: 'handguard', label: 'Цевья' },
    { id: 'light', label: 'Фонари' },
    { id: 'bayonet', label: 'Штыки' },
    { id: 'wrap', label: 'Обмотка' },
  ],
  quickFilters: [
    { id: 'nvg', label: 'Ночное видение', field: 'nightVision', operator: 'truthy' },
    { id: 'batt', label: 'Нужна батарейка', field: 'batteries', operator: 'truthy' },
  ],
  defaultSort: { key: 'fitsCount', direction: 'desc' },
  columns: [
    { key: 'slot', label: 'Слот', format: 'tier', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'zoom', label: 'Кратность', shortLabel: 'Кратн.', format: 'text', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'batteries', label: 'Батарейка 9V', shortLabel: '9V', format: 'boolean', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'nightVision', label: 'ПНВ', shortLabel: 'ПНВ', format: 'boolean', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'weight', label: 'Вес', format: 'weight', align: 'right', sortable: true, better: 'lower', unit: 'кг', defaultVisible: true, comparable: true },
    { key: 'size', label: 'Слоты', format: 'text', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'fitsCount', label: 'Совм. стволов', shortLabel: 'Стволов', format: 'durability', align: 'center', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
  ],
  rows: attachmentRows,
}

// ==================== 5. MELEE TABLE (40) ====================
const meleeRows: TableRowItem[] = meleeEntities.map((m) => {
  const f = m.fields
  const kind = String(f.kind ?? 'blade')
  return {
    id: m.id,
    entityId: m.id,
    name: m.name,
    aliases: m.aliases,
    subtitle: typeof f.uses === 'string' ? f.uses : m.summary?.slice(0, 68),
    category: kind,
    image: m.image,
    values: {
      kind: kind === 'blade' ? 'Режущее' : 'Дробящее',
      damageLight: typeof f.damageLight === 'number' ? f.damageLight : null,
      damageHeavy: typeof f.damageHeavy === 'number' ? f.damageHeavy : null,
      weight: typeof f.weight === 'number' ? f.weight : null,
      size: typeof f.size === 'string' ? f.size : '—',
    },
  }
})

export const dayzMeleeTable: TableGuide = {
  id: 'dayz-melee',
  kind: 'table',
  section: 'melee',
  title: 'Холодное оружие и инструменты',
  shortTitle: 'Холодное оружие',
  description:
    'Все 40 ножей, топоров, бит и инструментов: обычный и сильный удар, вес, размер в инвентаре и полезные действия (резка тряпок, разделка, постройка).',
  icon: 'sword',
  iconImage: './media/dayz/firefighter-axe.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Всё' },
    { id: 'blade', label: 'Режущее' },
    { id: 'blunt', label: 'Дробящее' },
  ],
  defaultSort: { key: 'damageHeavy', direction: 'desc' },
  columns: [
    { key: 'kind', label: 'Вид', format: 'tier', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'damageLight', label: 'Обычный удар', shortLabel: 'Удар', format: 'number', align: 'right', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'damageHeavy', label: 'Сильный удар', shortLabel: 'Сильный', format: 'damage', align: 'center', sortable: true, better: 'higher', defaultVisible: true, comparable: true },
    { key: 'weight', label: 'Вес', format: 'weight', align: 'right', sortable: true, better: 'lower', unit: 'кг', defaultVisible: true, comparable: true },
    { key: 'size', label: 'Инвентарь', shortLabel: 'Слоты', format: 'text', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: true },
  ],
  rows: meleeRows,
}

// ==================== 6. EXPLOSIVES TABLE (10) ====================
const explosiveRows: TableRowItem[] = explosiveEntities.map((ex) => {
  const f = ex.fields
  const kind = String(f.kind ?? 'grenade')
  const triggers = Array.isArray(f.trigger)
    ? (f.trigger as string[]).map((t) => TRIGGER_LABELS[t] ?? t)
    : []
  return {
    id: ex.id,
    entityId: ex.id,
    name: ex.name,
    aliases: ex.aliases,
    subtitle: typeof f.effect === 'string' ? f.effect : ex.summary,
    category: kind,
    image: ex.image,
    values: {
      kind: kind === 'grenade' ? 'Граната' : 'Заряд / Мина',
      trigger: triggers,
      fuse: typeof f.fuse === 'number' ? f.fuse : null,
      weight: typeof f.weight === 'number' ? f.weight : null,
      size: typeof f.size === 'string' ? f.size : '—',
    },
  }
})

export const dayzExplosivesTable: TableGuide = {
  id: 'dayz-explosives',
  kind: 'table',
  section: 'melee',
  title: 'Взрывчатка, гранаты и мины',
  shortTitle: 'Взрывчатка',
  description:
    'Все 10 видов взрывчатки DayZ: гранаты, клеймор, пластид, мины, растяжки, время запала и способ активации.',
  icon: 'skull',
  iconImage: './media/dayz/claymore.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Всё' },
    { id: 'grenade', label: 'Гранаты' },
    { id: 'trap', label: 'Заряды и мины' },
  ],
  defaultSort: { key: 'weight', direction: 'asc' },
  columns: [
    { key: 'kind', label: 'Вид', format: 'tier', align: 'center', sortable: true, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'trigger', label: 'Срабатывание', shortLabel: 'Активация', format: 'tags', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: true },
    { key: 'fuse', label: 'Запал', format: 'number', align: 'right', sortable: true, better: 'neutral', unit: 'с', defaultVisible: true, comparable: true },
    { key: 'weight', label: 'Вес', format: 'weight', align: 'right', sortable: true, better: 'lower', unit: 'кг', defaultVisible: true, comparable: true },
    { key: 'size', label: 'Слоты', format: 'text', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: true },
  ],
  rows: explosiveRows,
}

// ==================== 7. FIRE & SURVIVAL ITEMS TABLE (18) ====================
const fireItemRows: TableRowItem[] = itemEntities.map((it) => {
  const f = it.fields
  const cats = Array.isArray(f.category) ? (f.category as string[]) : []
  const primaryCat = cats[0] ?? 'material'
  return {
    id: it.id,
    entityId: it.id,
    name: it.name,
    aliases: it.aliases,
    subtitle: typeof f.usedFor === 'string' ? f.usedFor : it.summary,
    category: primaryCat,
    image: it.image,
    values: {
      categories: cats.map((c) => ITEM_CAT_LABELS[c] ?? c),
      usedFor: typeof f.usedFor === 'string' ? f.usedFor : '—',
    },
  }
})

export const dayzFireItemsTable: TableGuide = {
  id: 'dayz-fire-items',
  kind: 'table',
  section: 'survival',
  title: 'Огонь, растопка и розжиг',
  shortTitle: 'Огонь и растопка',
  description:
    'Все 18 предметов для разведения костра, каменной печи, растопки и розжига со связанными рецептами в карточке каждого предмета.',
  icon: 'campfire',
  iconImage: './media/dayz/fireplace.webp',
  patch: 'DayZ 1.30',
  categories: [
    { id: 'all', label: 'Все предметы' },
    { id: 'kindling', label: 'Растопка' },
    { id: 'fuel', label: 'Топливо' },
    { id: 'ignition', label: 'Розжиг' },
    { id: 'structure', label: 'Постройки' },
  ],
  defaultSort: { key: 'name', direction: 'asc' },
  columns: [
    { key: 'categories', label: 'Назначение', format: 'tags', align: 'center', sortable: false, better: 'neutral', defaultVisible: true, comparable: false },
    { key: 'usedFor', label: 'Применение', format: 'text', align: 'left', sortable: false, better: 'neutral', defaultVisible: true, comparable: false },
  ],
  rows: fireItemRows,
}

// ==================== 8. INTERACTIVE CHERNARUS MAP ====================
export const dayzChernarusMapGuide: MapGuide = {
  id: 'dayz-map-chernarus',
  kind: 'map',
  section: 'map',
  title: 'Карта: Чернарусь',
  shortTitle: 'Карта: Чернарусь',
  description:
    'Интерактивная карта Чернаруси: 3 подложки (Спутник / Топография / Зима), зоны лута Askold и Official, 6 081 постройка, 95 хеликрашей, лодки, 202 топонима RU/EN и линейка расстояний.',
  icon: 'map',
  patch: 'Chernarus+',
  worldSize: 15360,
  zonesUrl: './media/dayz/maps/zones.json',
  basemaps: [
    { id: 'satellite', label: 'Спутник', url: './media/dayz/maps/satellite.webp' },
    { id: 'topo', label: 'Топография', url: './media/dayz/maps/topo.webp' },
    { id: 'winter', label: 'Зима', url: './media/dayz/maps/winter.webp' },
  ],
}
