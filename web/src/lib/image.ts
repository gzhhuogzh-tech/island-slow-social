// 模块：基础 · 图片处理（Web）
// 职责：上传前在浏览器里裁/压图片——头像压到 512、相册最长边 1600，顺手去掉 EXIF（Canvas 重绘）

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('这张图片打不开'))
    image.src = url
  })

export async function resizeImageFile(file: File, maxEdge: number, quality = 0.86): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('只支持图片文件')
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('浏览器不支持图片处理')
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )
    if (!blob) throw new Error('图片处理失败，换一张试试')
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'island-image'
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** 头像：正方形裁切（居中裁最大正方形），输出 512 JPEG */
export async function cropSquareAvatar(file: File, size = 512): Promise<File> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const edge = Math.min(image.naturalWidth, image.naturalHeight)
    const sx = (image.naturalWidth - edge) / 2
    const sy = (image.naturalHeight - edge) / 2
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) throw new Error('浏览器不支持图片处理')
    context.drawImage(image, sx, sy, edge, edge, 0, 0, size, size)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
    if (!blob) throw new Error('图片处理失败，换一张试试')
    return new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
