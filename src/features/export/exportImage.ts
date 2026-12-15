import { renderDocument } from '../../lib/documentRenderer'
import type { LoadedImage } from '../../lib/imageLoader'
import type { EditorDocument } from '../../types/document'
import type { ExportOptions } from '../../types/export'

export async function downloadImage(
  document: EditorDocument, images: ReadonlyMap<string, LoadedImage>, options: ExportOptions, name: string,
) {
  const canvas = window.document.createElement('canvas')
  canvas.width = options.width
  canvas.height = options.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The export canvas could not be created.')
  context.scale(options.width / document.width, options.height / document.height)
  renderDocument(context, document, images)
  if (options.format === 'jpeg') {
    context.resetTransform()
    context.globalCompositeOperation = 'destination-over'
    context.fillStyle = options.backgroundColor ?? '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const mime = `image/${options.format}`
  const quality = options.format === 'png' ? undefined : options.quality
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality))
  if (blob?.type !== mime) throw new Error(`This browser could not encode ${options.format.toUpperCase()}.`)
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement('a')
  anchor.href = url
  anchor.download = `${name.replace(/[\\/:*?"<>|]/g, '-').trim() || 'snapdeck'}.${options.format === 'jpeg' ? 'jpg' : options.format}`
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
