import type { GamePack } from '../../types/guide'
import { dayzGamePack } from './dayz'

/**
 * Центральный реестр встроенных игровых паков.
 * Чтобы добавить новую игру, создайте папку `src/data/games/<slug>/index.ts`
 * и добавьте её сюда — переключатель игр, поиск Ctrl+K и таблицы подключатся автоматически.
 */
export const BUILTIN_GAME_PACKS: GamePack[] = [dayzGamePack]
