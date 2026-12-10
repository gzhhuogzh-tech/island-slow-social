// 模块：组件 · 登录闸（LoginGate）
// 职责：需要注册账号的地方（灯塔来信、笔友信箱、木匣）统一给一张「需要一座有名字的岛」的卡

import { IconLamp } from './icons'
import { useLogin } from './LoginSheet'

interface LoginGateProps {
  title?: string
  desc?: string
}

export function LoginGate({ title = '这里需要登录', desc = '登录后才能使用这个角落' }: LoginGateProps) {
  const { open } = useLogin()
  return (
    <div className="login-gate card">
      <span className="login-gate__mark" aria-hidden="true">
        <IconLamp size={26} />
      </span>
      <h2 className="login-gate__title t-section">{title}</h2>
      <p className="login-gate__desc">{desc}</p>
      <button type="button" className="btn btn-primary" onClick={() => open({ reason: desc })}>
        登录 / 注册
      </button>
      <p className="login-gate__note">游客也能看故事、互动；写进灯塔和信箱的话，得有一座有名字的岛。</p>
    </div>
  )
}
