import type { GamePack } from '../../types/guide'
import { dayzGamePack } from './dayz'
import { rustGamePack } from './rust'

/**
 * Центральный реестр встроенных игровых паков.
 * Чтобы добавить новую игру, создайте папку `src/data/games/<slug>/index.ts`
 * и добавьте её сюда — весь интерфейс, поиск Ctrl+K и таблицы подключатся автоматически.
 */
export const BUILTIN_GAME_PACKS: GamePack[] = [dayzGamePack, rustGamePack]
