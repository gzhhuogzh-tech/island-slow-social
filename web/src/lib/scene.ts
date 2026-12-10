// 模块：基础 · 场景图（Web）
// 职责：模块 → 场景图的唯一映射。图片是静态资产，不走 /api/images
// 说明：/api/images 那套图带水印与标题字，不适合做 Web 头图（见 ADR-0008 §3.4）。
// 2026-11 作者提供的照片素材：目前只用在故事详情头图（story，浅/深两版）；
// 篝火与守岛人保留原来的场景图（作者更偏好旧图）；其余照片备用，不重复使用。

export type SceneKey = 'feed' | 'story' | 'keeper' | 'sky' | 'glimmer' | 'cove'

const NIGHT: Record<SceneKey, string> = {
  feed: '/scenes/dusk_hills.jpg',
  story: '/scenes/photo-pond-dark.jpg',
  keeper: '/scenes/night_tower.jpg',
  sky: '/scenes/night_sky.jpg',
  glimmer: '/scenes/day_creek.jpg',
  cove: '/scenes/night_sky.jpg',
}

const DAY: Record<SceneKey, string> = {
  feed: '/scenes/day_island.jpg',
  story: '/scenes/photo-pond-light.jpg',
  keeper: '/scenes/night_tower.jpg',
  sky: '/scenes/day_island.jpg',
  glimmer: '/scenes/day_creek.jpg',
  cove: '/scenes/day_island.jpg',
}

export function sceneImage(key: SceneKey, theme: 'day' | 'night'): string {
  return theme === 'day' ? DAY[key] : NIGHT[key]
}
