import os, re

ETS = r'D:\island\app-harmony\entry\src\main\ets'
BK = r'D:\island\backend\src\main\java\com\island'

PAGE_NAMES = {
    'Cover': '登岛', 'Login': '登录/注册', 'Home': '海岸', 'StoryFeed': '篝火',
    'StoryDetail': '故事详情', 'StoryCompose': '写故事', 'Glimmer': '拾贝',
    'Cove': '避风湾', 'Keeper': '守岛人', 'MyIsland': '我的岛',
    'Notifications': '回声', 'Discover': '发现',
}
COMP_NAMES = {
    'Glass': '玻璃卡片与按钮', 'SceneHero': '场景头图', 'NavOrb': '悬浮光球导航',
    'Atmosphere': '氛围层（星野/雾/光晕）', 'MoodTint': '情绪色层', 'SparkBurst': '互动粒子',
    'SettingsSheet': '设置面板', 'AmbientBar': '音景条', 'LoginPrompt': '登录提示',
}
COMMON_NAMES = {
    'ApiClient': '接口客户端', 'Theme': '主题令牌', 'TokenStore': '登录态存储',
    'Session': '游客会话', 'Prefs': '本地设置', 'Copy': '界面文案', 'ImageCatalog': '图片库',
    'MoodTone': '情绪基调', 'Ambient': '环境音播放器', 'RouteParams': '路由参数',
    'PixelDraw': '像素绘制工具', 'Config': '服务端地址配置',
}

def first_doc(text):
    m = re.search(r'/\*\*(.*?)\*/', text, re.S)
    if not m:
        return ''
    for line in m.group(1).splitlines():
        s = line.strip().lstrip('*').strip()
        if s and not s.startswith('@'):
            s = re.sub(r'[。；;]$', '', s)
            return s[:46]
    return ''

changed = 0
for root, _, files in os.walk(ETS):
    for f in files:
        if not f.endswith('.ets'):
            continue
        path = os.path.join(root, f)
        text = open(path, encoding='utf-8').read()
        if text.startswith('// 模块：'):
            continue
        name = f[:-4]
        folder = os.path.relpath(root, ETS).replace('\\', '/')
        if folder == 'pages':
            mod = f'页面 · {PAGE_NAMES.get(name, name)}（{name}）'
        elif folder == 'components':
            mod = f'组件 · {COMP_NAMES.get(name, name)}（{name}）'
        elif folder == 'common':
            mod = f'基础 · {COMMON_NAMES.get(name, name)}（{name}）'
        elif folder.startswith('entryability') or 'ability' in folder:
            mod = f'启动 · {name}'
        else:
            mod = f'其他 · {name}'
        duty = first_doc(text) or '（见 CODE-MAP）'
        header = f'// 模块：{mod}\n// 职责：{duty}\n'
        open(path, 'w', encoding='utf-8', newline='\n').write(header + text)
        changed += 1

print('前端加头:', changed)

# 后端模块包说明
PACKAGES = {
    'common': '通用基础：统一响应、错误码、鉴权、异常、工具',
    'user': '账号模块：游客、注册登录、密码、资料',
    'community.post': '故事模块：发表、审核、流、详情、编辑、下架、搜索、收藏',
    'community.comment': '留言模块：平铺留言、删除',
    'community.interaction': '互动模块：浪花、添柴、木匣',
    'community.notification': '回声模块：通知写入、列表、未读',
    'community.relation': '拉黑模块：拉黑与解除',
    'community.report': '举报模块：提交举报',
    'community.tag': '标签模块：标签列表与归类',
    'self': '自我照顾：今日海况、拾贝、避风湾',
    'self.mood': '今日海况记录',
    'self.glimmer': '拾贝微光记录',
    'self.care': '避风湾：活动配置与练习记录',
    'keeper': '守岛人：会话、消息、规则回复、熔断',
    'safety': '安全：关键词、热线、安全事件台账',
    'quote': '语录：按场景随机取',
    'copy': '界面文案配置',
    'image': '图片库：元数据与文件下发',
    'health': '健康检查',
}
made = 0
for pkg, desc in PACKAGES.items():
    d = os.path.join(BK, *pkg.split('.'))
    if not os.path.isdir(d):
        print('跳过不存在的包:', pkg)
        continue
    path = os.path.join(d, 'package-info.java')
    if os.path.exists(path):
        continue
    content = f'/**\n * 模块：{pkg}\n * <p>{desc}。\n */\npackage com.island.{pkg};\n'
    open(path, 'w', encoding='utf-8', newline='\n').write(content)
    made += 1
print('后端 package-info:', made)
