// 模块：组件 · 守岛人角落玻璃卡（KeeperCard）
// 职责：只主动问一次（localStorage）；「靠岸坐坐」进守岛人，「再看看」收起；角落可再打开
// 参考：poulo consent-card 的「问一次就记住 + 可重开」，材质对齐 Island 玻璃

import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconLamp } from './icons'
import { Magnetic } from './Magnetic'

const KEY = 'island.keeperCard'

type Phase = 'waiting' | 'shown' | 'dismissed'

interface KeeperCardProps {
  quote: string
}

export function KeeperCard({ quote }: KeeperCardProps) {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('waiting')
  const [reopened, setReopened] = useState(false)

  useEffect(() => {
    let asked = false
    try {
      asked = Boolean(localStorage.getItem(KEY))
    } catch {
      asked = false
    }
    if (asked) {
      setPhase('dismissed')
      return
    }
    const timer = window.setTimeout(() => setPhase('shown'), 2600)
    return () => window.clearTimeout(timer)
  }, [])

  const remember = (answer: 'dismissed' | 'entered') => {
    try {
      localStorage.setItem(KEY, answer)
    } catch {
      /* 忽略 */
    }
  }

  const goKeeper = () => {
    remember('entered')
    setPhase('dismissed')
    navigate('/keeper')
  }

  const dismiss = () => {
    remember('dismissed')
    setPhase('dismissed')
  }

  const isShown = phase === 'shown' || reopened

  return (
    <>
      <AnimatePresence>
        {isShown ? (
          <motion.aside
            className="keeper-card glass-strong"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.99 }}
            transition={{ duration: 0.42, ease: [0.22, 0.8, 0.28, 1] }}
            aria-label="守岛人递来一句话"
          >
            <div className="keeper-card__head">
              <span className="keeper-card__lamp" aria-hidden="true">
                <IconLamp size={17} />
              </span>
              <span className="keeper-card__label mono">守岛人 · 想说一句</span>
            </div>
            <p className="keeper-card__quote">「{quote}」</p>
            <div className="keeper-card__actions">
              <Magnetic strength={8}>
                <button type="button" className="btn btn-primary keeper-card__primary" onClick={goKeeper}>
                  靠岸坐坐
                </button>
              </Magnetic>
              <button type="button" className="keeper-card__later" onClick={dismiss}>
                再看看
              </button>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {!isShown ? (
        <button
          type="button"
          className="keeper-orb"
          onClick={() => setReopened(true)}
          aria-label="打开守岛人的话"
          title="守岛人"
        >
          <IconLamp size={18} />
        </button>
      ) : null}
    </>
  )
}
