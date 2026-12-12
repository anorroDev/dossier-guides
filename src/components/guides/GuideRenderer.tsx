import type { Guide } from '../../types/guide'
import { ChecklistView } from './ChecklistView'
import { RecipeWorkbench } from './RecipeWorkbench'
import { ReferenceGridView } from './ReferenceGridView'
import { TacticalTableView } from './TacticalTableView'

interface GuideRendererProps {
  guide: Guide
  compactMode: boolean
  starredIds: string[]
  onToggleStar: (id: string) => void
  notes: Record<string, string>
  onSaveNote: (id: string, text: string) => void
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
  }
}
