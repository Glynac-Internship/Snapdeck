import { useState } from 'react'
import Dialog from '../../components/ui/Dialog'
import type { ExportFormat, ExportOptions } from '../../types/export'

export default function ExportDialog({ width, height, onClose, onExport }: {
  width: number; height: number; onClose: () => void; onExport: (options: ExportOptions) => Promise<void>
}) {
  const [format, setFormat] = useState<ExportFormat>('png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <Dialog title="Export artwork" busy={busy} onClose={onClose}>
    <form className="control-form" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const size = { width: Number(data.get('width')), height: Number(data.get('height')) }
      if (size.width * size.height > 24_000_000) {
        setError('Choose an export size under 24 megapixels.')
        return
      }
      const quality = Number(data.get('quality')) / 100
      const options: ExportOptions = format === 'png' ? { ...size, format }
        : format === 'jpeg' ? { ...size, format, quality, backgroundColor: String(data.get('background')) }
        : { ...size, format, quality }
      setBusy(true)
      setError('')
      try { await onExport(options); onClose() }
      catch (error) { setError(error instanceof Error ? error.message : 'Export failed.') }
      finally { setBusy(false) }
    }}>
      <label>Format<select value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
        <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option>
      </select></label>
      <div className="field-grid">
        <label>Width<input name="width" type="number" min="1" max="8192" defaultValue={width} required /></label>
        <label>Height<input name="height" type="number" min="1" max="8192" defaultValue={height} required /></label>
      </div>
      {format !== 'png' && <label>Quality (%)<input name="quality" type="number" min="1" max="100" defaultValue="90" required /></label>}
      {format === 'jpeg' && <label>Background <input name="background" type="color" defaultValue="#ffffff" /></label>}
      {error && <p role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Exporting…' : 'Download'}</button>
    </form>
  </Dialog>
}
