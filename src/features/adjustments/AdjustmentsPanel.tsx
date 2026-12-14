import { useState } from 'react'
import { DEFAULT_IMAGE_ADJUSTMENTS, IMAGE_PRESETS } from '../../constants'
import type { ImageAdjustments, ImageLayer } from '../../types/layer'

type Adjustment = keyof ImageAdjustments
const sliders = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100, scale: 100 },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100, scale: 100 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100, scale: 100 },
  { key: 'blur', label: 'Blur', min: 0, max: 20, scale: 1 },
] as const

interface Props {
  layer: ImageLayer | undefined
  onPreview: (adjustments: ImageAdjustments | null) => void
  onChange: (label: string, adjustments: ImageAdjustments, preset?: ImageLayer['preset']) => void
}

export default function AdjustmentsPanel({ layer, onPreview, onChange }: Props) {
  const [draft, setDraft] = useState<ImageAdjustments | null>(null)
  const values = draft ?? layer?.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS

  function change(key: Adjustment, value: number) {
    const next = { ...values, [key]: value }
    setDraft(next)
    onPreview(next)
  }

  function finish(label: string) {
    if (!draft) return
    onChange(label, draft)
    setDraft(null)
    onPreview(null)
  }

  return (
    <>
      <section className="panel-section">
        <h3>Quick looks</h3>
        <div className="preset-list">
          {IMAGE_PRESETS.map((preset) => <button className="button secondary" key={preset.id} disabled={!layer || layer.locked}
            aria-pressed={layer?.preset?.id === preset.id}
            onClick={() => onChange(`Preset: ${preset.name}`, preset.adjustments, preset)}>{preset.name}</button>)}
        </div>
      </section>
      <section className="panel-section">
        <h3>Light & color</h3>
        <fieldset className="sliders" disabled={!layer || layer.locked}>
          {sliders.map(({ key, label, min, max, scale }) => {
            const value = Math.round(values[key] * scale)
            return (
              <label className="slider-field" key={key}>
                <span>{label}<output className="numeric">{value}{key === 'blur' ? ' px' : ''}</output></span>
                <input aria-label={label} type="range" min={min} max={max} value={value}
                  onChange={(event) => change(key, event.currentTarget.valueAsNumber / scale)}
                  onPointerUp={() => finish(label)}
                  onPointerCancel={() => { setDraft(null); onPreview(null) }}
                  onKeyUp={() => finish(label)}
                  onBlur={() => finish(label)}
                />
              </label>
            )
          })}
        </fieldset>
      </section>

    </>
  )
}
