import type { GamePack } from '../../../types/guide'
import { dayzCraftingGuide } from './crafting'
import { dayzMedicalGuide } from './medical'
import { dayzPoxGuide } from './pox'
import { dayzWeaponsGuide } from './weapons'

export const dayzGamePack: GamePack = {
  id: 'dayz',
  name: 'DayZ',
  shortCode: 'DZ',
  genre: 'Выживание / Тактика',
  version: 'Патч 1.26+',
  description: 'Таблицы ТТХ оружия, медицина и болезни, рецепты крафта и подготовка к химзонам PO-X.',
  accent: '#e09f3e',
  icon: 'crosshair',
  guides: [dayzWeaponsGuide, dayzMedicalGuide, dayzCraftingGuide, dayzPoxGuide],
}
