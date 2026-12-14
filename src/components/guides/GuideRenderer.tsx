import { lazy, Suspense } from 'react'
import type { Guide } from '../../types/guide'
import { ChecklistView } from './ChecklistView'
import { RecipeWorkbench } from './RecipeWorkbench'
import { ReferenceGridView } from './ReferenceGridView'
import { TacticalTableView } from './TacticalTableView'

// Lazy-load Leaflet map chunk so main bundle stays snappy and small!
const ChernarusMapView = lazy(() =>
  import('./ChernarusMapView').then((m) => ({ default: m.ChernarusMapView }))
)

interface GuideRendererProps {
  guide: Guide
  compactMode: boolean
  starredIds: string[]
  onToggleStar: (id: string) => void
  notes: Record<string, string>
  onSaveNote: (id: string, text: string) => void
  compareIds: string[]
  onToggleCompare: (id: string) => void
  onClearCompare: () => void
  onOpenEntity?: (entityId: string) => void
  checkedIds: string[]
  onToggleCheck: (id: string) => void
  onResetChecks: (ids: string[]) => void
  focusRowId?: string | null
  onClearFocusRow?: () => void
}

export function GuideRenderer({
  guide,
  compactMode,
  starredIds,
  onToggleStar,
  notes,
  onSaveNote,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onOpenEntity,
  checkedIds,
  onToggleCheck,
  onResetChecks,
  focusRowId,
  onClearFocusRow,
}: GuideRendererProps) {
  switch (guide.kind) {
    case 'table':
      return (
        <TacticalTableView
          key={guide.id}
          guide={guide}
          compactMode={compactMode}
          starredIds={starredIds}
          onToggleStar={onToggleStar}
          notes={notes}
          onSaveNote={onSaveNote}
          compareIds={compareIds}
          onToggleCompare={onToggleCompare}
          onClearCompare={onClearCompare}
          onOpenEntity={onOpenEntity}
          initialFocusRowId={focusRowId}
          onClearFocusRow={onClearFocusRow}
        />
      )
    case 'cards':
      return <ReferenceGridView key={guide.id} guide={guide} compactMode={compactMode} />
    case 'recipes':
      return <RecipeWorkbench key={guide.id} guide={guide} compactMode={compactMode} />
    case 'checklist':
      return (
        <ChecklistView
          key={guide.id}
          guide={guide}
          compactMode={compactMode}
          checkedIds={checkedIds}
          onToggleItem={onToggleCheck}
          onResetGuide={onResetChecks}
        />
      )
    case 'map':
      return (
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
              Загрузка интерактивной карты...
            </div>
          }
        >
          <ChernarusMapView key={guide.id} guide={guide} compactMode={compactMode} />
        </Suspense>
      )
  }
}
