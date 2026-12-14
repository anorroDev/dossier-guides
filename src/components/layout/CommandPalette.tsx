import { ArrowElbowDownLeft, MagnifyingGlass, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { modalBackdrop, modalPanel } from '../../lib/motion'
import { getQueryVariants, smartMatch } from '../../lib/search'
import type { GamePack } from '../../types/guide'
import { ItemThumb } from '../guides/ItemThumb'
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
  entityId?: string
  title: string
  aliases?: string[]
  subtitle?: string
  image?: string
  packImage?: string
  kindLabel: string
  icon: GamePack['icon']
}

interface CommandPaletteProps {
  open: boolean
  games: GamePack[]
  onSelect: (hit: SearchHit) => void
  onClose: () => void
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  weapon: 'Оружие',
  ammo: 'Патрон',
  magazine: 'Магазин',
  attachment: 'Обвес',
  melee: 'Ближний бой',
  explosive: 'Взрывчатка',
  item: 'Предмет',
}

export function CommandPalette({ open, games, onSelect, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const index = useMemo<SearchHit[]>(() => {
    const list: SearchHit[] = []
    for (const game of games) {
      // 1. Guides & Maps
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
          image: guide.iconImage,
          kindLabel: guide.kind === 'map' ? 'Карта' : 'Раздел',
          icon: guide.icon,
        })
      }

      // 2. Full Entity Catalog (249 DayZ items with aliases & renders)
      const indexedEntityIds = new Set<string>()
      if (game.entities) {
        for (const ent of game.entities) {
          indexedEntityIds.add(ent.id)
          list.push({
            id: `e:${game.id}:${ent.id}`,
            gameId: game.id,
            gameName: game.name,
            gameShortCode: game.shortCode,
            gameAccent: game.accent,
            guideId: ent.primaryGuideId ?? game.guides[0].id,
            guideTitle: ENTITY_TYPE_LABELS[ent.type] ?? ent.type,
            entityId: ent.id,
            title: ent.name,
            aliases: ent.aliases,
            subtitle: ent.aliases?.length ? `${ent.aliases.slice(0, 3).join(', ')} · ${ent.summary ?? ''}` : ent.summary,
            image: ent.image,
            packImage: ent.packImage,
            kindLabel: ENTITY_TYPE_LABELS[ent.type] ?? 'Предмет',
            icon: game.icon,
          })
        }
      }

      // 3. Non-entity guide rows (Rust tables, DayZ medical cards, recipes)
      for (const guide of game.guides) {
        if (guide.kind === 'table') {
          for (const row of guide.rows) {
            if (row.entityId && indexedEntityIds.has(row.entityId)) continue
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
              aliases: row.aliases,
              subtitle: row.subtitle,
              image: row.image,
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
              kindLabel: 'Медицина',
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

  const queryVariants = useMemo(() => getQueryVariants(query), [query])

  const results = useMemo(() => {
    if (queryVariants.length === 0) return index.slice(0, 14)
    return index
      .filter((hit) =>
        smartMatch(queryVariants, hit.title, hit.aliases, hit.subtitle, hit.gameName, hit.guideTitle)
      )
      .slice(0, 24)
  }, [index, queryVariants])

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
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--scrim)] px-4 pt-[11vh] backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Быстрый поиск по всем играм и предметам"
          onClick={onClose}
        >
          <motion.div
            variants={modalPanel}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <MagnifyingGlass size={16} className="shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SVAL, калаш, лф-ь, ATOG, плитник, карп, O-, карта..."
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
                  {hit.image ? (
                    <ItemThumb src={hit.image} packSrc={hit.packImage} alt={hit.title} size="xs" />
                  ) : (
                    <span
                      className="flex h-6 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      style={{ borderColor: active ? hit.gameAccent : undefined, color: active ? hit.gameAccent : undefined }}
                    >
                      <GameIcon id={hit.icon} size={14} />
                    </span>
                  )}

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

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] px-4 py-2 text-[10px] text-[var(--text-muted)]">
          <span>↑↓ навигация · Enter открыть · исправляет раскладку RU↔EN</span>
          <span className="font-mono">{index.length} записей</span>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
