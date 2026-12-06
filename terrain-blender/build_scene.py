#!/usr/bin/env python3
"""Build Shandong floating-terrain scene in Blender and render one test still.
Run: xvfb-run -a blender -b -noaudio --python build_scene.py
Real data only: SRTM-derived DEM + Esri satellite imagery + GADM boundary.
Vertical exaggeration VE=7 (K baked into grid.npz)."""
import math, os, sys
import numpy as np
import bpy
from mathutils import Vector

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, "data")
OUT = os.path.join(BASE, "test-terrain-v1.png")
GW, GH = 640, 400
WORLD_W, WORLD_H = 12.0, 7.5
SKIRT = 0.40          # slab side depth (units)
OCEAN_Z = -1.10

# ---------- clean scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- load grid ----------
gz = np.load(os.path.join(DATA, "grid.npz"))
ge = gz["elev"]; gm = gz["mask"]; K = float(gz["K"])
print("K =", K, "z peak =", float(ge[gm].max() * K))

xs = (np.arange(GW) / (GW - 1) - 0.5) * WORLD_W
ys = (0.5 - np.arange(GH) / (GH - 1)) * WORLD_H
zs = ge * K
zs[~gm] = 0.0

verts = np.empty((GH, GW, 3), dtype=np.float64)
verts[..., 0] = xs[None, :]
verts[..., 1] = ys[:, None]
verts[..., 2] = zs
verts = verts.reshape(-1, 3)

# cell inside = all 4 corner vertices inside mask
cell_in = gm[:-1, :-1] & gm[:-1, 1:] & gm[1:, :-1] & gm[1:, 1:]
ci, cj = np.nonzero(cell_in)
def vid(r, c): return r * GW + c

top_faces = []
for r, c in zip(ci.tolist(), cj.tolist()):
    top_faces.append((vid(r, c), vid(r, c + 1), vid(r + 1, c + 1), vid(r + 1, c)))

# skirt: for each inside cell, sides facing a non-inside cell get a cliff quad
cellset = set(zip(ci.tolist(), cj.tolist()))
vert_list = [tuple(v) for v in verts]
skirt_faces = []
def bottom_vert(r, c):
    x, y, _ = vert_list[vid(r, c)]
    vert_list.append((x, y, -SKIRT))
    return len(vert_list) - 1
bmap = {}
def bv(r, c):
    if (r, c) not in bmap:
        bmap[(r, c)] = bottom_vert(r, c)
    return bmap[(r, c)]
for r, c in zip(ci.tolist(), cj.tolist()):
    if (r - 1, c) not in cellset:  # north side
        skirt_faces.append((vid(r, c), bv(r, c), bv(r, c + 1), vid(r, c + 1)))
    if (r + 1, c) not in cellset:  # south side
        skirt_faces.append((vid(r + 1, c + 1), bv(r + 1, c + 1), bv(r + 1, c), vid(r + 1, c)))
    if (r, c - 1) not in cellset:  # west side
        skirt_faces.append((vid(r + 1, c), bv(r + 1, c), bv(r, c), vid(r, c)))
    if (r, c + 1) not in cellset:  # east side
        skirt_faces.append((vid(r, c + 1), bv(r, c + 1), bv(r + 1, c + 1), vid(r + 1, c + 1)))
print("top faces:", len(top_faces), "skirt faces:", len(skirt_faces), "verts:", len(vert_list))

faces = top_faces + skirt_faces
mesh = bpy.data.meshes.new("TerrainMesh")
mesh.from_pydata(vert_list, [], faces)
mesh.materials.append(None)  # placeholder replaced below
obj = bpy.data.objects.new("ShandongTerrain", mesh)
bpy.context.collection.objects.link(obj)

