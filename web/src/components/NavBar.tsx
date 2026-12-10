// 模块：组件 · 贴底浮动药丸导航（NavBar）
// 职责：海岸 / 篝火 / 拾贝 / 我的岛；当前项暖点在左、玻璃胶囊高亮
// 说明：回声与搜索在顶栏；守岛人 / 避风湾 / 灯塔 / 海湾 / 笔友从首页岛屿地图进；沉浸页不渲染

import { NavLink } from 'react-router-dom'

const ITEMS = [
  { to: '/', label: '海岸', end: true },
  { to: '/fire', label: '篝火', end: false },
  { to: '/glimmer', label: '拾贝', end: false },
  { to: '/mine', label: '我的岛', end: false },
]

export function NavBar() {
  return (
    <nav className="navbar" aria-label="岛上的去处">
      <ul className="navbar__list">
        {ITEMS.map((item) => (
          <li key={item.to} className="navbar__item">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}
            >
              <span className="navbar__dot" aria-hidden="true" />
              <span className="navbar__text">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
