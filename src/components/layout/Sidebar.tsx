import {
  FileCode,
  PushPin,
  Table,
  ListChecks,
  SquaresFour,
  Wrench,
} from '@phosphor-icons/react'
import { cn } from '../../lib/cn'
import type { GamePack, Guide } from '../../types/guide'
import { GameIcon } from '../icons/GameIcon'

interface SidebarProps {
  games: GamePack[]
  activeGameId: string
  activeGuideId: string
  pinnedGuideKeys: string[]
  onSelectGame: (gameId: string) => void
  onSelectGuide: (gameId: string, guideId: string) => void
  onTogglePinGuide: (key: string) => void
  onOpenPackManager: () => void
}

function guideBadgeCount(guide: Guide): number {
  switch (guide.kind) {
    case 'table':
      return guide.rows.length
    case 'cards':
      return guide.items.length
    case 'recipes':
      return guide.recipes.length
    case 'checklist':
      return guide.groups.reduce((acc, g) => acc + g.items.length, 0)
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
  }
}

export function Sidebar({
  games,
  activeGameId,
  activeGuideId,
  pinnedGuideKeys,
  onSelectGame,
  onSelectGuide,
  onTogglePinGuide,
  onOpenPackManager,
}: SidebarProps) {
  const activeGame = games.find((g) => g.id === activeGameId) ?? games[0]

  const pinnedEntries = pinnedGuideKeys
    .map((key) => {
      const [gId, guideId] = key.split('::')
      const game = games.find((g) => g.id === gId)
      const guide = game?.guides.find((gu) => gu.id === guideId)
      return game && guide ? { key, game, guide } : null
    })
    .filter(Boolean) as { key: string; game: GamePack; guide: Guide }[]

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-rail)]">
      {/* Games Selector */}
      <div className="border-b border-[var(--border-subtle)] p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Игры ({games.length})
          </span>
        </div>

        <div className="space-y-1">
          {games.map((game) => {
            const active = game.id === activeGame.id
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game.id)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors',
                  active
                    ? 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold"
                  style={{
                    backgroundColor: active ? game.accent : 'var(--bg-elevated)',
                    color: active ? '#0b0c0e' : game.accent,
                  }}
                >
                  {game.shortCode}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-semibold">{game.name}</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {game.guides.length}
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-[var(--text-muted)]">{game.genre}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Game Guides Navigation */}
      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              Гайды · {activeGame.name}
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">{activeGame.version}</span>
          </div>

          <nav className="space-y-1" aria-label={`Разделы ${activeGame.name}`}>
            {activeGame.guides.map((guide) => {
              const active = guide.id === activeGuideId
              const pinKey = `${activeGame.id}::${guide.id}`
              const pinned = pinnedGuideKeys.includes(pinKey)

              return (
                <div
                  key={guide.id}
                  className={cn(
                    'group flex items-center rounded-lg border transition-colors',
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                      : 'border-transparent hover:bg-[var(--bg-hover)]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectGuide(activeGame.id, guide.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left"
                  >
                    <span className={cn(active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]')}>
                      <GuideKindGlyph kind={guide.kind} />
                    </span>
                    <span
                      className={cn(
                        'truncate text-xs font-medium',
                        active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                      )}
                    >
                      {guide.shortTitle ?? guide.title}
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {guideBadgeCount(guide)}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={pinned ? 'Открепить гайд' : 'Закрепить гайд'}
                    aria-pressed={pinned}
                    onClick={() => onTogglePinGuide(pinKey)}
                    className={cn(
                      'mr-1.5 cursor-pointer rounded p-1 transition-opacity',
                      pinned
                        ? 'text-[var(--accent)] opacity-100'
                        : 'text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--text-primary)]'
                    )}
                  >
                    <PushPin size={12} weight={pinned ? 'fill' : 'regular'} aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </nav>
        </div>

        {/* Pinned Shortcuts */}
        {pinnedEntries.length > 0 && (
          <div>
            <div className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              Закреплено
            </div>
            <div className="space-y-1">
              {pinnedEntries.map(({ key, game, guide }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectGuide(game.id, guide.id)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <GameIcon id={guide.icon} size={13} className="shrink-0 text-[var(--accent)]" />
                  <span className="truncate flex-1">{guide.shortTitle ?? guide.title}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">{game.shortCode}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer: Add / Manage Packs */}
      <div className="border-t border-[var(--border-subtle)] p-2.5">
        <button
          type="button"
          onClick={onOpenPackManager}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
        >
          <FileCode size={14} aria-hidden="true" />
          <span>Пакеты игр / JSON</span>
        </button>
      </div>
    </aside>
  )
}
