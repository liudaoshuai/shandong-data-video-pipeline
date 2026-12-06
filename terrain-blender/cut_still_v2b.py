#!/usr/bin/env python3
"""Key still 2, v2b: 'one cut opens Shandong'. Same cut as v1 (row 220,
lat 36.24 through the Taishan band, real elevation cross-section), with the
four fixes from the failed v1 review:
 1. camera closer + lower (low side view) so the terrain fills the frame;
 2. cut walls get their own brighter, finer-banded material (RockStrataCut)
    plus a dedicated warm grazing area light from the south, so the strata
    cross-section actually reads instead of sitting in shadow;
 3. south fragment hinge 7 -> 13.5 deg, pull-apart 0.5 -> 0.9: a real
    'cut open and lifted' wedge, not a crack;
 4. golden cut-edge traces kept; deep-blue void background (ocean hidden);
    a little cloud back under the base, lowered clear of the dipped slab.
Base scene: terrain_scene_v4.blend (cloud v2, TAA 12).
MODE=check -> /tmp 540x960 | MODE=final -> key-still-2b-cut-preview.png.
Run: xvfb-run -a ~/workspace/tools/blender/blender -b -noaudio --python cut_still_v2b.py"""
import math, os, time
import numpy as np
import bpy
from mathutils import Vector

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, "data")
MODE = os.environ.get("MODE", "check")
OUT = "/tmp/frame_check_cut2b.png" if MODE == "check" else os.path.join(BASE, "key-still-2b-cut-preview.png")
GW, GH = 640, 400
WORLD_W, WORLD_H = 12.0, 7.5
SKIRT = 0.40
CUT_ROW = 220                      # vertex row, lat 36.24 (peak row 218)
TILT = math.radians(15.0)          # south fragment hinge angle (was 7 deg)
SHIFT = (0.0, -1.00, -0.14)        # south fragment pull-apart offset (was -0.5)

bpy.ops.wm.open_mainfile(filepath=os.path.join(BASE, "terrain_scene_v4.blend"))
scene = bpy.context.scene

gz = np.load(os.path.join(DATA, "grid_v3.npz"))
ge = gz["elev"]; gm = gz["mask"]; K = float(gz["K"])
xs = (np.arange(GW) / (GW - 1) - 0.5) * WORLD_W
ys = (0.5 - np.arange(GH) / (GH - 1)) * WORLD_H
Y_CUT = float(ys[CUT_ROW])
print("cut row", CUT_ROW, "y_cut =", round(Y_CUT, 3))

zs = ge * K
zs[~gm] = 0.0
verts0 = np.empty((GH, GW, 3), dtype=np.float64)
verts0[..., 0] = xs[None, :]
verts0[..., 1] = ys[:, None]
verts0[..., 2] = zs

cell_in = gm[:-1, :-1] & gm[:-1, 1:] & gm[1:, :-1] & gm[1:, 1:]
all_cells = set(zip(*np.nonzero(cell_in)))
north_cells = {(r, c) for (r, c) in all_cells if r < CUT_ROW}
south_cells = {(r, c) for (r, c) in all_cells if r >= CUT_ROW}
print("cells: north", len(north_cells), "south", len(south_cells))

def south_xform(p):
    """Hinge about the cut line (y=Y_CUT, z=0) by +TILT, then shift."""
    x, y, z = p
    dy = y - Y_CUT
    y2 = Y_CUT + dy * math.cos(TILT) - z * math.sin(TILT)
    z2 = dy * math.sin(TILT) + z * math.cos(TILT)
    return (x + SHIFT[0], y2 + SHIFT[1], z2 + SHIFT[2])

