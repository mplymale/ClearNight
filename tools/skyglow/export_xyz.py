import os, tiles as T
n = 0
for z in range(0, T.MAXZ + 1):
    for x in range(2 ** z):
        for y in range(2 ** z):
            b = T.tile(z, x, y)
            if b is None: continue
            d = f'/home/claude/lp/out/tiles/{z}/{x}'; os.makedirs(d, exist_ok=True); open(f'{d}/{y}.png', 'wb').write(b); n += 1
print('files', n)
