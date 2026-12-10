// 模块：组件 · 相册（AlbumGallery）
// 职责：加载带权限的相册照片（fetch + token → blob URL）、宫格展示、点开大图；本人可删除
// 说明：照片接口需要 Authorization，不能直接塞进 <img src>，所以先取 Blob 再展示。

import { useEffect, useMemo, useState } from 'react'
import { apiLoadPhoto } from '../lib/api'
import { useToast } from './Toast'
import type { UserPhoto } from '../lib/types'

interface AlbumGalleryProps {
  photos: UserPhoto[]
  onDelete?: (photo: UserPhoto) => Promise<void> | void
  emptyText?: string
}

export function AlbumGallery({ photos, onDelete, emptyText = '相册还空着。' }: AlbumGalleryProps) {
  const { toast } = useToast()
  const [urls, setUrls] = useState<Record<number, string>>({})
  const [viewing, setViewing] = useState<UserPhoto | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const idsKey = useMemo(() => photos.map((photo) => photo.id).join(','), [photos])

  useEffect(() => {
    let alive = true
    const created: string[] = []
    setUrls({})
    photos.forEach((photo) => {
      apiLoadPhoto(photo.url)
        .then((blob) => {
          if (!alive) return
          const url = URL.createObjectURL(blob)
          created.push(url)
          setUrls((prev) => ({ ...prev, [photo.id]: url }))
        })
        .catch(() => {
          /* 单张失败就空着，不打断整页 */
        })
    })
    return () => {
      alive = false
      created.forEach((url) => URL.revokeObjectURL(url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey])

  if (photos.length === 0) {
    return <p className="album-empty t-kai">{emptyText}</p>
  }

  const remove = async (photo: UserPhoto) => {
    if (!onDelete || busyId) return
    setBusyId(photo.id)
    try {
      await onDelete(photo)
      setViewing(null)
    } catch {
      toast('这张照片没删掉，等会儿再试。')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="album-grid">
        {photos.map((photo) => (
          <figure key={photo.id} className="album-cell">
            <button
              type="button"
              className="album-cell__open"
              aria-label="看大图"
              onClick={() => setViewing(photo)}
            >
              {urls[photo.id] ? (
                <img src={urls[photo.id]} alt="" loading="lazy" />
              ) : (
                <span className="album-cell__loading" aria-hidden="true" />
              )}
            </button>
            {onDelete ? (
              <button
                type="button"
                className="album-cell__delete mono"
                disabled={busyId === photo.id}
                onClick={() => void remove(photo)}
              >
                {busyId === photo.id ? '…' : '删除'}
              </button>
            ) : null}
          </figure>
        ))}
      </div>

      {viewing && urls[viewing.id] ? (
        <div className="album-lightbox" role="dialog" aria-label="相册大图" onClick={() => setViewing(null)}>
          <img src={urls[viewing.id]} alt="" onClick={(event) => event.stopPropagation()} />
          <button
            type="button"
            className="album-lightbox__close mono"
            onClick={() => setViewing(null)}
          >
            关闭
          </button>
        </div>
      ) : null}
    </>
  )
}
