import os, wave, struct
import numpy as np

SR = 22050
DUR = 20.0
N = int(SR * DUR)
OUT = r'D:\island\app-harmony\entry\src\main\resources\rawfile\amb'
os.makedirs(OUT, exist_ok=True)

rng = np.random.default_rng(20261108)

def norm(x, peak=0.82):
    m = np.max(np.abs(x)) or 1.0
    return (x / m * peak).astype(np.float32)

def lowpass(x, alpha):
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = acc + alpha * (x[i] - acc)
        y[i] = acc
    return y

def highpass(x, alpha):
    return x - lowpass(x, alpha)

def loop_smooth(x, fade=0.6):
    n = int(SR * fade)
    w = np.linspace(0, 1, n)
    head = x[:n] * w
    tail = x[-n:] * (1 - w)
    x = x.copy()
    x[:n] = head + tail
    x = x[:-n]
    return x

def write(name, data):
    data = norm(loop_smooth(data))
    pcm = (data * 32767).astype('<i2')
    path = os.path.join(OUT, name)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(name, round(os.path.getsize(path) / 1024), 'KB')

t = np.arange(N) / SR

# 1) 礁石慢浪：低频涌浪（布朗噪声）+ 缓慢起伏 + 一层浪花嘶声
brown = np.cumsum(rng.normal(0, 1, N))
brown = lowpass(brown, 0.0016)
surge = 0.55 + 0.45 * np.sin(2 * np.pi * t / 8.0) ** 2
wave1 = brown * surge
foam = highpass(rng.normal(0, 1, N), 0.25) * (0.10 + 0.22 * surge)
write('waves.wav', wave1 * 0.9 + foam * 0.35)

# 2) 细雨敲窗：高频白噪 + 随机雨滴颗粒
hiss = highpass(rng.normal(0, 1, N), 0.55)
drops = np.zeros(N, dtype=np.float32)
for _ in range(240):
    pos = int(rng.integers(0, N - 2000))
    length = int(rng.integers(300, 1800))
    env = np.exp(-np.linspace(0, 6, length))
    drops[pos:pos + length] += rng.normal(0, 1, length) * env * rng.uniform(0.3, 1.0)
write('rain.wav', hiss * 0.42 + drops * 0.55)

# 3) 篝火木柴：低频燃烧底噪 + 偶尔的噼啪
fire = lowpass(rng.normal(0, 1, N), 0.02) * 0.9
crackle = np.zeros(N, dtype=np.float32)
for _ in range(140):
    pos = int(rng.integers(0, N - 6000))
    length = int(rng.integers(600, 5000))
    env = np.exp(-np.linspace(0, 5, length))
    crackle[pos:pos + length] += rng.normal(0, 1, length) * env * rng.uniform(0.4, 1.0)
write('fire.wav', fire * 0.5 + crackle * 0.5)
