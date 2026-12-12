import { ArrowCounterClockwise, Check, Info, Warning, WarningOctagon } from '@phosphor-icons/react'
import { cn } from '../../lib/cn'
import type { ChecklistGuide } from '../../types/guide'

interface ChecklistViewProps {
  guide: ChecklistGuide
  compactMode: boolean
  checkedIds: string[]
  onToggleItem: (id: string) => void
  onResetGuide: (allIds: string[]) => void
}

export function ChecklistView({
  guide,
  compactMode,
  checkedIds,
  onToggleItem,
  onResetGuide,
}: ChecklistViewProps) {
  const allItemIds = guide.groups.flatMap((g) => g.items.map((i) => i.id))
  const completedCount = allItemIds.filter((id) => checkedIds.includes(id)).length
  const pct = allItemIds.length > 0 ? Math.round((completedCount / allItemIds.length) * 100) : 0

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className={cn('border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]', compactMode ? 'px-3 py-2.5' : 'px-5 py-4')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className={cn('font-semibold tracking-tight text-[var(--text-primary)]', compactMode ? 'text-base' : 'text-lg')}>
                {guide.title}
              </h1>
              <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--accent)]">
                {completedCount} / {allItemIds.length} ({pct}%)
              </span>
            </div>
            {!compactMode && (
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
                {guide.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onResetGuide(allItemIds)}
            disabled={completedCount === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowCounterClockwise size={13} aria-hidden="true" />
            <span>Сбросить чек-лист</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              pct === 100 ? 'bg-[var(--badge-stealth-fg)]' : 'bg-[var(--accent)]'
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Body */}
      <div className={cn('flex-1 space-y-5 overflow-y-auto', compactMode ? 'p-3' : 'p-5')}>
        {/* Callouts */}
        {guide.callouts && guide.callouts.length > 0 && (
          <div className={cn('grid gap-3', compactMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3')}>
            {guide.callouts.map((c) => (
              <div
                key={c.title}
                className={cn(
                  'rounded-lg border p-3.5 text-xs',
                  c.tone === 'danger' && 'border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)]',
                  c.tone === 'warn' && 'border-[var(--badge-warn-border)] bg-[var(--badge-warn-bg)]',
                  c.tone === 'info' && 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                )}
              >
                <div
                  className={cn(
                    'flex items-center gap-1.5 font-semibold',
                    c.tone === 'danger' && 'text-[var(--badge-danger-fg)]',
                    c.tone === 'warn' && 'text-[var(--badge-warn-fg)]',
                    c.tone === 'info' && 'text-[var(--text-primary)]'
                  )}
                >
                  {c.tone === 'danger' && <WarningOctagon size={15} weight="fill" aria-hidden="true" />}
                  {c.tone === 'warn' && <Warning size={15} weight="fill" aria-hidden="true" />}
                  {c.tone === 'info' && <Info size={15} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />}
                  <span>{c.title}</span>
                </div>
                <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">{c.body}</p>
              </div>
            ))}
          </div>
        )}

        {/* Checklist Groups */}
        <div className="space-y-4">
          {guide.groups.map((group) => {
            const doneInGroup = group.items.filter((i) => checkedIds.includes(i.id)).length
            return (
              <section
                key={group.id}
                className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                    {group.title}
                  </h2>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {doneInGroup}/{group.items.length}
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {group.items.map((item) => {
                    const checked = checkedIds.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleItem(item.id)}
                        className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-hover)]/60"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                            checked
                              ? 'border-[var(--badge-stealth-fg)] bg-[var(--badge-stealth-fg)] text-[#0b0c0e]'
                              : 'border-[var(--border-strong)] bg-transparent'
                          )}
                        >
                          {checked && <Check size={11} weight="bold" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'text-xs font-medium transition-colors',
                                checked ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                              )}
                            >
                              {item.label}
                            </span>
                            {item.required && !checked && (
                              <span className="rounded bg-[var(--badge-danger-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--badge-danger-fg)]">
                                Обязательно
                              </span>
                            )}
                          </div>
                          {item.detail && (
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{item.detail}</p>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
