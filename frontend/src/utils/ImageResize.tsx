/**
 * Shrinks a photo in the browser before upload: longest side 1200 px, JPEG. A 5 MB phone photo becomes
 * ~150 KB, so uploading is fast and the server (which compresses again) stays light.
 */
export async function shrinkPhoto(file: File, maxPx = 1200, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) throw new Error(`${file.name}: this browser cannot read this photo type. Use JPG or PNG.`)
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * scale))
  const h = Math.max(1, Math.round(bmp.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Cannot process photos in this browser')
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality))
  if (!blob) throw new Error(`${file.name}: could not compress`)
  return blob
}

export async function uploadPhoto(url: string, file: File, post: (url: string, form: FormData) => Promise<unknown>) {
  const small = await shrinkPhoto(file)
  const form = new FormData()
  form.append('file', small, file.name.replace(/\.[^.]+$/, '') + '.jpg')
  await post(url, form)
}
