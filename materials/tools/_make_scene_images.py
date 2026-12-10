import os
from PIL import Image, ImageEnhance

SRC = r'D:\island\image'
OUT = r'D:\island\app-harmony\entry\src\main\resources\rawfile\img'
os.makedirs(OUT, exist_ok=True)

night = Image.open(os.path.join(SRC, '豆包.png')).convert('RGB')
day = Image.open(os.path.join(SRC, '豆包 (1).png')).convert('RGB')
dusk = Image.open(os.path.join(SRC, '豆包 (2).png')).convert('RGB')

def crop_ratio(im, box):
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))

def save(im, name, width=1280, quality=80, dim=None):
    w, h = im.size
    nh = int(h * width / w)
    im = im.resize((width, nh), Image.LANCZOS)
    if dim:
        im = ImageEnhance.Brightness(im).enhance(dim)
    path = os.path.join(OUT, name)
    im.save(path, 'JPEG', quality=quality, optimize=True)
    print(name, im.size, round(os.path.getsize(path) / 1024), 'KB')

# 夜景：灯塔主体（避开右上标题、右下AI水印）
save(crop_ratio(night, (0.02, 0.02, 0.64, 0.92)), 'night_tower.jpg', 1180, 80)
# 夜景：星空（避风湾全屏底图）
save(crop_ratio(night, (0.55, 0.32, 0.99, 0.72)), 'night_sky.jpg', 1080, 78, dim=0.85)
# 日间：岛屿与树林（避开左上标题、右下AI水印）
save(crop_ratio(day, (0.10, 0.28, 0.94, 0.96)), 'day_island.jpg', 1280, 80)
# 日间：水岸与码头（拾贝页）
save(crop_ratio(day, (0.00, 0.55, 0.55, 0.98)), 'day_creek.jpg', 1080, 80)
# 暮色：山丘全景（篝火/故事流）
save(crop_ratio(dusk, (0.04, 0.04, 0.94, 0.96)), 'dusk_hills.jpg', 1280, 80)
# 暮色：近景树与坡地（故事详情/发表）
save(crop_ratio(dusk, (0.16, 0.32, 0.82, 0.98)), 'dusk_trees.jpg', 1080, 80)

# 额外：夜间灯塔的近景竖构图，给守岛人页做头图
tower = crop_ratio(night, (0.14, 0.00, 0.54, 1.0))
save(tower, 'night_hero.jpg', 1080, 80, dim=0.92)

print('\n输出目录:', OUT)
for f in sorted(os.listdir(OUT)):
    print(' ', f, round(os.path.getsize(os.path.join(OUT, f)) / 1024), 'KB')
