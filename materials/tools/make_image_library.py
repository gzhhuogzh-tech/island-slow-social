import os, shutil
from PIL import Image, ImageEnhance

SRC = r'D:\island'
ORIG = r'D:\island\materials\image'
OUT = r'D:\island\backend\uploads\images'
os.makedirs(ORIG, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

# 文件名 -> 内容（截图里的地名）
NAMES = {
    '1.png': ('lone_waste', '孤星废土'),
    '2.png': ('frost_post', '霜原驿站'),
    '3.png': ('rock_canyon', '残岩峡谷'),
    '4.png': ('wind_field', '风蚀电场'),
    '5.png': ('harbor_dusk', '艾尔特港'),
    '6.png': ('fish_mountain', '鱼腹山'),
    '7.png': ('bee_bridge', '蜂鸣堡'),
    '8.png': ('mist_bay', '莫斯坦湾'),
    '9.png': ('ice_field', '古雷努田野'),
}

for fname, (key, title) in NAMES.items():
    src = os.path.join(SRC, fname)
    if not os.path.exists(src):
        print('missing', fname)
        continue
    im = Image.open(src).convert('RGB')
    w, h = im.size
    # 去掉顶部地名标签、底部 AI 水印
    im = im.crop((int(w * 0.04), int(h * 0.15), int(w * 0.97), int(h * 0.94)))
    tw = 1280
    th = int(im.size[1] * tw / im.size[0])
    im = im.resize((tw, th), Image.LANCZOS)
    path = os.path.join(OUT, key + '.jpg')
    im.save(path, 'JPEG', quality=80, optimize=True)
    print(key, title, im.size, round(os.path.getsize(path) / 1024), 'KB')
    shutil.move(src, os.path.join(ORIG, fname))

print('\n原图已归到 materials/image，处理结果在 backend/uploads/images')
