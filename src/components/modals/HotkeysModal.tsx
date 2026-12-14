import { Keyboard, X } from '@phosphor-icons/react'
import { useEffect } from 'react'

interface HotkeysModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Глобальный поиск по всем играм, предметам и синонимам' },
  { keys: ['Ctrl', 'B'], desc: 'Скрыть / показать боковую панель' },
  { keys: ['/'], desc: 'Фокус на поиск внутри текущей таблицы' },
  { keys: ['C'], desc: 'Добавить / убрать открытый предмет в сравнение' },
  { keys: ['F'], desc: 'Добавить / убрать открытый предмет в избранное' },
  { keys: ['N'], desc: 'Перейти к личной заметке предмета' },
  { keys: ['Esc'], desc: 'Закрыть окно / вернуться к таблице / сбросить линейку на карте' },
  { keys: ['?'], desc: 'Открыть эту справку по клавишам' },
]

export function HotkeysModal({ open, onClose }: HotkeysModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Горячие клавиши"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Keyboard size={17} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Горячие клавиши</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] px-5 py-2">
          {SHORTCUTS.map((s) => (
            <div key={s.desc} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-xs text-[var(--text-secondary)]">{s.desc}</span>
              <div className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
