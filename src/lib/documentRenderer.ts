import type { EditorDocument } from '../types/document'
import type { Layer } from '../types/layer'
import type { LoadedImage } from './imageLoader'

export function layerMatrix(layer: Layer) {
  const { position, rotation, scale, dimensions, flipx, flipy } = layer.transform
  const { width, height } = dimensions
  return new DOMMatrix()
    .translateSelf(position.x + width / 2, position.y + height / 2)
    .rotateSelf(rotation)
    .scaleSelf(scale.x * (flipx ? -1 : 1), scale.y * (flipy ? -1 : 1))
    .translateSelf(-width / 2, -height / 2)
}

export function layerAt(layers: Layer[], x: number, y: number) {
  return layers.findLast((layer) => {
    if (!layer.visible) return false
    const point = layerMatrix(layer).inverse().transformPoint({ x, y })
    const { width, height } = layer.transform.dimensions
    return point.x >= 0 && point.y >= 0 && point.x <= width && point.y <= height
  })
}

export function renderDocument(
  context: CanvasRenderingContext2D,
  document: EditorDocument,
  images: ReadonlyMap<string, LoadedImage>,
) {
  context.clearRect(0, 0, document.width, document.height)
  if (document.background) {
    context.fillStyle = document.background
    context.fillRect(0, 0, document.width, document.height)
  }

  for (const layer of document.layers) {
    if (!layer.visible) continue
    const { width, height } = layer.transform.dimensions
    const matrix = layerMatrix(layer)
    context.save()
    context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f)
    context.globalAlpha = layer.opacity
    context.globalCompositeOperation = layer.blendMode === 'normal' ? 'source-over' : layer.blendMode

    if (layer.type === 'image') {
      const image = images.get(layer.assetId)?.bitmap
      if (image) {
        const { brightness, contrast, saturation, blur } = layer.adjustments
        context.filter = `brightness(${1 + brightness}) contrast(${1 + contrast}) saturate(${1 + saturation}) blur(${blur}px)`
        const crop = layer.crop ?? { x: 0, y: 0, width: image.width, height: image.height }
        context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
      }
    } else if (layer.type === 'text') {
      context.font = `${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`
      context.textAlign = layer.alignment
      context.textBaseline = 'top'
      context.fillStyle = layer.fillColor
      const x = layer.alignment === 'center' ? width / 2 : layer.alignment === 'right' ? width : 0
      context.fillText(layer.content, x, 0, width)
    } else {
      context.beginPath()
      if (layer.shapeType === 'circle') context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI)
      else if (layer.shapeType === 'polygon') {
        context.moveTo(width / 2, 0)
        context.lineTo(width, height)
        context.lineTo(0, height)
        context.closePath()
      } else context.rect(0, 0, width, height)
      context.fillStyle = layer.fillColor
      context.fill()
      if (layer.strokeWidth > 0) {
        context.strokeStyle = layer.strokeColor
        context.lineWidth = layer.strokeWidth
        context.stroke()
      }
    }

    context.restore()
  }
}
