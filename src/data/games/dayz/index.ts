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
import {
  dayzArmorGuide,
  dayzBloodGuide,
  dayzFoodGuide,
  dayzRaidingGuide,
  dayzRepairsGuide,
  dayzVehiclesGuide,
} from './wikiGuides'

export const dayzGamePack: GamePack = {
  id: 'dayz',
  name: 'DayZ',
  shortCode: 'DZ',
  genre: 'Выживание / Тактика',
  version: 'Патч 1.30',
  logo: './media/dayz/logo.webp',
  description:
    'Полный справочник DayZ: 249 предметов с игровыми рендерами и связями, броня, еда, группы крови, ремнаборы, рейд баз, транспорт, медицина, крафт, чек-лист PO-X и интерактивная карта Чернаруси.',
  accent: '#e09f3e',
  icon: 'crosshair',
  sections: [
    { id: 'weapons', title: 'Оружие и броня' },
    { id: 'melee', title: 'Ближний бой и взрывчатка' },
    { id: 'survival', title: 'Выживание и медицина' },
    { id: 'base', title: 'База, рейд и транспорт' },
  ],
  guides: [
    dayzChernarusMapGuide,
    dayzWeaponsTable,
    dayzAmmoTable,
    dayzMagazinesTable,
    dayzAttachmentsTable,
    dayzArmorGuide,
    dayzMeleeTable,
    dayzExplosivesTable,
    dayzFoodGuide,
    dayzMedicalGuide,
    dayzBloodGuide,
    dayzRepairsGuide,
    dayzFireItemsTable,
    { ...dayzCraftingGuide, section: 'survival', iconImage: './media/dayz/stone-knife.webp' },
    { ...dayzPoxGuide, section: 'survival' },
    dayzRaidingGuide,
    dayzVehiclesGuide,
  ],
  entities: dayzEntities,
  entityTypes: dayzEntityTypes,
}
