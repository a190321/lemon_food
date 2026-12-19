/** 上傳前在裝置上壓縮：長邊最多 1200px，優先 WebP（Safari 不支援時改用 JPEG） */
export async function compressImage(file: File, maxSide = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const encode = (type: string, q: number) => new Promise<Blob | null>(res => canvas.toBlob(res, type, q))
  const webp = await encode('image/webp', 0.82)
  if (webp && webp.type === 'image/webp') return webp
  const jpeg = await encode('image/jpeg', 0.85)
  if (!jpeg) throw new Error('無法處理這張照片')
  return jpeg
}
