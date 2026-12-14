import {
  ArrowSquareOut,
  Check,
  Columns,
  Copy,
  Funnel,
  MagnifyingGlass,
  Scales,
  SlidersHorizontal,
  SortAscending,
  SortDescending,
  Star,
  X,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { SPRING_SNAPPY, TACTICAL_EASE } from '../../lib/motion'
import { getQueryVariants, smartMatch } from '../../lib/search'
import type { TableColumn, TableGuide, TableRowItem } from '../../types/guide'
import { CompareModal } from './CompareModal'
import { ItemThumb } from './ItemThumb'
import { RowDetailDrawer } from './RowDetailDrawer'

interface TacticalTableViewProps {
  guide: TableGuide
  compactMode: boolean
  starredIds: string[]
  onToggleStar: (rowId: string) => void
  notes: Record<string, string>
  onSaveNote: (rowId: string, text: string) => void
  compareIds: string[]
  onToggleCompare: (rowId: string) => void
  onClearCompare: () => void
  onOpenEntity?: (entityId: string) => void
  controlledCategory?: string
  onCategoryChange?: (cat: string) => void
  initialFocusRowId?: string | null
  onFocusRowChange?: (rowId: string | null) => void
}

function getNumericSortValue(row: TableRowItem, colKey: string): number | null {
  if (row.sortValues && typeof row.sortValues[colKey] === 'number') {
    return row.sortValues[colKey]
  }
  const raw = row.values[colKey]
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'number') return raw
  if (typeof raw === 'boolean') return raw ? 1 : 0
  if (typeof raw === 'string') {
    const match = raw.match(/-?\d+(\.\d+)?/)
    if (match) return parseFloat(match[0])
  }
  return null
}

function formatNumberRu(n: number): string {
  return n.toLocaleString('ru-RU')
}

