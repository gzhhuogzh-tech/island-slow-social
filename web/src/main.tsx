import '@fontsource-variable/tiktok-sans'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/reenie-beanie'
import '@fontsource/instrument-serif'
import 'lxgw-wenkai-webfont/lxgwwenkai-regular.css'
import 'lxgw-wenkai-webfont/lxgwwenkai-bold.css'
import './styles/index.css'

import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initMood } from './lib/moodState'
import { initTheme } from './lib/theme'

// 先定昼夜与今日海况，再渲染，避免第一帧闪烁/天气跳变
initTheme()
initMood()

const container = document.getElementById('root')
if (!container) throw new Error('root missing')

// 不用 StrictMode：开发期避免游客登岛、海湾心跳、页面请求被双调
createRoot(container).render(<App />)
