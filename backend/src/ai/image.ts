// Upload inspection. Files are checked by their bytes, never by the name or the
// Content-Type the client claims, and are never written to disk.

export type ImageKind = 'jpeg' | 'png' | 'webp'
export type ImageInfo = { kind: ImageKind; width: number; height: number; editedWith: string | null }

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export function sniffImage(buf: Buffer): ImageKind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  return null
}

function jpegSize(buf: Buffer): { width: number; height: number } | null {
  let i = 2
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null
    const marker = buf[i + 1]
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2
      continue
    }
    const len = buf.readUInt16BE(i + 2)
    // SOF0-SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) }
    }
    i += 2 + len
  }
  return null
}

function webpSize(buf: Buffer): { width: number; height: number } | null {
  const chunk = buf.toString('ascii', 12, 16)
  if (chunk === 'VP8 ' && buf.length >= 30) return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const b = buf.readUInt32LE(21)
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X' && buf.length >= 30) return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 }
  return null
}

const EDITORS = ['photoshop', 'gimp', 'snapseed', 'picsart', 'lightroom', 'canva', 'pixlr', 'affinity', 'facetune', 'remini']

/** Looks for an editing app's name in the metadata (EXIF Software, XMP CreatorTool). */
function editedWith(buf: Buffer): string | null {
  const head = buf.subarray(0, Math.min(buf.length, 128 * 1024)).toString('latin1').toLowerCase()
  return EDITORS.find((e) => head.includes(e)) ?? null
}

export function inspectImage(buf: Buffer): ImageInfo | null {
  const kind = sniffImage(buf)
  if (!kind) return null
  const size = kind === 'jpeg' ? jpegSize(buf) : kind === 'png' ? (buf.length >= 24 ? { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) } : null) : webpSize(buf)
  if (!size || size.width < 1 || size.height < 1 || size.width > 20000 || size.height > 20000) return null
  return { kind, ...size, editedWith: editedWith(buf) }
}
