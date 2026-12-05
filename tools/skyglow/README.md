# ClearNight sky-glow layer (owned data pipeline)

Builds ClearNight's own global light-pollution layer. Built Dec 4, 2026.

**Inputs (both CC BY 4.0, commercial use allowed, credit required):**
- Night lights: EOG Annual VNL V2, 2024 (`average_masked`, 15 arc-second, radiance x10), from the
  Zenodo copy, record 17294744 (one 64 MB GeoTIFF, no login). Credit: Earth Observation Group,
  Payne Institute for Public Policy, Colorado School of Mines.
- Calibration only: Globe at Night SQM readings 2022-2025 (NSF NOIRLab). Not redistributed.

**Method:** every lit pixel adds glow to the sky around it: weight (d^2 + d0^2)^(-2.5/2) out to
300 km (Walker's law, softened near the source). One scale constant and d0 are fitted to 1,234
clear, moonless, astronomically dark SQM locations worldwide (two-thirds fit, one-third held out).
Handheld meters bottom out near 21.3; the map puts the same artificial light on a 22.0 natural sky.

**Result (held-out third, 412 locations):** median error 0.23 mag/arcsec^2; 72% within 0.5 mag.
Not modelled: terrain blocking, snow, aerosols, direction of view (zenith only).

**Run order** (paths inside the scripts point at the build machine; adjust):
1. `prep_sqm.py` -> clean SQM points   2. `profiles.py` -> light around each point
3. `fit3.py` -> `params_final.json`     4. `globalrun.py` -> `mag_q.npy` (43200 x 16320, ~2.5 min)
5. `validate.py`                        6. `tiles.py` / `export_xyz.py` -> 5,108 PNG tiles, z0-7, 512 px

**Tile encoding:** paletted PNG; palette index q gives zenith brightness = 22.0 - 0.025 * q
mag/arcsec^2. Coverage 60 S to 76 N. Bortle edges used: 21.99, 21.89, 21.69, 20.49, 19.50,
18.94, 18.38, 17.80.