def build_part(cells, xform, name, other_cells=frozenset()):
    def vid(r, c): return r * GW + c
    vert_list = []
    orig_list = []          # pre-transform positions, for UVs
    index = {}
    def V(r, c, bottom=False):
        key = (r, c, bottom)
        if key not in index:
            p = tuple(verts0[r, c])
            if bottom:
                p = (p[0], p[1], -SKIRT)
            orig_list.append(p)
            vert_list.append(xform(p) if xform else p)
            index[key] = len(vert_list) - 1
        return index[key]
    skirt_faces = []
    skirt_is_cut = []       # parallel flag: wall faces the OTHER fragment
    for (r, c) in sorted(cells):
        if (r - 1, c) not in cells:
            skirt_faces.append((V(r, c), V(r, c, True), V(r, c + 1, True), V(r, c + 1)))
            skirt_is_cut.append((r - 1, c) in other_cells)
        if (r + 1, c) not in cells:
            skirt_faces.append((V(r + 1, c + 1), V(r + 1, c + 1, True), V(r + 1, c, True), V(r + 1, c)))
            skirt_is_cut.append((r + 1, c) in other_cells)
        if (r, c - 1) not in cells:
            skirt_faces.append((V(r + 1, c), V(r + 1, c, True), V(r, c, True), V(r, c)))
            skirt_is_cut.append((r, c - 1) in other_cells)
        if (r, c + 1) not in cells:
            skirt_faces.append((V(r, c + 1), V(r, c + 1, True), V(r + 1, c + 1, True), V(r + 1, c + 1)))
            skirt_is_cut.append((r, c + 1) in other_cells)
    # remap top faces through V() so only used verts are kept
    top_idx = [(V(r, c), V(r, c + 1), V(r + 1, c + 1), V(r + 1, c))
               for (r, c) in sorted(cells)]
    faces = top_idx + skirt_faces
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vert_list, [], faces)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uv = np.zeros(len(mesh.loops) * 2, dtype=np.float32)
    loop_vid = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", loop_vid)
    orig = np.array(orig_list, dtype=np.float64)
    uv[0::2] = (orig[loop_vid, 0] / WORLD_W + 0.5)
    uv[1::2] = (orig[loop_vid, 1] / WORLD_H + 0.5)
    uv_layer.data.foreach_set("uv", uv)
    ntop = len(top_idx)
    for i, p in enumerate(mesh.polygons):
        if i < ntop:
            p.material_index = 0
        else:
            p.material_index = 2 if skirt_is_cut[i - ntop] else 1
        p.use_smooth = i < ntop
    mesh.materials.append(bpy.data.materials["SatelliteTop"])
    mesh.materials.append(bpy.data.materials["RockStrata"])
    mesh.materials.append(bpy.data.materials["RockStrataCut"])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    print(name, "verts", len(vert_list), "top", ntop, "skirt", len(skirt_faces),
          "cut faces", sum(skirt_is_cut))
    return obj

# remove old single terrain + coastline curves
old = bpy.data.objects.get("ShandongTerrain")
if old is not None:
    bpy.data.objects.remove(old, do_unlink=True)
for o in list(bpy.data.objects):
    if o.name.startswith("Coastline"):
        bpy.data.objects.remove(o, do_unlink=True)

# ---------- cut-face material: brighter, finer strata than the coast skirt --
src = bpy.data.materials["RockStrata"]
cut_mat = src.copy()
cut_mat.name = "RockStrataCut"
for n in cut_mat.node_tree.nodes:
    if n.type == 'MAP_RANGE':
        # 'Steps' name lookup fails on this node (duplicated float/vector
        # socket names); the float Steps socket is index 5.
        for sock in n.inputs:
            if sock.name == 'Steps' and sock.type == 'VALUE':
                sock.default_value = 11.0          # finer bands (was 4)
                break
        # v1/v2 bands never showed: interpolation was LINEAR, which ignores
        # Steps entirely. STEPLIN makes the ramp advance in 9 discrete bands.
        n.interpolation_type = 'STEPPED'
        print("Map Range interpolation ->", n.interpolation_type)
    elif n.type == 'VALTORGB':
        # widen inter-band contrast: barely lift the dark base, lift the
        # top band most (uniform x1.4 left the steps too close in value)
        mults = [1.05, 1.25, 1.5, 1.7]
        for e, m in zip(n.color_ramp.elements, mults):
            r, g, b, a = e.color
            e.color = (min(1.0, r * m), min(1.0, g * m), min(1.0, b * m), a)
    elif n.type == 'MIX_RGB':
        n.inputs['Fac'].default_value = 0.28       # less noise wash (was 0.35)
print("RockStrataCut ready")

build_part(north_cells, None, "TerrainNorth", other_cells=south_cells)
build_part(south_cells, south_xform, "TerrainSouth", other_cells=north_cells)

# ---------- coastline: split rings at the cut, south follows transform ----------
mat_gold = bpy.data.materials["CoastGold"]
def add_curve(pts, name, bevel=0.0075):
    if len(pts) < 2:
        return
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = bevel
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.points, pts):
        p.co = (float(x), float(y), float(z), 1.0)
    sp.use_cyclic_u = False
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat_gold)

