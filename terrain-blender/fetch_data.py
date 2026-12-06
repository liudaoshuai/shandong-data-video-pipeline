#!/usr/bin/env python3
"""Fetch DEM (AWS terrarium tiles, SRTM-derived), Esri World Imagery tiles,
and Shandong province boundary (GADM). All public/free sources.
Extent: lon 114.8-122.7, lat 34.4-38.4, zoom 10 web-mercator tiles."""
import io, json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import requests
from PIL import Image, ImageDraw

Z = 10
N = 2 ** Z
LON0, LON1, LAT0, LAT1 = 114.8, 122.7, 34.4, 38.4
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
os.makedirs(DATA, exist_ok=True)

def lon2x(lon): return (lon + 180.0) / 360.0 * N
def lat2y(lat):
    r = math.radians(lat)
    return (1.0 - math.log(math.tan(r) + 1.0 / math.cos(r)) / math.pi) / 2.0 * N

X0, X1 = int(lon2x(LON0)), int(lon2x(LON1))
Y0, Y1 = int(lat2y(LAT1)), int(lat2y(LAT0))
print(f"tiles x {X0}..{X1}, y {Y0}..{Y1}  count {(X1-X0+1)*(Y1-Y0+1)} per layer")
TW, TH = (X1 - X0 + 1) * 256, (Y1 - Y0 + 1) * 256

HDR = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"}
def get(url, tries=3):
    for i in range(tries):
        try:
            r = requests.get(url, headers=HDR, timeout=30)
            if r.status_code == 200:
                return r.content
        except Exception:
            pass
        time.sleep(1.0 * (i + 1))
    return None

def fetch_layer(urlfn, mode, out_name):
    canvas = Image.new(mode, (TW, TH))
    jobs = [(x, y) for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)]
    def one(job):
        x, y = job
        return job, get(urlfn(x, y))
    done = fail = 0
    with ThreadPoolExecutor(max_workers=10) as ex:
        for (x, y), content in ex.map(one, jobs):
            if content is None:
                fail += 1
                continue
            try:
                im = Image.open(io.BytesIO(content)).convert(mode)
            except Exception:
                fail += 1
                continue
            canvas.paste(im, ((x - X0) * 256, (y - Y0) * 256))
            done += 1
    print(f"{out_name}: {done} ok, {fail} failed")
    canvas.save(os.path.join(DATA, out_name))
    return canvas

# 1) DEM terrarium tiles (source data: SRTM / GMTED2010 via AWS Terrain Tiles)
dem = fetch_layer(lambda x, y: f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",
                  "RGB", "dem_terrarium.png")
arr = np.asarray(dem).astype(np.float64)
elev = arr[..., 0] * 256.0 + arr[..., 1] + arr[..., 2] / 256.0 - 32768.0
np.save(os.path.join(DATA, "elev.npy"), elev.astype(np.float32))
print("elev range", float(elev.min()), float(elev.max()))
# 16-bit heightmap normalized 0..2200 m
h = np.clip(elev, 0, 2200) / 2200.0
Image.fromarray((h * 65535).astype(np.uint16), mode="I;16").save(os.path.join(DATA, "heightmap16.png"))

# 2) Esri World Imagery (satellite mosaic, free w/ attribution)
fetch_layer(lambda x, y: f"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{y}/{x}",
            "RGB", "imagery.png")

# 3) Boundary: GADM China level-1, filter Shandong (WGS84)
bnd_path = os.path.join(DATA, "boundary.json")
if not os.path.exists(bnd_path):
    content = get("https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_CHN_1.json")
    if content:
        gj = json.loads(content)
        polys = []
        for f in gj["features"]:
            if f["properties"].get("NAME_1") == "Shandong":
                g = f["geometry"]
                if g["type"] == "Polygon":
                    polys.append(g["coordinates"])
                elif g["type"] == "MultiPolygon":
                    polys.extend(g["coordinates"])
        json.dump(polys, open(bnd_path, "w"))
        print("GADM boundary polygons:", len(polys))
    else:
        print("GADM download failed")

# 4) Province mask in tile-pixel space
def lonlat2px(lon, lat):
    return (lon2x(lon) - X0) * 256.0, (lat2y(lat) - Y0) * 256.0

if os.path.exists(bnd_path):
    polys = json.load(open(bnd_path))
    mask = Image.new("L", (TW, TH), 0)
    dr = ImageDraw.Draw(mask)
    for poly in polys:
        for ring in poly:
            pts = [lonlat2px(lon, lat) for lon, lat in ring]
            dr.polygon(pts, fill=255)
    mask.save(os.path.join(DATA, "mask_full.png"))
    inside = (np.asarray(mask) > 0)
    e_in = elev[inside]
    print(f"mask px {inside.sum()}  elev inside: max {e_in.max():.1f} m, mean {e_in.mean():.1f} m")
print("DONE")
