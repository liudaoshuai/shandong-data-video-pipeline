# -*- coding: utf-8 -*-
"""数看山东 · 平面地图+特效框+打字机数据 样片 生成器
输出: src/typefx-data.json (分市SVG路径/包围盒/锚点 + 打字节奏表)
      public/typefx-audio.wav (按同一节奏表合成的音效轨)
"""
import json, math, wave
import numpy as np

# Paths: BASE = folder holding the Shandong GeoJSON (shandong.json);
# PROJ = this remotion/ project folder. Override with env vars if needed.
import os
BASE = os.environ.get("TYPEFX_BASE", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data") + "/")
PROJ = os.environ.get("TYPEFX_PROJ", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..") + "/")
FPS = 30

# ---------- 数据（data_sources.md 终表） ----------
DATA = [  # 名次, 城市, 金额
    (1, "青岛", 59922), (2, "济南", 54390), (3, "东营", 54231), (4, "威海", 51892),
    (5, "烟台", 50858), (6, "淄博", 49632), (7, "潍坊", 43760), (8, "泰安", 39506),
    (9, "滨州", 37954), (10, "济宁", 37905), (11, "临沂", 37297), (12, "日照", 35887),
    (13, "枣庄", 35488), (14, "德州", 30418), (15, "聊城", 28873), (16, "菏泽", 28712),
]
VAL = {c: v for _, c, v in DATA}
RANK = {c: r for r, c, _ in DATA}
VMIN, VMAX = 28712, 59922

STOPS = [(0.00, (244, 224, 178)), (0.30, (240, 196, 128)), (0.55, (228, 138, 72)),
         (0.78, (205, 74, 36)), (1.00, (160, 22, 34))]

def fill_for(v):
    t = (v - VMIN) / (VMAX - VMIN)
    for i in range(len(STOPS) - 1):
        t0, c0 = STOPS[i]; t1, c1 = STOPS[i + 1]
        if t0 <= t <= t1:
            k = 0 if t1 == t0 else (t - t0) / (t1 - t0)
            return "#%02x%02x%02x" % tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3))
    return "#%02x%02x%02x" % STOPS[-1][1]

# ---------- 地图几何（与模板A map_values 页同一投影） ----------
GEO = json.load(open(BASE + "work/shandong.json"))
COSLAT = math.cos(math.radians(36.6))
MX0, MY0, MW = 40, 430, 1000

def rings_of(feature):
    g = feature["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    return polys  # 每 poly = [outer, hole...]

CITIES_RAW = {}
for f in GEO["features"]:
    CITIES_RAW[f["properties"]["name"].replace("市", "")] = rings_of(f)

_lons = [p[0] for polys in CITIES_RAW.values() for poly in polys for r in poly for p in r]
_lats = [p[1] for polys in CITIES_RAW.values() for poly in polys for r in poly for p in r]
MINLON, MAXLON, MINLAT, MAXLAT = min(_lons), max(_lons), min(_lats), max(_lats)
S = MW / ((MAXLON - MINLON) * COSLAT)

def P(lon, lat):
    return (MX0 + (lon - MINLON) * COSLAT * S, MY0 + (MAXLAT - lat) * S)

def ring_centroid(ring):
    a = cx = cy = 0.0
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]; x2, y2 = ring[(i + 1) % n]
        cr = x1 * y2 - x2 * y1
        a += cr; cx += (x1 + x2) * cr; cy += (y1 + y2) * cr
    a *= 0.5
    if abs(a) < 1e-9:
        return ring[0]
    return (cx / (6 * a), cy / (6 * a))

NUDGE = {
    "德州": (0, -6), "聊城": (0, 0), "菏泽": (-6, 0), "济南": (-4, -24), "泰安": (4, 10),
    "滨州": (-26, -8), "东营": (12, -6), "淄博": (-8, 2), "潍坊": (0, 0), "烟台": (-34, -46),
    "威海": (6, -2), "青岛": (-18, -12), "日照": (-30, 8), "临沂": (0, 4), "枣庄": (0, 2),
    "济宁": (-14, 18),
}

cities = []
for name, polys in CITIES_RAW.items():
    parts = []
    xs, ys = [], []
    for poly in polys:
        for ring in poly:
            pts = [P(lon, lat) for lon, lat in ring]
            xs += [p[0] for p in pts]; ys += [p[1] for p in pts]
            parts.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
    # 质心：取 bbox 面积最大的外环
    def bbox_area(r):
        rx = [p[0] for p in r]; ry = [p[1] for p in r]
        return (max(rx) - min(rx)) * (max(ry) - min(ry))
    big_outer = max((poly[0] for poly in polys), key=bbox_area)
    clon, clat = ring_centroid(big_outer)
    ccx, ccy = P(clon, clat)
    nx, ny = NUDGE.get(name, (0, 0))
    cities.append({
        "name": name, "rank": RANK[name], "value": VAL[name],
        "valueStr": f"{VAL[name]:,}",
        "fill": fill_for(VAL[name]),
        "path": "".join(parts),
        "bbox": {"x": min(xs), "y": min(ys), "w": max(xs) - min(xs), "h": max(ys) - min(ys)},
        "cx": ccx, "cy": ccy,
        "lx": ccx + nx, "ly": ccy + ny,
    })
