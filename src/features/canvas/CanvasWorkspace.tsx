import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { ArrowUpRight, ImagePlus } from 'lucide-react'
import { layerAt, layerMatrix, renderDocument } from '../../lib/documentRenderer'
import type { LoadedImage } from '../../lib/imageLoader'
import type { CanvasViewport, EditorDocument } from '../../types/document'
import type { Layer, Transform } from '../../types/layer'

interface Props {
  document: EditorDocument
  baseline: EditorDocument | null
  images: ReadonlyMap<string, LoadedImage>
  selectedId: string | null
  viewport: CanvasViewport
  panTool: boolean
  busy: boolean
  onPan: (pan: CanvasViewport['pan']) => void
  onSelect: (id: string | null) => void
  onTransform: (id: string, transform: Transform, label: string) => void
  onOpen: () => void
  onImport: (file: File) => void
  children: ReactNode
}

type Drag = {
  pointerId: number
  x: number
  y: number
} & ({ kind: 'pan'; origin: CanvasViewport['pan'] } | { kind: 'layer' | 'resize'; layer: Layer; scale: number })

export default function CanvasWorkspace({
  document, baseline, images, selectedId, viewport, panTool, busy,
  onPan, onSelect, onTransform, onOpen, onImport, children,
}: Props) {
  const surface = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const beforeCanvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<HTMLButtonElement>(null)
  const drag = useRef<Drag | null>(null)
  const [area, setArea] = useState({ width: 0, height: 0 })
  const [split, setSplit] = useState(50)
  const [moving, setMoving] = useState<{ id: string; transform: Transform } | null>(null)
  const hasLayers = document.layers.length > 0
  const comparison = hasLayers && baseline
  const frames = { width: Math.max(document.width, baseline?.width ?? 0), height: Math.max(document.height, baseline?.height ?? 0) }
  const fit = Math.max(0.01, Math.min(1, (area.width - 48) / frames.width, (area.height - 48) / frames.height))
  const scale = fit * viewport.zoom
  const selected = !comparison && document.layers.find((layer) => layer.id === selectedId && layer.visible)
  const selection = selected && (moving?.id === selected.id
    ? { ...selected, transform: moving.transform }
    : selected)
  const selectionMatrix = selection && new DOMMatrix().scaleSelf(scale).multiplySelf(layerMatrix(selection))

  const handlePoint = selection && selectionMatrix && selectionMatrix.transformPoint({
    x: selection.transform.dimensions.width, y: selection.transform.dimensions.height,
  })

  useEffect(() => {
    const element = surface.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setArea({
      width: entry.contentRect.width,
      height: entry.contentRect.height,
    }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    renderDocument(context, moving ? {
      ...document,
      layers: document.layers.map((layer) => layer.id === moving.id
        ? { ...layer, transform: moving.transform }
        : layer),
    } : document, images)
  }, [document, images, moving])

  useEffect(() => {
    const context = beforeCanvas.current?.getContext('2d')
    if (context && comparison) renderDocument(context, comparison, images)
  }, [comparison, images])

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return
    if (event.target instanceof HTMLElement && event.target.closest('button') && event.target !== handle.current) return
    const start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    if (panTool) {
      drag.current = { ...start, kind: 'pan', origin: viewport.pan }
    } else if (event.target === handle.current && selected && !selected.locked) {
      drag.current = { ...start, kind: 'resize', layer: selected, scale }
    } else if (!comparison && event.target === canvas.current && canvas.current) {
      const rect = canvas.current.getBoundingClientRect()
      const layer = layerAt(document.layers, (event.clientX - rect.left) / scale, (event.clientY - rect.top) / scale)
      onSelect(layer?.id ?? null)
      if (layer && !layer.locked) drag.current = { ...start, kind: 'layer', layer, scale }
    }
    if (drag.current) event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent<HTMLDivElement>, commit = false) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const dx = event.clientX - active.x
    const dy = event.clientY - active.y
    if (active.kind === 'pan') {
      onPan({ x: active.origin.x + dx, y: active.origin.y + dy })
      return
    }

    const original = active.layer.transform
    let transform: Transform
    if (active.kind === 'resize') {
      const inverse = layerMatrix(active.layer).inverse()
      const { width, height } = original.dimensions
      const localX = (inverse.a * dx + inverse.c * dy) / active.scale
      const localY = (inverse.b * dx + inverse.d * dy) / active.scale
      const factor = 1 + 2 * (localX * width + localY * height) / (width ** 2 + height ** 2)
      const limit = (value: number) => Math.min(8, Math.max(0.01, value * factor))
      transform = { ...original, scale: { x: limit(original.scale.x), y: limit(original.scale.y) } }
    } else {
      const origin = original.position
      transform = { ...original, position: { x: origin.x + dx / active.scale, y: origin.y + dy / active.scale } }
    }

    if (commit) {
      if (dx || dy) onTransform(active.layer.id, transform, active.kind === 'resize' ? 'Scale layer' : 'Move layer')
    } else setMoving({ id: active.layer.id, transform })
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setMoving(null)
  }

  return (
    <section className="workspace" aria-label="Canvas workspace">
      <div
        ref={surface}
        className={`stage${panTool && hasLayers ? ' stage-pan' : ''}`}
        onPointerDown={begin}
        onPointerMove={(event) => move(event)}
        onPointerUp={(event) => { move(event, true); cancel(event) }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          const file = event.dataTransfer.files[0]
          if (file && !busy) onImport(file)
        }}
      >
        {hasLayers ? (
          <div className="artboard-stack" style={{
            width: frames.width * scale,
            height: frames.height * scale,
            transform: `translate(${viewport.pan.x}px, ${viewport.pan.y}px)`,
          }}>
            <div className="comparison-frame" style={comparison ? { clipPath: `inset(0 0 0 ${split}%)` } : undefined}>
              <canvas
                ref={canvas}
                className="artboard"
                width={document.width}
                height={document.height}
                style={{ width: document.width * scale, height: document.height * scale }}
                aria-label="Edited artwork"
              />
            </div>
            {comparison && (
              <div className="comparison-frame" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                <canvas ref={beforeCanvas} className="artboard" width={comparison.width} height={comparison.height}
                  style={{ width: comparison.width * scale, height: comparison.height * scale }} aria-label="Original artwork" />
              </div>
            )}
            {comparison && <div className="comparison-line" style={{ left: `${split}%` }} />}
            {selection && selectionMatrix && <div className="selection-outline" aria-hidden="true" style={{
              ...selection.transform.dimensions,
              transform: selectionMatrix.toString(),
            }} />}
            {selected && !selected.locked && !panTool && handlePoint && (
              <button ref={handle} type="button" className="scale-handle" aria-label="Scale selected layer"
                title="Drag to scale, or use arrow keys" style={{ left: handlePoint.x, top: handlePoint.y }}
                onKeyDown={(event) => {
                  if (!['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].includes(event.key)) return
                  event.preventDefault()
                  const factor = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1.05 : 1 / 1.05
                  const transform = selected.transform
                  const limit = (value: number) => Math.min(8, Math.max(0.01, value * factor))
                  onTransform(selected.id, { ...transform, scale: { x: limit(transform.scale.x), y: limit(transform.scale.y) } }, 'Scale layer')
                }} />
            )}
          </div>
        ) : (
          <div className="empty-canvas">
            <div className="empty-art" aria-hidden="true"><ImagePlus size={35} strokeWidth={1.35} /></div>
            <h1>Open an image</h1>
            <p>Drop an image here or browse your files.</p>
            <button className="button primary" onClick={onOpen} disabled={busy}>{busy ? 'Opening…' : 'Browse files'} <ArrowUpRight size={16} /></button>
            <small>PNG, JPEG, or WebP</small>
          </div>
        )}
      </div>
      {comparison && (
        <div className="comparison-controls">
          <span>Before</span>
          <input aria-label="Before and after split" type="range" min="0" max="100" value={split} onChange={(event) => setSplit(event.currentTarget.valueAsNumber)} />
          <span>After</span>
        </div>
      )}
      {children}
    </section>
  )
}
