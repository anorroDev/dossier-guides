import { ArrowElbowDownLeft, MagnifyingGlass, X } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import type { GamePack } from '../../types/guide'
import { GameIcon } from '../icons/GameIcon'

export interface SearchHit {
  id: string
  gameId: string
  gameName: string
  gameShortCode: string
  gameAccent: string
  guideId: string
  guideTitle: string
  rowId?: string
  title: string
  subtitle?: string
  kindLabel: string
  icon: GamePack['icon']
}

interface CommandPaletteProps {
  open: boolean
  games: GamePack[]
  onSelect: (hit: SearchHit) => void
  onClose: () => void
}

export function CommandPalette({ open, games, onSelect, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Flatten all searchable entries across all games
  const index = useMemo<SearchHit[]>(() => {
    const list: SearchHit[] = []
    for (const game of games) {
      for (const guide of game.guides) {
        list.push({
          id: `g:${game.id}:${guide.id}`,
          gameId: game.id,
          gameName: game.name,
          gameShortCode: game.shortCode,
          gameAccent: game.accent,
          guideId: guide.id,
          guideTitle: guide.shortTitle ?? guide.title,
          title: guide.title,
          subtitle: guide.description,
          kindLabel: 'Гайд',
          icon: guide.icon,
        })

        if (guide.kind === 'table') {
          for (const row of guide.rows) {
            const cal = row.values.caliber ? ` · ${row.values.caliber}` : ''
            const dmg = row.values.damage ? ` · Урон ${row.values.damage}` : ''
            list.push({
              id: `r:${game.id}:${guide.id}:${row.id}`,
              gameId: game.id,
              gameName: game.name,
              gameShortCode: game.shortCode,
              gameAccent: game.accent,
              guideId: guide.id,
              guideTitle: guide.shortTitle ?? guide.title,
              rowId: row.id,
              title: row.name,
              subtitle: `${row.subtitle ?? ''}${cal}${dmg}`.trim(),
              kindLabel: 'Таблица',
              icon: guide.icon,
            })
          }
        } else if (guide.kind === 'cards') {
          for (const item of guide.items) {
            list.push({
              id: `c:${game.id}:${guide.id}:${item.id}`,
              gameId: game.id,
              gameName: game.name,
              gameShortCode: game.shortCode,
              gameAccent: game.accent,
              guideId: guide.id,
              guideTitle: guide.shortTitle ?? guide.title,
              title: item.title,
              subtitle: item.badges?.join(', '),
              kindLabel: 'Справка',
              icon: guide.icon,
            })
          }
        } else if (guide.kind === 'recipes') {
          for (const rec of guide.recipes) {
            list.push({
              id: `rec:${game.id}:${guide.id}:${rec.id}`,
              gameId: game.id,
              gameName: game.name,
              gameShortCode: game.shortCode,
              gameAccent: game.accent,
              guideId: guide.id,
              guideTitle: guide.shortTitle ?? guide.title,
              title: rec.result,
              subtitle: rec.ingredients.map((i) => i.name).join(' + '),
              kindLabel: 'Крафт',
              icon: guide.icon,
            })
          }
        }
      }
    }
    return list
  }, [games])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return index.slice(0, 14)
    return index
      .filter(
        (hit) =>
          hit.title.toLowerCase().includes(q) ||
          hit.subtitle?.toLowerCase().includes(q) ||
          hit.gameName.toLowerCase().includes(q) ||
          hit.guideTitle.toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [index, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault()
      onSelect(results[activeIndex])
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--scrim)] px-4 pt-[12vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Быстрый поиск по всем играм и гайдам"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <MagnifyingGlass size={16} className="shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Искать оружие, болезнь, рецепт, стену, игру..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить"
              className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={14} />
            </button>
          )}
          <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Ничего не найдено по запросу «{query}»
            </div>
          ) : (
            results.map((hit, idx) => {
              const active = idx === activeIndex
              return (
                <button
                  key={hit.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelect(hit)
                    onClose()
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                    active ? 'bg-[var(--bg-active)]' : 'hover:bg-[var(--bg-hover)]'
                  )}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    style={{ borderColor: active ? hit.gameAccent : undefined, color: active ? hit.gameAccent : undefined }}
                  >
                    <GameIcon id={hit.icon} size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {hit.title}
                      </span>
                      <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        {hit.gameName} · {hit.kindLabel}
                      </span>
                    </div>
                    {hit.subtitle && (
                      <div className="truncate text-[11px] text-[var(--text-muted)]">{hit.subtitle}</div>
                    )}
                  </div>
                  {active && (
                    <ArrowElbowDownLeft size={14} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                </button>
              )
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] px-4 py-2 text-[10px] text-[var(--text-muted)]">
          <span>↑↓ навигация · Enter открыть</span>
          <span className="font-mono">{index.length} записей в базе</span>
        </div>
      </div>
    </div>
  )
}
