import {
  AirplaneTilt,
  Anchor,
  ArrowCounterClockwise,
  Biohazard,
  Buildings,
  Crosshair,
  MagnifyingGlass,
  Ruler,
  SlidersHorizontal,
  Translate,
  X,
} from '@phosphor-icons/react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { getQueryVariants, smartMatch } from '../../lib/search'
import { useLocalStorage } from '../../lib/storage'
import type { MapGuide } from '../../types/guide'

interface ZonesData {
  world: number
  places: { n: string; l: string; x: number; y: number; k: string }[]
  heli: [number, number][]
  buildings: [number, number, number][]
  presets: {
    id: string
    zones: Record<string, number[][][][]>
    toxic: {
      polygons?: number[][][][]
      circles?: { x: number; y: number; r: number }[]
    }
    boats: [number, number][]
  }[]
}

const TIER_META: Record<string, { label: string; color: string }> = {
  t1: { label: 'Тир 1 (Берег)', color: '#4ade80' },
  t2: { label: 'Тир 2', color: '#facc15' },
  t3: { label: 'Тир 3', color: '#fb923c' },
  t4: { label: 'Тир 4 (Топ)', color: '#ef4444' },
  t5: { label: 'Тир 5 (Askold)', color: '#c084fc' },
  unique: { label: 'Особые зоны', color: '#38bdf8' },
}

const BUILDING_TYPES = [
  { bit: 1, label: 'Военные', count: 433, color: '#ef4444' },
  { bit: 2, label: 'Медицина', count: 38, color: '#38bdf8' },
  { bit: 4, label: 'Полиция', count: 56, color: '#60a5fa' },
  { bit: 8, label: 'Пожарные', count: 21, color: '#fb923c' },
  { bit: 16, label: 'Охота', count: 604, color: '#4ade80' },
  { bit: 32, label: 'Промышленные', count: 4936, color: '#a1a1aa' },
]

function decodeBuildingMask(mask: number): string {
  const names: string[] = []
  for (const t of BUILDING_TYPES) {
    if ((mask & t.bit) !== 0) names.push(t.label)
  }
  return names.join(', ')
}

function primaryBuildingColor(mask: number): string {
  for (const t of BUILDING_TYPES) {
    if ((mask & t.bit) !== 0) return t.color
  }
  return '#a1a1aa'
}

interface ChernarusMapViewProps {
  guide: MapGuide
  compactMode: boolean
}

