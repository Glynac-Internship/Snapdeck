import { Eye, EyeOff, Image, Layers3, Lock, Square, Type, Unlock } from 'lucide-react'
import type { Layer } from '../../types/layer'

const icons = { image: Image, text: Type, shape: Square }

interface Props {
  layers: Layer[]
  selectedId: string | null
  onSelect: (id: string) => void
  onEdit: (id: string, label: string, edit: (layer: Layer) => Layer) => void
}

export default function LayersPanel({ layers, selectedId, onSelect, onEdit }: Props) {
  return (
    <section className="layers-section">
      <h3><Layers3 size={16} /> Layers <span className="numeric">{layers.length}</span></h3>
      {layers.length === 0 && <p className="muted">Imported images and other layers appear here.</p>}
      <ul className="layers-list">
        {layers.toReversed().map((layer) => {
          const Icon = icons[layer.type]
          return (
            <li key={layer.id} className={layer.id === selectedId ? 'layer-selected' : ''}>
              <button className="layer-name" onClick={() => onSelect(layer.id)} aria-pressed={layer.id === selectedId}>
                <Icon size={15} /><span>{layer.name}</span>
              </button>
              <button className="icon-button" title={layer.visible ? 'Hide layer' : 'Show layer'}
                aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                onClick={() => onEdit(layer.id, layer.visible ? 'Hide layer' : 'Show layer', (current) => ({ ...current, visible: !current.visible }))}>
                {layer.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <button className="icon-button" title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
                onClick={() => onEdit(layer.id, layer.locked ? 'Unlock layer' : 'Lock layer', (current) => ({ ...current, locked: !current.locked }))}>
                {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
