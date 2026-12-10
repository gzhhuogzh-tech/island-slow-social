// 模块：组件 · 后台导航（AdminTabs）
// 职责：岛务台三个工作台之间的切换（守岛人接线台 / 内容审核 / 举报台账）+ 管理员信息与退出
// 说明：后台页面共用；没有管理员 token 时各页面自己重定向到 /admin/login

import { Link } from 'react-router-dom'
import { clearAdmin, useAdminSession } from '../lib/adminSession'
import { Wordmark } from './Wordmark'

export type AdminSection = 'keeper' | 'posts' | 'reports'

const ITEMS: { key: AdminSection; label: string; to: string }[] = [
  { key: 'keeper', label: '守岛人接线台', to: '/admin' },
  { key: 'posts', label: '内容审核', to: '/admin/posts' },
  { key: 'reports', label: '举报台账', to: '/admin/reports' },
]

export function AdminTabs({ active }: { active: AdminSection }) {
  const { admin } = useAdminSession()

  const logout = () => {
    clearAdmin()
    window.location.assign('/admin/login')
  }

  return (
    <header className="admin-tabs">
      <div className="admin-tabs__brand">
        <Wordmark size="sm" />
        <span className="admin-tabs__mark mono">岛务台</span>
      </div>
      <nav className="admin-tabs__nav" aria-label="后台工作台">
        {ITEMS.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className={`admin-tabs__link ${active === item.key ? 'is-active' : ''}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="admin-tabs__right">
        <span className="admin-tabs__who mono">值班 · {admin?.displayName ?? '管理员'}</span>
        <button type="button" className="admin-tabs__logout mono" onClick={logout}>
          退出后台
        </button>
      </div>
    </header>
  )
}
