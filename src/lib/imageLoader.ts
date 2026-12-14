import { SUPPORTED_IMAGE_TYPES } from '../constants'
import type { Asset } from '../types/document'

const MAX_FILE_SIZE = 30 * 1024 * 1024
const MAX_IMAGE_PIXELS = 24_000_000
const MAX_IMAGE_EDGE = 8192

export interface LoadedImage {
  asset: Asset
  bitmap: ImageBitmap
}

export async function loadImage(file: File): Promise<LoadedImage> {
  if (!SUPPORTED_IMAGE_TYPES.some((type) => type === file.type)) {
    throw new Error('Choose a PNG, JPEG, or WebP image.')
  }
  if (file.size > MAX_FILE_SIZE) throw new Error('Choose an image under 30 MB.')

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This image could not be opened. Try a different file.')
  }

  const { width, height } = bitmap
  if (width > MAX_IMAGE_EDGE || height > MAX_IMAGE_EDGE || width * height > MAX_IMAGE_PIXELS) {
    bitmap.close()
    throw new Error('Choose an image under 24 megapixels with sides up to 8,192 pixels.')
  }

  return {
    asset: { id: crypto.randomUUID(), original: file, mimeType: file.type, filename: file.name, width, height },
    bitmap,
  }
}
