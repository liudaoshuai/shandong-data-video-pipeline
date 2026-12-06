#!/usr/bin/env python3
"""V3 grid prep: same max-pool downsample as v2, mask cleanup in two passes:
  pass 1 (v2 rule): drop components with <= 6 cells;
  pass 2 (NEW, min-width rule): drop components whose max Euclidean distance
         transform < 1.5 cells, i.e. components that are nowhere >= ~3 cells
         wide. These thin slivers (offshore islets at this grid resolution)
         render as tall thin 'pillar' skirt artifacts. Mainland (maxEDT ~132)
         is untouched by this rule.
Canvas mapping identical to prep_grid.py: GW=640, GH=400 over the same extent."""
import math, os
import numpy as np
from PIL import Image
from scipy import ndimage

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
GW, GH = 640, 400
DROP_MAX_CELLS = 6        # pass 1: tiny components by cell count
MIN_MAX_EDT = 1.5         # pass 2: component must be >= ~3 cells wide somewhere

elev = np.load(os.path.join(D, "elev.npy"))  # (3840, 6144) float32, north->south
H, W = elev.shape
elev = np.clip(elev, -60, None)

# --- max pooling via reduceat over variable blocks (exact canvas alignment) ---
ri = np.linspace(0, H, GH + 1).astype(int)
ci = np.linspace(0, W, GW + 1).astype(int)
tmp = np.maximum.reduceat(elev, ri[:-1], axis=0)
ge = np.maximum.reduceat(tmp, ci[:-1], axis=1).astype(np.float32)
assert ge.shape == (GH, GW), ge.shape

# --- mask: same NEAREST resize as v1 ---
mimg = Image.open(os.path.join(D, "mask_full.png")).resize((GW, GH), Image.NEAREST)
gm = (np.asarray(mimg) > 0)

LON0, LON1 = 838 / 1024 * 360 - 180, 862 / 1024 * 360 - 180
def cell_lonlat(r, c):
    lon = LON0 + (c + 0.5) / GW * (LON1 - LON0)
    ytile = 393 + (r + 0.5) / GH * 15
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ytile / 1024))))
    return lon, lat

lab, n = ndimage.label(gm)  # 4-connectivity
sizes = ndimage.sum(gm, lab, range(1, n + 1)).astype(int)
edt = ndimage.distance_transform_edt(gm)
print("mask components (pre-clean):", n)

dropped = 0
for i in range(1, n + 1):
    s = int(sizes[i - 1])
    medt = float(edt[lab == i].max())
    if s <= DROP_MAX_CELLS:
        rule = "pass1 cell-count"
    elif medt < MIN_MAX_EDT:
        rule = "pass2 min-width"
    else:
        continue
    ys, xs = np.nonzero(lab == i)
    lon, lat = cell_lonlat(ys.mean(), xs.mean())
    print("  drop #%d (%s): %d cells, maxEDT %.2f, maxElev %.0f m near lon %.2f lat %.2f"
          % (i, rule, s, medt, float(ge[lab == i].max()), lon, lat))
    gm[lab == i] = False
    dropped += 1
print("dropped components:", dropped)

lab2, n2 = ndimage.label(gm)
print("components after clean:", n2)
edt2 = ndimage.distance_transform_edt(gm)
for i in range(1, n2 + 1):
    print("  kept #%d: %d cells, maxEDT %.2f" % (i, int((lab2 == i).sum()), float(edt2[lab2 == i].max())))

old = np.load(os.path.join(D, "grid.npz"))
K = float(old["K"])
print("peak inside mask: %.1f m" % float(ge[gm].max()))
np.savez_compressed(os.path.join(D, "grid_v3.npz"), elev=ge, mask=gm, K=np.float32(K))
print("saved grid_v3.npz  K =", K, "| z peak = %.3f" % (float(ge[gm].max()) * K))
