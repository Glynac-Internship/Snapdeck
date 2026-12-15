import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react'
import type { FormEvent } from 'react'
import type { EditorDocument } from '../../types/document'
import type { ImageLayer, Layer, Transform } from '../../types/layer'
import type { LoadedImage } from '../../lib/imageLoader'

interface Props {
  document: EditorDocument
  layer: Layer | undefined
  image: LoadedImage | undefined
  onCropCanvas: (x: number, y: number, width: number, height: number) => void
  onResize: (width: number, height: number) => void
  onEdit: (label: string, edit: (layer: Layer) => Layer) => void
}

function dimensions(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  return { width: Number(data.get('width')), height: Number(data.get('height')) }
}

function CropForm({ layer, image, onEdit }: { layer: ImageLayer; image: LoadedImage; onEdit: Props['onEdit'] }) {
  const { width, height } = image.asset
  const crop = layer.crop ?? { x: 0, y: 0, width, height }
  return (
    <form key={JSON.stringify(crop)} className="control-form" onSubmit={(event) => {
      const size = dimensions(event)
      const data = new FormData(event.currentTarget)
      const x = Number(data.get('x'))
      const y = Number(data.get('y'))
      const next = { x, y, width: Math.min(size.width, width - x), height: Math.min(size.height, height - y) }
      onEdit('Crop image', (current) => current.type === 'image' ? {
        ...current,
        crop: next,
        transform: { ...current.transform, dimensions: { width: next.width, height: next.height } },
      } : current)
    }}>
      <div className="field-grid">
        <label>Left<input name="x" type="number" min="0" max={width - 1} defaultValue={crop.x} required /></label>
        <label>Top<input name="y" type="number" min="0" max={height - 1} defaultValue={crop.y} required /></label>
        <label>Width<input name="width" type="number" min="1" max={width} defaultValue={crop.width} required /></label>
        <label>Height<input name="height" type="number" min="1" max={height} defaultValue={crop.height} required /></label>
      </div>
      <div className="form-actions">
        <button className="button secondary" type="submit">Apply crop</button>
        {layer.crop && <button type="button" className="button quiet" onClick={() => onEdit('Reset crop', (current) => current.type === 'image' ? {
          ...current,
          crop: undefined,
          transform: { ...current.transform, dimensions: { width, height } },
        } : current)}>Reset</button>}
      </div>
    </form>
  )
}

export default function TransformPanel({ document, layer, image, onResize, onEdit, onCropCanvas }: Props) {
  function transform(label: string, edit: (transform: Transform) => Transform) {
    onEdit(label, (current) => ({ ...current, transform: edit(current.transform) }))
  }

  return (
    <>
      <section className="panel-section">
        <h3>Transform layer</h3>
        <div className="action-grid">
          <button className="button secondary" disabled={!layer || layer.locked} onClick={() => transform('Rotate left', (value) => ({ ...value, rotation: (value.rotation - 90) % 360 }))}><RotateCcw size={16} /> Rotate left</button>
          <button className="button secondary" disabled={!layer || layer.locked} onClick={() => transform('Rotate right', (value) => ({ ...value, rotation: (value.rotation + 90) % 360 }))}><RotateCw size={16} /> Rotate right</button>
          <button className="button secondary" disabled={!layer || layer.locked} onClick={() => transform('Flip horizontal', (value) => ({ ...value, flipx: !value.flipx }))}><FlipHorizontal2 size={16} /> Flip H</button>
          <button className="button secondary" disabled={!layer || layer.locked} onClick={() => transform('Flip vertical', (value) => ({ ...value, flipy: !value.flipy }))}><FlipVertical2 size={16} /> Flip V</button>
        </div>
      </section>
      <section className="panel-section">
        <h3>Canvas size</h3>
        <form key={`${document.width}:${document.height}`} className="control-form" onSubmit={(event) => {
          const { width, height } = dimensions(event)
          const ratio = String(new FormData(event.currentTarget).get('ratio'))
          if (ratio === 'free') {
            onResize(width, height)
            return
          }
          const original = image?.asset ?? document
          const [x, y] = ratio === 'original' ? [original.width, original.height] : ratio.split(':').map(Number)
          const units = Math.max(1, Math.min(Math.round(width / x), Math.floor(8192 / Math.max(x, y))))
          if (ratio === 'original') onResize(width, Math.max(1, Math.round(width * y / x)))
          else onResize(units * x, units * y)
        }}>
          <div className="field-grid">
            <label>Width<input name="width" type="number" min="1" max="8192" defaultValue={document.width} required /></label>
            <label>Height<input name="height" type="number" min="1" max="8192" defaultValue={document.height} required /></label>
          </div>
          <label>Aspect ratio<select name="ratio">
            <option value="free">Free</option><option value="original">Original</option>
            <option>1:1</option><option>4:3</option><option>16:9</option><option>9:16</option>
          </select></label>
          <button className="button secondary" type="submit">Resize canvas</button>
        </form>
      </section>
      {document.layers.length > 0 && <section className="panel-section">
        <h3>Crop canvas</h3>
        <form key={`${document.width}:${document.height}`} className="control-form" onSubmit={(event) => {
          const size = dimensions(event)
          const data = new FormData(event.currentTarget)
          const x = Number(data.get('x'))
          const y = Number(data.get('y'))
          onCropCanvas(x, y, Math.min(size.width, document.width - x), Math.min(size.height, document.height - y))
        }}>
          <div className="field-grid">
            <label>Left<input name="x" type="number" min="0" max={document.width - 1} defaultValue="0" required /></label>
            <label>Top<input name="y" type="number" min="0" max={document.height - 1} defaultValue="0" required /></label>
            <label>Width<input name="width" type="number" min="1" max={document.width} defaultValue={document.width} required /></label>
            <label>Height<input name="height" type="number" min="1" max={document.height} defaultValue={document.height} required /></label>
          </div>
          <button className="button secondary">Crop canvas</button>
        </form>
      </section>}
      {layer?.type === 'image' && !layer.locked && image && (
        <section className="panel-section">
          <h3>Crop image</h3>
          <CropForm layer={layer} image={image} onEdit={onEdit} />
        </section>
      )}
    </>
  )
}
