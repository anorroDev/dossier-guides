import {
  CheckCircle,
  Lightbulb,
  MapPin,
  NotePencil,
  Scales,
  Star,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { cn } from '../../lib/cn'
import { TACTICAL_EASE } from '../../lib/motion'
import type { TableGuide, TableRowItem } from '../../types/guide'
import { ItemSilhouette } from './ItemSilhouette'

interface RowDetailDrawerProps {
  guide: TableGuide
  row: TableRowItem
  isStarred: boolean
  isCompared: boolean
  note: string
  onSaveNote: (text: string) => void
  onToggleStar: () => void
  onToggleCompare: () => void
  onClose: () => void
}

export function RowDetailDrawer({
  guide,
  row,
  isStarred,
  isCompared,
  note,
  onSaveNote,
  onToggleStar,
  onToggleCompare,
  onClose,
}: RowDetailDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-40 flex justify-end bg-[var(--scrim)]/60"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.24, ease: TACTICAL_EASE }}
        role="dialog"
        aria-label={`Карточка ${row.name}`}
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2">
              <ItemSilhouette kind={row.silhouette} />
              <span className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                {guide.categories.find((c) => c.id === row.category)?.label ?? row.category}
              </span>
            </div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{row.name}</h2>
            {row.subtitle && <p className="text-xs text-[var(--text-muted)]">{row.subtitle}</p>}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleStar}
              aria-label="В избранное"
              aria-pressed={isStarred}
              className={cn(
                'cursor-pointer rounded-md border p-1.5 transition-colors',
                isStarred
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Star size={15} weight={isStarred ? 'fill' : 'regular'} />
            </button>
            <button
              type="button"
              onClick={onToggleCompare}
              aria-label="Добавить к сравнению"
              aria-pressed={isCompared}
              className={cn(
                'cursor-pointer rounded-md border p-1.5 transition-colors',
                isCompared
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Scales size={15} weight={isCompared ? 'fill' : 'regular'} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть панель"
              className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {row.details?.summary && (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{row.details.summary}</p>
          )}

          {/* Key Specs Grid */}
          <div>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Характеристики
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {guide.columns.map((col) => {
                const raw = row.values[col.key]
                if (raw === undefined || raw === null) return null
                return (
                  <div
                    key={col.key}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div className="text-[10px] text-[var(--text-muted)]">{col.label}</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                      {Array.isArray(raw)
                        ? raw.join(', ')
                        : typeof raw === 'boolean'
                          ? raw
                            ? 'Да'
                            : 'Нет'
                          : col.format === 'damage' && guide.negativeDamagePrefix && typeof raw === 'number'
                            ? `-${raw}`
                            : typeof raw === 'number'
                              ? raw.toLocaleString('ru-RU')
                              : String(raw)}{' '}
                      {col.unit && !Array.isArray(raw) && typeof raw !== 'boolean' ? col.unit : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Spawn / Where to Find */}
          {row.details?.spawn && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                <MapPin size={14} className="text-[var(--accent)]" aria-hidden="true" />
                <span>Где найти</span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{row.details.spawn}</p>
            </div>
          )}

          {/* Pros & Cons */}
          {(row.details?.pros?.length || row.details?.cons?.length) && (
            <div className="space-y-3">
              {row.details?.pros && row.details.pros.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--badge-stealth-fg)]">
                    Плюсы
                  </h3>
                  <ul className="space-y-1">
                    {row.details.pros.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                        <CheckCircle
                          size={14}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-[var(--badge-stealth-fg)]"
                          aria-hidden="true"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {row.details?.cons && row.details.cons.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--badge-danger-fg)]">
                    Минусы
                  </h3>
                  <ul className="space-y-1">
                    {row.details.cons.map((c) => (
                      <li key={c} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                        <WarningCircle
                          size={14}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-[var(--badge-danger-fg)]"
                          aria-hidden="true"
                        />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tactical Tip */}
          {row.details?.tip && (
            <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
                <Lightbulb size={14} weight="fill" aria-hidden="true" />
                <span>Тактический совет</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">{row.details.tip}</p>
            </div>
          )}

          {/* Personal Note (Saved to localStorage) */}
          <div>
            <label
              htmlFor="item-personal-note"
              className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              <NotePencil size={13} aria-hidden="true" />
              <span>Личная заметка (автосохранение)</span>
            </label>
            <textarea
              id="item-personal-note"
              rows={3}
              value={note}
              onChange={(e) => onSaveNote(e.target.value)}
              placeholder="Например: любимый обвес, точка спавна на сервере, пристрелка..."
              className="w-full resize-y rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>
      </motion.aside>
    </motion.div>
  )
}
