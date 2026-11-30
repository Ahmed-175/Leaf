const MAX_SOURCE_BYTES = 40 * 1024 * 1024
const MAX_OUTPUT_LENGTH = 10_000_000

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The selected file could not be read as an image.'))
    }
    image.src = url
  })
}

function canvasFor(width: number, height: number): {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
} {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image processing is unavailable.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

export async function fileToCoverImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('That image is too large. Choose one under 40 MB.')
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('SVG images are not supported as covers.')
  }

  const image = await loadImage(file)
  const maxWidth = 1800
  const maxHeight = 1100
  const scale = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight)
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const { canvas, context } = canvasFor(width, height)
  context.drawImage(image, 0, 0, width, height)

  for (const quality of [0.84, 0.72, 0.6]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrl.length <= MAX_OUTPUT_LENGTH) return dataUrl
  }
  throw new Error('The image is too detailed. Choose a smaller file.')
}
