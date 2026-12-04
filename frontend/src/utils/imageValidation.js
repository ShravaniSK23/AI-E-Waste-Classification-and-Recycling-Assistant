export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]
export const MAX_FILE_SIZE_BYTES = 5242880 // 5 MB (matches backend MAX_UPLOAD_SIZE_BYTES)
export const MIN_IMAGE_DIMENSION = 16
export const MAX_IMAGE_DIMENSION = 10000

const EXTENSION_TO_FORMAT = {
  '.jpg': 'JPEG',
  '.jpeg': 'JPEG',
  '.png': 'PNG',
  '.webp': 'WEBP',
}

const MIME_TO_FORMAT = {
  'image/jpeg': 'JPEG',
  'image/jpg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WEBP',
}

export function getFileExtension(filename) {
  if (!filename || typeof filename !== 'string') return ''
  const dotIndex = filename.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return filename.slice(dotIndex).toLowerCase()
}

export function inferFormat(file) {
  const mime = String(file?.type || '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  if (MIME_TO_FORMAT[mime]) return MIME_TO_FORMAT[mime]
  const ext = getFileExtension(file?.name)
  return EXTENSION_TO_FORMAT[ext] || 'UNKNOWN'
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) {
    return '0 B'
  }
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatCategoryLabel(category) {
  if (!category || typeof category !== 'string') return 'Unknown Category'
  return category
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function validateFileSelection(fileList) {
  if (!fileList || fileList.length === 0) {
    return { valid: false, error: 'Please select an image file to upload.' }
  }
  if (fileList.length > 1) {
    return {
      valid: false,
      error: 'Multiple files detected. Please upload one image at a time.',
    }
  }
  return { valid: true, file: fileList[0] }
}

/**
 * Perform synchronous client-side file checks matching backend constraints.
 * Note: Client-side validation improves UX and is never a replacement for
 * authoritative server-side Pillow image verification.
 */
export function validateImageBasic(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' }
  }

  if (typeof file.size !== 'number' || file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Please choose a valid image.',
    }
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds the 5 MB (5,242,880 bytes) maximum limit.`,
    }
  }

  const ext = getFileExtension(file.name)
  if (ext && !ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file extension '${ext}'. Allowed formats: JPG, JPEG, PNG, WEBP.`,
    }
  }

  const normalizedMime = String(file.type || '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  if (
    normalizedMime &&
    normalizedMime !== 'application/octet-stream' &&
    !ALLOWED_MIME_TYPES.includes(normalizedMime)
  ) {
    return {
      valid: false,
      error: `Unsupported file type '${normalizedMime}'. Allowed formats: JPEG, PNG, WEBP.`,
    }
  }

  if (!ext && !normalizedMime) {
    return {
      valid: false,
      error: 'Could not determine file format. Please upload a JPG, PNG, or WEBP image.',
    }
  }

  return { valid: true }
}

function defaultDecodeImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      const width = img.naturalWidth || img.width
      const height = img.naturalHeight || img.height
      URL.revokeObjectURL(objectUrl)
      resolve({ width, height })
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Unreadable or corrupted image file.'))
    }

    img.src = objectUrl
  })
}

/**
 * Full client-side image validation: basic checks + browser image decode & dimensions.
 * Does not perform CNN preprocessing.
 */
export async function validateImageFile(
  file,
  { decodeImage = defaultDecodeImage } = {},
) {
  const basicResult = validateImageBasic(file)
  if (!basicResult.valid) {
    return basicResult
  }

  try {
    const { width, height } = await decodeImage(file)

    if (
      typeof width !== 'number' ||
      typeof height !== 'number' ||
      width < MIN_IMAGE_DIMENSION ||
      height < MIN_IMAGE_DIMENSION ||
      width > MAX_IMAGE_DIMENSION ||
      height > MAX_IMAGE_DIMENSION
    ) {
      return {
        valid: false,
        error: `Image dimensions (${width || 0}×${height || 0} px) must be between ${MIN_IMAGE_DIMENSION}×${MIN_IMAGE_DIMENSION} and ${MAX_IMAGE_DIMENSION}×${MAX_IMAGE_DIMENSION} pixels.`,
      }
    }

    return {
      valid: true,
      metadata: {
        filename: file.name || 'image',
        content_type: file.type || null,
        format: inferFormat(file),
        width,
        height,
        size_bytes: file.size,
      },
    }
  } catch {
    return {
      valid: false,
      error:
        'The file appears corrupted or is not a readable image. Please choose a valid JPG, PNG, or WEBP photo.',
    }
  }
}
