# Tbilisi in 3D

An interactive 3D model of Tbilisi and its suburbs, 32 x 24 km, about 198,000 buildings.

## Run it
Unzip the folder first. You need Python 3. It works without internet; only the Georgian web font is fetched online, and your system font is used if that fails.
- Windows: double-click `Start on Windows.bat`
- Mac: double-click `Start on Mac.command`
- Linux, or if those don't work: run `python3 start.py` in this folder

It opens http://localhost:8080. Opening `site/index.html` directly does not work, because browsers block loading data from files.
To put it online, upload the contents of `site` to any static web host.

## Folders
- `site` - the finished 3D city. `app.js` viewer, `geo.js` ground, buildings and roads, `landmarks.js` and `more.js` landmark models, `foot.js` and `foot2.js` landmark outlines, `lib` the three.js library (MIT licence), `data` the packed city data.
- `source` - the scripts that made the data, for developers.
- `source/input` - the 2010 floor counts and the 2020-2026 completed buildings from ms.gov.ge.

The GLB model for Blender and other 3D programs is a separate download, `Tbilisi city model.zip`.

## Rebuilding the data
You only need this to change the map data. Landmark models can be edited directly in `site/landmarks.js` and `site/more.js`.
The scripts were written for one Linux workspace and are not a one-click build. Paths such as `/home/claude/work` must be changed, and the raw downloads are not included:
- Overture Maps release 2026-12-16.0: fetched by `ov.py` and `ov_lc.py`
- base building and terrain tiles from the GitHub repository klavacaplan/mze
- the OpenStreetMap extract from GvantsaMchedlidze/tbilisi-openstreetmap-data
Python packages: numpy, shapely, pyarrow, opencv-python, scipy, pillow, requests. Node package: three 0.170.
Main steps: `python3 build.py <floors json> <new buildings json>`, then `node glb.mjs` for the GLB file.

## Data credits, keep these visible if you share it
OpenStreetMap contributors (ODbL), Overture Maps, Microsoft ML Buildings, GlobalBuildingAtlas, ESA WorldCover, Mapterhorn, Tbilisi building records (ms.gov.ge).
Each source has its own licence. Check them before commercial use.

## Known limits
- Windows, colours and roofs of ordinary buildings are generated. Many heights are estimates.
- Mother of Georgia is in `site/mother.js`. The Chronicle, Gorgasali, 300 Aragvians, Freedom Square, Heroes Square and Vake Park monuments are in `site/monuments.js`. Sculptures and reliefs are stylized. Some other artworks remain plain markers.
- Tbilisi Reservoir Memorial is missing. Some newer buildings, for example in Lilo, are missing too.
