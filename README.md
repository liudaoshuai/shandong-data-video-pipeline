# shandong-data-video-pipeline

**Code-driven short videos about geography and statistics** — the
open-source production pipeline behind 数看山东 ("Data Shandong"), a
short-video series published on Douyin and Xiaohongshu that turns
official statistics and real terrain data into vertical videos people
actually finish watching.

No templates, no stock footage mills: every number is typeset by code,
every map is drawn from real boundary data, and the 3D terrain is built
from real elevation rasters.

## What's inside

### 1. `remotion/` — data videos as code (Remotion + React)

Three representative compositions from the production library:

| Composition | What it is |
|---|---|
| `JiningGdp` | County-level GDP race: every district & county of Jining, 2020–2025, animated ranking with narration-synced timing |
| `IncomeRaceV4` | Per-capita disposable income ranking of all 16 Shandong cities, from official statistical bulletins |
| `TypeFxFull` | **The signature format** — a flat, geographically-true map stays fixed; each city in turn "pops" with an elastic frame while its figures are typed out character-by-character in a readout card, driven by a **fully synthesized typewriter SFX track** generated from the same timing table (`tools/gen_typefx.py`), so sound and picture can never drift apart |

Also included: `tools/gen_typefx.py`, the generator that produces both
the per-city timing/geometry data and the matching SFX audio from a
single source of truth.

### 2. `terrain-blender/` — real-terrain 3D (Blender, headless)

A floating 3D Shandong built from SRTM elevation tiles + satellite
imagery + GADM boundaries, including the signature "cut the province
open along Mount Tai's latitude" shot with a lit strata cross-section.
See `terrain-blender/README.md`.

## Screenshots

| | |
|---|---|
| ![Income race frame](docs/images/income-race-frame.png) | ![Jining GDP frame](docs/images/jining-gdp-frame.png) |
| ![Terrain: map emerges](docs/images/terrain-map-emerge.jpg) | ![Terrain: cut open](docs/images/terrain-cut-open.jpg) |
| ![Mount Tai](docs/images/terrain-taishan.jpg) | |

## Quick start

```bash
cd remotion
npm install
npm run dev        # Remotion Studio — preview all compositions
npm run render:typefx
```

Requirements: Node 20+, Python 3 (for the tools), Blender 4.2+
(for `terrain-blender/`). Note: `public/bgm.mp3` is not shipped
(licensing) — see `remotion/public/README.md`.

## Editorial rules baked into the pipeline

- **Verified numbers only.** Every figure comes from an official
  statistical bulletin; no estimated or scraped-from-articles data.
- **Geography must be true.** Maps are drawn from real boundary
  GeoJSON and checked point-by-point against reference maps; terrain
  is real elevation data, never AI-imagined landscapes.
- **Sound is designed, not sampled.** The typewriter track is
  synthesized (dry, clean, true silence between hits) and generated
  from the same timing table as the visuals.

## 中文说明

这是短视频账号「数看山东」的开源生产管线：用代码（Remotion + React）
批量生产地理与统计数据短视频，并用真实高程数据（SRTM）在 Blender
里搭建三维地形。代表作包括济宁各县市区 GDP 动画排名、山东 16 市
居民收入排名，以及标志性的「平面地图 + 特效框 + 打字机逐字读数」
形式——打字音效由同一份节奏表全合成生成，声画天然同帧。所有数据
只用官方统计公报，地图与地形只用真实地理数据。

## License

MIT