export function TacticalTableView({
  guide,
  compactMode,
  starredIds,
  onToggleStar,
  notes,
  onSaveNote,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onOpenEntity,
  controlledCategory,
  onCategoryChange,
  initialFocusRowId,
  onFocusRowChange,
}: TacticalTableViewProps) {
  const [localCategory, setLocalCategory] = useState<string>(controlledCategory ?? 'all')
  const activeCategory =
    controlledCategory && guide.categories.some((c) => c.id === controlledCategory)
      ? controlledCategory
      : localCategory
  const setActiveCategory = (cat: string) => {
    setLocalCategory(cat)
    onCategoryChange?.(cat)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const deferredSearch = useDeferredValue(searchQuery.trim())
  const [activeFilters, setActiveFilters] = useState<string[]>([])
  const [onlyStarred, setOnlyStarred] = useState(false)
  const [showBars, setShowBars] = useState(true)
  const [copiedTable, setCopiedTable] = useState(false)
  const [sortState, setSortState] = useState<{ key: string; direction: 'asc' | 'desc' }>(
    guide.defaultSort ?? { key: guide.columns[0]?.key ?? 'name', direction: 'desc' }
  )
  const [hiddenCols, setHiddenCols] = useState<string[]>(() =>
    guide.columns.filter((c) => c.defaultVisible === false).map((c) => c.key)
  )
  const [colMenuOpen, setColMenuOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [selectedRowId, setSelectedRowId] = useState<string | null>(initialFocusRowId ?? null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // "/" hotkey focuses the table filter search input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (!isInput && e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const effectiveSelectedId = initialFocusRowId ?? selectedRowId
  const selectedRow = useMemo(
    () => guide.rows.find((r) => r.id === effectiveSelectedId && !r.entityId) ?? null,
    [guide.rows, effectiveSelectedId]
  )

  const visibleColumns = useMemo(
    () => guide.columns.filter((c) => !hiddenCols.includes(c.key)),
    [guide.columns, hiddenCols]
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: guide.rows.length }
    for (const row of guide.rows) {
      counts[row.category] = (counts[row.category] ?? 0) + 1
    }
    return counts
  }, [guide.rows])

  const queryVariants = useMemo(() => getQueryVariants(deferredSearch), [deferredSearch])

  const filteredRows = useMemo(() => {
    let rows = guide.rows

    if (activeCategory !== 'all') {
      rows = rows.filter((r) => r.category === activeCategory)
    }

    if (onlyStarred) {
      rows = rows.filter((r) => starredIds.includes(r.id))
    }

    if (activeFilters.length > 0 && guide.quickFilters) {
      for (const fid of activeFilters) {
        const preset = guide.quickFilters.find((f) => f.id === fid)
        if (!preset) continue
        rows = rows.filter((row) => {
          const val = row.values[preset.field]
          if (preset.operator === 'truthy') return Boolean(val)
          if (preset.operator === 'includes') {
            if (Array.isArray(val)) return val.includes(String(preset.value))
            return String(val ?? '').toLowerCase().includes(String(preset.value).toLowerCase())
          }
          const num = getNumericSortValue(row, preset.field)
          if (num === null) return false
          if (preset.operator === 'gte') return num >= Number(preset.value)
          if (preset.operator === 'lte') return num <= Number(preset.value)
          if (preset.operator === 'eq') return String(val) === String(preset.value)
          return true
        })
      }
    }

    if (queryVariants.length > 0) {
      rows = rows.filter((row) => {
        const valStrings: string[] = []
        for (const v of Object.values(row.values)) {
          if (Array.isArray(v)) valStrings.push(...v)
          else if (typeof v === 'string') valStrings.push(v)
        }
        return smartMatch(queryVariants, row.name, row.aliases, row.subtitle, valStrings)
      })
    }

    const sorted = [...rows].sort((a, b) => {
      if (sortState.key === 'name') {
        const cmp = a.name.localeCompare(b.name, 'ru')
        return sortState.direction === 'asc' ? cmp : -cmp
      }
      const col = guide.columns.find((c) => c.key === sortState.key)
      if (col && (col.format === 'text' || col.format === 'tier')) {
        const sa = String(a.values[sortState.key] ?? '')
        const sb = String(b.values[sortState.key] ?? '')
        const cmp = sa.localeCompare(sb, 'ru')
        return sortState.direction === 'asc' ? cmp : -cmp
      }
      const na = getNumericSortValue(a, sortState.key)
      const nb = getNumericSortValue(b, sortState.key)
      // Always sink nulls to bottom regardless of asc/desc
      if (na === null && nb === null) return 0
      if (na === null) return 1
      if (nb === null) return -1
      return sortState.direction === 'asc' ? na - nb : nb - na
    })

    return sorted
  }, [guide.rows, guide.columns, guide.quickFilters, activeCategory, onlyStarred, starredIds, activeFilters, queryVariants, sortState])

  // Min/max bounds for visual stat bars (ignoring nulls)
  const colBounds = useMemo(() => {
    const bounds: Record<string, { min: number; max: number }> = {}
    for (const col of guide.columns) {
      if (
        col.better === 'neutral' ||
        col.format === 'text' ||
        col.format === 'tags' ||
        col.format === 'tier' ||
        col.format === 'boolean'
      ) {
        continue
      }
      let min = Infinity
      let max = -Infinity
      for (const row of filteredRows) {
        const n = getNumericSortValue(row, col.key)
        if (n === null) continue
        if (n < min) min = n
        if (n > max) max = n
      }
      if (min !== Infinity) bounds[col.key] = { min, max }
    }
    return bounds
  }, [guide.columns, filteredRows])

  // Compare rows belonging to this table
  const tableCompareRows = useMemo(
    () => compareIds.map((id) => guide.rows.find((r) => r.id === id)).filter(Boolean) as TableRowItem[],
    [compareIds, guide.rows]
  )

  const handleSort = (key: string) => {
    setSortState((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' }
        : { key, direction: key === 'name' ? 'asc' : 'desc' }
    )
  }

  const toggleFilter = (id: string) => {
    setActiveFilters((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleColumnVisibility = (key: string) => {
    setHiddenCols((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const handleCopyTsv = () => {
    const header = ['Название', ...visibleColumns.map((c) => c.label)].join('\t')
    const body = filteredRows.map((row) =>
      [
        row.name,
        ...visibleColumns.map((col) => {
          const v = row.values[col.key]
          if (v === null || v === undefined) return '—'
          if (Array.isArray(v)) return v.join(', ')
          if (typeof v === 'boolean') return v ? 'Да' : 'Нет'
          return String(v)
        }),
      ].join('\t')
    )
    navigator.clipboard?.writeText([header, ...body].join('\n'))
    setCopiedTable(true)
    setTimeout(() => setCopiedTable(false), 1800)
  }

  const renderCell = (row: TableRowItem, col: TableColumn) => {
    const raw = row.values[col.key]
    if (raw === null || raw === undefined || raw === '') {
      return <span className="font-mono text-xs text-[var(--text-muted)]/60">—</span>
    }

    const numVal = getNumericSortValue(row, col.key)
    const bound = colBounds[col.key]

    let ratio = 0
    let isBest = false
    if (bound && numVal !== null && bound.max > bound.min) {
      ratio = (numVal - bound.min) / (bound.max - bound.min)
      isBest = col.better === 'higher' ? numVal === bound.max : numVal === bound.min
    } else if (bound && numVal !== null && filteredRows.length > 1) {
      ratio = 1
    }

    switch (col.format) {
      case 'damage':
        return (
          <div className="flex flex-col items-center gap-1">
            <span className="inline-flex min-w-[50px] items-center justify-center whitespace-nowrap rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums bg-[var(--badge-damage-bg)] text-[var(--badge-damage-fg)]">
              {guide.negativeDamagePrefix && typeof raw === 'number' ? `-${raw}` : String(raw)}
            </span>
            {showBars && bound && numVal !== null && (
              <div className="h-1 w-12 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--badge-damage-bg)] transition-all duration-200"
                  style={{ width: `${Math.max(10, Math.round((col.better === 'lower' ? 1 - ratio : ratio) * 100))}%` }}
                />
              </div>
            )}
          </div>
        )

      case 'durability':
        return (
          <div className="flex flex-col items-center gap-1">
            <span className="inline-flex min-w-[54px] items-center justify-center whitespace-nowrap rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums bg-[var(--badge-durability-bg)] text-[var(--badge-durability-fg)]">
              {typeof raw === 'number' ? formatNumberRu(raw) : String(raw)}
            </span>
            {showBars && bound && numVal !== null && (
              <div className="h-1 w-12 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--badge-durability-bg)] transition-all duration-200"
                  style={{ width: `${Math.max(10, Math.round(ratio * 100))}%` }}
                />
              </div>
            )}
          </div>
        )

      case 'capacity':
        return (
          <span className="inline-flex min-w-[52px] items-center justify-center whitespace-nowrap rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums bg-[var(--badge-capacity-bg)] text-[var(--badge-capacity-fg)]">
            {String(raw)} {col.unit ?? ''}
          </span>
        )

      case 'tags': {
        const list = Array.isArray(raw) ? raw : [String(raw)]
        if (list.length === 0) return <span className="font-mono text-xs text-[var(--text-muted)]/60">—</span>
        return (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {list.map((tag) => (
              <span
                key={tag}
                className="inline-flex whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium leading-tight bg-[var(--badge-firemode-bg)] text-[var(--badge-firemode-fg)]"
              >
                {tag}
              </span>
            ))}
          </div>
        )
      }

      case 'distance': {
        const n = numVal ?? 0
        const isSilent = n <= 100
        return (
          <span
            className={cn(
              'whitespace-nowrap font-mono text-xs tabular-nums',
              isSilent
                ? 'inline-flex items-center rounded border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-1.5 py-0.5 font-semibold text-[var(--badge-stealth-fg)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            {formatNumberRu(n)} {col.unit ?? 'м'}
          </span>
        )
      }

      case 'velocity':
      case 'rpm':
      case 'cost':
      case 'weight': {
        const n = numVal ?? 0
        const barWidth = Math.max(8, Math.round((col.better === 'lower' ? 1 - ratio : ratio) * 100))
        return (
          <div className="flex flex-col items-end gap-1">
            <span
              className={cn(
                'whitespace-nowrap font-mono text-xs tabular-nums',
                col.format === 'cost'
                  ? 'font-semibold text-[var(--accent)]'
                  : isBest && showBars
                    ? 'font-semibold text-[var(--badge-stealth-fg)]'
                    : 'text-[var(--text-primary)]'
              )}
            >
              {col.format === 'weight' ? Number(n.toFixed(3)) : formatNumberRu(n)}{' '}
              {col.unit && <span className="text-[11px] text-[var(--text-muted)]">{col.unit}</span>}
            </span>
            {showBars && bound && (
              <div className="h-1 w-14 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-200',
                    col.format === 'cost'
                      ? 'bg-[var(--accent)]'
                      : isBest
                        ? 'bg-[var(--badge-stealth-fg)]'
                        : 'bg-[var(--text-muted)]/60'
                  )}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            )}
          </div>
        )
      }

      case 'boolean':
        return raw ? (
          <span className="inline-flex rounded border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--badge-stealth-fg)]">
            Да
          </span>
        ) : (
          <span className="font-mono text-xs text-[var(--text-muted)]/60">—</span>
        )

      case 'tier':
        return (
          <span className="inline-flex whitespace-nowrap rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            {String(raw)}
          </span>
        )

      case 'number': {
        return (
          <div className="flex flex-col items-end gap-1">
            <span
              className={cn(
                'whitespace-nowrap font-mono text-xs tabular-nums',
                isBest && showBars ? 'font-semibold text-[var(--badge-stealth-fg)]' : 'text-[var(--text-primary)]'
              )}
            >
              {typeof raw === 'number' ? formatNumberRu(raw) : String(raw)}
              {col.unit ? <span className="ml-0.5 text-[11px] text-[var(--text-muted)]">{col.unit}</span> : null}
            </span>
            {showBars && bound && numVal !== null && (
              <div className="h-1 w-10 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-200',
                    col.better === 'lower'
                      ? ratio > 0.7
                        ? 'bg-[var(--badge-danger-fg)]/80'
                        : ratio < 0.25
                          ? 'bg-[var(--badge-stealth-fg)]'
                          : 'bg-[var(--text-muted)]/55'
                      : 'bg-[var(--accent)]/80'
                  )}
                  style={{ width: `${Math.max(8, Math.round(ratio * 100))}%` }}
                />
              </div>
            )}
          </div>
        )
      }

      default:
        return (
          <span className="whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
            {String(raw)}
          </span>
        )
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header Strip */}
      <div className={cn('border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]', compactMode ? 'px-3 py-2.5' : 'px-5 py-4')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className={cn('font-semibold tracking-tight text-[var(--text-primary)]', compactMode ? 'text-base' : 'text-lg')}>
                {guide.title}
              </h1>
              {guide.patch && (
                <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
                  {guide.patch}
                </span>
              )}
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {filteredRows.length} / {guide.rows.length}
              </span>
            </div>
            {!compactMode && (
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
                {guide.description}
              </p>
            )}
          </div>

          {guide.sourceUrl && !compactMode && (
            <a
              href={guide.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <span>{guide.sourceLabel ?? 'Источник'}</span>
              <ArrowSquareOut size={13} aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Category Tabs with Motion shared-element active indicator */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Категории таблицы">
          {guide.categories.map((cat) => {
            const active = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  'relative inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-[var(--accent-border)] text-[var(--accent)]'
                    : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`cat-tab-${guide.id}`}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-md bg-[var(--accent-soft)]"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
                <span className={cn('relative z-10 font-mono text-[10px] tabular-nums', active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]')}>
                  {categoryCounts[cat.id] ?? 0}
                </span>
              </button>
            )
          })}
        </div>

        {/* Filter & Utility Toolbar */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {/* Smart Search Input */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <MagnifyingGlass
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Фильтр (понимает «калаш», «лф-ь»)..."
              aria-label="Фильтр строк таблицы"
              className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X size={13} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1 font-mono text-[9px] text-[var(--text-muted)]">
                /
              </kbd>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {guide.quickFilters?.map((preset) => {
              const active = activeFilters.includes(preset.id)
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFilter(preset.id)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Funnel size={11} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              )
            })}

            <button
              type="button"
              aria-pressed={onlyStarred}
              onClick={() => setOnlyStarred((v) => !v)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                onlyStarred
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
              )}
            >
              <Star size={11} weight={onlyStarred ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Избранное</span>
            </button>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {/* Copy TSV for Excel */}
            <button
              type="button"
              onClick={handleCopyTsv}
              title="Скопировать таблицу для вставки в Excel"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"
            >
              {copiedTable ? (
                <Check size={12} weight="bold" className="text-[var(--badge-stealth-fg)]" aria-hidden="true" />
              ) : (
                <Copy size={12} aria-hidden="true" />
              )}
              <span className="hidden md:inline">{copiedTable ? 'Скопировано' : 'Excel'}</span>
            </button>

            {/* Stat Bars Toggle */}
            <button
              type="button"
              aria-pressed={showBars}
              onClick={() => setShowBars((v) => !v)}
              title="Показать визуальные шкалы внутри ячеек"
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                showBars
                  ? 'border-[var(--border-strong)] bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <SlidersHorizontal size={12} aria-hidden="true" />
              <span className="hidden sm:inline">Шкалы</span>
            </button>

            {/* Columns Picker */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={colMenuOpen}
                onClick={() => setColMenuOpen((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"
              >
                <Columns size={12} aria-hidden="true" />
                <span className="hidden sm:inline">Столбцы</span>
              </button>

              {colMenuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setColMenuOpen(false)} />
                  <div className="absolute right-0 top-full z-30 mt-1.5 w-52 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-xl">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Видимые столбцы
                    </div>
                    {guide.columns.map((col) => {
                      const visible = !hiddenCols.includes(col.key)
                      return (
                        <button
                          key={col.key}
                          type="button"
                          onClick={() => toggleColumnVisibility(col.key)}
                          className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        >
                          <span>{col.label}</span>
                          <span
                            className={cn(
                              'flex h-4 w-4 items-center justify-center rounded border',
                              visible
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border-[var(--border-strong)] bg-transparent'
                            )}
                          >
                            {visible && <Check size={10} weight="bold" aria-hidden="true" />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Data Table Viewport */}
      <div className="relative flex-1 overflow-auto">
        {filteredRows.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 px-4 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">По выбранным фильтрам ничего не найдено</p>
            <p className="text-xs text-[var(--text-muted)]">Попробуйте сбросить фильтры или изменить поисковый запрос.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all')
                setSearchQuery('')
                setActiveFilters([])
                setOnlyStarred(false)
              }}
              className="mt-2 cursor-pointer rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:brightness-110"
            >
              Сбросить все фильтры
            </button>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[var(--bg-rail)] shadow-[0_1px_0_var(--border-default)]">
              <tr>
                <th className="w-14 px-2 py-2.5 text-center text-[11px] font-medium text-[var(--text-muted)]">
                  <span className="sr-only">Действия</span>
                  <Scales size={13} className="mx-auto opacity-60" aria-hidden="true" />
                </th>
                <th className="min-w-[190px] px-2.5 py-2.5 text-[11px] font-semibold text-[var(--text-muted)]">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[var(--text-primary)]"
                  >
                    <span>Предмет</span>
                    {sortState.key === 'name' &&
                      (sortState.direction === 'asc' ? (
                        <SortAscending size={13} className="text-[var(--accent)]" aria-hidden="true" />
                      ) : (
                        <SortDescending size={13} className="text-[var(--accent)]" aria-hidden="true" />
                      ))}
                  </button>
                </th>
                {visibleColumns.map((col) => {
                  const isSorted = sortState.key === col.key
                  return (
                    <th
                      key={col.key}
                      title={col.hint ?? col.label}
                      className={cn(
                        'px-2 py-2.5 text-[11px] font-semibold leading-tight text-[var(--text-muted)]',
                        col.align === 'center' && 'text-center',
                        col.align === 'right' && 'text-right'
                      )}
                    >
                      {col.sortable !== false ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[var(--text-primary)]',
                            isSorted && 'text-[var(--accent)]'
                          )}
                        >
                          <span className="whitespace-nowrap">{col.shortLabel ?? col.label}</span>
                          {isSorted &&
                            (sortState.direction === 'asc' ? (
                              <SortAscending size={13} aria-hidden="true" />
                            ) : (
                              <SortDescending size={13} aria-hidden="true" />
                            ))}
                        </button>
                      ) : (
                        <span className="whitespace-nowrap">{col.shortLabel ?? col.label}</span>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRows.map((row) => {
                const isCompared = compareIds.includes(row.id)
                const isStarred = starredIds.includes(row.id)
                const isSelected = effectiveSelectedId === row.id
                const hasNote = Boolean(notes[row.id]?.trim())

                return (
                  <tr
                    key={row.id}
                    onClick={() => {
                      if (row.entityId && onOpenEntity) {
                        onOpenEntity(row.entityId)
                      } else {
                        setSelectedRowId(row.id)
                        onFocusRowChange?.(row.id)
                      }
                    }}
                    className={cn(
                      'group cursor-pointer transition-colors',
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : isCompared
                          ? 'bg-[var(--bg-active)]/70 hover:bg-[var(--bg-active)]'
                          : 'bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface)]'
                    )}
                  >
                    {/* Compare + Star */}
                    <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Сравнить ${row.name}`}
                          aria-pressed={isCompared}
                          title={isCompared ? 'Убрать из сравнения' : 'Добавить к сравнению (до 4)'}
                          onClick={() => onToggleCompare(row.id)}
                          className={cn(
                            'flex h-4 w-4 cursor-pointer items-center justify-center rounded border transition-colors',
                            isCompared
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'border-[var(--border-strong)] bg-transparent hover:border-[var(--text-secondary)]'
                          )}
                        >
                          {isCompared && <Check size={10} weight="bold" aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          aria-label={isStarred ? `Убрать ${row.name} из избранного` : `Добавить ${row.name} в избранное`}
                          aria-pressed={isStarred}
                          onClick={() => onToggleStar(row.id)}
                          className={cn(
                            'cursor-pointer p-0.5 transition-colors',
                            isStarred
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)] opacity-40 hover:opacity-100 hover:text-[var(--text-primary)]'
                          )}
                        >
                          <Star size={13} weight={isStarred ? 'fill' : 'regular'} aria-hidden="true" />
                        </button>
                      </div>
                    </td>

                    {/* Thumbnail + Name */}
                    <td className={cn('px-2.5', compactMode ? 'py-1.5' : 'py-2')}>
                      <div className="flex items-center gap-2.5">
                        {(row.image || row.silhouette) && (
                          <ItemThumb
                            src={row.image}
                            packSrc={row.packImage}
                            alt={row.name}
                            silhouette={row.silhouette}
                            size={compactMode ? 'xs' : 'sm'}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                              {row.name}
                            </span>
                            {hasNote && (
                              <span title="Есть ваша заметка" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                            )}
                          </div>
                          {!compactMode && row.subtitle && (
                            <div className="max-w-[230px] truncate text-[11px] text-[var(--text-muted)]">
                              {row.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Columns */}
                    {visibleColumns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-2',
                          compactMode ? 'py-1.5' : 'py-2',
                          col.align === 'center' && 'text-center',
                          col.align === 'right' && 'text-right'
                        )}
                      >
                        {renderCell(row, col)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Floating Compare Tray with Motion Spring Slide-Up */}
      <AnimatePresence>
        {tableCompareRows.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: TACTICAL_EASE }}
            className="sticky bottom-3 z-20 mx-auto my-2 flex w-fit max-w-[95%] flex-wrap items-center gap-3 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <Scales size={16} className="text-[var(--accent)]" aria-hidden="true" />
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Сравнение: <span className="font-mono text-[var(--accent)]">{tableCompareRows.length}/4</span>
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              {tableCompareRows.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                >
                  {r.name}
                  <button
                    type="button"
                    aria-label={`Убрать ${r.name}`}
                    onClick={() => onToggleCompare(r.id)}
                    className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={tableCompareRows.length < 2}
                onClick={() => setCompareOpen(true)}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                  tableCompareRows.length >= 2
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:brightness-110'
                    : 'cursor-not-allowed bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                )}
              >
                Сравнить
              </button>
              <button
                type="button"
                onClick={onClearCompare}
                className="cursor-pointer rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                Сброс
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drawer for non-entity tables (e.g. Rust) */}
      {selectedRow && (
        <RowDetailDrawer
          guide={guide}
          row={selectedRow}
          isStarred={starredIds.includes(selectedRow.id)}
          isCompared={compareIds.includes(selectedRow.id)}
          note={notes[selectedRow.id] ?? ''}
          onSaveNote={(text) => onSaveNote(selectedRow.id, text)}
          onToggleStar={() => onToggleStar(selectedRow.id)}
          onToggleCompare={() => onToggleCompare(selectedRow.id)}
          onClose={() => {
            setSelectedRowId(null)
            onFocusRowChange?.(null)
          }}
        />
      )}

      {/* Compare Modal */}
      {compareOpen && tableCompareRows.length >= 2 && (
        <CompareModal
          guide={guide}
          rows={tableCompareRows}
          onRemove={(id) => {
            onToggleCompare(id)
            if (tableCompareRows.length <= 2) setCompareOpen(false)
          }}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  )
}
