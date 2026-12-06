# terrain-blender — real-elevation 3D terrain in Blender

Builds a floating, true-scale 3D model of Shandong Province from **real
elevation data** (no AI-generated geography), used for the
"If You Cut Shandong Open" （一刀切开山东） geography short film.

## Data sources (all free)

| Layer | Source |
|---|---|
| Elevation | AWS Terrain Tiles (Terrarium encoding, SRTM/GMTED), zoom 10 |
| Surface texture | Esri World Imagery, zoom 10 |
| Province boundary | GADM 4.1 GeoJSON |

## Pipeline

1. `fetch_data.py` — downloads the terrain/imagery tiles covering
   Shandong and mosaics them.
2. `prep_grid_v3.py` — resamples elevation into a 640×400 grid with
   max-pooling so narrow peaks (e.g. Mount Tai, sampled at 1,511 m)
   survive downsampling.
3. `build_scene.py` — builds the Blender scene: displaced terrain mesh
   (7× vertical exaggeration), satellite texture, baked cloud layer,
   deep-blue studio environment, cinematic camera.
4. `cut_still_v2b.py` — the signature "cut" shot: splits the terrain
   along 36.24°N (through Mount Tai), tilts the southern block 15° and
   lights the exposed strata cross-section.

## Requirements

- Blender 4.2+ (headless rendering works: Eevee Next + Xvfb/Mesa)
- Python 3 with `numpy`, `Pillow`, `requests`

## Output stills

See `../docs/images/terrain-*.jpg`.
