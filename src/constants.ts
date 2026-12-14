import type { CanvasSettings, CanvasViewport } from './types/document'
import type { ExportOptions } from './types/export'
import type { ImageAdjustments, ImagePreset, ShapeLayer, TextLayer, Transform } from './types/layer'

export const DEFAULT_TRANSFORM = {
  position: { x: 0, y: 0 },
  rotation: 0,
  scale: { x: 1, y: 1 },
  dimensions: { width: 100, height: 100 },
  flipx: false,
  flipy: false,
} satisfies Transform

export const DEFAULT_IMAGE_ADJUSTMENTS = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
} satisfies ImageAdjustments

export const DEFAULT_CANVAS_SETTINGS = {
  width: 1920,
  height: 1080,
  background: null,
} satisfies CanvasSettings

export const DEFAULT_VIEWPORT = {
  zoom: 1,
  pan: { x: 0, y: 0 },
} satisfies CanvasViewport

export const DEFAULT_EXPORT_OPTIONS = {
  format: 'png',
  width: DEFAULT_CANVAS_SETTINGS.width,
  height: DEFAULT_CANVAS_SETTINGS.height,
} satisfies ExportOptions

export const DEFAULT_TEXT_PROPERTIES = {
  content: 'Text',
  fontFamily: 'sans-serif',
  fontSize: 32,
  fontWeight: 400,
  alignment: 'left',
  fillColor: '#000000',
} satisfies Pick<TextLayer, 'content' | 'fontFamily' | 'fontSize' | 'fontWeight' | 'alignment' | 'fillColor'>

export const DEFAULT_SHAPE_PROPERTIES = {
  shapeType: 'rectangle',
  fillColor: '#000000',
  strokeColor: '#000000',
  strokeWidth: 0,
} satisfies Pick<ShapeLayer, 'shapeType' | 'fillColor' | 'strokeColor' | 'strokeWidth'>

export const IMAGE_PRESETS: readonly ImagePreset[] = [
  {
    id: 'original',
    name: 'Original',
    adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS },
  },
  {
    id: 'grayscale',
    name: 'Grayscale',
    adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS, saturation: -1 },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS, contrast: 0.15, saturation: 0.25 },
  },
]

export const SUPPORTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const


export const MAX_HISTORY_SIZE = Infinity


export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 8
