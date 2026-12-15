import { expect, test } from '@playwright/test'
import { EMPTY_HISTORY, recordEdit, stepHistory } from '../../src/features/history/historyManager'
import type { EditorDocument } from '../../src/types/document'

test('history keeps long sequences and drops the redo branch after a new edit', () => {
  const first: EditorDocument = { width: 100, height: 100, background: null, layers: [] }
  let document = first
  let history = EMPTY_HISTORY
  for (let index = 0; index < 501; index++) {
    const next = { ...document, width: document.width + 1 }
    history = recordEdit(history, document, next, 'Resize')
    document = next
  }
  expect(history.past).toHaveLength(501)
  const undo = stepHistory(history, 'undo')!
  expect(undo.document.width).toBe(600)
  expect(stepHistory(undo.history, 'redo')?.document).toBe(document)
  const branch = recordEdit(undo.history, undo.document, { ...undo.document, height: 50 }, 'Resize')
  expect(branch.future).toHaveLength(0)
  expect(stepHistory(branch, 'redo')).toBeUndefined()
})
