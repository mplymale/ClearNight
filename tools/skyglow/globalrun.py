"""Global sky-glow grid at 30 arc-seconds from the 2024 VIIRS annual composite.
Output: /home/claude/lp/out/mag_q.u8 (rows north->south from LAT_TOP, cols from -180),
value q = round((22.0 - mag) / 0.025), 0 = natural sky, 255 = 15.6 mag or brighter."""
import numpy as np, rasterio, json, time, os, sys
from rasterio.windows import Window
from scipy.signal import oaconvolve
SRC = '/home/claude/lp/data/ntl2024.tif'
PAR = json.load(open('/home/claude/lp/params_final.json'))
RES = 1 / 120.0; RMAX = 300.0; LAT_TOP = 76.0; LAT_BOT = -60.0; BAND = 4.0; W = 43200
K = float(np.exp(PAR['logK'])); ALPHA = PAR['alpha']; D0 = PAR['d0']; L = PAR['L']; NAT = PAR['nat']
def f(d): return (d * d + D0 * D0) ** (-ALPHA / 2) * np.exp(-d / L)
def kernel(lat_c):
    ky = 111.32 * RES; kx = ky * np.cos(np.radians(lat_c))
    ny, nx = int(RMAX / ky), int(RMAX / kx)
    y = np.arange(-ny, ny + 1)[:, None] * ky; x = np.arange(-nx, nx + 1)[None, :] * kx
    d = np.sqrt(x * x + y * y); k = f(d); k[d > RMAX] = 0
    # the innermost pixels: average the kernel over each pixel's area (it is steep there)
    n = 6; s = 9; sub = (np.arange(s) + 0.5) / s - 0.5
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            yy = (j + sub)[:, None] * ky; xx = (i + sub)[None, :] * kx
            k[ny + j, nx + i] = f(np.sqrt(xx * xx + yy * yy)).mean()
    return (k * kx * ky).astype(np.float32)
def read_rows(ds, lat_hi, lat_lo):
    """30" mean radiance for a latitude range, full longitude; rows outside the file = 0."""
    r0 = int(round((ds.bounds.top - lat_hi) / ds.res[1])); r1 = int(round((ds.bounds.top - lat_lo) / ds.res[1]))
    a = ds.read(1, window=Window(0, r0, ds.width, r1 - r0), boundless=True, fill_value=0)
    a = np.maximum(a, 0).astype(np.float32)
    a = a.reshape(a.shape[0] // 2, 2, W, 2).mean(axis=(1, 3)) / 10.0
    return a
os.makedirs('/home/claude/lp/out', exist_ok=True)
nrows = int(round((LAT_TOP - LAT_BOT) / RES))
out = np.lib.format.open_memmap('/home/claude/lp/out/mag_q.npy', mode='w+' if not os.path.exists('/home/claude/lp/out/mag_q.npy') else 'r+', dtype=np.uint8, shape=(nrows, W))
done_f = '/home/claude/lp/out/done.json'; done = json.load(open(done_f)) if os.path.exists(done_f) else []
hy = RMAX / 111.32; py = int(np.ceil(hy / RES / 2) * 2)
t0 = time.time()
with rasterio.open(SRC) as ds:
    top = LAT_TOP; bi = 0
    while top > LAT_BOT + 1e-9:
        bot = max(LAT_BOT, top - BAND)
        if bi not in done:
            lat_c = (top + bot) / 2; kern = kernel(lat_c); px = kern.shape[1] // 2
            rad = read_rows(ds, top + py * RES, bot - py * RES)
            if rad.any():
                rad = np.concatenate([rad[:, -px:], rad, rad[:, :px]], axis=1)   # wrap in longitude
                g = oaconvolve(rad, kern, mode='same')[py:rad.shape[0] - py, px:px + W]
                mag = NAT - 2.5 * np.log10(1.0 + K * np.maximum(g, 0))
                q = np.clip(np.round((22.0 - mag) / 0.025), 0, 255).astype(np.uint8)
            else:
                q = np.zeros((int(round((top - bot) / RES)), W), np.uint8)
            r0 = int(round((LAT_TOP - top) / RES)); out[r0:r0 + q.shape[0]] = q; out.flush()
            done.append(bi); json.dump(done, open(done_f, 'w'))
            print(f'band {bi} lat {top}..{bot} kern {kern.shape} {round(time.time() - t0)}s max_q {int(q.max())}', flush=True)
            if time.time() - t0 > float(sys.argv[1]) : break
        top = bot; bi += 1
print('bands done', len(done))
