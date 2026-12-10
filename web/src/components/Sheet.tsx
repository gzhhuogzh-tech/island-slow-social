// 模块：组件 · 浮层（Sheet）
// 职责：举报弹层等从底部升起的玻璃面板；Esc / 点遮罩关闭；打开时锁滚动

import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useEscape } from '../lib/hooks'
import { IconClose } from './icons'

interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export function Sheet({ open, onClose, title, subtitle, children, footer }: SheetProps) {
  useEscape(open, onClose)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="sheet-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <button type="button" className="sheet-backdrop" aria-label="收起" onClick={onClose} />
          <motion.div
            className="sheet-panel glass-strong"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 48, opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 0.8, 0.28, 1] }}
          >
            <header className="sheet-head">
              <div>
                {title ? <h2 className="sheet-title">{title}</h2> : null}
                {subtitle ? <p className="sheet-sub">{subtitle}</p> : null}
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="收起">
                <IconClose />
              </button>
            </header>
            <div className="sheet-body">{children}</div>
            {footer ? <footer className="sheet-foot">{footer}</footer> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
