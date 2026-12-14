import {
  ArrowLeft,
  ArrowSquareOut,
  Check,
  Copy,
  Info,
  Scales,
  Star,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import type { EntityGraph } from '../../lib/entityGraph'
import { staggerContainer, staggerItem, TACTICAL_EASE } from '../../lib/motion'
import type { EntityFieldSchema, GameEntity } from '../../types/guide'
import { ItemThumb } from './ItemThumb'

interface EntityDetailViewProps {
  entity: GameEntity
  graph: EntityGraph
  isStarred: boolean
  isCompared: boolean
  canCompare: boolean
  note: string
  onSaveNote: (text: string) => void
  onToggleStar: () => void
  onToggleCompare: () => void
  onOpenEntity: (entityId: string) => void
  onBack: () => void
}

function formatFieldPlain(
  field: EntityFieldSchema,
  raw: unknown,
  graph: EntityGraph,
  entity: GameEntity
): string {
  if (raw === null || raw === undefined) return '—'
  switch (field.kind) {
    case 'boolean':
      return raw ? 'Да' : 'Нет'
    case 'enum': {
      const opt = field.options?.find((o) => o.id === raw)
      return opt ? opt.label : String(raw)
    }
    case 'enumList': {
      if (!Array.isArray(raw) || raw.length === 0) return '—'
      return raw
        .map((id) => field.options?.find((o) => o.id === id)?.label ?? String(id))
        .join(', ')
    }
    case 'refList': {
      if (!Array.isArray(raw) || raw.length === 0) return '—'
      return raw.map((id) => graph.byId.get(String(id))?.name ?? String(id)).join(', ')
    }
    case 'ingredients': {
      if (!Array.isArray(raw) || raw.length === 0) return '—'
      return raw
        .map((ing) => {
          const obj = ing as { item?: string; qty?: number | string }
          const name = obj.item ? graph.byId.get(obj.item)?.name ?? obj.item : ''
          return obj.qty ? `${name} × ${obj.qty}` : name
        })
        .join(' + ')
    }
    case 'range': {
      const r = raw as { min?: number; max?: number }
      if (typeof r.min !== 'number' || typeof r.max !== 'number') return '—'
      const body = r.min === r.max ? String(r.min) : `${r.min}–${r.max}`
      return field.unit ? `${body} ${field.unit}` : body
    }
    case 'number': {
      const num = Number(raw)
      if (Number.isNaN(num)) return '—'
      const mult = field.multiplierField ? Number(entity.fields[field.multiplierField] ?? 0) : 0
      const formatted =
        typeof field.precision === 'number'
          ? num.toFixed(field.precision).replace(/\.?0+$/, '')
          : num.toLocaleString('ru-RU')
      const base = field.unit ? `${formatted} ${field.unit}` : formatted
      return mult > 1 ? `${base} × ${mult}` : base
    }
    default:
      return String(raw)
  }
}

/** Split-flap inspired numeric tile for hero specs */
function SplitFlapValue({ value, label }: { value: string; label: string }) {
  const chars = value.split('')
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-0.5">
        {chars.map((ch, idx) =>
          ch === ' ' ? (
            <span key={idx} className="w-1.5" />
          ) : (
            <span
              key={idx}
              className="inline-flex h-8 min-w-[24px] items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1 font-mono text-base font-bold tabular-nums text-[var(--text-primary)] shadow-[inset_0_-1px_0_rgba(0,0,0,0.45)]"
            >
              {ch}
            </span>
          )
        )}
      </div>
      <span className="text-[11px] text-[var(--text-muted)]">{label}</span>
    </div>
  )
}

