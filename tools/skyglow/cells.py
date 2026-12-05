"""Lookup cells for the app: 5x5 degree blocks of the sky-glow grid at 60 arc-seconds (300x300
bytes, q values). Only blocks with any glow are written; cells.json lists them."""
import numpy as np, os, json
q = np.load('/home/claude/lp/out/mag_q.npy', mmap_mode='r'); LAT_TOP = 76.0
a = np.asarray(q); h, w = a.shape
g = a.reshape(h // 2, 2, w // 2, 2).mean(axis=(1, 3)).round().astype(np.uint8)   # 60"
os.makedirs('/home/claude/lp/out/cells', exist_ok=True); names = []; N = 300
for r in range(0, g.shape[0], N):
    for c in range(0, g.shape[1], N):
        blk = g[r:r + N, c:c + N]
        if blk.shape != (N, N):
            pad = np.zeros((N, N), np.uint8); pad[:blk.shape[0], :blk.shape[1]] = blk; blk = pad
        if blk.max() <= 1: continue
        name = f'{r // N}_{c // N}'; open(f'/home/claude/lp/out/cells/{name}.bin', 'wb').write(blk.tobytes()); names.append(name)
json.dump(names, open('/home/claude/lp/out/cells.json', 'w'), separators=(',', ':'))
print('cells', len(names), 'rows', g.shape[0] / N, 'cols', g.shape[1] / N)
