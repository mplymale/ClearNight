import json, numpy as np, rasterio, time, sys
from rasterio.windows import Window
EDGES = np.array([0, .5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 300.0])
def profile(ds, lat, lon, rmax=300.0):
    res = ds.res[0]; ky = 111.32 * res; kx = ky * np.cos(np.radians(lat))
    ny, nx = int(rmax / ky) + 1, int(rmax / kx) + 1
    r, c = ds.index(lon, lat)
    a = ds.read(1, window=Window(c - nx, r - ny, 2 * nx + 1, 2 * ny + 1), boundless=True, fill_value=0).astype(np.float32) / 10.0
    a[a < 0] = 0
    y = (np.arange(-ny, ny + 1) * ky)[:, None]; x = (np.arange(-nx, nx + 1) * kx)[None, :]
    d = np.sqrt(x * x + y * y)
    idx = np.digitize(d, EDGES) - 1
    m = idx < len(EDGES) - 1
    w = a[m] * kx * ky
    S = np.bincount(idx[m], weights=w, minlength=len(EDGES) - 1)
    return S, float(a[ny, nx])
if __name__ == '__main__':
    pts = json.load(open('/home/claude/lp/sqm_pts.json'))
    out = []; t = time.time()
    with rasterio.open('/home/claude/lp/data/ntl2024.tif') as ds:
        for i, (la, lo, s, n) in enumerate(pts):
            S, here = profile(ds, la, lo)
            out.append({'lat': la, 'lon': lo, 'sqm': s, 'n': n, 'S': S.tolist(), 'here': here})
            if i % 200 == 0: print(i, round(time.time() - t), flush=True)
    json.dump(out, open('/home/claude/lp/sqm_profiles.json', 'w'))
    print('done', len(out), round(time.time() - t))