cities.sort(key=lambda c: c["rank"])
MAP_H = (MAXLAT - MINLAT) * S
print(f"map height px = {MAP_H:.0f}, map y {MY0}..{MY0 + MAP_H:.0f}")

# ---------- 节奏表 ----------
ORDER = [("菏泽", False), ("聊城", False), ("德州", False), ("青岛", True)]
STARTS = [12, 82, 152, 222]

def lines_for(name):
    return [f"第{RANK[name]}名 {name}", f"人均可支配收入 {VAL[name]:,}元"]

segments = []
for (name, big), start in zip(ORDER, STARTS):
    land = start + (8 if big else 5)
    type_start = start + (17 if big else 11)
    lines = lines_for(name)
    chars = list(lines[0]) + list(lines[1])
    frames = []
    t = type_start
    idx = 0
    for li, line in enumerate(lines):
        for ch in line:
            if idx > 0:
                step = 2 + (1 if (idx % (3 if big else 4)) == (2 if big else 3) else 0)
                t += step
            frames.append(t)
            idx += 1
        if li == 0:
            t += (6 if big else 5)  # 换行停顿
    ding = frames[-1] + 2
    segments.append({
        "city": name, "big": big, "start": start, "land": land,
        "typeStart": type_start, "ding": ding, "lines": lines,
        "charFrames": frames, "nLine1": len(lines[0]),
    })
    print(name, "start", start, "land", land, "type", type_start, "..", frames[-1], "ding", ding)

CREDIT_START = segments[-1]["ding"] + 14
TOTAL = 348
assert segments[-1]["ding"] < TOTAL - 40
print("credit", CREDIT_START, "total", TOTAL)

schedule = {"fps": FPS, "totalFrames": TOTAL, "creditStart": CREDIT_START,
            "cities": cities, "segments": segments}
with open(PROJ + "src/typefx-data.json", "w", encoding="utf-8") as fh:
    json.dump(schedule, fh, ensure_ascii=False)
with open(PROJ + "src/typefx-data.ts", "w", encoding="utf-8") as fh:
    fh.write("export const TYPEFX = ")
    json.dump(schedule, fh, ensure_ascii=False)
    fh.write(" as const;\n")

# ---------- 音效合成（与节奏表同源） ----------
SR = 44100
rng = np.random.default_rng(20261202)
dur_s = TOTAL / FPS + 0.7
track = np.zeros(int(dur_s * SR), dtype=np.float64)

def add(sig, frame, gain=1.0):
    i0 = int(round(frame / FPS * SR))
    i1 = min(len(track), i0 + len(sig))
    track[i0:i1] += sig[:i1 - i0] * gain

def make_click(seed_idx):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    ratio = 0.92 + 0.16 * ((seed_idx * 37 % 10) / 9.0)
    noise = rng.standard_normal(n) * np.exp(-t / 0.005)
    tone1 = np.sin(2 * np.pi * 760 * ratio * t) * np.exp(-t / 0.010)
    tone2 = np.sin(2 * np.pi * 2500 * ratio * t) * np.exp(-t / 0.0035)
    return (0.45 * noise + 0.55 * tone1 + 0.22 * tone2) * 0.34

def make_lock(big):
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    snap = rng.standard_normal(n) * np.exp(-t / 0.0035)
    f = 138 if big else 172
    thump = np.sin(2 * np.pi * f * t) * np.exp(-t / (0.055 if big else 0.042))
    blip = np.sin(2 * np.pi * 1150 * t) * np.exp(-t / 0.007)
    return (0.55 * snap + 0.85 * thump + 0.18 * blip) * (0.55 if big else 0.48)

def make_ding(big):
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 1568 * t) * np.exp(-t / 0.11) \
        + 0.38 * np.sin(2 * np.pi * 3136 * t) * np.exp(-t / 0.055)
    if big:
        d = int(0.035 * SR)
        s2 = np.zeros(n)
        s2[d:] = np.sin(2 * np.pi * 2093 * t[:n - d]) * np.exp(-t[:n - d] / 0.10)
        s = s + 0.32 * s2
    return s * 0.20

gidx = 0
for seg in segments:
    add(make_lock(seg["big"]), seg["land"])
    for fr in seg["charFrames"]:
        add(make_click(gidx), fr)
        gidx += 1
    add(make_ding(seg["big"]), seg["ding"])

track = np.tanh(track * 0.95) * 0.88
peak = np.max(np.abs(track))
print(f"audio peak after soft-limit = {peak:.3f}, clicks total = {gidx}")
pcm = (track * 32767).astype(np.int16)
stereo = np.repeat(pcm[:, None], 2, axis=1)
with wave.open(PROJ + "public/typefx-audio.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(stereo.tobytes())
print("wrote src/typefx-data.json + public/typefx-audio.wav")
