import {
  FileCode,
  House,
  Keyboard,
  ListChecks,
  MapTrifold,
  SquaresFour,
  Star,
  Table,
  Wrench,
} from '@phosphor-icons/react'
import { cn } from '../../lib/cn'
import type { GameEntity, GamePack, Guide } from '../../types/guide'
import { ItemThumb } from '../guides/ItemThumb'

interface SidebarProps {
  games: GamePack[]
  viewMode: 'home' | 'guide'
  activeGameId: string
  activeGuideId: string
  activeEntityId: string | null
  starredIds: string[]
  onGoHome: () => void
  onSelectGame: (gameId: string) => void
  onSelectGuide: (gameId: string, guideId: string) => void
  onSelectEntity: (entityId: string) => void
  onOpenPackManager: () => void
  onOpenHotkeys: () => void
}

function guideBadgeCount(guide: Guide): number | null {
  switch (guide.kind) {
    case 'table':
      return guide.rows.length
    case 'cards':
      return guide.items.length
    case 'recipes':
      return guide.recipes.length
    case 'checklist':
      return guide.groups.reduce((acc, g) => acc + g.items.length, 0)
    case 'map':
      return null
  }
}

function GuideKindGlyph({ kind }: { kind: Guide['kind'] }) {
  switch (kind) {
    case 'table':
      return <Table size={14} aria-hidden="true" />
    case 'cards':
      return <SquaresFour size={14} aria-hidden="true" />
    case 'recipes':
      return <Wrench size={14} aria-hidden="true" />
    case 'checklist':
      return <ListChecks size={14} aria-hidden="true" />
    case 'map':
      return <MapTrifold size={14} aria-hidden="true" />
  }
}

export function Sidebar({
  games,
  viewMode,
  activeGameId,
  activeGuideId,
  activeEntityId,
  starredIds,
  onGoHome,
  onSelectGame,
  onSelectGuide,
  onSelectEntity,
  onOpenPackManager,
  onOpenHotkeys,
}: SidebarProps) {
  const activeGame = games.find((g) => g.id === activeGameId) ?? games[0]

  const mapGuides = activeGame.guides.filter((g) => g.kind === 'map')
  const otherGuides = activeGame.guides.filter((g) => g.kind !== 'map')

  // Starred entities in active game
  const starredEntities: GameEntity[] = (activeGame.entities ?? []).filter((e) =>
    starredIds.includes(e.id)
  )

  // Group non-map guides by section if sections exist
  const sectionGroups: { id: string; title: string; guides: Guide[] }[] =
    activeGame.sections && activeGame.sections.length > 0
      ? activeGame.sections
          .map((sec) => ({
            id: sec.id,
            title: sec.title,
            guides: otherGuides.filter((g) => g.section === sec.id),
          }))
          .filter((g) => g.guides.length > 0)
      : [{ id: '_all', title: `Гайды · ${activeGame.name}`, guides: otherGuides }]

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-rail)]">
      {/* Home Hub Link + Active Game Brand Header */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] p-2.5">
        <button
          type="button"
          onClick={onGoHome}
          className={cn(
            'flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors',
            viewMode === 'home'
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          )}
        >
          <House size={15} weight={viewMode === 'home' ? 'fill' : 'regular'} aria-hidden="true" />
          <span>Главная · Панели игр</span>
        </button>

        {games.length === 1 ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <div className="min-w-0">
              {activeGame.logo ? (
                <img
                  src={activeGame.logo}
                  alt={activeGame.name}
                  className="h-7 w-auto object-contain [html.light_&]:invert"
                />
              ) : (
                <div className="text-sm font-bold text-[var(--text-primary)]">{activeGame.name}</div>
              )}
              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span>{activeGame.genre}</span>
                <span>·</span>
                <span className="font-mono text-[var(--accent)]">{activeGame.version}</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                Игры ({games.length})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {games.map((game) => {
                const active = game.id === activeGame.id
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onSelectGame(game.id)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors',
                      active
                        ? 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {game.logo ? (
                      <img
                        src={game.logo}
                        alt={game.name}
                        className="h-4 w-auto max-w-[68px] object-contain [html.light_&]:invert"
                      />
                    ) : (
                      <>
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold"
                          style={{
                            backgroundColor: active ? game.accent : 'var(--bg-elevated)',
                            color: active ? '#0b0c0e' : game.accent,
                          }}
                        >
                          {game.shortCode}
                        </span>
                        <span className="truncate text-xs font-semibold">{game.name}</span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 space-y-4 overflow-y-auto p-2.5">
        {/* Map Shortcuts (Prominent at top like reference screenshot) */}
        {mapGuides.length > 0 && (
          <div className="space-y-1">
            {mapGuides.map((guide) => {
              const active = viewMode === 'guide' && !activeEntityId && guide.id === activeGuideId
              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => onSelectGuide(activeGame.id, guide.id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors',
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <MapTrifold size={16} className={active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'} aria-hidden="true" />
                  <span className="truncate text-xs font-semibold">{guide.shortTitle ?? guide.title}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Starred Favorite Items */}
        {starredEntities.length > 0 && (
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              <Star size={11} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
              <span>Избранное</span>
            </div>
            <div className="space-y-0.5">
              {starredEntities.slice(0, 8).map((ent) => {
                const active = activeEntityId === ent.id
                return (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => onSelectEntity(ent.id)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors',
                      active
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    <ItemThumb src={ent.image} packSrc={ent.packImage} alt={ent.name} size="xs" />
                    <span className="truncate text-xs font-medium">{ent.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Grouped Sections with Real Item Thumbnails */}
        {sectionGroups.map((sec) => (
          <div key={sec.id}>
            <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              {sec.title}
            </div>
            <nav className="space-y-0.5" aria-label={sec.title}>
              {sec.guides.map((guide) => {
                const active = viewMode === 'guide' && !activeEntityId && guide.id === activeGuideId
                const count = guideBadgeCount(guide)
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => onSelectGuide(activeGame.id, guide.id)}
                    className={cn(
                      'group flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors',
                      active
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {guide.iconImage ? (
                      <ItemThumb src={guide.iconImage} alt="" size="xs" />
                    ) : (
                      <span
                        className={cn(
                          'flex h-6 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)]',
                          active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        )}
                      >
                        <GuideKindGlyph kind={guide.kind} />
                      </span>
                    )}
                    <span className="truncate text-xs font-medium flex-1">
                      {guide.shortTitle ?? guide.title}
                    </span>
                    {count !== null && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-1.5 border-t border-[var(--border-subtle)] p-2">
        <button
          type="button"
          onClick={onOpenPackManager}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
        >
          <FileCode size={13} aria-hidden="true" />
          <span>Пакеты / JSON</span>
        </button>

        <button
          type="button"
          onClick={onOpenHotkeys}
          title="Горячие клавиши (?)"
          aria-label="Справка по горячим клавишам"
          className="flex cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <Keyboard size={14} aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}
