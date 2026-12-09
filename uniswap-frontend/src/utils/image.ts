export const MAX_IMAGE_BYTES = 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function validateImage(file: File): string {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Photo must be a JPG, PNG or WebP image'
  if (file.size > MAX_IMAGE_BYTES) return 'Photo must be 1 MB or smaller'
  return ''
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Could not read the photo'))
    reader.readAsDataURL(file)
  })
}
