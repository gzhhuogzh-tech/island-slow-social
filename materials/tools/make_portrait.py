from PIL import Image, ImageDraw

W, H = 1000, 1300
INK = (12, 12, 14, 255)          # 近黑填充
LINE = (242, 240, 235, 255)      # 白描边
SHIRT = (236, 232, 224, 255)     # 衬衫底色
STRIPE = (12, 12, 14, 255)       # 条纹

img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# ---------- 身体/衬衫（先画，头压在上面）----------
shirt_mask = Image.new('L', (W, H), 0)
md = ImageDraw.Draw(shirt_mask)
shirt_poly = [
    (170, H), (250, 1010), (330, 930), (420, 880),
    (500, 920), (580, 880), (670, 930), (750, 1010), (830, H)
]
md.polygon(shirt_poly, fill=255)

shirt_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shirt_layer)
sd.polygon(shirt_poly, fill=SHIRT)
# 横条纹
y = 985
while y < H + 40:
    sd.line([(0, y), (W, y)], fill=STRIPE, width=26)
    y += 58
# 只保留衬衫区域内
img.paste(shirt_layer, (0, 0), shirt_mask)
# 衬衫轮廓
d.line(shirt_poly + [shirt_poly[0]], fill=LINE, width=9, joint='curve')

# 领口
d.arc([(430, 860), (570, 950)], start=200, end=340, fill=LINE, width=9)

# ---------- 脖子 ----------
d.line([(440, 700), (432, 880)], fill=LINE, width=9)
d.line([(560, 700), (568, 880)], fill=LINE, width=9)

# ---------- 头 ----------
d.ellipse([(325, 255), (675, 735)], fill=INK, outline=LINE, width=9)
# 耳朵
d.arc([(278, 455), (348, 545)], start=90, end=270, fill=LINE, width=8)
d.arc([(652, 455), (722, 545)], start=270, end=90, fill=LINE, width=8)

# ---------- 头发 ----------
hair = [(315, 520), (300, 400), (315, 300), (370, 235), (450, 205),
        (520, 200), (600, 220), (660, 270), (690, 350), (700, 450), (688, 525)]
d.polygon(hair, fill=INK)
d.line(hair, fill=LINE, width=9, joint='curve')
# 发际线 & 刘海
d.line([(350, 390), (405, 330), (470, 305)], fill=LINE, width=9, joint='curve')
d.line([(470, 305), (545, 300), (610, 320), (660, 360)], fill=LINE, width=9, joint='curve')
d.arc([(320, 300), (450, 430)], start=200, end=330, fill=LINE, width=8)

# ---------- 眼镜 ----------
d.ellipse([(318, 430), (500, 590)], outline=LINE, width=8)
d.ellipse([(500, 430), (682, 590)], outline=LINE, width=8)
d.line([(500, 495), (500, 520)], fill=LINE, width=8)
# 镜腿
d.line([(318, 470), (285, 470)], fill=LINE, width=8)
d.line([(682, 470), (715, 470)], fill=LINE, width=8)

# ---------- 眼睛 ----------
d.ellipse([(392, 490), (426, 524)], fill=LINE)
d.ellipse([(574, 490), (608, 524)], fill=LINE)

# ---------- 眉毛 ----------
d.arc([(340, 355), (470, 425)], start=200, end=340, fill=LINE, width=8)
d.arc([(530, 355), (660, 425)], start=200, end=340, fill=LINE, width=8)

# ---------- 鼻子 ----------
d.line([(500, 530), (500, 585)], fill=LINE, width=8)
d.arc([(462, 570), (500, 605)], start=20, end=110, fill=LINE, width=8)

# ---------- 嘴 ----------
d.arc([(430, 610), (570, 690)], start=20, end=160, fill=LINE, width=9)

# ---------- 肩线高光 ----------
d.arc([(360, 880), (640, 1000)], start=200, end=340, fill=LINE, width=7)

img.save(r'D:\island\app-harmony\entry\src\main\resources\rawfile\img\portrait-lineart.png')
print('portrait saved', img.size)
