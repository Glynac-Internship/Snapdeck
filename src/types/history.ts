import type { EditorDocument } from "./document";

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: string;
  before: EditorDocument;
  after: EditorDocument;
}

export interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
}
