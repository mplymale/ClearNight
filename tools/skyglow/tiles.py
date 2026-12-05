"""Cut the global sky-glow grid into 512px Web-Mercator PNG tiles (z0-7) inside one PMTiles file.
Each PNG is paletted: palette index = q (mag = 22.0 - 0.025*q), so tiles are small and exact."""
import numpy as np, io, math, sys, time, json, os
from PIL import Image
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid, TileType, Compression
from preview import L as LUT
q1 = np.load('/home/claude/lp/out/mag_q.npy', mmap_mode='r'); LAT_TOP, LAT_BOT, RES0 = 76.0, -60.0, 1 / 120
def pyramid():
    levels = [np.asarray(q1)]
    for _ in range(7):
        a = levels[-1]; h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
        levels.append(a[:h, :w].reshape(h // 2, 2, w // 2, 2).mean(axis=(1, 3)).round().astype(np.uint8))
    return levels
PYR = pyramid()
alpha = np.clip((np.arange(256) - 1) * 30, 0, 200).astype(np.uint8)   # natural sky stays see-through
PAL = LUT.reshape(-1).tolist()
TS = 512; MAXZ = 7
def tile(z, x, y):
    n = 2 ** z
    lon = (x + (np.arange(TS) + 0.5) / TS) / n * 360 - 180
    yy = (y + (np.arange(TS) + 0.5) / TS) / n
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * yy))))
    if lat.max() < LAT_BOT or lat.min() > LAT_TOP: return None
    px_deg = 360 / n / TS; lv = int(np.clip(math.floor(math.log2(max(px_deg / RES0, 1))), 0, len(PYR) - 1))
    g = PYR[lv]; res = RES0 * 2 ** lv
    r = np.floor((LAT_TOP - lat) / res).astype(int); c = np.floor((lon + 180) / res).astype(int) % g.shape[1]
    ok = (r >= 0) & (r < g.shape[0]); r = np.clip(r, 0, g.shape[0] - 1)
    a = g[np.ix_(r, c)]; a[~ok, :] = 0
    if a.max() <= 1: return None
    im = Image.fromarray(a, 'P'); im.putpalette(PAL)
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=False, compress_level=9, transparency=bytes(alpha.tolist())); return buf.getvalue()
if __name__ == '__main__':
    t0 = time.time(); total = 0; cnt = 0; perz = {}
    with open('/home/claude/lp/out/skyglow.pmtiles', 'wb') as f:
        w = Writer(f)
        for z in range(0, MAXZ + 1):
            for x in range(2 ** z):
                for y in range(2 ** z):
                    b = tile(z, x, y)
                    if b is None: continue
                    w.write_tile(zxy_to_tileid(z, x, y), b); total += len(b); cnt += 1; perz[z] = perz.get(z, 0) + 1
            print('z', z, 'tiles', perz.get(z, 0), 'MB so far', round(total / 1e6, 1), round(time.time() - t0), 's', flush=True)
        w.finalize({'tile_type': TileType.PNG, 'tile_compression': Compression.NONE, 'min_zoom': 0, 'max_zoom': MAXZ,
                    'min_lon_e7': int(-180e7), 'min_lat_e7': int(LAT_BOT * 1e7), 'max_lon_e7': int(180e7), 'max_lat_e7': int(LAT_TOP * 1e7),
                    'center_zoom': 3, 'center_lon_e7': 0, 'center_lat_e7': int(20e7)},
                   {'name': 'ClearNight sky glow 2024', 'attribution': 'Sky glow: ClearNight, from VIIRS nighttime lights (Earth Observation Group, Payne Institute, CC BY 4.0)',
                    'encoding': 'palette index q; zenith mag/arcsec2 = 22.0 - 0.025*q'})
    print('done tiles', cnt, 'MB', round(os.path.getsize('/home/claude/lp/out/skyglow.pmtiles') / 1e6, 1))
