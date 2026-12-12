import { Crown, Scales, X } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { cn } from '../../lib/cn'
import type { TableGuide, TableRowItem } from '../../types/guide'
import { ItemSilhouette } from './ItemSilhouette'

interface CompareModalProps {
  guide: TableGuide
  rows: TableRowItem[]
  onRemove: (id: string) => void
  onClose: () => void
}

function getNum(row: TableRowItem, key: string): number {
  if (row.sortValues && typeof row.sortValues[key] === 'number') return row.sortValues[key]
  const raw = row.values[key]
  if (typeof raw === 'number') return raw
  if (typeof raw === 'string') {
    const m = raw.match(/-?\d+(\.\d+)?/)
    if (m) return parseFloat(m[0])
  }
  return 0
}

export function CompareModal({ guide, rows, onRemove, onClose }: CompareModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const comparableCols = guide.columns.filter((c) => c.comparable !== false)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Сравнение характеристик"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Scales size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Сравнение позиций ({rows.length})
            </h2>
            <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
              — лучшие показатели в строке подсвечены зелёным
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть сравнение"
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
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
                  <th key={row.id} className="min-w-[160px] px-3 py-3 align-top">
                    <div className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                      <div className="min-w-0">
                        <ItemSilhouette kind={row.silhouette} className="mb-1.5" />
                        <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {row.name}
                        </div>
                        {row.subtitle && (
                          <div className="truncate text-[11px] text-[var(--text-muted)]">{row.subtitle}</div>
                        )}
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
                  col.format !== 'text' && col.format !== 'tags' && col.format !== 'tier'
                const nums = isNumeric ? rows.map((r) => getNum(r, col.key)) : []
                const maxVal = nums.length ? Math.max(...nums) : 0
                const minVal = nums.length ? Math.min(...nums) : 0
                const hasSpread = isNumeric && maxVal !== minVal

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
                      const n = nums[idx] ?? 0
                      const isWinner =
                        hasSpread &&
                        col.better &&
                        col.better !== 'neutral' &&
                        ((col.better === 'higher' && n === maxVal) ||
                          (col.better === 'lower' && n === minVal))

                      const barPct =
                        isNumeric && maxVal > 0 ? Math.max(8, Math.round((n / maxVal) * 100)) : 0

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
                                {Array.isArray(raw)
                                  ? raw.join(' / ')
                                  : col.format === 'damage' && guide.id === 'dayz-weapons'
                                    ? `-${raw}`
                                    : typeof raw === 'number'
                                      ? raw.toLocaleString('ru-RU')
                                      : (raw ?? '—')}{' '}
                                {col.unit && !Array.isArray(raw) ? col.unit : ''}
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

                            {isNumeric && hasSpread && (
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
      </div>
    </div>
  )
}
