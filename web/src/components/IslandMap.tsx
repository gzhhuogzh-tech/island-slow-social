// 模块：组件 · 岛屿地图（IslandMap）
// 职责：首页「岛屿地图」：把岛上所有去处摊开，别藏在角落；写一段放在最前面

import { Link } from 'react-router-dom'
import { IconArrow } from './icons'

interface MapItem {
  no: string
  name: string
  desc: string
  to: string
  tone: string
  tag?: string
}

const ITEMS: MapItem[] = [
  { no: '01', name: '写一段', desc: '把今天的事放上篝火', to: '/compose', tone: 'warm', tag: 'WRITE' },
  { no: '02', name: '灯塔来信', desc: '写给未来的自己', to: '/lighthouse', tone: 'lamp', tag: 'LETTER' },
  { no: '03', name: '同频海湾', desc: '不说话，也知道彼此在', to: '/bay', tone: 'cove', tag: 'BAY' },
  { no: '04', name: '笔友信箱', desc: '一天一封，明早送到', to: '/penpal', tone: 'shell', tag: 'PEN' },
  { no: '05', name: '避风湾', desc: '风大的时候先收帆', to: '/cove', tone: 'sage', tag: 'COVE' },
  { no: '06', name: '拾贝集', desc: '捡回来的都收着', to: '/glimmer', tone: 'sand', tag: 'GLIMMER' },
  { no: '07', name: '回声', desc: '有人回应过你', to: '/echo', tone: 'echo', tag: 'ECHO' },
  { no: '08', name: '发现', desc: '搜一搜岛上的故事', to: '/discover', tone: 'ink', tag: 'SEARCH' },
  { no: '09', name: '私信', desc: '只给一个人看的话', to: '/messages', tone: 'shell', tag: 'MESSAGE' },
  { no: '10', name: '月度来信', desc: '这个月，岛上替你记着', to: '/monthly', tone: 'warm', tag: 'MONTHLY' },
]

export function IslandMap() {
  return (
    <section className="island-map" aria-labelledby="island-map-title">
      <div className="island-map__head">
        <div>
          <p className="label">ISLAND MAP · 所有岛都在这里</p>
          <h2 id="island-map-title" className="island-map__title t-section">
            岛屿地图
          </h2>
        </div>
        <p className="island-map__hint mono">想去哪，就点哪</p>
      </div>
      <ul className="island-map__grid">
        {ITEMS.map((item) => (
          <li key={item.no}>
            <Link to={item.to} className={`island-tile island-tile--${item.tone}`}>
              <span className="island-tile__no mono">{item.no}</span>
              <span className="island-tile__name">{item.name}</span>
              <span className="island-tile__desc">{item.desc}</span>
              <span className="island-tile__tag mono">{item.tag}</span>
              <span className="island-tile__go" aria-hidden="true">
                <IconArrow size={14} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
