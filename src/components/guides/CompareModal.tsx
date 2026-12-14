import { Crown, Scales, X } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { modalBackdrop, modalPanel } from '../../lib/motion'
import type { TableGuide, TableRowItem } from '../../types/guide'
import { ItemThumb } from './ItemThumb'

interface CompareModalProps {
  guide: TableGuide
  rows: TableRowItem[]
  onRemove: (id: string) => void
  onClose: () => void
}

function getNum(row: TableRowItem, key: string): number | null {
  if (row.sortValues && typeof row.sortValues[key] === 'number') return row.sortValues[key]
  const raw = row.values[key]
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'number') return raw
  if (typeof raw === 'string') {
    const m = raw.match(/-?\d+(\.\d+)?/)
    if (m) return parseFloat(m[0])
  }
  return null
}

function serializeCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '—'
  if (Array.isArray(raw)) return raw.join('/')
  return String(raw)
}

export function CompareModal({ guide, rows, onRemove, onClose }: CompareModalProps) {
  const [onlyDiff, setOnlyDiff] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const comparableCols = guide.columns.filter((c) => {
    if (c.comparable === false) return false
    if (!onlyDiff) return true
    const uniqueVals = new Set(rows.map((r) => serializeCell(r.values[c.key])))
    return uniqueVals.size > 1
  })

  return (
    <motion.div
      variants={modalBackdrop}
      initial="hidden"
      animate="visible"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Сравнение характеристик"
      onClick={onClose}
    >
      <motion.div
        variants={modalPanel}
        initial="hidden"
        animate="visible"
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Scales size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Сравнение позиций ({rows.length})
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={onlyDiff}
              onClick={() => setOnlyDiff((v) => !v)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                onlyDiff
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <span>Только различия</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть сравнение"
              className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-default)]">
                <th className="w-44 py-3 pr-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Параметр
                </th>
                {rows.map((row) => (
                  <th key={row.id} className="min-w-[165px] px-3 py-3 align-top">
                    <div className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                      <div className="min-w-0">
                        <ItemThumb
                          src={row.image}
                          packSrc={row.packImage}
                          alt={row.name}
                          silhouette={row.silhouette}
                          size="md"
                          className="mb-2"
                        />
                        <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {row.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(row.id)}
                        aria-label={`Убрать ${row.name}`}
                        className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)]">
              {comparableCols.map((col) => {
                const isNumeric =
                  col.format !== 'text' &&
                  col.format !== 'tags' &&
                  col.format !== 'tier' &&
                  col.format !== 'boolean'
                const nums = isNumeric ? rows.map((r) => getNum(r, col.key)) : []
                const validNums = nums.filter((n): n is number => n !== null)
                const maxVal = validNums.length ? Math.max(...validNums) : 0
                const minVal = validNums.length ? Math.min(...validNums) : 0
                const hasSpread = isNumeric && validNums.length >= 2 && maxVal !== minVal

                return (
                  <tr key={col.key} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="py-2.5 pr-4">
                      <div className="text-xs font-medium text-[var(--text-secondary)]">{col.label}</div>
                      {col.better && col.better !== 'neutral' && (
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {col.better === 'higher' ? 'Больше — лучше' : 'Меньше — лучше'}
                        </div>
                      )}
                    </td>

                    {rows.map((row, idx) => {
                      const raw = row.values[col.key]
                      const n = nums[idx]
                      const isWinner =
                        hasSpread &&
                        n !== null &&
                        col.better &&
                        col.better !== 'neutral' &&
                        ((col.better === 'higher' && n === maxVal) ||
                          (col.better === 'lower' && n === minVal))

                      const barPct =
                        isNumeric && n !== null && maxVal > 0 ? Math.max(8, Math.round((n / maxVal) * 100)) : 0

                      const displayText =
                        raw === null || raw === undefined
                          ? '—'
                          : typeof raw === 'boolean'
                            ? raw
                              ? 'Да'
                              : 'Нет'
                            : Array.isArray(raw)
                              ? raw.join(' / ')
                              : col.format === 'damage' && guide.negativeDamagePrefix && typeof raw === 'number'
                                ? `-${raw}`
                                : typeof raw === 'number'
                                  ? raw.toLocaleString('ru-RU')
                                  : String(raw)

                      return (
                        <td key={row.id} className="px-3 py-2.5">
                          <div
                            className={cn(
                              'rounded-md border px-2.5 py-1.5',
                              isWinner
                                ? 'border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)]'
                                : 'border-transparent bg-[var(--bg-canvas)]/60'
                            )}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                className={cn(
                                  'font-mono text-xs tabular-nums',
                                  isWinner
                                    ? 'font-semibold text-[var(--badge-stealth-fg)]'
                                    : 'text-[var(--text-primary)]'
                                )}
                              >
                                {displayText}
                                {col.unit && raw !== null && raw !== undefined && !Array.isArray(raw) ? ` ${col.unit}` : ''}
                              </span>
                              {isWinner && (
                                <Crown
                                  size={12}
                                  weight="fill"
                                  className="shrink-0 text-[var(--badge-stealth-fg)]"
                                  aria-label="Лучший показатель"
                                />
                              )}
                            </div>

                            {isNumeric && hasSpread && n !== null && (
                              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                                <div
                                  className={cn(
                                    'h-full rounded-full',
                                    isWinner ? 'bg-[var(--badge-stealth-fg)]' : 'bg-[var(--text-muted)]/50'
                                  )}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  )
}