export function EntityDetailView({
  entity,
  graph,
  isStarred,
  isCompared,
  canCompare,
  note,
  onSaveNote,
  onToggleStar,
  onToggleCompare,
  onOpenEntity,
  onBack,
}: EntityDetailViewProps) {
  const [copied, setCopied] = useState(false)
  const noteRef = useRef<HTMLTextAreaElement>(null)

  const schema = graph.typesById.get(entity.type)
  const relations = useMemo(() => graph.getRelations(entity.id), [graph, entity.id])

  // Keyboard shortcuts while viewing entity detail (C = compare, F = favorite, N = focus note, Esc = back)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === 'Escape') {
        if (isInput) {
          target.blur()
        } else {
          onBack()
        }
        return
      }
      if (isInput || e.ctrlKey || e.metaKey || e.altKey) return
      const key = e.key.toLowerCase()
      if ((key === 'c' || key === 'с') && canCompare) {
        e.preventDefault()
        onToggleCompare()
      } else if (key === 'f' || key === 'а') {
        e.preventDefault()
        onToggleStar()
      } else if (key === 'n' || key === 'т') {
        e.preventDefault()
        noteRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canCompare, onToggleCompare, onToggleStar, onBack])

  // Hero split-flap KPI tiles tailored per entity type
  const heroMetrics = useMemo(() => {
    const f = entity.fields
    const list: { value: string; label: string }[] = []
    if (entity.type === 'weapon') {
      if (typeof f.damage === 'number') list.push({ value: String(f.damage), label: 'Урон' })
      if (typeof f.rpm === 'number') list.push({ value: String(f.rpm), label: 'Скорострельность, в/м' })
      if (typeof f.muzzleVelocity === 'number') list.push({ value: String(f.muzzleVelocity), label: 'Скорость пули, м/с' })
      if (typeof f.audibility === 'number') list.push({ value: String(f.audibility), label: 'Слышимость, м' })
    } else if (entity.type === 'ammo') {
      if (typeof f.damageHealth === 'number') list.push({ value: String(f.damageHealth), label: 'Урон здоровью' })
      if (typeof f.damageShock === 'number') list.push({ value: String(f.damageShock), label: 'Урон шоком' })
      if (typeof f.velocity === 'number') list.push({ value: String(f.velocity), label: 'Нач. скорость, м/с' })
      if (typeof f.stack === 'number') list.push({ value: String(f.stack), label: 'В стаке, шт.' })
    } else if (entity.type === 'magazine') {
      if (typeof f.capacity === 'number') list.push({ value: String(f.capacity), label: 'Ёмкость, патр.' })
    } else if (entity.type === 'melee') {
      if (typeof f.damageLight === 'number') list.push({ value: String(f.damageLight), label: 'Удар' })
      if (typeof f.damageHeavy === 'number') list.push({ value: String(f.damageHeavy), label: 'Сильный удар' })
      if (typeof f.weight === 'number') list.push({ value: String(f.weight), label: 'Вес, кг' })
    } else if (entity.type === 'attachment') {
      if (typeof f.zoom === 'string') list.push({ value: f.zoom, label: 'Кратность' })
      if (typeof f.weight === 'number') list.push({ value: String(f.weight), label: 'Вес, кг' })
    } else if (entity.type === 'explosive') {
      if (typeof f.fuse === 'number') list.push({ value: `${f.fuse}с`, label: 'Запал' })
      if (typeof f.weight === 'number') list.push({ value: String(f.weight), label: 'Вес, кг' })
    }
    return list
  }, [entity])

  // Group fields cleanly by schema groups
  const fieldGroups = useMemo(() => {
    if (!schema) return []
    const ungrouped = schema.fields.filter((f) => !f.group)
    const result: { id: string; label?: string; fields: EntityFieldSchema[] }[] = []
    if (ungrouped.length > 0) {
      result.push({ id: '_root', fields: ungrouped })
    }
    for (const g of schema.groups ?? []) {
      const fields = schema.fields.filter((f) => f.group === g.id)
      if (fields.length > 0) {
        result.push({ id: g.id, label: g.label, fields })
      }
    }
    return result
  }, [schema])

  const handleCopySpecs = () => {
    if (!schema) return
    const lines = [
      `${entity.name}${entity.aliases?.length ? ` (${entity.aliases.join(', ')})` : ''}`,
      entity.summary ?? '',
      '',
      ...schema.fields.map((f) => `${f.label}: ${formatFieldPlain(f, entity.fields[f.id], graph, entity)}`),
    ]
    navigator.clipboard?.writeText(lines.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)]">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-6xl px-5 py-5 space-y-6"
      >
        {/* Back Strip */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Назад к таблице</span>
          </button>

          {schema && (
            <span className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              {schema.label}
              {entity.code ? ` · ${entity.code}` : ''}
            </span>
          )}
        </div>

        {/* Hero Identity Card */}
        <motion.div
          variants={staggerItem}
          className="flex flex-col gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:flex-row md:items-start"
        >
          <div className="flex flex-col items-start gap-1.5">
            <ItemThumb
              src={entity.image}
              packSrc={entity.packImage}
              alt={entity.name}
              size="lg"
            />
            {entity.imageSource && (
              <span className="text-[10px] text-[var(--text-muted)]">
                Рендер: DayZ Wiki (wiki.gg)
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {entity.name}
              </h1>
              {entity.aliases && entity.aliases.length > 0 && (
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Синонимы: <span className="text-[var(--text-secondary)]">{entity.aliases.join(', ')}</span>
                </p>
              )}
              {(entity.gameVersion || entity.checkedAt) && (
                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {entity.gameVersion ? `Версия ${entity.gameVersion}` : ''}
                  {entity.checkedAt ? ` · данные на ${entity.checkedAt}` : ''}
                </p>
              )}
            </div>

            {entity.summary && (
              <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                {entity.summary}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canCompare && (
                <button
                  type="button"
                  onClick={onToggleCompare}
                  aria-pressed={isCompared}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    isCompared
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <Scales size={14} weight={isCompared ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>{isCompared ? 'В сравнении' : 'В сравнение'}</span>
                  <kbd className="rounded bg-[var(--bg-canvas)] px-1 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    C
                  </kbd>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleStar}
                aria-pressed={isStarred}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                  isStarred
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                )}
              >
                <Star size={14} weight={isStarred ? 'fill' : 'regular'} aria-hidden="true" />
                <span>{isStarred ? 'В избранном' : 'В избранное'}</span>
                <kbd className="rounded bg-[var(--bg-canvas)] px-1 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  F
                </kbd>
              </button>

              <button
                type="button"
                onClick={handleCopySpecs}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                {copied ? (
                  <Check size={14} weight="bold" className="text-[var(--badge-stealth-fg)]" aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                <span>{copied ? 'Скопировано' : 'Копировать характеристики'}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Split-Flap Key Metrics Strip */}
        {heroMetrics.length > 0 && (
          <motion.div
            variants={staggerItem}
            className="flex flex-wrap items-center gap-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4"
          >
            {heroMetrics.map((m) => (
              <SplitFlapValue key={m.label} value={m.value} label={m.label} />
            ))}
          </motion.div>
        )}

        {/* Main 2-Column Body: Specs Left | Note & Bi-Directional Relations Right */}
        <motion.div variants={staggerItem} className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* LEFT: Grouped Characteristics */}
          <div className="space-y-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Характеристики</h2>

              <div className="mt-4 space-y-5">
                {fieldGroups.map((group) => (
                  <div key={group.id}>
                    {group.label && (
                      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {group.label}
                      </h3>
                    )}
                    <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                      {group.fields.map((field) => {
                        const raw = entity.fields[field.id]
                        const fieldNote = entity.fieldNotes?.[field.id]
                        const isRefList = field.kind === 'refList' && Array.isArray(raw) && raw.length > 0

                        return (
                          <div key={field.id} className="py-2.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-3">
                              <span
                                title={field.description}
                                className="text-xs text-[var(--text-secondary)]"
                              >
                                {field.label}
                              </span>

                              {isRefList ? (
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {(raw as string[]).map((refId) => {
                                    const target = graph.byId.get(refId)
                                    if (!target) {
                                      return (
                                        <span key={refId} className="text-xs text-[var(--text-primary)]">
                                          {refId}
                                        </span>
                                      )
                                    }
                                    return (
                                      <button
                                        key={refId}
                                        type="button"
                                        onClick={() => onOpenEntity(target.id)}
                                        className="cursor-pointer rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]"
                                      >
                                        {target.name}
                                      </button>
                                    )
                                  })}
                                </div>
                              ) : (
                                <span className="text-right font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                                  {formatFieldPlain(field, raw, graph, entity)}
                                </span>
                              )}
                            </div>

                            {fieldNote && (
                              <div className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                                <Info size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                                <span>{fieldNote}</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sources */}
            {entity.sources && entity.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>Источники:</span>
                {entity.sources.map((s, idx) =>
                  s.url ? (
                    <a
                      key={idx}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"
                    >
                      <span>{s.source}</span>
                      <ArrowSquareOut size={11} aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      key={idx}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5"
                    >
                      {s.source}
                      {s.note ? ` (${s.note})` : ''}
                    </span>
                  )
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Personal Note + Bi-Directional Visual Relations (Ammo, Mags, Attachments, Weapons) */}
          <div className="space-y-5">
            {/* Personal Note */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="entity-note-input" className="text-xs font-semibold text-[var(--text-primary)]">
                  Заметка
                </label>
                <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  N
                </kbd>
              </div>
              <textarea
                ref={noteRef}
                id="entity-note-input"
                rows={3}
                value={note}
                onChange={(e) => onSaveNote(e.target.value)}
                placeholder="Что важно помнить об этом предмете..."
                className="w-full resize-y rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Bi-Directional Relations */}
            {relations.length > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Связи</h2>

                <div className="mt-3 space-y-4">
                  {relations.map((rel) => (
                    <div key={rel.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {rel.label}
                        </h3>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                          {rel.items.length}
                        </span>
                      </div>

                      {rel.subGroups ? (
                        <div className="space-y-3">
                          {rel.subGroups.map((sub) => (
                            <div key={sub.label} className="space-y-1.5">
                              <div className="text-[11px] font-medium text-[var(--accent)]">
                                {sub.label} ({sub.items.length})
                              </div>
                              <div className="space-y-1">
                                {sub.items.map((item) => (
                                  <RelationItemButton
                                    key={item.id}
                                    item={item}
                                    onClick={() => onOpenEntity(item.id)}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {rel.items.map((item) => (
                            <RelationItemButton
                              key={item.id}
                              item={item}
                              onClick={() => onOpenEntity(item.id)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}

function RelationItemButton({ item, onClick }: { item: GameEntity; onClick: () => void }) {
  const extra =
    item.type === 'attachment' && typeof item.fields.zoom === 'string'
      ? item.fields.zoom
      : item.type === 'magazine' && typeof item.fields.capacity === 'number'
        ? `${item.fields.capacity} пат.`
        : item.type === 'weapon' && typeof item.fields.damage === 'number'
          ? `-${item.fields.damage}`
          : undefined

  return (
    <motion.button
      type="button"
      whileHover={{ x: 2 }}
      transition={{ duration: 0.14, ease: TACTICAL_EASE }}
      onClick={onClick}
      className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent bg-[var(--bg-canvas)]/70 p-1.5 text-left transition-colors hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
    >
      <ItemThumb
        src={item.image}
        packSrc={item.packImage}
        alt={item.name}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
          {item.name}
        </div>
        {item.aliases && item.aliases.length > 0 && (
          <div className="truncate text-[10px] text-[var(--text-muted)]">
            {item.aliases.slice(0, 2).join(', ')}
          </div>
        )}
      </div>
      {extra && (
        <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
          {extra}
        </span>
      )}
    </motion.button>
  )
}
