import type { BlendMode, Layer } from '../../types/layer'

const blendModes: BlendMode[] = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten']

export default function LayerControls({ layer, onEdit, onReorder, onDelete, first, last }: {
  layer: Layer; onEdit: (label: string, edit: (layer: Layer) => Layer) => void
  onReorder: (direction: number) => void; onDelete: () => void; first: boolean; last: boolean
}) {
  return <section className="panel-section">
    <h3>Layer properties</h3>
    <div className="form-actions">
      <button className="button secondary" disabled={last} onClick={() => onReorder(1)}>Raise</button>
      <button className="button secondary" disabled={first} onClick={() => onReorder(-1)}>Lower</button>
      <button className="button quiet" disabled={layer.locked} onClick={onDelete}>Delete</button>
    </div>
    <form key={JSON.stringify(layer)} className="control-form layer-properties" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      onEdit('Edit layer properties', (current) => {
        const scale = { x: Number(data.get('scaleX')) / 100, y: Number(data.get('scaleY')) / 100 }
        const transform = { ...current.transform, scale }
        const base = { opacity: Number(data.get('opacity')) / 100, blendMode: data.get('blend') as BlendMode, transform }
        if (current.type === 'shape') return {
          ...current, ...base, shapeType: data.get('shape') as typeof current.shapeType,
          fillColor: String(data.get('fill')), strokeColor: String(data.get('stroke')), strokeWidth: Number(data.get('strokeWidth')),
        }
        if (current.type === 'text') return {
          ...current, ...base, content: String(data.get('content')), fontSize: Number(data.get('fontSize')),
          fontFamily: String(data.get('font')), fontWeight: Number(data.get('weight')), fillColor: String(data.get('fill')),
          alignment: data.get('alignment') as typeof current.alignment,
        }
        return { ...current, ...base }
      })
    }}>
      <fieldset className="control-form property-fields" disabled={layer.locked}>
        <div className="field-grid">
          <label>Opacity (%)<input type="number" name="opacity" min="0" max="100" step="any" defaultValue={layer.opacity * 100} required /></label>
          <label>Blend mode<select name="blend" defaultValue={layer.blendMode}>{blendModes.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
          <label>Scale X (%)<input type="number" name="scaleX" min="1" max="800" step="any" defaultValue={layer.transform.scale.x * 100} required /></label>
          <label>Scale Y (%)<input type="number" name="scaleY" min="1" max="800" step="any" defaultValue={layer.transform.scale.y * 100} required /></label>
        </div>
        {layer.type === 'text' && <>
          <label>Text<input name="content" defaultValue={layer.content} required /></label>
          <div className="field-grid">
            <label>Font<select name="font" defaultValue={layer.fontFamily}><option>sans-serif</option><option>serif</option><option>monospace</option></select></label>
            <label>Size<input name="fontSize" type="number" min="1" max="1024" defaultValue={layer.fontSize} required /></label>
            <label>Weight<select name="weight" defaultValue={layer.fontWeight}><option value="400">Regular</option><option value="700">Bold</option></select></label>
            <label>Alignment<select name="alignment" defaultValue={layer.alignment}><option>left</option><option>center</option><option>right</option></select></label>
          </div>
        </>}
        {layer.type === 'shape' && <div className="field-grid">
          <label>Shape<select name="shape" defaultValue={layer.shapeType}><option>rectangle</option><option>circle</option><option value="polygon">triangle</option></select></label>
          <label>Stroke width<input name="strokeWidth" type="number" min="0" max="256" defaultValue={layer.strokeWidth} required /></label>
          <label>Stroke<input name="stroke" type="color" defaultValue={layer.strokeColor} /></label>
        </div>}
        {layer.type !== 'image' && <label>Fill <input name="fill" type="color" defaultValue={layer.fillColor} /></label>}
        <button className="button secondary">Apply properties</button>
      </fieldset>
    </form>
  </section>
}
