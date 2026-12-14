 import { useEffect, useRef, useState } from 'react'
import {
  Aperture, Columns2, Crop, Download, Hand, History, ImagePlus, Layers3, Minus, Moon, MousePointer2,
  Plus, Redo2, SlidersHorizontal, Square, Sun, Type, Undo2,
} from 'lucide-react'
import {
  DEFAULT_IMAGE_ADJUSTMENTS, DEFAULT_SHAPE_PROPERTIES, DEFAULT_TEXT_PROPERTIES,
  DEFAULT_TRANSFORM, DEFAULT_VIEWPORT, MAX_ZOOM, MIN_ZOOM, SUPPORTED_IMAGE_TYPES,
} from '../../constants'
import AdjustmentsPanel from '../../features/adjustments/AdjustmentsPanel'
import CanvasWorkspace from '../../features/canvas/CanvasWorkspace'
import { downloadPng } from '../../features/export/exportImage'
import LayersPanel from '../../features/layers/LayersPanel'
import TransformPanel from '../../features/transforms/TransformPanel'
import { loadImage } from '../../lib/imageLoader'
import type { LoadedImage } from '../../lib/imageLoader'
import { useEditorStore } from '../../store/editorStore'
import type { ImageAdjustments, ImageLayer, Layer } from '../../types/layer'

const percentage = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