# UVs for top faces (full-canvas mapping); skirt gets v squashed (unused by rock mat)
uv_layer = mesh.uv_layers.new(name="UVMap")
uv = np.zeros(len(mesh.loops) * 2, dtype=np.float32)
loop_vid = np.empty(len(mesh.loops), dtype=np.int32)
mesh.loops.foreach_get("vertex_index", loop_vid)
allv = np.array(vert_list, dtype=np.float64)
uv[0::2] = (allv[loop_vid, 0] / WORLD_W + 0.5)
uv[1::2] = (allv[loop_vid, 1] / WORLD_H + 0.5)
uv_layer.data.foreach_set("uv", uv)

# material indices: 0 = satellite top, 1 = rock skirt
ntop = len(top_faces)
for i, p in enumerate(mesh.polygons):
    p.material_index = 0 if i < ntop else 1
    p.use_smooth = i < ntop
mesh.update()

# ---------- materials ----------
def principled(mat):
    mat.use_nodes = True
    return mat.node_tree.nodes["Principled BSDF"]

# satellite top
mat_top = bpy.data.materials.new("SatelliteTop")
bsdf = principled(mat_top)
tex = mat_top.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(os.path.join(DATA, "imagery.png"))
tex.image.colorspace_settings.name = "sRGB"
mat_top.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.94
mesh.materials[0] = mat_top

# rock strata skirt: layered browns by object-space Z + noise breakup
mat_rock = bpy.data.materials.new("RockStrata")
bsdf = principled(mat_rock)
nt = mat_rock.node_tree
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0.09, 0.062, 0.042, 1)
ramp.color_ramp.elements[1].position = 1.0
ramp.color_ramp.elements[1].color = (0.50, 0.36, 0.24, 1)
e = ramp.color_ramp.elements.new(0.45); e.color = (0.24, 0.165, 0.11, 1)
e = ramp.color_ramp.elements.new(0.72); e.color = (0.38, 0.265, 0.175, 1)
mr = nt.nodes.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -SKIRT
mr.inputs["From Max"].default_value = 0.18
nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
noise = nt.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 6.0
noise.inputs["Detail"].default_value = 3.0
mix = nt.nodes.new("ShaderNodeMixRGB")
mix.blend_type = "MULTIPLY"; mix.inputs["Fac"].default_value = 0.35
nt.links.new(ramp.outputs["Color"], mix.inputs["Color1"])
nt.links.new(noise.outputs["Color"], mix.inputs["Color2"])
nt.links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.97
mesh.materials.append(mat_rock)

# ocean
mat_sea = bpy.data.materials.new("DeepSea")
bsdf = principled(mat_sea)
bsdf.inputs["Base Color"].default_value = (0.010, 0.042, 0.095, 1)
bsdf.inputs["Roughness"].default_value = 0.38
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, OCEAN_Z))
sea = bpy.context.active_object
sea.name = "Ocean"
sea.data.materials.append(mat_sea)

