import io, sys, json
from PIL import Image
from collections import Counter

files = {
    'night': r'D:\island\image\豆包.png',
    'day': r'D:\island\image\豆包 (1).png',
    'dusk': r'D:\island\image\豆包 (2).png',
    'palette': r'D:\island\image\北欧海岸灯塔像素调色板.png',
    'moodboard': r'D:\island\image\岛屿灯塔像素设计系统 moodboard.png',
}

def hexc(rgb):
    return '#%02X%02X%02X' % rgb

def dominant(img, n=8, box=None):
    if box:
        img = img.crop(box)
    small = img.resize((160, 90)).convert('RGB')
    q = small.quantize(colors=n, method=Image.MEDIANCUT).convert('RGB')
    cnt = Counter(q.getdata())
    total = sum(cnt.values())
    return [(hexc(c), round(v / total * 100, 1)) for c, v in cnt.most_common(n)]

def avg(img, box):
    region = img.crop(box).convert('RGB').resize((8, 8))
    px = list(region.getdata())
    r = sum(p[0] for p in px) // len(px)
    g = sum(p[1] for p in px) // len(px)
    b = sum(p[2] for p in px) // len(px)
    return hexc((r, g, b))

for key in ['night', 'day', 'dusk']:
    im = Image.open(files[key])
    w, h = im.size
    print('\n====', key, im.size, '====')
    print('dominant:', dominant(im, 8))
    print('sky_top   :', avg(im, (int(w*0.05), int(h*0.05), int(w*0.45), int(h*0.18))))
    print('sky_mid   :', avg(im, (int(w*0.55), int(h*0.15), int(w*0.95), int(h*0.40))))
    if key == 'night':
        print('glow_lamp :', avg(im, (900, 60, 1080, 130)))
        print('water     :', avg(im, (int(w*0.05), int(h*0.80), int(w*0.35), int(h*0.95))))
    if key == 'day':
        print('cloud     :', avg(im, (1150, 60, 1400, 170)))
        print('tree_green:', avg(im, (1200, 1050, 1400, 1150)))
        print('rock      :', avg(im, (1050, 1250, 1250, 1350)))
    if key == 'dusk':
        print('sunset_glow:', avg(im, (1000, 400, 1300, 600)))
        print('hill_red  :', avg(im, (700, 350, 1000, 500)))
        print('grass     :', avg(im, (900, 1250, 1200, 1400)))

im = Image.open(files['palette']).convert('RGB')
w, h = im.size
print('\n==== palette swatches (左侧 5 色) ====')
for i in range(5):
    y0 = int(h*0.14) + i*int(h*0.155)
    print(' swatch', i+1, avg(im, (int(w*0.04), y0, int(w*0.17), y0+int(h*0.10))))

im = Image.open(files['moodboard']).convert('RGB')
w, h = im.size
print('\n==== moodboard 主色 ====')
print('dominant:', dominant(im, 10))
