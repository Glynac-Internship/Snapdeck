import { renderDocument } from '../../lib/documentRenderer'
import type { LoadedImage } from '../../lib/imageLoader'
import type { EditorDocument } from '../../types/document'

export async function downloadPng(document: EditorDocument, images: ReadonlyMap<string, LoadedImage>) {
  const canvas = window.document.createElement('canvas')
  canvas.width = document.width
  canvas.height = document.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The export canvas could not be created.')
  renderDocument(context, document, images)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The PNG could not be exported.')
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement('a')
  anchor.href = url
  anchor.download = 'snapdeck.png'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