# ---------- golden coastline ----------
coast = np.load(os.path.join(DATA, "coast.npy"), allow_pickle=True)
mat_gold = bpy.data.materials.new("CoastGold")
mat_gold.use_nodes = True
em = mat_gold.node_tree.nodes["Principled BSDF"]
em.inputs["Emission Color"].default_value = (1.0, 0.60, 0.16, 1)
em.inputs["Emission Strength"].default_value = 2.6
em.inputs["Base Color"].default_value = (0.4, 0.25, 0.05, 1)
for ring in coast:
    if len(ring) < 3:
        continue
    cu = bpy.data.curves.new("Coast", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.0075
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(len(ring) - 1)
    for p, (x, y, z) in zip(sp.points, ring):
        p.co = (float(x), float(y), float(z), 1.0)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new("Coastline", cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat_gold)

# ---------- clouds below (procedural alpha texture) ----------
rng = np.random.default_rng(7)
def fractal(shape, octaves=6):
    h, w = shape
    out = np.zeros(shape, dtype=np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        s = 2 ** o
        g = rng.random((s * 2, s * 4)).astype(np.float32)
        im = np.asarray(Image_resize(g, (w, h)))
        out += im * amp; tot += amp; amp *= 0.55
    return out / tot
# small local resizer without PIL dependency inside Blender: use numpy zoom via bpy image later.
# Simpler: build cloud texture with Blender's own noise via material nodes instead.
mat_cloud = bpy.data.materials.new("CloudSea")
mat_cloud.use_nodes = True
nt = mat_cloud.node_tree
bsdf = principled(mat_cloud)
ntc = nt.nodes.new("ShaderNodeTexCoord")
nz = nt.nodes.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 0.35
nz.inputs["Detail"].default_value = 3.0
nz.inputs["Roughness"].default_value = 0.7
cr = nt.nodes.new("ShaderNodeValToRGB")
cr.color_ramp.elements[0].position = 0.50; cr.color_ramp.elements[0].color = (0, 0, 0, 0)
cr.color_ramp.elements[1].position = 0.84; cr.color_ramp.elements[1].color = (0.82, 0.87, 0.93, 1)
nt.links.new(ntc.outputs["Object"], nz.inputs["Vector"])
nt.links.new(nz.outputs["Fac"], cr.inputs["Fac"])
nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(cr.outputs["Alpha"], bsdf.inputs["Alpha"])
bsdf.inputs["Roughness"].default_value = 1.0
mat_cloud.surface_render_method = "BLENDED"
for i, (size, loc, yscale, rot) in enumerate([(26, (0, 0, -0.58), 0.62, 0.3), (18, (0.5, 0.3, -0.46), 0.62, -0.5)]):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc)
    cp = bpy.context.active_object
    cp.name = f"CloudSea{i}"
    cp.scale = (1.0, yscale, 1.0)
    cp.rotation_euler = (0, 0, rot)
    cp.data.materials.append(mat_cloud)

# ---------- lights ----------
def add_sun(name, loc, target, energy, color):
    ld = bpy.data.lights.new(name, "SUN")
    ld.energy = energy
    ld.color = color
    ld.angle = 2.5
    o = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(o)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o
add_sun("SunKey", (-9, 7, 10), (0, 0, 0), 3.4, (1.0, 0.83, 0.60))     # warm sun from NW
add_sun("SunFill", (10, -6, 5), (0, 0, 0), 0.55, (0.45, 0.60, 0.90))  # cool fill from SE

# world: deep blue-black
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.004, 0.010, 0.028, 1)
bg.inputs["Strength"].default_value = 1.0

# ---------- camera ----------
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 38
cam = bpy.data.objects.new("Camera", cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (-10.2, -11.3, 8.4)
d = Vector((0.1, 0.2, -0.1)) - cam.location
cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
scene.camera = cam

# ---------- render ----------
PREVIEW = os.environ.get("PREVIEW") == "1"
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.eevee.taa_render_samples = 16 if PREVIEW else 32
try:
    scene.eevee.use_gtao = True
    scene.eevee.gtao_distance = 3.0
except Exception as e:
    print("GTAO skipped:", e)
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = 50 if PREVIEW else 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(BASE, "test-preview.png") if PREVIEW else OUT
scene.view_settings.view_transform = "Filmic"
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = 1.05
# compositor glare for the golden edge
try:
    scene.use_nodes = True
    ct = scene.node_tree
    rl = ct.nodes.get("Render Layers")
    comp = ct.nodes.get("Composite")
    glare = ct.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "HIGH"
    glare.threshold = 0.9
    glare.mix = 0.45
    glare.size = 8
    ct.links.new(rl.outputs["Image"], glare.inputs["Image"])
    ct.links.new(glare.outputs["Image"], comp.inputs["Image"])
except Exception as e:
    print("Glare skipped:", e)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BASE, "terrain_scene.blend"))
import time
t0 = time.time()
bpy.ops.render.render(write_still=True)
print("RENDER_SECONDS", round(time.time() - t0, 1))
print("SAVED", OUT)
