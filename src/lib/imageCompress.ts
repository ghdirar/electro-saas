// Client-side photo compression for trade-in submissions - a canvas resize
// + decreasing JPEG quality until under the target size, so no image
// library dependency is needed (same spirit as the hand-rolled CSV parser).
const MAX_DIMENSION = 1280
const TARGET_BYTES = 200 * 1024

export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas not supported')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  let quality = 0.8
  let blob = await toBlob(canvas, quality)
  while (blob.size > TARGET_BYTES && quality > 0.3) {
    quality -= 0.1
    blob = await toBlob(canvas, quality)
  }
  return blob
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('compression failed'))),
      'image/jpeg',
      quality,
    )
  })
}
