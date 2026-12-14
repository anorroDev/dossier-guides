import type { GamePack } from '../../../types/guide'
import {
  dayzAmmoTable,
  dayzAttachmentsTable,
  dayzChernarusMapGuide,
  dayzEntities,
  dayzEntityTypes,
  dayzExplosivesTable,
  dayzFireItemsTable,
  dayzMagazinesTable,
  dayzMeleeTable,
  dayzWeaponsTable,
} from './catalog'
import { dayzCraftingGuide } from './crafting'
import { dayzMedicalGuide } from './medical'
import { dayzPoxGuide } from './pox'

export const dayzGamePack: GamePack = {
  id: 'dayz',
  name: 'DayZ',
  shortCode: 'DZ',
  genre: 'Выживание / Тактика',
  version: 'Патч 1.30',
  description:
    '249 предметов с игровыми рендерами и связями (оружие, патроны, магазины, обвесы, ближний бой, взрывчатка), медицина, крафт, чек-лист PO-X и интерактивная карта Чернаруси.',
  accent: '#e09f3e',
  icon: 'crosshair',
  sections: [
    { id: 'weapons', title: 'Оружие и снаряжение' },
    { id: 'melee', title: 'Ближний бой и взрывчатка' },
    { id: 'survival', title: 'Выживание и медицина' },
  ],
  guides: [
    dayzChernarusMapGuide,
    dayzWeaponsTable,
    dayzAmmoTable,
    dayzMagazinesTable,
    dayzAttachmentsTable,
    dayzMeleeTable,
    dayzExplosivesTable,
    dayzFireItemsTable,
    { ...dayzCraftingGuide, section: 'survival', iconImage: './media/dayz/stone-knife.webp' },
    { ...dayzMedicalGuide, section: 'survival' },
    { ...dayzPoxGuide, section: 'survival' },
  ],
  entities: dayzEntities,
  entityTypes: dayzEntityTypes,
}
