import { describe, expect, it } from 'vitest'
import {
  MAX_FILE_SIZE_BYTES,
  validateFileSelection,
  validateImageFile,
} from '../utils/imageValidation'

function createFakeFile(name, type, sizeBytes) {
  const bytes = new Uint8Array(Math.min(sizeBytes, 32))
  const file = new File([bytes], name, { type })
  if (sizeBytes !== bytes.length) {
    Object.defineProperty(file, 'size', { value: sizeBytes })
  }
  return file
}

describe('imageValidation', () => {
  it('accepts valid JPEG, PNG, and WEBP images within dimension bounds', async () => {
    const decodeOk = async () => ({ width: 800, height: 600 })

    const jpeg = await validateImageFile(
      createFakeFile('device.jpg', 'image/jpeg', 2048),
      { decodeImage: decodeOk },
    )
    expect(jpeg.valid).toBe(true)
    expect(jpeg.metadata.format).toBe('JPEG')
    expect(jpeg.metadata.width).toBe(800)

    const png = await validateImageFile(
      createFakeFile('board.png', 'image/png', 4096),
      { decodeImage: decodeOk },
    )
    expect(png.valid).toBe(true)
    expect(png.metadata.format).toBe('PNG')

    const webp = await validateImageFile(
      createFakeFile('cable.webp', 'image/webp', 4096),
      { decodeImage: decodeOk },
    )
    expect(webp.valid).toBe(true)
    expect(webp.metadata.format).toBe('WEBP')
  })

  it('rejects unsupported extensions and MIME types', async () => {
    const txt = await validateImageFile(
      createFakeFile('notes.txt', 'text/plain', 120),
    )
    expect(txt.valid).toBe(false)
    expect(txt.error).toMatch(/unsupported file extension/i)

    const gif = await validateImageFile(
      createFakeFile('anim.jpg', 'image/gif', 120),
    )
    expect(gif.valid).toBe(false)
    expect(gif.error).toMatch(/unsupported file type/i)
  })

  it('rejects empty files and files larger than 5 MB', async () => {
    const empty = await validateImageFile(
      createFakeFile('empty.jpg', 'image/jpeg', 0),
    )
    expect(empty.valid).toBe(false)
    expect(empty.error).toMatch(/empty/i)

    const oversized = await validateImageFile(
      createFakeFile('huge.png', 'image/png', MAX_FILE_SIZE_BYTES + 1),
    )
    expect(oversized.valid).toBe(false)
    expect(oversized.error).toMatch(/5 MB/i)
  })

  it('rejects corrupted/unreadable images', async () => {
    const decodeFail = async () => {
      throw new Error('decode failed')
    }

    const result = await validateImageFile(
      createFakeFile('broken.jpg', 'image/jpeg', 512),
      { decodeImage: decodeFail },
    )
    expect(result.valid).toBe(false)
    expect(result.error).toMatch(/corrupted|readable/i)
  })

  it('rejects images below minimum or above maximum dimensions', async () => {
    const tooSmall = await validateImageFile(
      createFakeFile('tiny.png', 'image/png', 512),
      { decodeImage: async () => ({ width: 8, height: 16 }) },
    )
    expect(tooSmall.valid).toBe(false)
    expect(tooSmall.error).toMatch(/16×16/)

    const tooLarge = await validateImageFile(
      createFakeFile('giant.png', 'image/png', 512),
      { decodeImage: async () => ({ width: 10001, height: 500 }) },
    )
    expect(tooLarge.valid).toBe(false)
    expect(tooLarge.error).toMatch(/10000×10000/)
  })

  it('rejects multiple dropped files cleanly', () => {
    const f1 = createFakeFile('a.jpg', 'image/jpeg', 100)
    const f2 = createFakeFile('b.jpg', 'image/jpeg', 100)
    const res = validateFileSelection([f1, f2])
    expect(res.valid).toBe(false)
    expect(res.error).toMatch(/one image at a time/i)
  })
})
