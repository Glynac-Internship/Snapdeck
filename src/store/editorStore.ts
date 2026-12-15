import { create } from 'zustand'
import { DEFAULT_CANVAS_SETTINGS } from '../constants'
import { EMPTY_HISTORY, recordEdit, stepHistory } from '../features/history/historyManager'
import type { EditorDocument } from '../types/document'
import type { HistoryState } from '../types/history'
import type { Layer } from '../types/layer'

export interface EditorState {
  document: EditorDocument
  baseline: EditorDocument | null
  history: HistoryState
  selectedId: string | null
  select: (id: string | null) => void
  commit: (label: string, edit: (document: EditorDocument) => EditorDocument) => void
  editLayer: (id: string, label: string, edit: (layer: Layer) => Layer) => void
  importLayer: (layer: Layer) => void
  restore: (document?: EditorDocument, baseline?: EditorDocument) => void
  goTo: (position: number) => void
  undo: () => void
  redo: () => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  document: { ...DEFAULT_CANVAS_SETTINGS, layers: [] },
  baseline: null,
  history: EMPTY_HISTORY,
  selectedId: null,
  select: (selectedId) => set({ selectedId }),
  commit: (label, edit) => set(({ document, history }) => {
    const next = edit(document)
    if (next === document) return {}
    return { document: next, history: recordEdit(history, document, next, label) }
  }),
  editLayer: (id, label, edit) => get().commit(label, (document) => {
    const layer = document.layers.find((candidate) => candidate.id === id)
    if (!layer) return document
    const next = edit(layer)
    if (layer === next) return document
    return { ...document, layers: document.layers.map((candidate) => candidate.id === id ? next : candidate) }
  }),
  importLayer: (layer) => set(({ document, baseline, history }) => {
    const { width, height } = layer.transform.dimensions
    const next = {
      ...document,
      ...(document.layers.length ? {} : { width, height }),
      layers: [...document.layers, layer],
    }
    return {
      document: next,
      baseline: document.layers.some((current) => current.type === 'image') ? baseline ?? next : next,
      history: recordEdit(history, document, next, 'Import image'),
      selectedId: layer.id,
    }
  }),
  restore: (document, baseline) => set({
    document: document ?? { ...DEFAULT_CANVAS_SETTINGS, layers: [] },
    baseline: baseline ?? null,
    history: EMPTY_HISTORY,
    selectedId: document?.layers.at(-1)?.id ?? null,
  }),
  goTo: (position) => set(({ history, document }) => {
    const entries = [...history.past, ...history.future.toReversed()]
    const index = Math.max(0, Math.min(position, entries.length))
    return {
      document: index === 0 ? entries[0]?.before ?? document : entries[index - 1].after,
      history: { past: entries.slice(0, index), future: entries.slice(index).reverse() },
    }
  }),
  undo: () => set(({ history }) => stepHistory(history, 'undo') ?? {}),
  redo: () => set(({ history }) => stepHistory(history, 'redo') ?? {}),
}))
