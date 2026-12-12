import { Lightbulb, MagnifyingGlass, X } from '@phosphor-icons/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import type { CardsGuide } from '../../types/guide'

interface ReferenceGridViewProps {
  guide: CardsGuide
  compactMode: boolean
}

const SEVERITY_MAP = {
  low: { label: 'Низкий риск', cls: 'border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] text-[var(--badge-stealth-fg)]' },
  medium: { label: 'Средний риск', cls: 'border-[var(--badge-warn-border)] bg-[var(--badge-warn-bg)] text-[var(--badge-warn-fg)]' },
  high: { label: 'Опасно', cls: 'border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] text-[var(--badge-danger-fg)]' },
  critical: { label: 'Смертельно', cls: 'border-[var(--badge-damage-bg)] bg-[var(--badge-damage-bg)] text-[var(--badge-damage-fg)]' },
}

export function ReferenceGridView({ guide, compactMode }: ReferenceGridViewProps) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())

  const items = useMemo(() => {
    return guide.items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!deferredQuery) return true
      if (item.title.toLowerCase().includes(deferredQuery)) return true
      if (item.badges?.some((b) => b.toLowerCase().includes(deferredQuery))) return true
      if (item.fields.some((f) => f.value.toLowerCase().includes(deferredQuery) || f.label.toLowerCase().includes(deferredQuery))) {
        return true
      }
      return false
    })
  }, [guide.items, category, deferredQuery])

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className={cn('border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]', compactMode ? 'px-3 py-2.5' : 'px-5 py-4')}>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className={cn('font-semibold tracking-tight text-[var(--text-primary)]', compactMode ? 'text-base' : 'text-lg')}>
            {guide.title}
          </h1>
          {guide.patch && (
            <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
              {guide.patch}
            </span>
          )}
        </div>
        {!compactMode && (
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
            {guide.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {guide.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  category === cat.id
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative ml-auto min-w-[200px] flex-1 max-w-xs">
            <MagnifyingGlass
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Симптом, лекарство, болезнь..."
              className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистить"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className={cn('flex-1 overflow-y-auto', compactMode ? 'p-3' : 'p-5')}>
        <div className={cn('grid gap-3.5', compactMode ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2')}>
          {items.map((item) => {
            const sev = item.severity ? SEVERITY_MAP[item.severity] : null
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-default)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h2>
                    {item.badges && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.badges.map((b) => (
                          <span
                            key={b}
                            className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)]"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {sev && (
                    <span className={cn('rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', sev.cls)}>
                      {sev.label}
                    </span>
                  )}
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  {item.fields.map((f) => (
                    <div key={f.label} className="grid grid-cols-[110px_1fr] gap-2">
                      <dt className="font-medium text-[var(--text-muted)]">{f.label}</dt>
                      <dd
                        className={cn(
                          'leading-relaxed',
                          f.tone === 'good' && 'font-medium text-[var(--badge-stealth-fg)]',
                          f.tone === 'warn' && 'text-[var(--badge-warn-fg)]',
                          f.tone === 'danger' && 'font-medium text-[var(--badge-danger-fg)]',
                          (!f.tone || f.tone === 'default') && 'text-[var(--text-primary)]'
                        )}
                      >
                        {f.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {item.tip && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-primary)]">
                    <Lightbulb size={14} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <span>{item.tip}</span>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