export function ChernarusMapView({ guide, compactMode }: ChernarusMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const basemapLayerRef = useRef<L.ImageOverlay | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const placesLayerRef = useRef<L.LayerGroup | null>(null)
  const heliLayerRef = useRef<L.LayerGroup | null>(null)
  const boatsLayerRef = useRef<L.LayerGroup | null>(null)
  const buildingsLayerRef = useRef<L.LayerGroup | null>(null)
  const rulerLayerRef = useRef<L.LayerGroup | null>(null)
  const canvasRendererRef = useRef<L.Canvas | null>(null)

  const [zonesData, setZonesData] = useState<ZonesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [basemapId, setBasemapId] = useLocalStorage<string>('dossier:map-basemap', 'topo')
  const [presetId, setPresetId] = useLocalStorage<string>('dossier:map-preset', 'askold')
  const [enabledTiers, setEnabledTiers] = useState<string[]>(['t1', 't2', 't3', 't4', 't5', 'unique'])
  const [showToxic, setShowToxic] = useState(true)
  const [zoneOpacity, setZoneOpacity] = useState(0.28)
  const [showPlaces, setShowPlaces] = useState(true)
  const [useLatin, setUseLatin] = useState(false)
  const [showHeli, setShowHeli] = useState(true)
  const [showBoats, setShowBoats] = useState(false)
  const [buildingBits, setBuildingBits] = useState<number[]>([1, 2, 4, 8])
  const [panelOpen, setPanelOpen] = useState(!compactMode)
  const [placeQuery, setPlaceQuery] = useState('')
  const [zoomLevel, setZoomLevel] = useState(-4)

  // Cursor coords & ruler state
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null)
  const [rulerActive, setRulerActive] = useState(false)
  const [rulerPoints, setRulerPoints] = useState<[number, number][]>([])
  const rulerActiveRef = useRef(rulerActive)
  rulerActiveRef.current = rulerActive

  // Fetch zones.json lazily on mount
  useEffect(() => {
    let alive = true
    setLoading(true)
    fetch(guide.zonesUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<ZonesData>
      })
      .then((data) => {
        if (alive) {
          setZonesData(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Ошибка загрузки данных карты')
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [guide.zonesUrl])

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const world = guide.worldSize
    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [world, world],
    ]

    const map = L.map(containerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -5,
      maxZoom: 1,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      attributionControl: false,
      preferCanvas: true,
      maxBounds: [
        [-2500, -2500],
        [world + 2500, world + 2500],
      ],
    })

    const renderer = L.canvas({ padding: 0.5 })
    canvasRendererRef.current = renderer

    map.fitBounds(bounds)
    setZoomLevel(map.getZoom())

    zonesLayerRef.current = L.layerGroup().addTo(map)
    buildingsLayerRef.current = L.layerGroup().addTo(map)
    heliLayerRef.current = L.layerGroup().addTo(map)
    boatsLayerRef.current = L.layerGroup().addTo(map)
    placesLayerRef.current = L.layerGroup().addTo(map)
    rulerLayerRef.current = L.layerGroup().addTo(map)

    map.on('zoomend', () => setZoomLevel(map.getZoom()))
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      const x = Math.round(e.latlng.lng)
      const y = Math.round(e.latlng.lat)
      if (x >= 0 && x <= world && y >= 0 && y <= world) {
        setCursorCoords({ x, y })
      } else {
        setCursorCoords(null)
      }
    })
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!rulerActiveRef.current) return
      const x = Math.round(e.latlng.lng)
      const y = Math.round(e.latlng.lat)
      setRulerPoints((prev) => [...prev, [y, x]])
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [guide.worldSize])

  // Esc clears ruler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (rulerActive || rulerPoints.length > 0)) {
        setRulerPoints([])
        setRulerActive(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rulerActive, rulerPoints.length])

  // Swap Basemap ImageOverlay
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const bm = guide.basemaps.find((b) => b.id === basemapId) ?? guide.basemaps[0]
    if (!bm) return

    if (basemapLayerRef.current) {
      map.removeLayer(basemapLayerRef.current)
    }
    const overlay = L.imageOverlay(bm.url, [
      [0, 0],
      [guide.worldSize, guide.worldSize],
    ])
    overlay.addTo(map)
    overlay.bringToBack()
    basemapLayerRef.current = overlay
  }, [basemapId, guide.basemaps, guide.worldSize])

  // Current Preset
  const currentPreset = useMemo(() => {
    if (!zonesData) return null
    return zonesData.presets.find((p) => p.id === presetId) ?? zonesData.presets[0] ?? null
  }, [zonesData, presetId])

  // Draw Loot Zones & Toxic Zones
  useEffect(() => {
    const group = zonesLayerRef.current
    const renderer = canvasRendererRef.current
    if (!group || !renderer || !currentPreset) return
    group.clearLayers()

    for (const [tierKey, polygons] of Object.entries(currentPreset.zones)) {
      if (!enabledTiers.includes(tierKey)) continue
      const meta = TIER_META[tierKey] ?? { label: tierKey, color: '#e09f3e' }
      for (const poly of polygons) {
        // poly is array of rings: [[[x, y], ...], ...]; Leaflet CRS.Simple uses [y, x]
        const latlngs = poly.map((ring) => ring.map(([x, y]) => [y, x] as L.LatLngTuple))
        const layer = L.polygon(latlngs, {
          renderer,
          color: meta.color,
          weight: 1.2,
          opacity: Math.min(0.9, zoneOpacity + 0.35),
          fillColor: meta.color,
          fillOpacity: zoneOpacity,
        })
        layer.bindTooltip(meta.label, { sticky: true, direction: 'top', className: 'dossier-map-tip' })
        layer.addTo(group)
      }
    }

    if (showToxic && currentPreset.toxic) {
      if (currentPreset.toxic.polygons) {
        for (const poly of currentPreset.toxic.polygons) {
          const latlngs = poly.map((ring) => ring.map(([x, y]) => [y, x] as L.LatLngTuple))
          const layer = L.polygon(latlngs, {
            renderer,
            color: '#a3e635',
            weight: 2,
            dashArray: '5 4',
            fillColor: '#84cc16',
            fillOpacity: Math.min(0.55, zoneOpacity + 0.15),
          })
          layer.bindTooltip('Токсичная зона PO-X', { sticky: true, className: 'dossier-map-tip' })
          layer.addTo(group)
        }
      }
      if (currentPreset.toxic.circles) {
        for (const c of currentPreset.toxic.circles) {
          const circle = L.circle([c.y, c.x], {
            renderer,
            radius: c.r,
            color: '#a3e635',
            weight: 2,
            dashArray: '5 4',
            fillColor: '#84cc16',
            fillOpacity: Math.min(0.55, zoneOpacity + 0.18),
          })
          circle.bindTooltip(`Токсичная зона PO-X (R=${c.r} м)`, { sticky: true, className: 'dossier-map-tip' })
          circle.addTo(group)
        }
      }
    }
  }, [currentPreset, enabledTiers, showToxic, zoneOpacity])

  // Draw Buildings (6,081 points on Canvas renderer!)
  useEffect(() => {
    const group = buildingsLayerRef.current
    const renderer = canvasRendererRef.current
    if (!group || !renderer || !zonesData) return
    group.clearLayers()

    const activeMask = buildingBits.reduce((acc, b) => acc | b, 0)
    if (activeMask === 0) return

    const radius = zoomLevel >= -2 ? 4.5 : zoomLevel >= -3.5 ? 3 : 2.2

    for (const [x, y, mask] of zonesData.buildings) {
      if ((mask & activeMask) === 0) continue
      const filteredMask = mask & activeMask
      const marker = L.circleMarker([y, x], {
        renderer,
        radius,
        color: '#0b0c0e',
        weight: 0.7,
        fillColor: primaryBuildingColor(filteredMask),
        fillOpacity: 0.88,
      })
      marker.bindTooltip(`${decodeBuildingMask(mask)} (${x}, ${y})`, {
        direction: 'top',
        className: 'dossier-map-tip',
      })
      marker.addTo(group)
    }
  }, [zonesData, buildingBits, zoomLevel])

  // Draw Heli Crashes (95)
  useEffect(() => {
    const group = heliLayerRef.current
    const renderer = canvasRendererRef.current
    if (!group || !renderer || !zonesData) return
    group.clearLayers()
    if (!showHeli) return

    for (const [x, y] of zonesData.heli) {
      const m = L.circleMarker([y, x], {
        renderer,
        radius: 5,
        color: '#0b0c0e',
        weight: 1.5,
        fillColor: '#f59e0b',
        fillOpacity: 0.95,
      })
      m.bindTooltip(`Крушение вертолёта (${x}, ${y})`, { direction: 'top', className: 'dossier-map-tip' })
      m.addTo(group)
    }
  }, [zonesData, showHeli])

  // Draw Boats
  useEffect(() => {
    const group = boatsLayerRef.current
    const renderer = canvasRendererRef.current
    if (!group || !renderer || !currentPreset) return
    group.clearLayers()
    if (!showBoats) return

    for (const [x, y] of currentPreset.boats) {
      const m = L.circleMarker([y, x], {
        renderer,
        radius: 4.5,
        color: '#0b0c0e',
        weight: 1.2,
        fillColor: '#38bdf8',
        fillOpacity: 0.95,
      })
      m.bindTooltip(`Лодка (${x}, ${y})`, { direction: 'top', className: 'dossier-map-tip' })
      m.addTo(group)
    }
  }, [currentPreset, showBoats])

  // Draw Places Labels (zoom-aware)
  useEffect(() => {
    const group = placesLayerRef.current
    if (!group || !zonesData) return
    group.clearLayers()
    if (!showPlaces) return

    for (const pl of zonesData.places) {
      const isMajor = pl.k === 'capital' || pl.k === 'city' || pl.k === 'airfield' || pl.k === 'military'
      const isMid = pl.k === 'village' || pl.k === 'camp'
      if (!isMajor && zoomLevel < -3.25) continue
      if (!isMajor && !isMid && zoomLevel < -2.25) continue

      const text = useLatin ? pl.l : pl.n
      const isMil = pl.k === 'military' || pl.k === 'airfield'
      const cls = isMil
        ? 'dossier-place-mil'
        : pl.k === 'capital' || pl.k === 'city'
          ? 'dossier-place-city'
          : 'dossier-place-minor'

      const icon = L.divIcon({
        className: 'dossier-place-wrap',
        html: `<span class="${cls}">${isMil ? '◆ ' : ''}${text}</span>`,
        iconSize: [0, 0],
      })
      L.marker([pl.y, pl.x], { icon, interactive: false }).addTo(group)
    }
  }, [zonesData, showPlaces, useLatin, zoomLevel])

  // Draw Ruler Polyline & Waypoints
  useEffect(() => {
    const group = rulerLayerRef.current
    if (!group) return
    group.clearLayers()
    if (rulerPoints.length === 0) return

    const pts = [...rulerPoints]
    if (rulerActive && cursorCoords) {
      pts.push([cursorCoords.y, cursorCoords.x])
    }

    if (pts.length >= 2) {
      L.polyline(pts, {
        color: '#e09f3e',
        weight: 2.5,
        dashArray: '6 5',
      }).addTo(group)
    }

    for (const [y, x] of rulerPoints) {
      L.circleMarker([y, x], {
        radius: 4.5,
        color: '#0b0c0e',
        weight: 1.5,
        fillColor: '#e09f3e',
        fillOpacity: 1,
      }).addTo(group)
    }
  }, [rulerPoints, rulerActive, cursorCoords])

  // Compute total ruler distance in DayZ meters
  const rulerDistance = useMemo(() => {
    const pts = [...rulerPoints]
    if (rulerActive && cursorCoords && pts.length > 0) {
      pts.push([cursorCoords.y, cursorCoords.x])
    }
    let dist = 0
    for (let i = 1; i < pts.length; i++) {
      const dy = pts[i][0] - pts[i - 1][0]
      const dx = pts[i][1] - pts[i - 1][1]
      dist += Math.hypot(dx, dy)
    }
    return Math.round(dist)
  }, [rulerPoints, rulerActive, cursorCoords])

  // Place quick search hits
  const placeHits = useMemo(() => {
    if (!zonesData || !placeQuery.trim()) return []
    const variants = getQueryVariants(placeQuery)
    return zonesData.places
      .filter((p) => smartMatch(variants, p.n, p.l))
      .slice(0, 8)
  }, [zonesData, placeQuery])

  const flyToPlace = (x: number, y: number) => {
    mapRef.current?.flyTo([y, x], -1.5, { duration: 0.6 })
    setPlaceQuery('')
  }

  const toggleTier = (key: string) => {
    setEnabledTiers((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]))
  }

  const toggleBuildingBit = (bit: number) => {
    setBuildingBits((prev) => (prev.includes(bit) ? prev.filter((b) => b !== bit) : [...prev, bit]))
  }

  const availableTiers = currentPreset ? Object.keys(currentPreset.zones) : []

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#0a0c0f]">
      {/* Map Canvas */}
      <div
        ref={containerRef}
        className={cn('h-full w-full flex-1', rulerActive && 'cursor-crosshair')}
      />

      {/* Loading / Error Banner */}
      {loading && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-[500] -translate-x-1/2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 py-2 text-xs text-[var(--text-primary)] shadow-xl">
          Загрузка слоёв Чернаруси (6 081 постройка, зоны лута)...
        </div>
      )}
      {error && (
        <div className="absolute left-1/2 top-4 z-[500] -translate-x-1/2 rounded-lg border border-[var(--badge-danger-border)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--badge-danger-fg)] shadow-xl">
          {error}
        </div>
      )}

      {/* Top-Left Floating Toolbar: Basemap Switcher + Ruler (offset right of Leaflet +/- zoom) */}
      <div className="absolute left-12 top-2.5 z-[450] flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-0.5 shadow-lg backdrop-blur-sm">
          {guide.basemaps.map((bm) => (
            <button
              key={bm.id}
              type="button"
              onClick={() => setBasemapId(bm.id)}
              className={cn(
                'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                basemapId === bm.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {bm.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (rulerActive) {
              setRulerActive(false)
            } else {
              setRulerActive(true)
            }
          }}
          aria-pressed={rulerActive}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-sm transition-colors',
            rulerActive
              ? 'border-[var(--accent-border)] bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'border-[var(--border-default)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          )}
        >
          <Ruler size={14} aria-hidden="true" />
          <span>Линейка</span>
        </button>

        {(rulerActive || rulerPoints.length > 0) && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-xs shadow-lg backdrop-blur-sm">
            <span className="font-mono font-semibold tabular-nums text-[var(--accent)]">
              {rulerDistance.toLocaleString('ru-RU')} м
            </span>
            {rulerDistance > 0 && (
              <span className="text-[11px] text-[var(--text-muted)]">
                (~{Math.max(1, Math.round(rulerDistance / 360))} мин бегом)
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setRulerPoints([])
                setRulerActive(false)
              }}
              className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              title="Сбросить линейку (Esc)"
            >
              <ArrowCounterClockwise size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Bottom-Left Coordinates HUD */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[450] flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]/90 px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-primary)] shadow-lg backdrop-blur-sm">
        <Crosshair size={13} className="text-[var(--accent)]" aria-hidden="true" />
        {cursorCoords ? (
          <span>
            X: {cursorCoords.x.toLocaleString('ru-RU')} · Y: {cursorCoords.y.toLocaleString('ru-RU')}
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">Наведите на карту</span>
        )}
      </div>

      {/* Right Floating Layers & Search Panel */}
      <div className="absolute right-3 top-3 z-[450] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-sm hover:border-[var(--border-strong)]"
        >
          <SlidersHorizontal size={14} className="text-[var(--accent)]" aria-hidden="true" />
          <span>Слои и зоны</span>
        </button>

        {panelOpen && (
          <div className="max-h-[calc(100vh-110px)] w-72 space-y-4 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-3.5 shadow-2xl backdrop-blur-md">
            {/* Fly to Place Search */}
            <div className="relative">
              <MagnifyingGlass
                size={13}
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                placeholder="Найти город, базу (СЗ, Тисы)..."
                className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {placeQuery && (
                <button
                  type="button"
                  onClick={() => setPlaceQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X size={12} />
                </button>
              )}
              {placeHits.length > 0 && (
                <div className="mt-1 max-h-44 overflow-y-auto rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1 shadow-xl">
                  {placeHits.map((pl) => (
                    <button
                      key={`${pl.n}-${pl.x}-${pl.y}`}
                      type="button"
                      onClick={() => flyToPlace(pl.x, pl.y)}
                      className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <span className="truncate">{useLatin ? pl.l : pl.n}</span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {pl.x},{pl.y}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Preset Switcher: Askold vs Official */}
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Набор зон лута
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-canvas)] p-1">
                <button
                  type="button"
                  onClick={() => setPresetId('askold')}
                  className={cn(
                    'cursor-pointer rounded-md py-1 text-xs font-medium transition-colors',
                    presetId === 'askold'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  Askold (T1–T5)
                </button>
                <button
                  type="button"
                  onClick={() => setPresetId('official')}
                  className={cn(
                    'cursor-pointer rounded-md py-1 text-xs font-medium transition-colors',
                    presetId === 'official'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  Official (T1–T4)
                </button>
              </div>
            </div>

            {/* Loot Tiers + Opacity */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Зоны лута
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {Math.round(zoneOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.05}
                value={zoneOpacity}
                onChange={(e) => setZoneOpacity(parseFloat(e.target.value))}
                aria-label="Прозрачность зон лута"
                className="w-full accent-[var(--accent)]"
              />
              <div className="grid grid-cols-2 gap-1">
                {availableTiers.map((tierKey) => {
                  const meta = TIER_META[tierKey] ?? { label: tierKey, color: '#e09f3e' }
                  const on = enabledTiers.includes(tierKey)
                  return (
                    <button
                      key={tierKey}
                      type="button"
                      onClick={() => toggleTier(tierKey)}
                      className={cn(
                        'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-left text-[11px] transition-colors',
                        on
                          ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                      )}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color, opacity: on ? 1 : 0.3 }} />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setShowToxic((v) => !v)}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-left text-[11px] transition-colors',
                    showToxic
                      ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                  )}
                >
                  <Biohazard size={12} className="shrink-0 text-[#a3e635]" aria-hidden="true" />
                  <span className="truncate">Токсичка PO-X</span>
                </button>
              </div>
            </div>

            {/* Map Objects & Labels */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Объекты и подписи
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setShowPlaces((v) => !v)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded-md border px-2 py-1 text-[11px]',
                    showPlaces
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                  )}
                >
                  <span>Названия</span>
                  <span className="font-mono text-[10px]">202</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUseLatin((v) => !v)}
                  className="flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                >
                  <Translate size={12} aria-hidden="true" />
                  <span>{useLatin ? 'EN / Lat' : 'RU / Кир'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeli((v) => !v)}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]',
                    showHeli
                      ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                  )}
                >
                  <AirplaneTilt size={12} className="text-[#f59e0b]" aria-hidden="true" />
                  <span className="flex-1 text-left">Вертолёты</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">95</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBoats((v) => !v)}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]',
                    showBoats
                      ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                  )}
                >
                  <Anchor size={12} className="text-[#38bdf8]" aria-hidden="true" />
                  <span className="flex-1 text-left">Лодки</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {currentPreset?.boats.length ?? 0}
                  </span>
                </button>
              </div>
            </div>

            {/* Loot Buildings (6,081) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Buildings size={12} aria-hidden="true" />
                  <span>Постройки по луту</span>
                </span>
                {buildingBits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBuildingBits([])}
                    className="cursor-pointer text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Скрыть все
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {BUILDING_TYPES.map((bt) => {
                  const on = buildingBits.includes(bt.bit)
                  return (
                    <button
                      key={bt.bit}
                      type="button"
                      onClick={() => toggleBuildingBit(bt.bit)}
                      className={cn(
                        'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors',
                        on
                          ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-transparent bg-[var(--bg-canvas)]/50 text-[var(--text-muted)]'
                      )}
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: bt.color, opacity: on ? 1 : 0.3 }} />
                      <span className="truncate flex-1 text-left">{bt.label}</span>
                      <span className="font-mono text-[9px] text-[var(--text-muted)]">{bt.count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
