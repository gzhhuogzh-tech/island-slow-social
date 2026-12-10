// 模块：组件 · 岛上的四个地方（FourPlaces）
// 职责：首页「四个地方」2×2 大卡；点开就走，不再需要横向拖动
// 说明：替代原来的可拖横排卡轨（用户反馈横拖不好用）

import { Link } from 'react-router-dom'
import { IconArrow } from './icons'

interface Place {
  no: string
  title: string
  desc: string
  to: string
  tone: string
  tag: string
}

const PLACES: Place[] = [
  {
    no: '01',
    title: '篝火',
    desc: '夜里的话，慢慢说。读别人的真实故事，也可以坐下来听一会儿。',
    to: '/fire',
    tone: 'ember',
    tag: 'FIRE',
  },
  {
    no: '02',
    title: '拾贝',
    desc: '捡回来的都收着。把今天的一点点微光存下来，很小的事也算。',
    to: '/glimmer',
    tone: 'shell',
    tag: 'GLIMMER',
  },
  {
    no: '03',
    title: '避风湾',
    desc: '风大的时候先收帆。跟着光晕呼吸，什么都不做也可以。',
    to: '/cove',
    tone: 'cove',
    tag: 'COVE',
  },
  {
    no: '04',
    title: '守岛人',
    desc: '岛上一直有人。有句话，只说给你听；不知道该说什么也可以。',
    to: '/keeper',
    tone: 'lamp',
    tag: 'KEEPER',
  },
]

export function FourPlaces() {
  return (
    <section className="four-places" aria-labelledby="four-places-title">
      <div className="four-places__head">
        <div>
          <p className="label">FOUR PLACES ON THE ISLAND</p>
          <h2 id="four-places-title" className="four-places__title t-section">
            岛上的四个地方
          </h2>
        </div>
        <p className="four-places__hint mono">点一张，就进去</p>
      </div>
      <div className="four-places__grid">
        {PLACES.map((place) => (
          <Link key={place.no} to={place.to} className="place-link" data-tone={place.tone}>
            <article className={`place-card place-card--${place.tone}`} data-no={place.no}>
              <span className="place-card__no mono" aria-hidden="true">
                {place.no}
              </span>
              <div className="place-card__body">
                <h3 className="place-card__title">{place.title}</h3>
                <p className="place-card__desc">{place.desc}</p>
              </div>
              <div className="place-card__foot">
                <span className="place-card__go">
                  <span className="mono">进去看看</span>
                  <IconArrow size={15} />
                </span>
                <span className="place-card__faint mono">{place.tag}</span>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </section>
  )
}
