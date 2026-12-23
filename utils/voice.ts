export function stripReasoningContent(text: string): string {
  if (!text) { return '' }
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .replace(/<!--\s*dify-deepseek-reasoning\s*-->[\s\S]*?(?=\n\n|$)/gi, '')
    .replace(/<!--\s*dify-[a-z0-9_-]*reasoning[a-z0-9_-]*\s*-->/gi, '')
    .trim()
}

export function removeDuplicateResponse(text: string): string {
  const cleaned = stripReasoningContent(text)
  const trimmed = cleaned.trim()
  if (trimmed.length > 20) {
    const half = Math.floor(trimmed.length / 2)
    const firstHalf = trimmed.slice(0, half).trim()
    const secondHalf = trimmed.slice(half).trim()
    if (firstHalf === secondHalf) {
      return firstHalf
    }
  }
  return cleaned
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' fragmento de código omitido ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/^[\s]*[-*+]\s+/gm, '')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    .replace(/https?:\/\/\S+/g, 'enlace web')
    .replace(/\n+/g, '. ')
    .trim()
}

export function compressAvatarToDataUrl(file: File, maxSize = 256, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Formato de imagen no soportado.'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        resolve(dataUrl)
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}
