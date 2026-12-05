import json, numpy as np, rasterio
from scipy.optimize import least_squares
from profiles import EDGES, profile
P = json.load(open('/home/claude/lp/sqm_profiles.json'))
S = np.array([p['S'] for p in P]); sqm = np.array([p['sqm'] for p in P])
dm = np.sqrt(np.maximum(EDGES[:-1], 0.25) * EDGES[1:])
LM = [('Times Square', 40.758, -73.985), ('Atlanta downtown', 33.749, -84.388), ('Marietta GA', 33.95, -84.55), ('N Georgia Star Gaze', 34.7, -84.1667), ('Deerlick AV', 33.561, -82.763),
      ('Cherry Springs PA', 41.663, -77.823), ('Big Bend', 29.1275, -103.2425), ('Death Valley', 36.5054, -117.0794), ('Las Vegas strip', 36.114, -115.173), ('London', 51.507, -0.128),
      ('Galloway Forest', 55.1, -4.5), ('Aoraki Mackenzie', -43.99, 170.46), ('Paranal', -24.63, -70.40), ('Paris', 48.857, 2.352), ('Flagstaff AZ', 35.198, -111.651), ('Kitt Peak', 31.958, -111.6)]
import os
if not os.path.exists('/home/claude/lp/lm.json'):
    with rasterio.open('/home/claude/lp/data/ntl2024.tif') as ds: json.dump([profile(ds, la, lo)[0].tolist() for _, la, lo in LM], open('/home/claude/lp/lm.json', 'w'))
SL = np.array(json.load(open('/home/claude/lp/lm.json')))
def fk(alpha, d0, L): return (dm ** 2 + d0 ** 2) ** (-alpha / 2) * np.exp(-dm / L)
rng = np.random.default_rng(1); idx = np.arange(len(P)); rng.shuffle(idx); tr, te = idx[:len(idx) * 2 // 3], idx[len(idx) * 2 // 3:]
use = tr[sqm[tr] > 18.0]
def run(alpha=None, label=''):
    def m(p, S_):
        a = alpha if alpha is not None else p[4]
        return p[3] - 2.5 * np.log10(1 + np.exp(p[0]) * (S_ @ fk(a, p[1], p[2])))
    x0 = [0.0, 2.0, 150.0, 21.7] + ([] if alpha is not None else [2.3]); lo = [-8, 0.5, 20, 21.2] + ([] if alpha is not None else [1.5]); hi = [8, 15, 3000, 22.0] + ([] if alpha is not None else [3.5])
    best = None
    for d00 in (1.0, 5.0):
        for L0 in (60.0, 400.0):
            x = list(x0); x[1] = d00; x[2] = L0
            r = least_squares(lambda p: m(p, S[use]) - sqm[use], x, bounds=(lo, hi), loss='soft_l1', f_scale=0.4)
            if best is None or r.cost < best.cost: best = r
    p = best.x; a = alpha if alpha is not None else p[4]; e = m(p, S[te]) - sqm[te]
    print(f'{label} alpha {a:.2f} d0 {p[1]:.2f} L {p[2]:.0f} nat_sqm {p[3]:.2f} | held-out median|err| {np.median(np.abs(e)):.2f} MAE {np.abs(e).mean():.2f} within0.5 {np.mean(np.abs(e) < .5):.0%}')
    # display magnitudes on the true 22.0 natural baseline
    ratio = np.exp(p[0]) * (SL @ fk(a, p[1], p[2])) * 10 ** ((22.0 - p[3]) / 2.5)
    print('   ', ', '.join(f'{n} {22 - 2.5 * np.log10(1 + r):.2f}' for (n, _, _), r in zip(LM, ratio)))
    return dict(logK=float(p[0] + np.log(10 ** ((22.0 - p[3]) / 2.5))), alpha=float(a), d0=float(p[1]), L=float(p[2]), nat=22.0, nat_sqm=float(p[3]))
out = {}
out['free'] = run(None, 'free ')
for a in (2.3, 2.5, 2.8): out[str(a)] = run(a, f'fixed')
json.dump(out, open('/home/claude/lp/fit3.json', 'w'), indent=1)
