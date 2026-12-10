// 模块：组件 · 状态位（Feedback）
// 职责：加载 / 空态 / 失败三种安静的状态位，文案一律走 copy 兜底

import type { ReactNode } from 'react'
import { IconRefresh } from './icons'

export function LoadingLine({ text }: { text: string }) {
  return (
    <div className="loading-line" role="status">
      <span className="loading-line__dot" aria-hidden="true" />
      <span>{text}</span>
    </div>
  )
}

export function EmptyState({ text, hint, action }: { text: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-state__mark" aria-hidden="true">
        ∿
      </span>
      <p className="empty-state__text">{text}</p>
      {hint ? <p className="empty-state__hint">{hint}</p> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="empty-state">
      <p className="empty-state__text">{text}</p>
      {onRetry ? (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          <IconRefresh />
          再试一次
        </button>
      ) : null}
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <span className="skeleton skeleton--line skeleton--short" />
      <span className="skeleton skeleton--line skeleton--title" />
      <span className="skeleton skeleton--line" />
      <span className="skeleton skeleton--line skeleton--meta" />
    </div>
  )
}
