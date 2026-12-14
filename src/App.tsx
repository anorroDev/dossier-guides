import {
  CornersIn,
  CornersOut,
  MagnifyingGlass,
  Moon,
  SidebarSimple,
  Sun,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { EntityDetailView } from './components/guides/EntityDetailView'
import { GuideRenderer } from './components/guides/GuideRenderer'
import { HomeView } from './components/home/HomeView'
import { CommandPalette, type SearchHit } from './components/layout/CommandPalette'
import { Sidebar } from './components/layout/Sidebar'
import { GamePackModal } from './components/modals/GamePackModal'
import { HotkeysModal } from './components/modals/HotkeysModal'
import { BUILTIN_GAME_PACKS } from './data/games'
import { cn } from './lib/cn'
import { buildEntityGraph } from './lib/entityGraph'
import { VIEW_TRANSITION } from './lib/motion'
import { buildHashUrl, parseHashUrl, type AppRoute } from './lib/router'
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

  // Parse initial route directly from window.location.hash (supports deep-links & Electron file://)
  const initialRoute = useMemo(() => parseHashUrl(window.location.hash, games), [])

  const [viewMode, setViewMode] = useState<'home' | 'guide'>(() =>
    initialRoute.view === 'home' ? 'home' : 'guide'
  )
  const [activeGameId, setActiveGameId] = useState<string>(() =>
    initialRoute.view === 'home' ? games[0].id : initialRoute.gameId
  )
  const [activeGuideId, setActiveGuideId] = useState<string>(() => {
    if (initialRoute.view === 'guide') return initialRoute.guideId
    if (initialRoute.view === 'entity') {
      const g = games.find((x) => x.id === initialRoute.gameId)
      const ent = g?.entities?.find((e) => e.id === initialRoute.entityId)
      return ent?.primaryGuideId ?? g?.guides[0].id ?? 'dayz-weapons'
    }
    return 'dayz-weapons'
  })
  const [activeCategory, setActiveCategory] = useState<string>(() =>
    initialRoute.view === 'guide' && initialRoute.category ? initialRoute.category : 'all'
  )
  const [activeEntityId, setActiveEntityId] = useState<string | null>(() =>
    initialRoute.view === 'entity' ? initialRoute.entityId : null
  )
  const [focusRowId, setFocusRowId] = useState<string | null>(() =>
    initialRoute.view === 'guide' && initialRoute.rowId ? initialRoute.rowId : null
  )

  const [sidebarOpen, setSidebarOpen] = useLocalStorage<boolean>('dossier:sidebar-open', true)
  const [compactMode, setCompactMode] = useLocalStorage<boolean>('dossier:compact-mode', false)
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('dossier:theme', 'dark')
  const [starredIds, setStarredIds] = useLocalStorage<string[]>('dossier:starred-items-v2', [
    'sval',
    'aur-ax',
    'm4-a1',
  ])
  const [notes, setNotes] = useLocalStorage<Record<string, string>>('dossier:item-notes', {})
  const [checkedItems, setCheckedItems] = useLocalStorage<string[]>('dossier:checked-items', [])
  const [compareIds, setCompareIds] = useState<string[]>([])

  const [paletteOpen, setPaletteOpen] = useState(false)
  const [packModalOpen, setPackModalOpen] = useState(false)
  const [hotkeysOpen, setHotkeysOpen] = useState(false)

  const activeGame = useMemo(
    () => games.find((g) => g.id === activeGameId) ?? games[0],
    [games, activeGameId]
  )

  const activeGuide = useMemo(
    () => activeGame.guides.find((gu) => gu.id === activeGuideId) ?? activeGame.guides[0],
    [activeGame, activeGuideId]
  )

  const entityGraph = useMemo(
    () => buildEntityGraph(activeGame.entities, activeGame.entityTypes),
    [activeGame.entities, activeGame.entityTypes]
  )

  const activeEntity = useMemo(
    () => (activeEntityId ? entityGraph.byId.get(activeEntityId) ?? null : null),
    [activeEntityId, entityGraph]
  )

  // Push clean hash URL whenever route changes
  const pushRoute = useCallback((route: AppRoute) => {
    const nextHash = buildHashUrl(route)
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
  }, [])

  // Apply parsed hash route to React state (for browser Back/Forward or manual URL edits)
  const applyParsedRoute = useCallback(
    (parsed: AppRoute) => {
      if (parsed.view === 'home') {
        setViewMode('home')
        setActiveEntityId(null)
        setFocusRowId(null)
        setActiveCategory('all')
        return
      }
      if (parsed.view === 'entity') {
        const g = games.find((x) => x.id === parsed.gameId) ?? games[0]
        const ent = g.entities?.find((e) => e.id === parsed.entityId)
        setActiveGameId(g.id)
        if (ent?.primaryGuideId) setActiveGuideId(ent.primaryGuideId)
        setViewMode('guide')
        setActiveEntityId(parsed.entityId)
        setFocusRowId(null)
        return
      }
      setActiveGameId(parsed.gameId)
      setActiveGuideId(parsed.guideId)
      setViewMode('guide')
      setActiveEntityId(null)
      setActiveCategory(parsed.category ?? 'all')
      setFocusRowId(parsed.rowId ?? null)
    },
    [games]
  )

  // Listen to browser Back / Forward (hashchange)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashUrl(window.location.hash, games)
      applyParsedRoute(parsed)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [games, applyParsedRoute])

  // Ensure initial hash is canonical (#/ if empty)
  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/')
    }
  }, [])

  // Dynamic document title matching current route
  useEffect(() => {
    if (viewMode === 'home') {
      document.title = 'DOSSIER — Интерактивные игровые таблицы и гайды'
    } else if (activeEntity) {
      document.title = `${activeEntity.name} — ${activeGame.name} · DOSSIER`
    } else {
      const guideTitle = activeGuide.shortTitle ?? activeGuide.title
      document.title = `${guideTitle} — ${activeGame.name} · DOSSIER`
    }
  }, [viewMode, activeGame.name, activeGuide, activeEntity])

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

  useEffect(() => {
    const root = document.documentElement
    const accent = activeGame.accent
    root.style.setProperty('--accent', accent)
    root.style.setProperty('--accent-soft', hexToRgba(accent, theme === 'dark' ? 0.14 : 0.12))
    root.style.setProperty('--accent-border', hexToRgba(accent, theme === 'dark' ? 0.38 : 0.42))
  }, [activeGame.accent, theme])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'л')) {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'b' || e.key.toLowerCase() === 'и')) {
        e.preventDefault()
        setSidebarOpen((v) => !v)
      } else if (e.key === '?') {
        const target = e.target as HTMLElement | null
        const isInput =
          target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
        if (!isInput) {
          e.preventDefault()
          setHotkeysOpen((v) => !v)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setSidebarOpen])

  const handleGoHome = () => {
    setViewMode('home')
    setActiveEntityId(null)
    setFocusRowId(null)
    setActiveCategory('all')
    pushRoute({ view: 'home' })
  }

  const handleSelectGame = (gameId: string, guideId?: string) => {
    const target = games.find((g) => g.id === gameId)
    if (!target) return
    const chosenGuide =
      (guideId ? target.guides.find((g) => g.id === guideId) : undefined) ??
      target.guides.find((g) => g.kind !== 'map') ??
      target.guides[0]
    setActiveGameId(target.id)
    setActiveGuideId(chosenGuide.id)
    setViewMode('guide')
    setActiveEntityId(null)
    setFocusRowId(null)
    setActiveCategory('all')
    setCompareIds([])
    pushRoute({ view: 'guide', gameId: target.id, guideId: chosenGuide.id })
  }

  const handleSelectGuide = (gameId: string, guideId: string) => {
    setActiveGameId(gameId)
    setActiveGuideId(guideId)
    setViewMode('guide')
    setActiveEntityId(null)
    setFocusRowId(null)
    setActiveCategory('all')
    pushRoute({ view: 'guide', gameId, guideId })
  }

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat)
    setFocusRowId(null)
    pushRoute({ view: 'guide', gameId: activeGame.id, guideId: activeGuide.id, category: cat })
  }

  const handleFocusRowChange = (rowId: string | null) => {
    setFocusRowId(rowId)
    pushRoute({
      view: 'guide',
      gameId: activeGame.id,
      guideId: activeGuide.id,
      category: rowId ? undefined : activeCategory,
      rowId: rowId ?? undefined,
    })
  }

  const handleOpenEntity = (entityId: string, gameId?: string) => {
    const targetGame = gameId ? games.find((g) => g.id === gameId) ?? activeGame : activeGame
    if (gameId) setActiveGameId(targetGame.id)
    const ent = targetGame.entities?.find((e) => e.id === entityId)
    if (ent?.primaryGuideId) {
      setActiveGuideId(ent.primaryGuideId)
    }
    setViewMode('guide')
    setActiveEntityId(entityId)
    setFocusRowId(null)
    pushRoute({ view: 'entity', gameId: targetGame.id, entityId })
  }

  const handleBackFromEntity = () => {
    setActiveEntityId(null)
    pushRoute({
      view: 'guide',
      gameId: activeGame.id,
      guideId: activeGuide.id,
      category: activeCategory,
    })
  }

  const handleSearchHit = (hit: SearchHit) => {
    setActiveGameId(hit.gameId)
    setActiveGuideId(hit.guideId)
    setViewMode('guide')
    setActiveCategory('all')
    if (hit.entityId) {
      setActiveEntityId(hit.entityId)
      setFocusRowId(null)
      pushRoute({ view: 'entity', gameId: hit.gameId, entityId: hit.entityId })
    } else {
      setActiveEntityId(null)
      setFocusRowId(hit.rowId ?? null)
      pushRoute({ view: 'guide', gameId: hit.gameId, guideId: hit.guideId, rowId: hit.rowId })
    }
  }

  const handleToggleStar = (id: string) => {
    setStarredIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 4) return prev
      return [...prev, id]
    })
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
    setViewMode('guide')
    setActiveEntityId(null)
    pushRoute({ view: 'guide', gameId: pack.id, guideId: pack.guides[0].id })
  }

  const handleDeleteCustomGame = (id: string) => {
    setCustomGames((prev) => prev.filter((g) => g.id !== id))
    if (activeGameId === id) {
      setActiveGameId(BUILTIN_GAME_PACKS[0].id)
      setActiveGuideId('dayz-weapons')
      setActiveEntityId(null)
      setViewMode('home')
      pushRoute({ view: 'home' })
    }
  }

  const currentViewKey =
    viewMode === 'home'
      ? 'home'
      : activeEntity
        ? `entity:${activeEntity.id}`
        : `guide:${activeGame.id}:${activeGuide.id}`

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Top Desktop / Electron-Ready Titlebar */}
        <header className="app-drag-region flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-3">
          {/* Left: Sidebar Toggle + Brand + Interactive Breadcrumbs */}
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

            <button
              type="button"
              onClick={handleGoHome}
              title="На главную (панели игр)"
              className="flex cursor-pointer items-center gap-2"
            >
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
            </button>

            {viewMode === 'home' ? (
              <>
                <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
                <span className="hidden sm:inline text-xs text-[var(--text-muted)]">Главная</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
                <button
                  type="button"
                  onClick={() => handleSelectGame(activeGame.id)}
                  className="hidden sm:inline-flex cursor-pointer items-center gap-1.5 truncate text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {activeGame.logo ? (
                    <img
                      src={activeGame.logo}
                      alt={activeGame.name}
                      className="h-3.5 w-auto object-contain opacity-90 [html.light_&]:invert"
                    />
                  ) : (
                    <span>{activeGame.name}</span>
                  )}
                </button>
                <span className="hidden md:inline text-[var(--border-strong)]">/</span>
                <button
                  type="button"
                  onClick={handleBackFromEntity}
                  className={cn(
                    'hidden md:inline cursor-pointer truncate text-xs transition-colors',
                    activeEntity
                      ? 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {activeGuide.shortTitle ?? activeGuide.title}
                </button>
                {activeEntity && (
                  <>
                    <span className="hidden md:inline text-[var(--border-strong)]">/</span>
                    <span className="hidden md:inline truncate text-xs font-semibold text-[var(--accent)]">
                      {activeEntity.name}
                    </span>
                  </>
                )}
              </>
            )}
          </div>

          {/* Center: Smart Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="app-no-drag flex w-full max-w-sm cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
          >
            <span className="flex items-center gap-2 truncate">
              <MagnifyingGlass size={13} aria-hidden="true" />
              <span className="truncate">Поиск: SVAL, калаш, ATOG, карта...</span>
            </span>
            <kbd className="hidden sm:inline rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              Ctrl K
            </kbd>
          </button>

          {/* Right: Overlay Mode + Theme */}
          <div className="app-no-drag flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const next = !compactMode
                setCompactMode(next)
                if (next) setSidebarOpen(false)
              }}
              aria-pressed={compactMode}
              title="Компактный режим (для второго монитора / Electron оверлея)"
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
              viewMode={viewMode}
              activeGameId={activeGame.id}
              activeGuideId={activeGuide.id}
              activeEntityId={activeEntityId}
              starredIds={starredIds}
              onGoHome={handleGoHome}
              onSelectGame={(id) => handleSelectGame(id)}
              onSelectGuide={handleSelectGuide}
              onSelectEntity={(id) => handleOpenEntity(id)}
              onOpenPackManager={() => setPackModalOpen(true)}
              onOpenHotkeys={() => setHotkeysOpen(true)}
            />
          )}

          <main className="min-w-0 flex-1 overflow-hidden bg-[var(--bg-canvas)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentViewKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={VIEW_TRANSITION}
                className="h-full w-full"
              >
                {viewMode === 'home' ? (
                  <HomeView
                    games={games}
                    starredIds={starredIds}
                    onOpenGame={handleSelectGame}
                    onOpenEntity={(gameId, entityId) => handleOpenEntity(entityId, gameId)}
                    onOpenSearch={() => setPaletteOpen(true)}
                    onOpenPackManager={() => setPackModalOpen(true)}
                  />
                ) : activeEntity ? (
                  <EntityDetailView
                    key={activeEntity.id}
                    entity={activeEntity}
                    graph={entityGraph}
                    isStarred={starredIds.includes(activeEntity.id)}
                    isCompared={compareIds.includes(activeEntity.id)}
                    canCompare={activeEntity.type !== 'item'}
                    note={notes[activeEntity.id] ?? ''}
                    onSaveNote={(text) => handleSaveNote(activeEntity.id, text)}
                    onToggleStar={() => handleToggleStar(activeEntity.id)}
                    onToggleCompare={() => handleToggleCompare(activeEntity.id)}
                    onOpenEntity={(id) => handleOpenEntity(id)}
                    onBack={handleBackFromEntity}
                  />
                ) : (
                  <GuideRenderer
                    guide={activeGuide}
                    compactMode={compactMode}
                    starredIds={starredIds}
                    onToggleStar={handleToggleStar}
                    notes={notes}
                    onSaveNote={handleSaveNote}
                    compareIds={compareIds}
                    onToggleCompare={handleToggleCompare}
                    onClearCompare={() => setCompareIds([])}
                    onOpenEntity={activeGame.entities?.length ? (id) => handleOpenEntity(id) : undefined}
                    checkedIds={checkedItems}
                    onToggleCheck={handleToggleCheck}
                    onResetChecks={handleResetChecks}
                    activeCategory={activeCategory}
                    onCategoryChange={handleCategoryChange}
                    focusRowId={focusRowId}
                    onFocusRowChange={handleFocusRowChange}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Animated Modals */}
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

        <HotkeysModal open={hotkeysOpen} onClose={() => setHotkeysOpen(false)} />
      </div>
    </MotionConfig>
  )
}

export default App
