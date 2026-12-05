import numpy as np
from PIL import Image, ImageDraw, ImageFont
q = np.load('/home/claude/lp/out/mag_q.npy', mmap_mode='r'); LAT_TOP = 76.0; RES = 1 / 120
# colour stops: (mag, rgb) from natural sky to city core
STOPS = [(22.0, (8, 11, 18)), (21.89, (27, 42, 107)), (21.69, (44, 90, 160)), (21.2, (63, 143, 176)), (20.49, (95, 181, 138)), (19.5, (201, 200, 90)), (18.94, (224, 160, 64)), (18.38, (224, 122, 48)), (17.8, (224, 90, 48)), (16.5, (208, 58, 48)), (15.5, (255, 235, 235))]
def lut():
    m = 22.0 - 0.025 * np.arange(256); mags = np.array([s[0] for s in STOPS])[::-1]; out = np.zeros((256, 3), np.uint8)
    for ch in range(3): out[:, ch] = np.interp(m, mags, np.array([s[1][ch] for s in STOPS])[::-1])
    return out
L = lut()
def crop(lon0, lat0, lon1, lat1, step=1):
    r0 = int((LAT_TOP - lat1) / RES); r1 = int((LAT_TOP - lat0) / RES); c0 = int((lon0 + 180) / RES); c1 = int((lon1 + 180) / RES)
    return L[np.asarray(q[r0:r1:step, c0:c1:step])]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
se = Image.fromarray(crop(-92, 28, -74, 40, 2)); d = ImageDraw.Draw(se)
for n, la, lo in [('Atlanta', 33.749, -84.388), ('N GA Star Gaze', 34.7, -84.1667), ('Nashville', 36.16, -86.78), ('Charlotte', 35.23, -80.84), ('Okefenokee', 30.83, -82.36), ('Smokies', 35.56, -83.5), ('Miami', 25.8, -80.2), ('New Orleans', 29.95, -90.07), ('Washington DC', 38.9, -77.04)]:
    if not (28 < la < 40): continue
    x = (lo + 92) / RES / 2; y = (40 - la) / RES / 2; d.ellipse((x - 4, y - 4, x + 4, y + 4), outline=(255, 255, 255), width=2); d.text((x + 8, y - 12), n, fill=(255, 255, 255), font=font)
se.save('/home/claude/lp/out/preview_southeast.png')
w = Image.fromarray(crop(-180, -60, 180, 76, 12)); w.save('/home/claude/lp/out/preview_world.png'); print(se.size, w.size)
eu = Image.fromarray(crop(-12, 35, 32, 62, 3)); eu.save('/home/claude/lp/out/preview_europe.png')
