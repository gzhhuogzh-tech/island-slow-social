# 模块：脚本 · 生成演示内容 seed-demo.sql
# 职责：从 materials/database/demo-content.json（8 篇三幕 + 15 条漂流瓶 + 10 条引语）生成可重复执行的 seed SQL
# 用法：python materials/scripts/build-demo-seed.py

import io, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'materials/database/demo-content.json')
DST = os.path.join(ROOT, 'materials/database/seed-demo.sql')

data = json.load(io.open(SRC, encoding='utf-8'))
stories, bottles, quotes = data['stories'], data['bottles'], data['quotes']

story_tags = {
    0: [2, 10, 11], 1: [3, 8, 11], 2: [5, 12], 3: [6, 8, 11],
    4: [8, 9, 11], 5: [12, 10, 11], 6: [12, 8], 7: [10, 11, 9],
}
bottle_tags = [[12], [12], [4], [8], [8], [12], [3], [10], [12], [6], [12], [8], [12], [8], [3]]
aliases = ['岛民·0417', '岛民·0208', '岛民·1093', '岛民·0731',
           '岛民·0562', '岛民·0145', '岛民·0330', '岛民·0876']
bottle_aliases = ['岛民·0221', '岛民·0783', '岛民·0516', '岛民·0904', '岛民·0375',
                  '岛民·0648', '岛民·0192', '岛民·0857', '岛民·0439', '岛民·0726',
                  '岛民·0983', '岛民·0264', '岛民·0611', '岛民·0348', '岛民·0812']

def q(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "''") + "'"

posts = []
# 漂流瓶占较低的 id（9001~9015），三幕故事占较高的 id（9016~9023）。
# 首页按 id 倒序取最新，这样最新一屏先看到三幕故事，而不是全是漂流瓶。
for i, b in enumerate(bottles):
    posts.append(dict(id=9001 + i, alias=bottle_aliases[i], ptype=2, title=None, content=b,
                      reef=None, anchor=None, coast=None, quote=None, day=1 + i))
for i, s in enumerate(stories):
    posts.append(dict(id=9016 + i, alias=aliases[i], ptype=1, title=s['title'], content=None,
                      reef=s['暗礁时刻'], anchor=s['松开船锚'], coast=s['如今海岸'],
                      quote=s['引语'], day=16 + i))

lines = []
lines.append('''-- =====================================================================================
-- 《岛屿 Island》演示数据（seed-demo.sql）
-- 依赖：先执行 island_v2_schema.sql（12 个标签、文案、热线等已内置）
-- 用法：mysql -uroot -p < database/seed-demo.sql
-- 生成：python materials/scripts/build-demo-seed.py（源数据 demo-content.json）
--
-- 说明：
--   1. 只写官方种子内容（source_type=2），author_id 为 NULL，不创建虚构用户。
--   2. 8 篇三幕式故事（较新） + 15 条漂流瓶（较早），status=2 已发布。
--   3. 标签复用 schema 内置 12 个 tag id；可重复执行。
--   4. 10 条引语写入 app_quote（id 101~110），供首页/封面/守岛人等场景随机取用。
-- =====================================================================================

USE `island_v2`;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

DELETE FROM `community_post_tag` WHERE `post_id` BETWEEN 9001 AND 9023;

INSERT INTO `community_post`
  (`id`, `post_no`, `author_id`, `client_uuid`, `post_type`, `source_type`,
   `title`, `content`, `stage_reef`, `stage_anchor`, `stage_coast`,
   `quote`, `author_alias`, `is_anonymous`, `status`, `review_note`,
   `published_at`, `created_at`, `updated_at`)
VALUES''')
rows = []
for i, p in enumerate(posts):
    hour = (20 + i % 3)
    minute = (i * 7) % 60
    ts = f"2026-11-{p['day']:02d} {hour:02d}:{minute:02d}:00"
    def v(x):
        return 'NULL' if x is None else q(x)
    rows.append(f"""  ({p['id']}, 'ISL-P-{p['id']:06d}', NULL, NULL, {p['ptype']}, 2,
   {v(p['title'])},
   {v(p['content'])},
   {v(p['reef'])},
   {v(p['anchor'])},
   {v(p['coast'])},
   {v(p['quote'])}, {q(p['alias'])}, 1, 2, 'auto-pass',
   '{ts}', '{ts}', '{ts}')""")
lines.append(',\n\n'.join(rows))
lines.append('''
ON DUPLICATE KEY UPDATE
  `post_no` = VALUES(`post_no`), `post_type` = VALUES(`post_type`),
  `title` = VALUES(`title`), `content` = VALUES(`content`),
  `stage_reef` = VALUES(`stage_reef`), `stage_anchor` = VALUES(`stage_anchor`),
  `stage_coast` = VALUES(`stage_coast`), `quote` = VALUES(`quote`),
  `author_alias` = VALUES(`author_alias`), `is_anonymous` = VALUES(`is_anonymous`),
  `status` = VALUES(`status`), `review_note` = VALUES(`review_note`),
  `published_at` = VALUES(`published_at`), `updated_at` = VALUES(`updated_at`);

INSERT INTO `community_post_tag` (`post_id`, `tag_id`) VALUES''')
tag_rows = []
for i, tags in story_tags.items():
    for t in tags:
        tag_rows.append(f'  ({9016 + i}, {t})')
for i, tags in enumerate(bottle_tags):
    for t in tags:
        tag_rows.append(f'  ({9001 + i}, {t})')
lines.append(',\n'.join(tag_rows) + ';')
lines.append('''
INSERT INTO `app_quote` (`id`, `content`, `scene_code`, `sort_no`, `is_enabled`) VALUES''')
scene_map = ['home', 'home', 'cover', 'home', 'blank', 'cover', 'keeper', 'home', 'blank', 'cove']
qrows = [f"  ({101 + i}, {q(t)}, '{scene_map[i]}', {i + 1}, 1)" for i, t in enumerate(quotes)]
lines.append(',\n'.join(qrows))
lines.append('''
ON DUPLICATE KEY UPDATE
  `content` = VALUES(`content`), `scene_code` = VALUES(`scene_code`),
  `sort_no` = VALUES(`sort_no`), `is_enabled` = VALUES(`is_enabled`);
''')
io.open(DST, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('seed written:', DST, len(posts), 'posts,', len(tag_rows), 'tags,', len(quotes), 'quotes')
