import {
  ArrowRight,
  Compass,
  FileCode,
  MagnifyingGlass,
  MapTrifold,
  Plus,
  Sparkle,
  Star,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { staggerContainer, staggerItem, TACTICAL_EASE } from '../../lib/motion'
import type { GameEntity, GamePack, Guide } from '../../types/guide'
import { ItemThumb } from '../guides/ItemThumb'
import { BrandLogo } from '../icons/BrandLogo'
import { GameIcon } from '../icons/GameIcon'

interface HomeViewProps {
  games: GamePack[]
  starredIds: string[]
  onOpenGame: (gameId: string, guideId?: string) => void
  onOpenEntity: (gameId: string, entityId: string) => void
  onOpenSearch: () => void
  onOpenPackManager: () => void
}

const SHOWCASE_IDS = ['m4-a1', 'sval', 'vsd', 'atog-6x48-scope', 'claymore']

const QUICK_GUIDE_IDS = [
  'dayz-weapons',
  'dayz-map-chernarus',
  'dayz-attachments',
  'dayz-armor',
  'dayz-food',
  'dayz-blood',
  'dayz-raiding',
  'dayz-vehicles',
]

function countGuideItems(guide: Guide): string {
  switch (guide.kind) {
    case 'table':
      return `${guide.rows.length} поз.`
    case 'cards':
      return `${guide.items.length} карт.`
    case 'recipes':
      return `${guide.recipes.length} рец.`
    case 'checklist':
      return `${guide.groups.reduce((a, g) => a + g.items.length, 0)} пун.`
    case 'map':
      return 'Интерактив'
  }
}

export function HomeView({
  games,
  starredIds,
  onOpenGame,
  onOpenEntity,
  onOpenSearch,
  onOpenPackManager,
}: HomeViewProps) {
  const totalGuides = games.reduce((acc, g) => acc + g.guides.length, 0)
  const totalEntities = games.reduce((acc, g) => acc + (g.entities?.length ?? 0), 0)

  // Starred entities across all games
  const starredItems: { game: GamePack; entity: GameEntity }[] = []
  for (const game of games) {
    for (const ent of game.entities ?? []) {
      if (starredIds.includes(ent.id)) {
        starredItems.push({ game, entity: ent })
      }
    }
  }

  // Flagship quick-access guides (from primary game)
  const primaryGame = games[0]
  const quickGuides = primaryGame
    ? QUICK_GUIDE_IDS.map((id) => primaryGame.guides.find((g) => g.id === id)).filter(Boolean) as Guide[]
    : []

  return (
    <div className="relative h-full overflow-y-auto bg-[var(--bg-canvas)]">
      {/* Subtle Topographic Contour Background Accent */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-11 h-72 w-full opacity-[0.045]"
        preserveAspectRatio="none"
        viewBox="0 0 1200 320"
        fill="none"
      >
        <path
          d="M-50 260 C180 180, 340 310, 580 210 C820 110, 990 250, 1250 150"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M-50 210 C220 120, 390 260, 620 160 C850 60, 1020 190, 1250 90"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M-50 160 C250 70, 420 200, 660 105 C890 15, 1040 130, 1250 35"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M-50 310 C190 240, 370 340, 610 260 C840 185, 1010 295, 1250 210"
          stroke="currentColor"
          strokeWidth="0.8"
        />
      </svg>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="relative mx-auto max-w-6xl space-y-7 px-5 py-6 md:px-8 md:py-8"
      >
        {/* Top Command Header */}
        <motion.section
          variants={staggerItem}
          className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
              <Compass size={13} weight="fill" aria-hidden="true" />
              <span>Game Reference · Личная база игровых таблиц и карт</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <BrandLogo size="lg" showWordmark={false} />
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] md:text-3xl">
                  Game<span className="text-[var(--accent)]">Ref</span>
                </h1>
                <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {games.length} {games.length === 1 ? 'игра' : 'игр'} · {totalGuides} разделов · {totalEntities} связанных предметов
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2.5 text-left transition-colors hover:border-[var(--accent-border)] md:w-80"
          >
            <span className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
              <MagnifyingGlass size={15} className="text-[var(--accent)]" aria-hidden="true" />
              <span>Найти ствол, прицел, карту...</span>
            </span>
            <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              Ctrl K
            </kbd>
          </button>
        </motion.section>

        {/* Game Panels Section */}
        <motion.section variants={staggerItem} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              Панели игр
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Выберите игру или добавьте новую
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {games.map((game) => {
              const hasMap = game.guides.some((g) => g.kind === 'map')
              const mapGuide = game.guides.find((g) => g.kind === 'map')
              const firstTable = game.guides.find((g) => g.kind === 'table') ?? game.guides[0]
              const showcaseEntities = SHOWCASE_IDS.map((id) =>
                game.entities?.find((e) => e.id === id)
              ).filter(Boolean) as GameEntity[]

              const quickLinks = game.guides
                .filter((g) => g.kind !== 'map')
                .slice(0, 6)

              return (
                <motion.article
                  key={game.id}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2, ease: TACTICAL_EASE }}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg transition-colors hover:border-[var(--accent-border)] lg:col-span-2"
                >
                  {/* Top subtle game-accent bar */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    style={{
                      background: `linear-gradient(90deg, ${game.accent}, transparent 85%)`,
                    }}
                  />

                  {/* Subtle top-right topographical watermark inside card */}
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 opacity-[0.06]"
                    viewBox="0 0 200 200"
                    fill="none"
                  >
                    <circle cx="100" cy="100" r="88" stroke={game.accent} strokeWidth="1" />
                    <circle cx="100" cy="100" r="64" stroke={game.accent} strokeWidth="1" strokeDasharray="4 4" />
                    <circle cx="100" cy="100" r="40" stroke={game.accent} strokeWidth="1" />
                    <path d="M100 0V200M0 100H200" stroke={game.accent} strokeWidth="0.6" />
                  </svg>

                  <div className="relative space-y-4">
                    {/* Brand Row */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        {game.logo ? (
                          <img
                            src={game.logo}
                            alt={game.name}
                            className="h-10 w-auto object-contain [html.light_&]:invert"
                          />
                        ) : (
                          <h3 className="text-xl font-bold text-[var(--text-primary)]">{game.name}</h3>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                          <span>{game.genre}</span>
                          <span>·</span>
                          <span
                            className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                            style={{
                              color: game.accent,
                              borderColor: `${game.accent}55`,
                              backgroundColor: `${game.accent}1a`,
                            }}
                          >
                            {game.version}
                          </span>
                        </div>
                      </div>

                      {/* Stat Counters */}
                      <div className="flex items-center gap-2">
                        {game.entities && (
                          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-2.5 py-1.5 text-center">
                            <div className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                              {game.entities.length}
                            </div>
                            <div className="text-[10px] text-[var(--text-muted)]">предметов</div>
                          </div>
                        )}
                        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-2.5 py-1.5 text-center">
                          <div className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                            {game.guides.length}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">разделов</div>
                        </div>
                      </div>
                    </div>

                    <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                      {game.description}
                    </p>

                    {/* Showcase Renders Strip (Clickable straight into item detail!) */}
                    {showcaseEntities.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {showcaseEntities.map((ent) => (
                          <motion.button
                            key={ent.id}
                            type="button"
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => onOpenEntity(game.id, ent.id)}
                            title={`Открыть карточку ${ent.name}`}
                            className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-2 py-1.5 transition-colors hover:border-[var(--accent-border)]"
                          >
                            <ItemThumb src={ent.image} packSrc={ent.packImage} alt={ent.name} size="xs" />
                            <span className="text-[11px] font-medium text-[var(--text-primary)]">
                              {ent.name}
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    )}

                    {/* Quick Section Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {quickLinks.map((gu) => (
                        <button
                          key={gu.id}
                          type="button"
                          onClick={() => onOpenGame(game.id, gu.id)}
                          className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        >
                          {gu.shortTitle ?? gu.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Primary Action Footer */}
                  <div className="relative mt-5 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onOpenGame(game.id, firstTable.id)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all hover:brightness-110"
                      style={{ backgroundColor: game.accent, color: '#0b0c0e' }}
                    >
                      <span>Открыть справочник</span>
                      <ArrowRight size={14} weight="bold" aria-hidden="true" />
                    </motion.button>

                    {hasMap && mapGuide && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onOpenGame(game.id, mapGuide.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                      >
                        <MapTrifold size={14} aria-hidden="true" />
                        <span>{mapGuide.shortTitle ?? 'Интерактивная карта'}</span>
                      </motion.button>
                    )}
                  </div>
                </motion.article>
              )
            })}

            {/* Add / Import New Game Slot Panel */}
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.2, ease: TACTICAL_EASE }}
              onClick={onOpenPackManager}
              className="group flex min-h-[260px] cursor-pointer flex-col justify-between rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)]/55 p-5 text-left transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-surface)]"
            >
              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors group-hover:border-[var(--accent-border)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)]">
                  <Plus size={20} weight="bold" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Добавить новую игру
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    Напиши в чате название игры (Escape from Tarkov, Project Zomboid, Minecraft, Elden Ring, CS2…) — соберу таблицы, связи и добавлю сюда отдельной панелью.
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {['Таблицы ТТХ', 'Связи', 'Крафт', 'Карты', 'Чек-листы'].map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                  <FileCode size={14} aria-hidden="true" />
                  <span>Или импортировать JSON-пак →</span>
                </div>
              </div>
            </motion.button>
          </div>
        </motion.section>

        {/* Starred Loadout / Favorite Items */}
        {starredItems.length > 0 && (
          <motion.section variants={staggerItem} className="space-y-3">
            <div className="flex items-center gap-2">
              <Star size={14} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                Избранные предметы ({starredItems.length})
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {starredItems.slice(0, 8).map(({ game, entity }) => {
                const dmg = typeof entity.fields.damage === 'number' ? `-${entity.fields.damage}` : null
                const rpm = typeof entity.fields.rpm === 'number' ? `${entity.fields.rpm} в/м` : null
                return (
                  <motion.button
                    key={entity.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.16, ease: TACTICAL_EASE }}
                    onClick={() => onOpenEntity(game.id, entity.id)}
                    className="group flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--accent-border)]"
                  >
                    <ItemThumb src={entity.image} packSrc={entity.packImage} alt={entity.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {entity.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <span>{game.name}</span>
                        {dmg && (
                          <span className="rounded bg-[var(--badge-damage-bg)] px-1 py-0.2 text-[var(--badge-damage-fg)]">
                            {dmg}
                          </span>
                        )}
                        {rpm && <span>{rpm}</span>}
                      </div>
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </motion.section>
        )}

        {/* Quick-Access Reference Bento Grid */}
        {primaryGame && quickGuides.length > 0 && (
          <motion.section variants={staggerItem} className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkle size={14} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                Быстрый доступ · {primaryGame.name}
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {quickGuides.map((guide) => (
                <motion.button
                  key={guide.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.16, ease: TACTICAL_EASE }}
                  onClick={() => onOpenGame(primaryGame.id, guide.id)}
                  className="group flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/60"
                >
                  {guide.iconImage ? (
                    <ItemThumb src={guide.iconImage} alt="" size="xs" className="mt-0.5" />
                  ) : (
                    <span className="mt-0.5 flex h-6 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--accent)]">
                      <GameIcon id={guide.icon} size={14} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {guide.shortTitle ?? guide.title}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {countGuideItems(guide)}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}
      </motion.div>
    </div>
  )
}
