# Tbilisi in 3D

An interactive 3D model of Tbilisi and its suburbs, 33.3 × 24 km, with 198,239 packed building records. The viewer hides generic outlines where a detailed landmark replaces them.

## Run it
Unzip the folder first. You need Python 3. It works without internet; only the Georgian web font is fetched online, and your system font is used if that fails.
- Windows: double-click `Start on Windows.bat`
- Mac: double-click `Start on Mac.command`
- Linux, or if those don't work: run `python3 start.py` in this folder

It opens http://localhost:8080. Opening `site/index.html` directly does not work, because browsers block loading data from files.
To put it online, upload the contents of `site` to any static web host.

## Exploring the update
Search for **Tbilisi Reservoir Memorial** to visit the Chronicle of Georgia. Search for **Museum of Ethnography** or **Tropical Greenhouse** and select **Walk inside**. Press Escape to return to flight.

The ridge walk connects **Mother of Georgia** to **Narikala Cable Car Station**. Try the time slider after sunset. **Mtatsminda Park** includes five additional rides. **Lilo Mall** includes a new eastern terrain strip and market aisles.

## Folders
- `site` - the finished 3D city. `app.js` viewer, `geo.js` ground, buildings and roads, `landmarks.js` and `more.js` landmark models, `foot.js` and `foot2.js` landmark outlines, `lib` the three.js library (MIT licence), `data` the packed city data.
- `source` - the scripts that made the data, for developers.
- `source/input` - the 2010 floor counts and the 2020-2026 completed buildings from ms.gov.ge.

The GLB model for Blender and other 3D programs is a separate download, `Tbilisi city model.zip`.

## Checking the packed city
Run `node source/verify-city.mjs` with Node 22 or later. It uses the bundled Three.js module. Run `python3 source/check-clearance.py` with NumPy and Shapely 2 to also check street, path and rail triangles against ordinary building footprints. It uses a temporary directory and needs about 200 MB of free disk space.

The clearance check excludes custom landmark meshes, raised passages, decorative overhangs and bridge sides. It reports surface intersections above 0.001 m² per footprint and category. It does not measure street network connectivity.

## Rebuilding the data
The original build scripts below predate the packed corrections. Keep a copy of `site/data` before rebuilding. The styles in `site/data/mapped.js` use the chunk and building order of this release. Regenerate their associations if you change that order. The eastern terrain strip extends beyond the original 32,310 m land-cover raster. The viewer uses a dry ground material there.

You only need this to change the map data. Landmark models can be edited directly in `site/landmarks.js` and `site/more.js`. Park rides, rooms, terraces and market stalls are in `site/places.js`.
The scripts were written for one Linux workspace and are not a one-click build. Paths such as `/home/claude/work` must be changed, and the raw downloads are not included:
- Overture Maps release 2026-12-16.0: fetched by `ov.py` and `ov_lc.py`
- base building and terrain tiles from the GitHub repository klavacaplan/mze
- the OpenStreetMap extract from GvantsaMchedlidze/tbilisi-openstreetmap-data
Python packages: numpy, shapely, pyarrow, opencv-python, scipy, pillow, requests. Node package: three 0.170.
Main steps: `python3 build.py <floors json> <new buildings json>`, then `node glb.mjs` for the GLB file.

## Data credits, keep these visible if you share it
OpenStreetMap contributors (ODbL), Overture Maps, Microsoft ML Buildings, GlobalBuildingAtlas, ESA WorldCover, Mapterhorn, Tbilisi building records (ms.gov.ge).
The update uses [OpenStreetMap contributions via Geofabrik](https://download.geofabrik.de/europe/georgia.html) and [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) for the eastern extension (Skadi N41E044 and N41E045). The TBC Forum model represents the [UNStudio design](https://www.unstudio.com/projects/further/tbc-forum/).
Each source has its own licence. Check them before commercial use.

## Known limits
- The update matched 226 height or floor-count records, 1,320 roof shapes and 299 façade colours. Most heights remain estimates. Windows and unrecorded finishes are generated.
- The three museum houses and greenhouse have illustrative interiors. Ordinary windows use a depth effect. Other buildings generally have no accessible interior.
- Mother of Georgia is in `site/mother.js`. The Chronicle, Gorgasali, 300 Aragvians, Freedom Square, Heroes Square and Vake Park monuments are in `site/monuments.js`. Sculptures and reliefs are stylized. Some other artworks remain plain markers.
- The update added 68 building footprints around Lilo and 22 elsewhere. Stall covers are inferred from mapped aisles. The available files do not identify the original 227 discarded footprints. Previous road trims remain where their source geometry is unavailable.
- Short gaps between streets were joined where the surfaces and elevations agree. Disconnected segments remain. Trees and parked cars still include procedural placements.
