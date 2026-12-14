import type { EditorDocument } from '../../types/document'
import type { HistoryEntry, HistoryState } from '../../types/history'

export const EMPTY_HISTORY: HistoryState = { past: [], future: [] }

export function recordEdit(
  history: HistoryState,
  before: EditorDocument,
  after: EditorDocument,
  label: string,
): HistoryState {
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    label,
    timestamp: new Date().toISOString(),
    before,
    after,
  }
  return { past: [...history.past, entry], future: [] }
}

export function stepHistory(history: HistoryState, direction: 'undo' | 'redo') {
  if (direction === 'undo') {
    const entry = history.past.at(-1)
    if (!entry) return
    return {
      document: entry.before,
      history: { past: history.past.slice(0, -1), future: [...history.future, entry] },
    }
  }

  const entry = history.future.at(-1)
  if (!entry) return
  return {
    document: entry.after,
    history: { past: [...history.past, entry], future: history.future.slice(0, -1) },
  }
}
