// 模块：组件 · 页头（PageHead）
// 职责：内页统一的页头：mono 小标 + 楷体大标题 + 说明 + 右侧动作

import type { ReactNode } from 'react'

interface PageHeadProps {
  kicker?: string
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHead({ kicker, title, subtitle, actions, className }: PageHeadProps) {
  return (
    <header className={`page-head ${className ?? ''}`}>
      <div className="page-head__main">
        {kicker ? <p className="page-head__kicker label">{kicker}</p> : null}
        <h1 className="page-head__title t-display">{title}</h1>
        {subtitle ? <p className="page-head__sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </header>
  )
}
