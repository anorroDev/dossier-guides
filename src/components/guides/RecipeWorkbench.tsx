import { Equals, MagnifyingGlass, Plus, X } from '@phosphor-icons/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import type { RecipesGuide } from '../../types/guide'

interface RecipeWorkbenchProps {
  guide: RecipesGuide
  compactMode: boolean
}

export function RecipeWorkbench({ guide, compactMode }: RecipeWorkbenchProps) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [selectedIngredient, setSelectedIngredient] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())

  // Popular ingredients for quick 1-click "what can I craft with X?"
  const topIngredients = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of guide.recipes) {
      for (const ing of r.ingredients) {
        const clean = ing.name.split('(')[0].trim()
        counts.set(clean, (counts.get(clean) ?? 0) + 1)
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name]) => name)
  }, [guide.recipes])

  const filtered = useMemo(() => {
    return guide.recipes.filter((r) => {
      if (category !== 'all' && r.category !== category) return false
      if (selectedIngredient) {
        const match = r.ingredients.some((i) =>
          i.name.toLowerCase().includes(selectedIngredient.toLowerCase())
        )
        if (!match) return false
      }
      if (!deferredQuery) return true
      if (r.result.toLowerCase().includes(deferredQuery)) return true
      if (r.ingredients.some((i) => i.name.toLowerCase().includes(deferredQuery))) return true
      if (r.note?.toLowerCase().includes(deferredQuery)) return true
      if (r.tags?.some((t) => t.toLowerCase().includes(deferredQuery))) return true
      return false
    })
  }, [guide.recipes, category, selectedIngredient, deferredQuery])

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className={cn('border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]', compactMode ? 'px-3 py-2.5' : 'px-5 py-4')}>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className={cn('font-semibold tracking-tight text-[var(--text-primary)]', compactMode ? 'text-base' : 'text-lg')}>
            {guide.title}
          </h1>
          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {filtered.length} / {guide.recipes.length}
          </span>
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
              placeholder="Что скрафтить или из чего..."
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

        {/* Clickable Ingredient Filter Chips */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)]">Есть в инвентаре:</span>
          {topIngredients.map((ing) => {
            const active = selectedIngredient === ing
            return (
              <button
                key={ing}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedIngredient(active ? null : ing)}
                className={cn(
                  'cursor-pointer rounded-md border px-2 py-0.5 text-[11px] transition-colors',
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
                )}
              >
                {ing}
              </button>
            )
          })}
          {selectedIngredient && (
            <button
              type="button"
              onClick={() => setSelectedIngredient(null)}
              className="cursor-pointer text-[11px] text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
            >
              Сбросить
            </button>
          )}
        </div>
      </div>

      {/* Recipe List */}
      <div className={cn('flex-1 overflow-y-auto', compactMode ? 'p-3' : 'p-5')}>
        <div className={cn('grid gap-3', compactMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2')}>
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-default)]"
            >
              {/* Formula Strip: Ingredients = Result */}
              <div className="flex flex-wrap items-center gap-1.5">
                {rec.ingredients.map((ing, idx) => (
                  <div key={`${rec.id}-${ing.name}`} className="flex items-center gap-1.5">
                    {idx > 0 && <Plus size={12} className="text-[var(--text-muted)]" aria-hidden="true" />}
                    <button
                      type="button"
                      onClick={() => setSelectedIngredient(ing.name.split('(')[0].trim())}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-border)]"
                    >
                      <span>{ing.name}</span>
                      {ing.qty && (
                        <span className="font-mono text-[10px] text-[var(--accent)]">{ing.qty}</span>
                      )}
                    </button>
                  </div>
                ))}
                <Equals size={13} className="mx-0.5 text-[var(--text-muted)]" aria-hidden="true" />
                <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                  {rec.result}
                </span>
              </div>

              {rec.note && (
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">{rec.note}</p>
              )}

              {rec.tags && rec.tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {rec.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
