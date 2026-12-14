import type { Layer } from "./layer";

export interface Asset {
  id: string;
  original: Blob;
  mimeType: string;
  filename: string;
  width: number;
  height: number;
}

/** Workspace view state, kept outside the saved document. */
export interface CanvasViewport {
  zoom: number;
  pan: { x: number; y: number };
}

export interface CanvasSettings {
  width: number;
  height: number;
  background: string | null;
}

export interface EditorDocument extends CanvasSettings {
  /** Layers are ordered from back to front. */
  layers: Layer[];
}

export interface Project extends EditorDocument {
  id: string;
  name: string;
  schemaVersion: number;
  baseline?: EditorDocument;
  createdAt: string;
  updatedAt: string;
}

export type EditorTool = "select" | "pan" | "crop" | "text" | "shape";
