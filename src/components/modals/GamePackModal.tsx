import { Check, Copy, DownloadSimple, FileCode, Trash, UploadSimple, X } from '@phosphor-icons/react'
import { useState } from 'react'
import type { GamePack } from '../../types/guide'

interface GamePackModalProps {
  open: boolean
  activeGame: GamePack
  customGames: GamePack[]
  onImportGame: (pack: GamePack) => void
  onDeleteCustomGame: (id: string) => void
  onClose: () => void
}

const SAMPLE_PACK: GamePack = {
  id: 'minecraft-demo',
  name: 'Minecraft',
  shortCode: 'MC',
  genre: 'Песочница',
  version: '1.21',
  description: 'Пример импортированного пака: высоты генерации руд.',
  accent: '#52b788',
  icon: 'cube',
  guides: [
    {
      id: 'mc-ores',
      kind: 'table',
      title: 'Высота генерации руд (Y)',
      shortTitle: 'Руды (Y)',
      description: 'Оптимальные уровни копания для основных руд в 1.21.',
      icon: 'cube',
      patch: '1.21',
      categories: [
        { id: 'all', label: 'Все руды' },
        { id: 'overworld', label: 'Верхний мир' },
        { id: 'nether', label: 'Незер' },
      ],
      defaultSort: { key: 'bestY', direction: 'asc' },
      columns: [
        { key: 'bestY', label: 'Лучшая Y', format: 'durability', align: 'center', sortable: true, better: 'neutral' },
        { key: 'range', label: 'Диапазон', format: 'text', align: 'center', sortable: false },
        { key: 'tool', label: 'Мин. кирка', format: 'tags', align: 'center', sortable: false },
      ],
      rows: [
        { id: 'mc-diamond', name: 'Алмазы', category: 'overworld', values: { bestY: -59, range: '-64 … +16', tool: ['Железная'] } },
        { id: 'mc-iron', name: 'Железо', category: 'overworld', values: { bestY: 16, range: '-24 … +256', tool: ['Каменная'] } },
        { id: 'mc-debris', name: 'Древние обломки', category: 'nether', values: { bestY: 15, range: '8 … 119', tool: ['Алмазная'] } },
      ],
    },
  ],
}

export function GamePackModal({
  open,
  activeGame,
  customGames,
  onImportGame,
  onDeleteCustomGame,
  onClose,
}: GamePackModalProps) {
  const [jsonText, setJsonText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  if (!open) return null

  const handleImport = () => {
    setError(null)
    try {
      const parsed = JSON.parse(jsonText) as GamePack
      if (!parsed.id || !parsed.name || !Array.isArray(parsed.guides) || parsed.guides.length === 0) {
        setError('JSON должен содержать поля id, name и непустой массив guides.')
        return
      }
      onImportGame({
        ...parsed,
        shortCode: parsed.shortCode || parsed.name.slice(0, 2).toUpperCase(),
        accent: parsed.accent || '#e09f3e',
        icon: parsed.icon || 'book',
        genre: parsed.genre || 'Игра',
        version: parsed.version || 'Custom',
        description: parsed.description || '',
      })
      setJsonText('')
      onClose()
    } catch (e) {
      setError(`Ошибка парсинга JSON: ${e instanceof Error ? e.message : 'некорректный синтаксис'}`)
    }
  }

  const handleExportActive = () => {
    const blob = new Blob([JSON.stringify(activeGame, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeGame.id}-pack.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyPrompt = () => {
    const prompt = `Добавь новый игровой пак в src/data/games/ для игры <НАЗВАНИЕ ИГРЫ> по схеме из GAME_PACK_SCHEMA.md: сделай интерактивную таблицу <ТЕМА> и подключи в src/data/games/index.ts.`
    navigator.clipboard?.writeText(prompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Управление пакетами игр"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileCode size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Пакеты игр — Импорт / Экспорт
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Quick Actions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="text-xs font-semibold text-[var(--text-primary)]">Экспорт текущего пака</div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Сохранить «{activeGame.name}» в JSON как резервную копию или шаблон.
              </p>
              <button
                type="button"
                onClick={handleExportActive}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <DownloadSimple size={14} aria-hidden="true" />
                <span>Скачать {activeGame.id}-pack.json</span>
              </button>
            </div>

            <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5">
              <div className="text-xs font-semibold text-[var(--accent)]">Добавление игр через ИИ</div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Все игры лежат модульно в <code className="font-mono text-[var(--text-primary)]">src/data/games/</code>. Просто попросите добавить новую игру!
              </p>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:brightness-110"
              >
                {copied ? <Check size={14} weight="bold" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copied ? 'Промпт скопирован' : 'Скопировать шаблон запроса'}</span>
              </button>
            </div>
          </div>

          {/* Custom Imported Packs */}
          {customGames.length > 0 && (
            <div>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Импортированные пакеты ({customGames.length})
              </h3>
              <div className="space-y-1.5">
                {customGames.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{g.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {g.guides.length} гайдов · ID: {g.id}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomGame(g.id)}
                      aria-label={`Удалить ${g.name}`}
                      className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--badge-danger-bg)] hover:text-[var(--badge-danger-fg)]"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Paste JSON Importer */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="pack-json-input" className="text-xs font-semibold text-[var(--text-primary)]">
                Импорт пака из JSON
              </label>
              <button
                type="button"
                onClick={() => setJsonText(JSON.stringify(SAMPLE_PACK, null, 2))}
                className="cursor-pointer text-[11px] text-[var(--accent)] hover:underline"
              >
                Вставить пример (Minecraft)
              </button>
            </div>
            <textarea
              id="pack-json-input"
              rows={8}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='Вставьте JSON объекта GamePack...'
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-[var(--badge-danger-fg)]">{error}</p>}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={!jsonText.trim()}
                onClick={handleImport}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UploadSimple size={14} aria-hidden="true" />
                <span>Импортировать пак</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
