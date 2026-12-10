// 模块：组件 · 场景头图（SceneHero）
// 职责：篝火 / 故事 / 守岛人的压图头图：场景图 + 雾层 + 压图标题；
//       高度按页面不同（tokens §8.2：每页头图高度不同），沉浸阅读时降到 128

import type { ReactNode } from 'react'
import { sceneImage, type SceneKey } from '../lib/scene'
import { useResolvedTheme } from '../lib/theme'

interface SceneHeroProps {
  scene: SceneKey
  height?: 'feed' | 'story' | 'keeper' | 'compact'
  label?: string
  title?: string
  subtitle?: string
  immersive?: boolean
  /** 头图右上角的动作（沉浸 / 举报等） */
  actions?: ReactNode
  children?: ReactNode
}

export function SceneHero({ scene, height = 'feed', label, title, subtitle, immersive = false, actions, children }: SceneHeroProps) {
  const theme = useResolvedTheme()
  return (
    <header className={`scene-hero scene-hero--${height} ${immersive ? 'is-immersive' : ''}`}>
      <img className="scene-hero__img" src={sceneImage(scene, theme)} alt="" aria-hidden="true" decoding="async" />
      <div className="scene-hero__mist" aria-hidden="true" />
      <div className="scene-hero__scrim" aria-hidden="true" />
      {actions ? <div className="scene-hero__actions">{actions}</div> : null}
      <div className="scene-hero__text">
        {label ? <p className="scene-hero__label label">{label}</p> : null}
        {title ? <h1 className="scene-hero__title t-hero">{title}</h1> : null}
        {subtitle ? <p className="scene-hero__sub">{subtitle}</p> : null}
        {children}
      </div>
    </header>
  )
}
