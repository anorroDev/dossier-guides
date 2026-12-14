import {
  ArrowLeft,
  ArrowSquareOut,
  Check,
  Copy,
  Info,
  LinkSimple,
  NotePencil,
  Scales,
  Star,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import type { EntityGraph } from '../../lib/entityGraph'
import { SPRING_SNAPPY, staggerContainer, staggerItem, TACTICAL_EASE } from '../../lib/motion'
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

function getFieldNumeric(raw: unknown): number | null {
  if (typeof raw === 'number') return raw
  if (raw && typeof raw === 'object') {
    const r = raw as { min?: number; max?: number }
    if (typeof r.min === 'number' && typeof r.max === 'number') {
      return Math.round((r.min + r.max) / 2)
    }
  }
  return null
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
  const [copiedLink, setCopiedLink] = useState(false)
  const [relTab, setRelTab] = useState<string>('all')
  const noteRef = useRef<HTMLTextAreaElement>(null)

  const schema = graph.typesById.get(entity.type)
  const relations = useMemo(() => graph.getRelations(entity.id), [graph, entity.id])

  // Reset relation filter tab when switching entity
  useEffect(() => {
    setRelTab('all')
  }, [entity.id])

  // Compute min/max bounds across all sibling entities of the same type for proportional stat bars!
  const typeBounds = useMemo(() => {
    const bounds: Record<string, { min: number; max: number }> = {}
    if (!schema) return bounds
    const siblings: GameEntity[] = []
    for (const e of graph.byId.values()) {
      if (e.type === entity.type) siblings.push(e)
    }
    for (const field of schema.fields) {
      if (field.kind !== 'number' && field.kind !== 'range') continue
      let min = Infinity
      let max = -Infinity
      for (const s of siblings) {
        const n = getFieldNumeric(s.fields[field.id])
        if (n === null) continue
        if (n < min) min = n
        if (n > max) max = n
      }
      if (min !== Infinity && max > min) {
        bounds[field.id] = { min, max }
      }
    }
    return bounds
  }, [graph, schema, entity.type])

  // Keyboard shortcuts (C = compare, F = favorite, N = note, Esc = back)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === 'Escape') {
        if (isInput) target.blur()
        else onBack()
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

  // Key telemetry badges for the flush DOSSIER header strip
  const telemetryCards = useMemo(() => {
    const f = entity.fields
    const list: {
      id: string
      label: string
      display: string
      tone: 'damage' | 'durability' | 'stealth' | 'accent' | 'neutral'
      barPct?: number
      hint?: string
    }[] = []

    const pct = (fieldId: string, invert = false) => {
      const n = getFieldNumeric(f[fieldId])
      const b = typeBounds[fieldId]
      if (n === null || !b) return undefined
      const r = (n - b.min) / (b.max - b.min)
      return Math.max(8, Math.round((invert ? 1 - r : r) * 100))
    }

    if (entity.type === 'weapon') {
      if (typeof f.damage === 'number') {
        list.push({ id: 'damage', label: 'Урон из 100', display: `-${f.damage}`, tone: 'damage', barPct: pct('damage') })
      }
      const dur = getFieldNumeric(f.durability)
      if (dur !== null) {
        const r = f.durability as { min: number; max: number }
        list.push({
          id: 'durability',
          label: 'Долговечность',
          display: r.min === r.max ? String(r.min) : `${r.min}–${r.max}`,
          tone: 'durability',
          barPct: pct('durability'),
        })
      }
      if (typeof f.rpm === 'number') {
        list.push({ id: 'rpm', label: 'Скорострельность', display: `${f.rpm} в/м`, tone: 'accent', barPct: pct('rpm') })
      }
      if (typeof f.muzzleVelocity === 'number') {
        list.push({
          id: 'velocity',
          label: 'Скорость пули',
          display: `${f.muzzleVelocity} м/с`,
          tone: 'neutral',
          barPct: pct('muzzleVelocity'),
        })
      }
      if (typeof f.audibility === 'number') {
        const silent = f.audibility <= 100
        list.push({
          id: 'noise',
          label: 'Слышимость',
          display: `${f.audibility.toLocaleString('ru-RU')} м`,
          tone: silent ? 'stealth' : 'neutral',
          hint: silent ? 'Тихий выстрел' : undefined,
        })
      }
      if (typeof f.recoilVertical === 'number' && typeof f.recoilHorizontal === 'number') {
        list.push({
          id: 'recoil',
          label: 'Отдача (V / H)',
          display: `${f.recoilVertical} / ${f.recoilHorizontal}`,
          tone: f.recoilVertical <= 45 ? 'stealth' : 'neutral',
          barPct: pct('recoilVertical', true),
        })
      }
    } else if (entity.type === 'ammo') {
      if (typeof f.damageHealth === 'number') {
        const p = typeof f.pellets === 'number' && f.pellets > 1 ? `×${f.pellets}` : ''
        list.push({ id: 'dmg', label: 'Урон здоровью', display: `${f.damageHealth}${p}`, tone: 'damage', barPct: pct('damageHealth') })
      }
      if (typeof f.damageShock === 'number') {
        list.push({ id: 'shock', label: 'Урон шоком', display: String(f.damageShock), tone: 'durability', barPct: pct('damageShock') })
      }
      if (typeof f.velocity === 'number') {
        list.push({ id: 'vel', label: 'Нач. скорость', display: `${f.velocity} м/с`, tone: 'accent', barPct: pct('velocity') })
      }
      if (typeof f.stack === 'number') {
        list.push({ id: 'stack', label: 'В стаке', display: `${f.stack} шт.`, tone: 'neutral' })
      }
    } else if (entity.type === 'magazine') {
      if (typeof f.capacity === 'number') {
        list.push({ id: 'cap', label: 'Ёмкость магазина', display: `${f.capacity} пат.`, tone: 'durability', barPct: pct('capacity') })
      }
    } else if (entity.type === 'melee') {
      if (typeof f.damageHeavy === 'number') {
        list.push({ id: 'heavy', label: 'Сильный удар', display: String(f.damageHeavy), tone: 'damage', barPct: pct('damageHeavy') })
      }
      if (typeof f.damageLight === 'number') {
        list.push({ id: 'light', label: 'Обычный удар', display: String(f.damageLight), tone: 'accent', barPct: pct('damageLight') })
      }
      if (typeof f.weight === 'number') {
        list.push({ id: 'weight', label: 'Вес', display: `${f.weight} кг`, tone: 'neutral' })
      }
    } else if (entity.type === 'attachment') {
      if (typeof f.zoom === 'string') list.push({ id: 'zoom', label: 'Кратность', display: f.zoom, tone: 'accent' })
      if (f.nightVision) list.push({ id: 'nvg', label: 'Режим', display: 'ПНВ', tone: 'stealth' })
      if (typeof f.weight === 'number') list.push({ id: 'weight', label: 'Вес', display: `${f.weight} кг`, tone: 'neutral' })
      if (typeof f.size === 'string') list.push({ id: 'size', label: 'Слоты', display: f.size, tone: 'neutral' })
    } else if (entity.type === 'explosive') {
      if (typeof f.fuse === 'number') list.push({ id: 'fuse', label: 'Запал', display: `${f.fuse} с`, tone: 'damage' })
      if (typeof f.weight === 'number') list.push({ id: 'weight', label: 'Вес', display: `${f.weight} кг`, tone: 'neutral' })
      if (typeof f.size === 'string') list.push({ id: 'size', label: 'Слоты', display: f.size, tone: 'neutral' })
    }
    return list
  }, [entity, typeBounds])

  // Group schema fields for clean 2-col Bento cards
  const fieldGroups = useMemo(() => {
    if (!schema) return []
    const result: { id: string; label: string; fields: EntityFieldSchema[] }[] = []
    const rootFields = schema.fields.filter((f) => !f.group)
    if (rootFields.length > 0) {
      result.push({ id: '_root', label: 'Основное', fields: rootFields })
    }
    for (const g of schema.groups ?? []) {
      const fields = schema.fields.filter((f) => f.group === g.id)
      if (fields.length > 0) {
        result.push({ id: g.id, label: g.label, fields })
      }
    }
    return result
  }, [schema])

  // Flatten relation filter tabs for the right rail
  const relTabs = useMemo(() => {
    const tabs: { id: string; label: string; count: number }[] = []
    let total = 0
    for (const r of relations) {
      total += r.items.length
      if (r.subGroups) {
        for (const sub of r.subGroups) {
          tabs.push({ id: `sub:${sub.label}`, label: sub.label, count: sub.items.length })
        }
      } else {
        tabs.push({ id: r.id, label: r.label, count: r.items.length })
      }
    }
    if (tabs.length > 1) {
      return [{ id: 'all', label: 'Все', count: total }, ...tabs]
    }
    return tabs
  }, [relations])

  const classLabel = useMemo(() => {
    if (!schema) return ''
    const classField = schema.fields.find((f) => f.id === 'class' || f.id === 'slot' || f.id === 'kind')
    if (!classField) return schema.label
    const raw = entity.fields[classField.id]
    const opt = classField.options?.find((o) => o.id === raw)
    return opt?.label ?? schema.label
  }, [schema, entity])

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

  // Render field value using DOSSIER semantic badges
  const renderFieldValue = (field: EntityFieldSchema) => {
    const raw = entity.fields[field.id]
    if (raw === null || raw === undefined || (Array.isArray(raw) && raw.length === 0)) {
      return <span className="font-mono text-xs text-[var(--text-muted)]/60">—</span>
    }

    if (field.kind === 'refList' && Array.isArray(raw)) {
      return (
        <div className="flex flex-wrap justify-end gap-1">
          {(raw as string[]).map((refId) => {
            const target = graph.byId.get(refId)
            if (!target) return <span key={refId} className="text-xs">{refId}</span>
            return (
              <button
                key={refId}
                type="button"
                onClick={() => onOpenEntity(target.id)}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)] transition-colors hover:brightness-110"
              >
                <span>{target.name}</span>
              </button>
            )
          })}
        </div>
      )
    }

    if (field.id === 'fireModes' && Array.isArray(raw)) {
      return (
        <div className="flex flex-wrap justify-end gap-1">
          {(raw as string[]).map((m) => {
            const label = field.options?.find((o) => o.id === m)?.short ?? field.options?.find((o) => o.id === m)?.label ?? m
            return (
              <span
                key={m}
                className="rounded px-1.5 py-0.5 text-[11px] font-medium bg-[var(--badge-firemode-bg)] text-[var(--badge-firemode-fg)]"
              >
                {label}
              </span>
            )
          })}
        </div>
      )
    }

    if (field.id === 'damage' && typeof raw === 'number') {
      return (
        <span className="inline-flex rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums bg-[var(--badge-damage-bg)] text-[var(--badge-damage-fg)]">
          -{raw}
        </span>
      )
    }

    if (field.id === 'durability') {
      return (
        <span className="inline-flex rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums bg-[var(--badge-durability-bg)] text-[var(--badge-durability-fg)]">
          {formatFieldPlain(field, raw, graph, entity)}
        </span>
      )
    }

    if (field.id === 'audibility' && typeof raw === 'number' && raw <= 100) {
      return (
        <span className="inline-flex rounded border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--badge-stealth-fg)]">
          {raw} м
        </span>
      )
    }

    if (field.kind === 'boolean') {
      return raw ? (
        <span className="inline-flex rounded border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--badge-stealth-fg)]">
          Да
        </span>
      ) : (
        <span className="font-mono text-xs text-[var(--text-muted)]">Нет</span>
      )
    }

    const num = getFieldNumeric(raw)
    const bound = typeBounds[field.id]
    const barPct =
      num !== null && bound && field.better
        ? Math.max(8, Math.round(((field.better === 'lower' ? bound.max - num : num - bound.min) / (bound.max - bound.min)) * 100))
        : undefined

    return (
      <div className="flex flex-col items-end gap-1">
        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
          {formatFieldPlain(field, raw, graph, entity)}
        </span>
        {barPct !== undefined && (
          <div className="h-1 w-20 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className={cn(
                'h-full rounded-full',
                barPct >= 75 ? 'bg-[var(--badge-stealth-fg)]' : barPct <= 25 ? 'bg-[var(--badge-danger-fg)]/75' : 'bg-[var(--accent)]/75'
              )}
              style={{ width: `${barPct}%` }}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* ==================== FLUSH DOSSIER HEADER STRIP ==================== */}
      <div className="relative shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
        {/* Top signature hairline accent */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, var(--accent), transparent 70%)' }}
        />

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* Left: Render Frame + Identity */}
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <div className="relative">
              <ItemThumb
                src={entity.image}
                packSrc={entity.packImage}
                alt={entity.name}
                size="lg"
                className="h-24 w-44 rounded-lg border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onBack}
                  title="Вернуться к таблице (Esc)"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <ArrowLeft size={12} aria-hidden="true" />
                  <span>Таблица</span>
                </button>
                <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                  {classLabel}
                </span>
                {entity.gameVersion && (
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    DayZ {entity.gameVersion}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] md:text-2xl">
                  {entity.name}
                </h1>
                {entity.aliases && entity.aliases.length > 0 && (
                  <span className="text-xs text-[var(--text-muted)]">
                    {entity.aliases.slice(0, 4).join(' · ')}
                  </span>
                )}
              </div>

              {entity.summary && (
                <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                  {entity.summary}
                </p>
              )}
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {canCompare && (
              <button
                type="button"
                onClick={onToggleCompare}
                aria-pressed={isCompared}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  isCompared
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                )}
              >
                <Scales size={14} weight={isCompared ? 'fill' : 'regular'} aria-hidden="true" />
                <span>{isCompared ? 'В сравнении' : 'Сравнить'}</span>
                <kbd className="rounded bg-[var(--bg-canvas)] px-1 font-mono text-[10px] text-[var(--text-muted)]">C</kbd>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleStar}
              aria-pressed={isStarred}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                isStarred
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              )}
            >
              <Star size={14} weight={isStarred ? 'fill' : 'regular'} aria-hidden="true" />
              <span>{isStarred ? 'Избранное' : 'В избранное'}</span>
              <kbd className="rounded bg-[var(--bg-canvas)] px-1 font-mono text-[10px] text-[var(--text-muted)]">F</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href)
                setCopiedLink(true)
                setTimeout(() => setCopiedLink(false), 1800)
              }}
              title="Скопировать прямую ссылку на этот предмет"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {copiedLink ? (
                <Check size={14} weight="bold" className="text-[var(--badge-stealth-fg)]" aria-hidden="true" />
              ) : (
                <LinkSimple size={14} aria-hidden="true" />
              )}
              <span>{copiedLink ? 'Ссылка скопирована' : 'Ссылка'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySpecs}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {copied ? (
                <Check size={14} weight="bold" className="text-[var(--badge-stealth-fg)]" aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>{copied ? 'Скопировано' : 'Копировать'}</span>
            </button>
          </div>
        </div>

        {/* Integrated DOSSIER Semantic Telemetry Strip */}
        {telemetryCards.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {telemetryCards.map((kpi) => (
              <div
                key={kpi.id}
                className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    {kpi.label}
                  </span>
                  {kpi.hint && (
                    <span className="text-[9px] font-semibold text-[var(--badge-stealth-fg)]">{kpi.hint}</span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex rounded font-mono text-sm font-bold tabular-nums',
                      kpi.tone === 'damage' && 'bg-[var(--badge-damage-bg)] px-2 py-0.5 text-[var(--badge-damage-fg)]',
                      kpi.tone === 'durability' && 'bg-[var(--badge-durability-bg)] px-2 py-0.5 text-[var(--badge-durability-fg)]',
                      kpi.tone === 'stealth' && 'border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-2 py-0.5 text-[var(--badge-stealth-fg)]',
                      kpi.tone === 'accent' && 'text-[var(--accent)]',
                      kpi.tone === 'neutral' && 'text-[var(--text-primary)]'
                    )}
                  >
                    {kpi.display}
                  </span>
                </div>
                {kpi.barPct !== undefined && (
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        kpi.tone === 'damage' && 'bg-[var(--badge-damage-bg)]',
                        kpi.tone === 'durability' && 'bg-[var(--badge-durability-bg)]',
                        kpi.tone === 'stealth' && 'bg-[var(--badge-stealth-fg)]',
                        kpi.tone === 'accent' && 'bg-[var(--accent)]',
                        kpi.tone === 'neutral' && 'bg-[var(--text-muted)]/70'
                      )}
                      style={{ width: `${kpi.barPct}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================== FULL-WIDTH 2-PANE WORKBENCH ==================== */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* LEFT PANE: Structured Specs Bento + Personal Note + Sources */}
        <div className="flex-1 overflow-y-auto p-5">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-4"
          >
            {/* 2-Column Bento Cards per Characteristic Group */}
            <div className="grid gap-4 xl:grid-cols-2">
              {fieldGroups.map((group) => (
                <motion.section
                  key={group.id}
                  variants={staggerItem}
                  className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)]/80 px-4 py-2">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {group.label}
                    </h2>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {group.fields.length}
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--border-subtle)] px-4">
                    {group.fields.map((field) => {
                      const fieldNote = entity.fieldNotes?.[field.id]
                      return (
                        <div key={field.id} className="py-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <span
                              title={field.description}
                              className="text-xs text-[var(--text-secondary)]"
                            >
                              {field.label}
                            </span>
                            {renderFieldValue(field)}
                          </div>
                          {fieldNote && (
                            <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                              <Info size={13} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                              <span>{fieldNote}</span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </motion.section>
              ))}
            </div>

            {/* Personal Note Card */}
            <motion.section
              variants={staggerItem}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="entity-note-input"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  <NotePencil size={13} className="text-[var(--accent)]" aria-hidden="true" />
                  <span>Личная заметка (автосохранение)</span>
                </label>
                <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  N
                </kbd>
              </div>
              <textarea
                ref={noteRef}
                id="entity-note-input"
                rows={2}
                value={note}
                onChange={(e) => onSaveNote(e.target.value)}
                placeholder="Что важно помнить: любимый прицел, точка спавна, пристрелка..."
                className="w-full resize-y rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </motion.section>

            {/* Sources Footer */}
            {entity.sources && entity.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                <span>Источники данных:</span>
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
                      {s.note ? ` · ${s.note}` : ''}
                    </span>
                  )
                )}
              </div>
            )}
          </motion.div>
        </div>

        {/* RIGHT INSPECTOR RAIL: Compatible Ammo, Magazines, Optics & Attachments */}
        {relations.length > 0 && (
          <aside className="flex w-full shrink-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-rail)]/60 lg:w-[390px] lg:border-l lg:border-t-0 xl:w-[420px]">
            {/* Sticky Compatibility Header + Slot Tabs */}
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <LinkSimple size={15} className="text-[var(--accent)]" aria-hidden="true" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                    Совместимость и обвес
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {relations.reduce((acc, r) => acc + r.items.length, 0)} шт.
                </span>
              </div>

              {relTabs.length > 1 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {relTabs.map((tab) => {
                    const active = relTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRelTab(tab.id)}
                        className={cn(
                          'relative inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                          active
                            ? 'border-[var(--accent-border)] text-[var(--accent)]'
                            : 'border-transparent bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId={`rel-tab-${entity.id}`}
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-md bg-[var(--accent-soft)]"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                        <span className="relative z-10 font-mono text-[9px] opacity-75">{tab.count}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Scrollable Relation Cards */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {relations.map((rel) => {
                if (rel.subGroups) {
                  const visibleSubs = rel.subGroups.filter(
                    (sub) => relTab === 'all' || relTab === `sub:${sub.label}`
                  )
                  if (visibleSubs.length === 0) return null
                  return (
                    <div key={rel.id} className="space-y-3">
                      {visibleSubs.map((sub) => (
                        <div key={sub.label} className="space-y-1.5">
                          <div className="flex items-center justify-between px-0.5">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                              {sub.label}
                            </h3>
                            <span className="font-mono text-[10px] text-[var(--text-muted)]">
                              {sub.items.length}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {sub.items.map((item) => (
                              <RelationItemCard
                                key={item.id}
                                item={item}
                                onClick={() => onOpenEntity(item.id)}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                }

                if (relTab !== 'all' && relTab !== rel.id) return null
                return (
                  <div key={rel.id} className="space-y-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {rel.label}
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {rel.items.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {rel.items.map((item) => (
                        <RelationItemCard
                          key={item.id}
                          item={item}
                          onClick={() => onOpenEntity(item.id)}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

function RelationItemCard({ item, onClick }: { item: GameEntity; onClick: () => void }) {
  const badge =
    item.type === 'attachment' && typeof item.fields.zoom === 'string'
      ? { text: item.fields.zoom, tone: 'accent' as const }
      : item.type === 'magazine' && typeof item.fields.capacity === 'number'
        ? { text: `${item.fields.capacity} пат.`, tone: 'capacity' as const }
        : item.type === 'weapon' && typeof item.fields.damage === 'number'
          ? { text: `-${item.fields.damage}`, tone: 'damage' as const }
          : item.type === 'ammo' && typeof item.fields.damageHealth === 'number'
            ? { text: `${item.fields.damageHealth} HP`, tone: 'damage' as const }
            : null

  return (
    <motion.button
      type="button"
      whileHover={{ x: 2 }}
      transition={{ duration: 0.14, ease: TACTICAL_EASE }}
      onClick={onClick}
      className="group flex w-full cursor-pointer items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-left transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]"
    >
      <ItemThumb
        src={item.image}
        packSrc={item.packImage}
        alt={item.name}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
          {item.name}
        </div>
        {item.aliases && item.aliases.length > 0 && (
          <div className="truncate text-[10px] text-[var(--text-muted)]">
            {item.aliases.slice(0, 2).join(', ')}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {Boolean(item.fields.nightVision) && (
          <span className="rounded border border-[var(--badge-stealth-border)] bg-[var(--badge-stealth-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--badge-stealth-fg)]">
            ПНВ
          </span>
        )}
        {badge && (
          <span
            className={cn(
              'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
              badge.tone === 'damage' && 'bg-[var(--badge-damage-bg)] text-[var(--badge-damage-fg)]',
              badge.tone === 'capacity' && 'bg-[var(--badge-capacity-bg)] text-[var(--badge-capacity-fg)]',
              badge.tone === 'accent' && 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
            )}
          >
            {badge.text}
          </span>
        )}
      </div>
    </motion.button>
  )
}
