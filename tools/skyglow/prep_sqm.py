import csv, glob, numpy as np, json, sys
from skyfield.api import load, wgs84
from datetime import datetime, timezone
ts = load.timescale(); eph = load('/tmp/sv/de421.bsp'); earth, sun, moon = eph['earth'], eph['sun'], eph['moon']
rows = []
for f in sorted(glob.glob('/home/claude/lp/data/GaN20*.csv')) + ['/home/claude/lp/data/gan2024.csv']:
    if f.endswith('GaN2024.csv'): continue
    with open(f, newline='', encoding='utf-8', errors='replace') as fh:
        for r in csv.DictReader(fh):
            try:
                s = float(r['SQMReading']); la = float(r['Latitude']); lo = float(r['Longitude'])
                dt = datetime.strptime(r['UTDate'] + ' ' + r['UTTime'], '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
            except Exception: continue
            if not (16.0 <= s <= 22.1) or r.get('CloudCover', '').strip().lower() not in ('clear', '0'): continue
            if not (-60 < la < 75): continue
            rows.append((la, lo, s, dt))
print('sqm clear rows', len(rows))
t = ts.from_datetimes([r[3] for r in rows])
lat = np.array([r[0] for r in rows]); lon = np.array([r[1] for r in rows])
obs = earth + wgs84.latlon(lat, lon)
sa = obs.at(t).observe(sun).apparent().altaz()[0].degrees
ma = obs.at(t).observe(moon).apparent().altaz()[0].degrees
ok = (sa < -18) & (ma < -2)
print('dark+moonless', int(ok.sum()))
cells = {}
for (la, lo, s, dt), k in zip(rows, ok):
    if not k: continue
    cells.setdefault((round(la * 120) , round(lo * 120)), []).append(s)
pts = [(k[0] / 120, k[1] / 120, float(np.median(v)), len(v)) for k, v in cells.items()]
print('cells', len(pts), 'with>=2', sum(1 for p in pts if p[3] >= 2))
json.dump(pts, open('/home/claude/lp/sqm_pts.json', 'w'))
