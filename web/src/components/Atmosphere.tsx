// 模块：组件 · 氛围层（Atmosphere）
// 职责：非首页的星野 / 雾层 / 呼吸光晕；同屏呼吸光源 ≤2
// 说明：首页的海面由 SeaWaves Canvas 负责，这里只给内容页铺底

interface AtmosphereProps {
  /** quiet：更暗更静，用于详情沉浸阅读 */
  variant?: 'default' | 'quiet' | 'warm'
}

export function Atmosphere({ variant = 'default' }: AtmosphereProps) {
  return (
    <div className={`atmos atmos--${variant}`} aria-hidden="true">
      <div className="atmos__base" />
      <div className="atmos__stars" />
      <div className="atmos__glow atmos__glow--warm" />
      <div className="atmos__glow atmos__glow--cool" />
      <div className="atmos__haze" />
    </div>
  )
}
