// 模块：基础 · 音乐曲目表（tracks）
// 职责：曲目目录 + 每个路由「本页的声音」映射；换歌/加歌只改这里，页面与播放器都不用动
// 说明：音频文件在 web/public/music/（构建时原样发布到站点根 /music/）。
//       这个文件是「哪首歌对应哪一页」的唯一来源；播放器右上角可手动切歌。

export interface Track {
  id: string
  title: string
  artist: string
  src: string
  type: string
  /** 展示用时长，方便以后在面板里显示 */
  duration?: string
}

export interface PageSound {
  trackId: string
  /** 本页音乐的名字：显示在播放器上，像电台栏目 */
  label: string
  /** 一句话氛围注解 */
  note: string
}

export const TRACKS: Track[] = [
  {
    id: 'wind',
    title: 'Wind',
    artist: 'mixed matches',
    src: '/music/mixed-matches-wind.mp3',
    type: 'audio/mpeg',
    duration: '3:05',
  },
  {
    id: 'maybe',
    title: 'Maybe',
    artist: 'mixed matches & Lukrative',
    src: '/music/mixed-matches-maybe.mp3',
    type: 'audio/mpeg',
    duration: '2:51',
  },
  {
    id: 'way-you-see-me',
    title: 'the way that you see me',
    artist: 'Powfu / Rxseboy / Sarcastic Sounds / ayleen valentine',
    src: '/music/powfu-the-way-that-you-see-me.mp3',
    type: 'audio/mpeg',
    duration: '3:02',
  },
  {
    id: 'i-miss-you',
    title: 'i miss you',
    artist: 'Redknight',
    src: '/music/redknight-i-miss-you.mp3',
    type: 'audio/mpeg',
    duration: '1:50',
  },
  {
    id: 'cry-for-me',
    title: 'Cry For Me',
    artist: 'Michita feat. Ami',
    src: '/music/michita-cry-for-me.mp3',
    type: 'audio/mpeg',
    duration: '5:03',
  },
  {
    id: 'sacred-place',
    title: 'Sacred Play Secret Place',
    artist: 'matryoshka',
    src: '/music/matryoshka-sacred-play-secret-place.mp3',
    type: 'audio/mpeg',
    duration: '5:18',
  },
  {
    id: 'hug-me',
    title: 'Hug Me',
    artist: '卫彬月 / WANGZITONG',
    src: '/music/wei-binyue-hug-me.mp3',
    type: 'audio/mpeg',
    duration: '3:28',
  },
  {
    id: 'call-of-silence',
    title: 'Call of Silence',
    artist: '泽野弘之',
    src: '/music/call-of-silence.mp3',
    type: 'audio/mpeg',
    duration: '2:58',
  },
  {
    id: 'end',
    title: 'End',
    artist: 'Sadako',
    src: '/music/end.mp3',
    type: 'audio/mpeg',
    duration: '1:00',
  },
  {
    id: 'born-a-stranger',
    title: 'Born a Stranger',
    artist: 'Kan Gao / Laura Shigihara',
    src: '/music/born-a-stranger.mp3',
    type: 'audio/mpeg',
    duration: '1:41',
  },
  {
    id: 'call-your-name',
    title: 'Call your Name',
    artist: '泽野弘之',
    src: '/music/call-your-name.mp3',
    type: 'audio/mpeg',
    duration: '4:19',
  },
]

export const DEFAULT_TRACK_ID = TRACKS[0].id

/** 每个页面「该放什么」：换 trackId 就能给某一页换歌；label/note 是播放器上显示的栏目文案 */
export const PAGE_SOUNDS: Record<string, PageSound> = {
  '/welcome': { trackId: 'call-of-silence', label: '靠岸之前', note: '海雾里的灯' },
  '/': { trackId: 'wind', label: '海岸', note: '潮汐与风' },
  '/fire': { trackId: 'way-you-see-me', label: '篝火', note: '木柴与夜话' },
  '/fire/:id': { trackId: 'maybe', label: '一段故事', note: '三幕之间' },
  '/compose': { trackId: 'cry-for-me', label: '写一段', note: '铅笔与纸' },
  '/mine': { trackId: 'sacred-place', label: '我的岛', note: '抽屉与贝壳' },
  '/glimmer': { trackId: 'end', label: '拾贝', note: '口袋里的声音' },
  '/discover': { trackId: 'hug-me', label: '发现', note: '翻页' },
  '/cove': { trackId: 'born-a-stranger', label: '避风湾', note: '呼吸的节拍' },
  '/bay': { trackId: 'sacred-place', label: '同频海湾', note: '同一拍' },
  '/lighthouse': { trackId: 'call-of-silence', label: '灯塔来信', note: '电流与雾' },
  '/penpal': { trackId: 'hug-me', label: '笔友信箱', note: '纸与邮戳' },
  '/keeper': { trackId: 'wind', label: '守岛人', note: '灯下的低语' },
  '/echo': { trackId: 'i-miss-you', label: '回声', note: '很远的地方' },
  '/monthly': { trackId: 'call-your-name', label: '月度来信', note: '一个月的回声' },
  '/messages': { trackId: 'way-you-see-me', label: '私信', note: '只给一个人看' },
  '/people': { trackId: 'hug-me', label: '找岛民', note: '岛上的人' },
  '/u/:userNo': { trackId: 'maybe', label: '一座岛', note: '别人的岸' },
  '/admin': { trackId: 'cry-for-me', label: '值班室', note: '灯一直亮着' },
}

const FALLBACK_SOUND: PageSound = { trackId: DEFAULT_TRACK_ID, label: '岛上', note: '海面一直在响' }

export function soundForPath(pathname: string): PageSound {
  if (pathname.startsWith('/fire/')) return PAGE_SOUNDS['/fire/:id']
  if (pathname.startsWith('/compose')) return PAGE_SOUNDS['/compose']
  if (pathname.startsWith('/u/')) return PAGE_SOUNDS['/u/:userNo']
  if (pathname.startsWith('/admin')) return PAGE_SOUNDS['/admin']
  return PAGE_SOUNDS[pathname] ?? FALLBACK_SOUND
}

export function trackById(id: string | null | undefined): Track {
  return TRACKS.find((track) => track.id === id) ?? TRACKS[0]
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}