coast = np.load(os.path.join(DATA, "coast.npy"), allow_pickle=True)
for ring in coast:
    if len(ring) < 3:
        continue
    run, run_north = [], None
    for p in ring:
        is_n = p[1] >= Y_CUT
        if run_north is None or is_n == run_north:
            run.append(tuple(p)); run_north = is_n
        else:
            add_curve([south_xform(p) for p in run] if not run_north else run, "Coastline")
            run, run_north = [tuple(p)], is_n
    if run:
        add_curve([south_xform(p) for p in run] if not run_north else run, "Coastline")
print("coastline rebuilt in two parts")

# ---------- golden cut-edge traces (both lips of the cut) ----------
both = gm[CUT_ROW - 1] & gm[CUT_ROW]           # land on both sides of the line
cols = np.nonzero(both)[0]
runs = []
start = prev = None
for c in cols.tolist():
    if start is None or c > prev + 1:
        if start is not None:
            runs.append((start, prev))
        start = c
    prev = c
if start is not None:
    runs.append((start, prev))
for (c0, c1) in runs:
    if c1 - c0 < 8:
        continue
    pts = [(float(xs[c]), Y_CUT, float(zs[CUT_ROW, c]) + 0.012) for c in range(c0, c1 + 1)]
    add_curve(pts, "CutEdgeNorth", bevel=0.011)
    add_curve([south_xform(p) for p in pts], "CutEdgeSouth", bevel=0.011)
print("cut-edge runs:", [(a, b) for a, b in runs if b - a >= 8])

# ---------- clouds lower (13.5 deg tilt dips the south slab to ~-1.4) ------
cloud = bpy.data.objects.get("CloudBaked")
if cloud is not None:
    cloud.location.z = -2.2
    cloud.scale = (0.55, 0.55, 0.55)
    print("cloud plane lowered to -2.2, scaled 0.55")

# ---------- dedicated warm grazing light for the cut faces ----------------
# SunKey comes from the north, so the south-facing cut wall of the north
# block sits in shadow (the v1 'black seam'). Park a wide warm area light
# just south of the cut, low, raking north across that wall.
cl = bpy.data.lights.new("CutLight", "AREA")
cl.shape = "RECTANGLE"
cl.size = 8.0
cl.size_y = 1.2
cl.energy = 650.0
cl.color = (1.0, 0.74, 0.44)
cut_light = bpy.data.objects.new("CutLight", cl)
bpy.context.collection.objects.link(cut_light)
cut_light.location = (-4.2, Y_CUT - 2.4, 0.5)
_aim = Vector((1.8, Y_CUT + 0.2, -0.05))
cut_light.rotation_euler = (_aim - cut_light.location).to_track_quat("-Z", "Y").to_euler()
print("CutLight placed at", tuple(round(v, 2) for v in cut_light.location))

# ---------- ocean: HIDE for the cut shot. Diagnosis (world painted magenta)
# proved the grey band + hard line is the ocean plane reflecting the world;
# at this low angle its far field can never converge to the world colour.
# Uniform world void + base clouds is cleaner and matches still 1's mood.
ocean = bpy.data.objects.get("Ocean")
if ocean is not None:
    ocean.hide_render = True
    print("ocean hidden for cut shot")

# ---------- camera: closer, lower side view from the south ----------------
cam = bpy.data.objects["Camera"]
cam.location = (-7.2, -10.5, 2.5)
target = Vector((0.3, -0.5, -0.35))
d = target - cam.location
_q = d.to_track_quat("-Z", "Y")
# dutch roll: run the wide slab diagonally so its long axis also spends
# vertical frame (pure push-in alone crops the peninsula tip instead)
from mathutils import Quaternion
_q = _q @ Quaternion((0.0, 0.0, 1.0), math.radians(-12.0))
cam.rotation_euler = _q.to_euler()
print("camera at", tuple(round(v, 2) for v in cam.location))

scene.render.resolution_x, scene.render.resolution_y = 540, 960
scene.render.resolution_percentage = 100
scene.render.filepath = OUT
scene.eevee.taa_render_samples = 12

t0 = time.time()
bpy.ops.render.render(write_still=True)
print("RENDER_SECONDS", round(time.time() - t0, 1))
print("SAVED", OUT)
