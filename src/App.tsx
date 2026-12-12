import {
  CornersIn,
  CornersOut,
  MagnifyingGlass,
  Moon,
  SidebarSimple,
  Sun,
} from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { GuideRenderer } from './components/guides/GuideRenderer'
import { CommandPalette, type SearchHit } from './components/layout/CommandPalette'
import { Sidebar } from './components/layout/Sidebar'
import { GamePackModal } from './components/modals/GamePackModal'
import { BUILTIN_GAME_PACKS } from './data/games'
import { cn } from './lib/cn'
import { useLocalStorage } from './lib/storage'
import type { GamePack } from './types/guide'

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(224, 159, 62, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function App() {
  const [customGames, setCustomGames] = useLocalStorage<GamePack[]>('dossier:custom-games', [])
  const games = useMemo(() => {
    const map = new Map<string, GamePack>()
    for (const g of BUILTIN_GAME_PACKS) map.set(g.id, g)
    for (const g of customGames) map.set(g.id, g)
    return [...map.values()]
  }, [customGames])

  const [activeGameId, setActiveGameId] = useLocalStorage<string>('dossier:active-game', 'dayz')
  const [activeGuideId, setActiveGuideId] = useLocalStorage<string>('dossier:active-guide', 'dayz-weapons')
  const [sidebarOpen, setSidebarOpen] = useLocalStorage<boolean>('dossier:sidebar-open', true)
  const [compactMode, setCompactMode] = useLocalStorage<boolean>('dossier:compact-mode', false)
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('dossier:theme', 'dark')
  const [pinnedGuides, setPinnedGuides] = useLocalStorage<string[]>('dossier:pinned-guides', [
    'dayz::dayz-weapons',
    'dayz::dayz-medical',
  ])
  const [starredRows, setStarredRows] = useLocalStorage<string[]>('dossier:starred-rows', [
    'ar-aur-ax',
    'rif-mosin',
    'pis-mk2',
  ])
  const [notes, setNotes] = useLocalStorage<Record<string, string>>('dossier:item-notes', {})
  const [checkedItems, setCheckedItems] = useLocalStorage<string[]>('dossier:checked-items', [])

  const [paletteOpen, setPaletteOpen] = useState(false)
  const [packModalOpen, setPackModalOpen] = useState(false)
  const [focusRowId, setFocusRowId] = useState<string | null>(null)

  const activeGame = useMemo(
    () => games.find((g) => g.id === activeGameId) ?? games[0],
    [games, activeGameId]
  )

  const activeGuide = useMemo(
    () => activeGame.guides.find((gu) => gu.id === activeGuideId) ?? activeGame.guides[0],
    [activeGame, activeGuideId]
  )

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') {
      root.classList.add('light')
      root.classList.remove('dark')
    } else {
      root.classList.add('dark')
      root.classList.remove('light')
    }
  }, [theme])

  // Apply per-game dynamic accent tokens
  useEffect(() => {
    const root = document.documentElement
    const accent = activeGame.accent
    root.style.setProperty('--accent', accent)
    root.style.setProperty('--accent-soft', hexToRgba(accent, theme === 'dark' ? 0.14 : 0.12))
    root.style.setProperty('--accent-border', hexToRgba(accent, theme === 'dark' ? 0.38 : 0.42))
  }, [activeGame.accent, theme])

  // Global keyboard shortcuts (Ctrl+K search, Ctrl+B toggle sidebar)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setSidebarOpen])

  const handleSelectGame = (gameId: string) => {
    const target = games.find((g) => g.id === gameId)
    if (!target) return
    setActiveGameId(target.id)
    setActiveGuideId(target.guides[0].id)
    setFocusRowId(null)
  }

  const handleSelectGuide = (gameId: string, guideId: string) => {
    setActiveGameId(gameId)
    setActiveGuideId(guideId)
    setFocusRowId(null)
  }

  const handleSearchHit = (hit: SearchHit) => {
    setActiveGameId(hit.gameId)
    setActiveGuideId(hit.guideId)
    setFocusRowId(hit.rowId ?? null)
  }

  const handleTogglePinGuide = (key: string) => {
    setPinnedGuides((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const handleToggleStarRow = (id: string) => {
    setStarredRows((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleSaveNote = (id: string, text: string) => {
    setNotes((prev) => ({ ...prev, [id]: text }))
  }

  const handleToggleCheck = (id: string) => {
    setCheckedItems((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleResetChecks = (ids: string[]) => {
    const set = new Set(ids)
    setCheckedItems((prev) => prev.filter((x) => !set.has(x)))
  }

  const handleImportGame = (pack: GamePack) => {
    setCustomGames((prev) => [...prev.filter((g) => g.id !== pack.id), pack])
    setActiveGameId(pack.id)
    setActiveGuideId(pack.guides[0].id)
  }

  const handleDeleteCustomGame = (id: string) => {
    setCustomGames((prev) => prev.filter((g) => g.id !== id))
    if (activeGameId === id) {
      setActiveGameId(BUILTIN_GAME_PACKS[0].id)
      setActiveGuideId(BUILTIN_GAME_PACKS[0].guides[0].id)
    }
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Desktop / Electron-Ready Utility Titlebar */}
      <header className="app-drag-region flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-3">
        {/* Left: Sidebar Toggle + Brand + Breadcrumb */}
        <div className="app-no-drag flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Скрыть/показать панель (Ctrl+B)"
            aria-label="Переключить боковую панель"
            aria-expanded={sidebarOpen}
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <SidebarSimple size={16} aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            <span
              className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold tracking-tighter"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              aria-hidden="true"
            >
              D
            </span>
            <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-primary)]">
              DOSSIER
            </span>
          </div>

          <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
          <span className="hidden sm:inline truncate text-xs font-medium text-[var(--text-secondary)]">
            {activeGame.name}
          </span>
          <span className="hidden md:inline text-[var(--border-strong)]">/</span>
          <span className="hidden md:inline truncate text-xs text-[var(--text-muted)]">
            {activeGuide.shortTitle ?? activeGuide.title}
          </span>
        </div>

        {/* Center: Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="app-no-drag flex w-full max-w-sm cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
        >
          <span className="flex items-center gap-2 truncate">
            <MagnifyingGlass size={13} aria-hidden="true" />
            <span className="truncate">Быстрый поиск по всем играм...</span>
          </span>
          <kbd className="hidden sm:inline rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            Ctrl K
          </kbd>
        </button>

        {/* Right: Compact Overlay Mode + Theme Toggle */}
        <div className="app-no-drag flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !compactMode
              setCompactMode(next)
              if (next) setSidebarOpen(false)
            }}
            aria-pressed={compactMode}
            title="Компактный режим (удобно для второго монитора / Electron оверлея)"
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
              compactMode
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            )}
          >
            {compactMode ? <CornersOut size={14} aria-hidden="true" /> : <CornersIn size={14} aria-hidden="true" />}
            <span className="hidden lg:inline">{compactMode ? 'Обычный' : 'Оверлей'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            games={games}
            activeGameId={activeGame.id}
            activeGuideId={activeGuide.id}
            pinnedGuideKeys={pinnedGuides}
            onSelectGame={handleSelectGame}
            onSelectGuide={handleSelectGuide}
            onTogglePinGuide={handleTogglePinGuide}
            onOpenPackManager={() => setPackModalOpen(true)}
          />
        )}

        <main className="min-w-0 flex-1 overflow-hidden bg-[var(--bg-canvas)]">
          <GuideRenderer
            guide={activeGuide}
            compactMode={compactMode}
            starredIds={starredRows}
            onToggleStar={handleToggleStarRow}
            notes={notes}
            onSaveNote={handleSaveNote}
            checkedIds={checkedItems}
            onToggleCheck={handleToggleCheck}
            onResetChecks={handleResetChecks}
            focusRowId={focusRowId}
            onClearFocusRow={() => setFocusRowId(null)}
          />
        </main>
      </div>

      {/* Modals */}
      <CommandPalette
        open={paletteOpen}
        games={games}
        onSelect={handleSearchHit}
        onClose={() => setPaletteOpen(false)}
      />

      <GamePackModal
        open={packModalOpen}
        activeGame={activeGame}
        customGames={customGames}
        onImportGame={handleImportGame}
        onDeleteCustomGame={handleDeleteCustomGame}
        onClose={() => setPackModalOpen(false)}
      />
    </div>
  )
}

export default App
