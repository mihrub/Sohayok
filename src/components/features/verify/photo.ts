'use client'

/** The API's limit for each photo. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
/** What the API can read. */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** Long side of a redrawn photo: still sharp enough to read a card (the API reads best from 900px up). */
const LONG_SIDE = 2000

export class PhotoError extends Error {
  constructor(readonly reason: 'photo' | 'tooLarge' | 'type') {
    super(reason)
  }
}

/**
 * A photo the API can take is sent untouched, so the editing-app names in its
 * metadata reach the tamper check. Only a photo it could not take (over 5 MB,
 * or HEIC from some phones) is redrawn as a JPEG of at most 2000px.
 */
export async function preparePhoto(file: File): Promise<File> {
  if (file.size <= MAX_PHOTO_BYTES && PHOTO_TYPES.includes(file.type)) return file
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new PhotoError(PHOTO_TYPES.includes(file.type) ? 'photo' : 'type')
  }
  const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) throw new PhotoError('photo')
  if (blob.size > MAX_PHOTO_BYTES) throw new PhotoError('tooLarge')
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}

/**
 * Demo only: draws a stand-in ID card or face, so the check can be tried on a
 * computer without a camera. A strip of random pixels makes every sample
 * different, or the duplicate check would flag the second person to use one.
 */
export async function samplePhoto(kind: 'document' | 'selfie'): Promise<File> {
  const [w, h] = kind === 'document' ? [1200, 760] : [720, 720]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')
  if (!g) throw new PhotoError('photo')
  const face = (x: number, y: number, r: number) => {
    g.fillStyle = '#c68a5e'
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#2b2118'
    for (const dx of [-r / 2.6, r / 2.6]) {
      g.beginPath()
      g.arc(x + dx, y - r / 6, r / 11, 0, Math.PI * 2)
      g.fill()
    }
    g.fillRect(x - r / 4, y + r / 2.6, r / 2, r / 14)
  }
  if (kind === 'document') {
    g.fillStyle = '#e8efe4'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#1f5130'
    g.fillRect(0, 0, w, 120)
    g.fillStyle = '#d9d2c3'
    g.fillRect(70, 180, 300, 380)
    face(220, 330, 95)
    g.fillStyle = '#5b6b5f'
    for (const [y, len] of [[220, 560], [300, 440], [380, 620], [460, 380], [540, 500]]) g.fillRect(430, y, len, 34)
  } else {
    g.fillStyle = '#3a4a52'
    g.fillRect(0, 0, w, h)
    face(w / 2, h / 2 - 20, 210)
  }
  const strip = g.createImageData(96, 6)
  crypto.getRandomValues(strip.data)
  for (let i = 3; i < strip.data.length; i += 4) strip.data[i] = 255
  g.putImageData(strip, w - 112, h - 22)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new PhotoError('photo')
  return new File([blob], `sample-${kind}.png`, { type: 'image/png' })
}
