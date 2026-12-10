// 模块：组件 · 图标（Web）
// 职责：全站内联 SVG 图标；互动字形沿用鸿蒙端（〜 火 匣），这里只画功能性图标

import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

const base = (size: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
})

export const IconBack = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
)

export const IconArrow = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M4 12h15" />
    <path d="m13 6 6 6-6 6" />
  </svg>
)

export const IconClose = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

export const IconSun = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <circle cx="12" cy="12" r="3.6" />
    <path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5" />
  </svg>
)

export const IconMoon = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M20 13.4A8 8 0 1 1 10.6 4a6.4 6.4 0 0 0 9.4 9.4Z" />
  </svg>
)

export const IconAuto = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 3.8v16.4" />
    <path d="M12 6.4a5.6 5.6 0 0 0 0 11.2Z" fill="currentColor" stroke="none" />
  </svg>
)

export const IconBell = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M18 9.6a6 6 0 1 0-12 0c0 4.2-1.5 5.4-1.5 5.4h15S18 13.8 18 9.6Z" />
    <path d="M10.4 18.4a1.8 1.8 0 0 0 3.2 0" />
  </svg>
)

export const IconSend = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M20 4 3.6 10.4l6.3 2.6L20 4Z" />
    <path d="M20 4c-1.8 6.4-3.6 11.2-5.4 14l-2.7-5.9L20 4Z" />
  </svg>
)

export const IconFlag = ({ size = 15, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M6 21V4.2c3.2-1.4 6.4 1.4 9.6 0V13c-3.2 1.4-6.4-1.4-9.6 0" />
  </svg>
)

export const IconSpark = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M12 3.4c.7 4.6 1.6 5.5 6.2 6.2-4.6.7-5.5 1.6-6.2 6.2-.7-4.6-1.6-5.5-6.2-6.2 4.6-.7 5.5-1.6 6.2-6.2Z" />
    <path d="M18.6 16.4c.3 1.9.7 2.3 2.6 2.6-1.9.3-2.3.7-2.6 2.6-.3-1.9-.7-2.3-2.6-2.6 1.9-.3 2.3-.7 2.6-2.6Z" />
  </svg>
)

export const IconLamp = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M12 2.8v2.4" />
    <path d="M8.4 8.2 12 5.2l3.6 3-1.4 5.2H9.8L8.4 8.2Z" />
    <path d="M9.8 13.4h4.4V21H9.8z" />
    <path d="M8.2 21h7.6" />
  </svg>
)

export const IconHeart = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M12 20s-7.4-4.5-7.4-9.2A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.4 2.8C19.4 15.5 12 20 12 20Z" />
  </svg>
)

export const IconRefresh = ({ size = 15, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M20 6.4v4.8h-4.8" />
    <path d="M19.2 11.2a7.2 7.2 0 1 0-1.8 7" />
  </svg>
)

export const IconQuote = ({ size = 20, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...rest}>
    <path d="M9.6 5.4c-3 1.4-4.8 3.9-4.8 7.3v5.9h6.4v-6.4H8.1c.1-2 1.2-3.4 3.2-4.3L9.6 5.4Zm9.2 0c-3 1.4-4.8 3.9-4.8 7.3v5.9h6.4v-6.4h-3.1c.1-2 1.2-3.4 3.2-4.3l-1.7-2.5Z" />
  </svg>
)

export const IconSearch = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <circle cx="11" cy="11" r="6.4" />
    <path d="m16 16 4.4 4.4" />
  </svg>
)

export const IconPlay = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M8.5 5.8v12.4L19 12 8.5 5.8Z" fill="currentColor" stroke="none" />
  </svg>
)

export const IconPause = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <rect x="7.5" y="5.5" width="3.2" height="13" rx="1.1" fill="currentColor" stroke="none" />
    <rect x="13.3" y="5.5" width="3.2" height="13" rx="1.1" fill="currentColor" stroke="none" />
  </svg>
)

export const IconVolume = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3Z" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
    <path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" />
  </svg>
)

export const IconVolumeMute = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3Z" />
    <path d="m16 9.5 4.5 5" />
    <path d="m20.5 9.5-4.5 5" />
  </svg>
)

export const IconMusicNote = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M9.5 17.5V6.2l8-2v10.6" />
    <circle cx="7.2" cy="17.7" r="2.3" />
    <circle cx="15.2" cy="15.1" r="2.3" />
  </svg>
)

export const IconShare = ({ size = 16, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M12 15V4" />
    <path d="m8 7.5 4-3.5 4 3.5" />
    <path d="M5 12.5v6.5h14v-6.5" />
  </svg>
)

export const IconMessage = ({ size = 18, ...rest }: IconProps) => (
  <svg {...base(size)} {...rest}>
    <path d="M4 6.5h16v11H4z" />
    <path d="m4.8 7.4 7.2 5.6 7.2-5.6" />
  </svg>
)