const panels = [
  { id: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
  { id: 'transform', label: 'Transform', icon: Crop },
  { id: 'layers', label: 'Layers', icon: Layers3 },
  { id: 'history', label: 'History', icon: History },
] as const

export default function EditorLayout() {
  const { document, baseline, history, selectedId, select, commit, editLayer, importLayer, undo, redo } = useEditorStore()
  const images = useRef(new Map<string, LoadedImage>())
  const picker = useRef<HTMLInputElement>(null)
  const importing = useRef(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [tool, setTool] = useState<'select' | 'pan'>('select')
  const [panel, setPanel] = useState<(typeof panels)[number]['id']>('adjust')
  const [dark, setDark] = useState(false)
  const [viewport, setViewport] = useState(DEFAULT_VIEWPORT)
  const [comparing, setComparing] = useState(false)
  const [preview, setPreview] = useState<{ id: string; adjustments: ImageAdjustments } | null>(null)
  const selected = document.layers.find((layer) => layer.id === selectedId)
  const imageLayer = selected?.type === 'image' ? selected : undefined
  const displayedDocument = preview ? {
    ...document,
    layers: document.layers.map((layer) => layer.type === 'image' && layer.id === preview.id
      ? { ...layer, adjustments: preview.adjustments }
      : layer),
  } : document

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      const target = event.target
      const editing = target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable)
      if (editing) return
      if ((event.metaKey || event.ctrlKey) && !event.altKey) {
        const key = event.key.toLowerCase()
        if (key === 'o') {
          event.preventDefault()
          picker.current?.click()
        }
        if (key === 'z' || key === 'y') {
          event.preventDefault()
          if (key === 'y' || event.shiftKey) redo()
          else undo()
        }
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [undo, redo])

  useEffect(() => {
    const loaded = images.current
    return () => {
      for (const image of loaded.values()) image.bitmap.close()
      loaded.clear()
    }
  }, [])

  async function open(file: File) {
    if (importing.current) return
    importing.current = true
    setBusy(true)
    setNotice('')
    try {
      const image = await loadImage(file)
      const { id, filename, width, height } = image.asset
      images.current.set(id, image)
      importLayer({
        id: crypto.randomUUID(),
        type: 'image',
        name: filename,
        assetId: id,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        transform: { ...DEFAULT_TRANSFORM, dimensions: { width, height } },
        adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS },
      })
      setViewport(DEFAULT_VIEWPORT)
      setComparing(false)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The image could not be opened.')
    } finally {
      importing.current = false
      setBusy(false)
    }
  }

  function addLayer(type: 'text' | 'shape') {
    const { width, height } = document
    const dimensions = { width: Math.min(width, type === 'text' ? 320 : 180), height: Math.min(height, type === 'text' ? 48 : 180) }
    const base = {
      id: crypto.randomUUID(),
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal' as const,
      transform: {
        ...DEFAULT_TRANSFORM,
        dimensions,
        position: { x: (width - dimensions.width) / 2, y: (height - dimensions.height) / 2 },
      },
    }
    const layer: Layer = type === 'text'
      ? { ...base, type, name: 'Text', ...DEFAULT_TEXT_PROPERTIES }
      : { ...base, type, name: 'Rectangle', ...DEFAULT_SHAPE_PROPERTIES }
    commit(`Add ${type}`, (current) => ({ ...current, layers: [...current.layers, layer] }))
    setComparing(false)
    selectLayer(layer.id)
  }

  function selectLayer(id: string | null) {
    setPreview(null)
    select(id)
  }

  function setZoom(factor: number) {
    setViewport((current) => ({
      ...current,
      zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.zoom * factor)),
    }))
  }

  function editSelected(label: string, edit: (layer: Layer) => Layer) {
    if (selected && !selected.locked) editLayer(selected.id, label, edit)
  }

  function setAdjustments(label: string, adjustments: ImageAdjustments, preset?: ImageLayer['preset']) {
    editSelected(label, (layer) => layer.type === 'image' ? { ...layer, adjustments, preset } : layer)
  }

  function resize(width: number, height: number) {
    if (width * height > 24_000_000) {
      setNotice('Choose a canvas size under 24 megapixels.')
      return
    }
    setNotice('')
    commit('Resize canvas', (current) => current.width === width && current.height === height
      ? current
      : { ...current, width, height })
  }

  async function exportPng() {
    setNotice('')
    try {
      await downloadPng(document, images.current)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Export failed.')
    }
  }

  return (
    <div className="editor-shell" data-theme={dark ? 'dark' : 'light'}>
      <input ref={picker} type="file" hidden accept={SUPPORTED_IMAGE_TYPES.join(',')} onChange={(event) => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void open(file)
      }} />
      <header className="editor-header">
        <div className="brand"><span className="brand-mark"><Aperture size={22} /></span>Snapdeck</div>
        <div className="history-actions" aria-label="Edit history">
          <button className="icon-button" disabled={!history.past.length} onClick={undo} title="Undo" aria-label="Undo"><Undo2 size={19} /></button>
          <button className="icon-button" disabled={!history.future.length} onClick={redo} title="Redo" aria-label="Redo"><Redo2 size={19} /></button>
        </div>
        <button className="button compare-button" disabled={!baseline || !document.layers.length} aria-pressed={comparing}
          onClick={() => setComparing((value) => !value)}><Columns2 size={16} /> <span>Before / After</span></button>
        <div className="header-actions">
          <button className="icon-button" aria-label={dark ? 'Use light theme' : 'Use dark theme'} title={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={() => setDark((value) => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="button secondary" disabled={busy} onClick={() => picker.current?.click()}><ImagePlus size={17} /> <span>Import</span></button>
          <button className="button primary" disabled={!document.layers.length} onClick={() => void exportPng()}><Download size={17} /> <span>Export PNG</span></button>
        </div>
      </header>
      {notice && <div className="notice" role="alert">{notice}<button className="button quiet" onClick={() => setNotice('')}>Dismiss</button></div>}
      <main className="editor-body">
        <nav className="tool-rail" aria-label="Editor panels">
          {panels.map(({ id, label, icon: Icon }) => (
            <button key={id} className="tool-button" aria-pressed={panel === id} aria-controls="editor-inspector"
              onClick={() => { setPreview(null); setPanel(id) }}><Icon size={20} /> {label}</button>
          ))}
        </nav>
        <CanvasWorkspace document={displayedDocument} baseline={comparing ? baseline : null} images={images.current}
          selectedId={selectedId} viewport={viewport} panTool={tool === 'pan'} busy={busy}
          onSelect={selectLayer} onOpen={() => picker.current?.click()} onImport={(file) => void open(file)}
          onPan={(pan) => setViewport((current) => ({ ...current, pan }))}
          onMove={(id, position) => editLayer(id, 'Move layer', (layer) => layer.locked
            ? layer : { ...layer, transform: { ...layer.transform, position } })}>
          <footer className="workspace-footer">
            <div className="canvas-tools" role="group" aria-label="Canvas tools">
              <button className="icon-button" title="Select" aria-label="Select" aria-pressed={tool === 'select'} onClick={() => setTool('select')}><MousePointer2 size={17} /></button>
              <button className="icon-button" title="Pan" aria-label="Pan" aria-pressed={tool === 'pan'} onClick={() => setTool('pan')}><Hand size={17} /></button>
            </div>
            <div className="zoom-controls" aria-label="Canvas zoom">
              <button className="icon-button" disabled={viewport.zoom <= MIN_ZOOM} onClick={() => setZoom(1 / 1.25)} aria-label="Zoom out"><Minus size={16} /></button>
              <output className="numeric" aria-label="Zoom relative to fit">{percentage.format(viewport.zoom)}</output>
              <button className="icon-button" disabled={viewport.zoom >= MAX_ZOOM} onClick={() => setZoom(1.25)} aria-label="Zoom in"><Plus size={16} /></button>
              <button className="button quiet fit-button" onClick={() => setViewport(DEFAULT_VIEWPORT)}>Fit</button>
            </div>
          </footer>
        </CanvasWorkspace>
        <aside id="editor-inspector" className="inspector" aria-label="Inspector">
          <div className="inspector-title">
            <h2>{panels.find(({ id }) => id === panel)?.label}</h2>
            {panel === 'adjust' && <button className="button quiet reset-button" disabled={!imageLayer || imageLayer.locked}
              onClick={() => { setPreview(null); setAdjustments('Reset adjustments', DEFAULT_IMAGE_ADJUSTMENTS) }}>Reset</button>}
          </div>
          <div className="inspector-content">
            {panel === 'adjust' && <AdjustmentsPanel key={imageLayer?.id} layer={imageLayer} onChange={setAdjustments}
              onPreview={(adjustments) => setPreview(adjustments && imageLayer ? { id: imageLayer.id, adjustments } : null)} />}
            {panel === 'transform' && <TransformPanel document={document} layer={selected}
              image={imageLayer ? images.current.get(imageLayer.assetId) : undefined}
              onResize={resize} onEdit={editSelected} />}
            {panel === 'layers' && <>
              <div className="layer-actions">
                <button className="button secondary" onClick={() => addLayer('text')}><Type size={16} /> Add text</button>
                <button className="button secondary" onClick={() => addLayer('shape')}><Square size={15} /> Add shape</button>
              </div>
              <LayersPanel layers={document.layers} selectedId={selectedId} onSelect={selectLayer} onEdit={editLayer} />
            </>}
            {panel === 'history' && <section className="panel-section">
              {history.past.length === 0
                ? <p className="muted">Edits appear here as you work.</p>
                : <ol className="edit-list">{history.past.toReversed().map(({ id, label }) => <li key={id}>{label}</li>)}</ol>}
            </section>}
            {panel === 'layers' && selected?.type === 'text' && (
              <section className="panel-section">
                <h3>Text content</h3>
                <form key={`${selected.id}:${selected.content}`} className="control-form" onSubmit={(event) => {
                  event.preventDefault()
                  const content = String(new FormData(event.currentTarget).get('content') ?? '')
                  editSelected('Edit text', (layer) => layer.type === 'text' && layer.content !== content ? { ...layer, content } : layer)
                }}>
                  <input aria-label="Layer text" name="content" defaultValue={selected.content} disabled={selected.locked} required />
                  <button className="button secondary" disabled={selected.locked}>Apply text</button>
                </form>
              </section>
            )}
          </div>
        </aside>
      </main>
    </div>
  )
}
