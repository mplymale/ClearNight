import numpy as np, json, sys
sys.path.insert(0, '.')
q = np.load('/home/claude/lp/out/mag_q.npy', mmap_mode='r'); LAT_TOP = 76.0; RES = 1 / 120
def mag(lat, lon):
    r = int((LAT_TOP - lat) / RES); c = int((lon + 180) / RES) % 43200
    return 22.0 - 0.025 * float(q[r, c])
EDGES = [21.99, 21.89, 21.69, 20.49, 19.50, 18.94, 18.38, 17.80]
def bortle(m): return 1 + sum(m < e for e in EDGES)
P = json.load(open('/home/claude/lp/sqm_profiles.json')); NS = json.load(open('/home/claude/lp/params_final.json'))['nat_sqm']
rng = np.random.default_rng(1); idx = np.arange(len(P)); rng.shuffle(idx); te = idx[len(idx) * 2 // 3:]
for name, ii in (('held-out', te), ('all', idx)):
    m = np.array([mag(P[i]['lat'], P[i]['lon']) for i in ii]); s = np.array([P[i]['sqm'] for i in ii])
    # what a handheld meter would read: same artificial light on the meters' own dark-sky baseline
    ratio = 10 ** ((22.0 - m) / 2.5) - 1; m = NS - 2.5 * np.log10(1 + ratio / 10 ** ((22.0 - NS) / 2.5)); e = m - s
    bm = np.array([bortle(x) for x in m]); bs = np.array([bortle(x) for x in s])
    print(f'{name}: n={len(ii)} bias {e.mean():+.2f} median|err| {np.median(np.abs(e)):.2f} mag, within 0.5 mag {np.mean(np.abs(e) < .5):.0%}, same Bortle {np.mean(bm == bs):.0%}, within 1 class {np.mean(np.abs(bm.astype(int) - bs) <= 1):.0%}, within 2 {np.mean(np.abs(bm.astype(int) - bs) <= 2):.0%}')
for n, la, lo in [('Times Square', 40.758, -73.985), ('Atlanta downtown', 33.749, -84.388), ('Marietta GA', 33.95, -84.55), ('N Georgia Star Gaze', 34.7, -84.1667), ('Deerlick Astronomy Village', 33.561, -82.763),
                  ('Cherry Springs PA', 41.663, -77.823), ('Big Bend', 29.1275, -103.2425), ('Death Valley', 36.5054, -117.0794), ('Las Vegas strip', 36.114, -115.173), ('London', 51.507, -0.128),
                  ('Galloway Forest UK', 55.1, -4.5), ('Tokyo', 35.68, 139.76), ('Aoraki Mackenzie NZ', -43.99, 170.46), ('Atacama Paranal', -24.63, -70.40), ('Sydney', -33.87, 151.21), ('NamibRand', -25.0, 16.0), ('Paris', 48.857, 2.352)]:
    m = mag(la, lo); print(f'{n:28s} {m:5.2f} mag  Bortle {bortle(m)}')
# vs the app's dark sky places list
import re
src = open('/home/claude/lp/darkSkyPlaces.ts').read() if __import__('os').path.exists('/home/claude/lp/darkSkyPlaces.ts') else ''
rows = re.findall(r"name: '([^']+)'.*?bortle: (\d).*?lat: ([-\d.]+).*?lon: ([-\d.]+)", src)
if rows:
    d = np.array([bortle(mag(float(la), float(lo))) - int(b) for _, b, la, lo in rows if -60 < float(la) < 76])
    print(f'app dark sky places n={len(d)}: model minus listed Bortle mean {d.mean():+.2f}; same {np.mean(d == 0):.0%}; within 1 {np.mean(np.abs(d) <= 1):.0%}; model brighter by 2+ {np.mean(d >= 2):.0%}')
