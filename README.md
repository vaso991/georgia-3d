# Tbilisi in 3D

An interactive 3D model of Tbilisi and its suburbs, 33.3 × 24 km, with 198,239 packed building records. The viewer hides generic outlines where a detailed landmark replaces them.

## Run it
Unzip the folder first. You need Python 3. It works without internet; only the Georgian web font is fetched online, and your system font is used if that fails.
- Windows: double-click `Start on Windows.bat`
- Mac: double-click `Start on Mac.command`
- Linux, or if those don't work: run `python3 start.py` in this folder

It opens http://localhost:8080. Opening `site/index.html` directly does not work, because browsers block loading data from files.
To put it online, upload the contents of `site` to any static web host.

## Searching
Type a street, an address or a place, in English, Georgian or Russian, or press `/` to start. Streets come first. Choosing one shows its whole length and lights it up until the search is cleared or something else is chosen. `rustaveli 24`, `24 Rustaveli Ave` and `რუსთაველის 24` go to the house; if that number is not on the map, the nearest known one is offered and marked as such. First names and words like “street” can be left out, and other Latin spellings, small mistakes, a wrong keyboard layout and some former names (Leselidze, Plekhanov, Pavlov, Lenin, Kirov) work too. A second word can be a neighbourhood, as in `leonidze kaklebi`.

Order of the results:
1. The name of a chain or a kind of shop lists all of its branches.
2. A street with a house number gives the house.
3. The full name of a place comes before streets that only resemble it. If a street has exactly the same name, the street comes first, except for a modelled landmark with a name of two words or more, such as Freedom Square.
4. Then streets, neighbourhoods and places, and last the shops on a matching street.
5. Corrections of spelling are tried only when nothing fits as typed.

Among streets of one name, main streets come before lanes and dead ends, then the longer, wider and more central one. Pieces of a street in one neighbourhood are one result. `site/search.js` holds the index and these rules, `site/searchbox.js` the list and keyboard, `site/streetline.js` the highlight. Recent choices are stored only in the browser. `node source/verify-search.mjs` checks the queries in `source/search-cases.mjs`.

## Exploring the update

At **Freedom Square**, search for **Courtyard by Marriott Tbilisi**, **Paragraph Freedom Square** or **Pushkin Park**. The garden includes a fountain, book stalls, the **Alexander Pushkin Bust** and the **Tourist Information Office**. The two hotels follow the city footprints, with approximate heights and façade details. The garden structures and planting are illustrative. See `site/freedom.js` and `site/data/freedom.js` for the models and positions.

Search for **metro** or **მეტრო** to list all 23 stations by line. Pick a station, cycle through its entrances and choose **Street view** to walk nearby. Station Square has one entry per line.

The metro layer models 52 surface entrances. Street stairs descend through real openings in the ground, and **Street view** lets you walk down to the passage. Rustaveli, Isani, Avlabari, 300 Aragveli, Liberty Square, Station Square, Marjanishvili, Tsereteli, Didube, Ghrmaghele, Gotsiridze and State University follow photographs or aerial views of the real stations. The other stations use the standard Tbilisi stair or a plain pavilion. Passages, tunnels and moving trains are outside this layer.

The surroundings of all 23 stations are modelled in more detail: forecourts, markets, shop rows, bus and car parks, street trees, and the main buildings beside each station. Parked vehicles, stalls and small shop signs are representative, not a record of a particular day.

Station buildings are in `site/stations.js`, entrances and signs in `site/metro.js`. The detailed surroundings are in `site/areas.js`, with outlines and parking rows in `site/data/stationareas.js`; yards and small shops there were traced against aerial views and compared with street panoramas. Mapped data in `site/data/metro.js` uses OpenStreetMap contributors’ Georgia extract via Geofabrik (ODbL). Entrance positions and nearby buildings were compared with Yandex Maps and Google satellite views, which added four entrances and three small buildings. Shapes follow photographs on Wikimedia Commons. No map tiles or photographs are included. Coordinates are local metres; heights, paving and artwork are approximate. The 300 Aragveli pavilion also uses the [Tbilisi Architecture Archive description](https://taa.net.ge/en/archive-geo/metro-station-300-aragveli/).

Search for **McDonald's**, **KFC** or **Wendy's** to list every modelled restaurant, or **mall** for 23 shopping centres. Georgian names work too. Restaurants inside a shopping centre appear under the name of the centre. Tbilisi Outlet Village lies east of the modelled area.

Restaurant and shopping centre models are in `site/venues.js`; outlines, paving and parking rows are in `site/data/venues.js`. Outlines start from OpenStreetMap contributors (ODbL) and were corrected against Google satellite views and street panoramas. No imagery is included. Heights, colours, roof plant, shop fronts and parked cars are approximate, and brand names and emblems are simplified drawings that identify the places.

Search for **SPAR** (სპარი), **2 Nabiji** (ორი ნაბიჯი), **Nikora** (ნიკორა) or **Libre** (ლიბრე). Add a street or branch number to narrow the list, for example `spar leonidze` or `nikora 985`. The map has 1,092 of these storefronts, ordered from Freedom Square outwards. The numbers in parentheses distinguish results on the same street. Only a № label refers to a published branch number. Search for **Nikora XL** (ნიკორა XL) to list the seven large-format stores, which have wider fronts modelled on their branch photographs.

The fronts in `site/markets.js` use photo-based designs fitted to the mapped façades. References include [SPAR Georgia](https://spar-international.com/news/spar-georgia-celebrates-100th-store-opening/), [2 Nabiji on Marjanishvili](https://commons.wikimedia.org/wiki/File:Ori_Nabiji_Marjanishvili.jpg), [Nikora’s Tbilisi directory](https://www.nikorasupermarket.ge/ge/მაღაზიები?filter=1) and [Libre’s Tbilisi directory](https://www.libre.ge/filialebi/tbilisi). Positions in `site/data/markets.js` come from the December 2026 OpenStreetMap survey and Nikora’s published coordinates. A nearby street is a navigation aid. Most door positions, widths and window displays are estimates, and the listings may include former tenants.

Search for **pharmacy** (აფთიაქი) to list 623 pharmacies, or for one chain: **Pharmadepot** (ფარმადეპო), **PSP** (პსპ), **Aversi** (ავერსი), **GPC** (ჯიპისი) or **Impex** (იმპექსი). Add a street or branch number, for example `aversi 27`.

The fronts in `site/pharmacies.js` follow street photographs and the interior pictures on Aversi’s branch pages. The branches of [Aversi](https://www.aversi.ge/ka/apothecas), [GPC](https://gpc.ge/ka/branches) and [Pharmadepot](https://pharmadepot.ge/ka/branches) follow their published lists from December 2026, with addresses and branch numbers. PSP and Impex come from OpenStreetMap (ODbL) alone, so a few may have moved or closed. Positions are in `site/data/pharmacies.js`; widths, doors and window displays are estimates.

Search for **Clean House** (სუფთა სახლი), **Gvirila** (გვირილა), **Magniti** (მაგნიტი), **Carrefour** (კარფური) or **Europroduct** (ევროპროდუქტი) to list 394 more storefronts. `carrefour city` and `carrefour market` narrow the Carrefour list by format; the plain name also lists five shopping centres with a Carrefour inside.

The fronts in `site/supermarkets.js` follow street photographs of each chain’s signs and window posters. Positions in `site/data/supermarkets.js` come from the December 2026 OpenStreetMap survey (ODbL), so some may have moved or closed. Europroduct is limited to branches on its [published list](https://europroduct.ge/branches); two of those five, at 63 Gorgasali Street and 15 Mirian Mepe Street, are missing because their exact positions could not be confirmed. Widths, doors and window displays are estimates.

In December 2026 the supermarkets, pharmacies and Clean House shops were compared with Google Maps, which added 284 branches; their IDs start with `g`. Listings marked closed, offices, warehouses and duplicate pins were left out, and Aversi, GPC and Pharmadepot branches also had to be on the chain’s own list. Another 29 older shops were removed because they appear on neither the chain’s own list nor Google Maps, are marked closed there, or have another shop in their place in a recent street photograph. The chains’ lists used were [2 Nabiji](https://2nabiji.ge/ge/stores), Nikora, Libre, Aversi, GPC and Pharmadepot. In seven places a shop from OpenStreetMap gave way to the one Google shows there. Each added front stands on the nearest free mapped wall, up to 29 metres from the listed point. Another 72 2 Nabiji branches, with IDs starting with `c`, come from the chain’s own list and stand within 25 metres of the point it gives. One of them, on Paata Datuashvili Street, is a shop from those seven that the chain still lists; it now stands beside the Gvirila.

Search for **Subway** (საბვეი), **Dunkin’** (დანკინი) or **Smart** (სმარტი) to list 78 street fronts. The first two also list the shopping centres with a branch inside, and `subway` shows metro stations after the restaurants. The drive-through **Wendy’s** on Balanchine Street, with Subway in its western end, is modelled from a street photograph and an aerial view.

The fronts in `site/fastfood.js` follow street photographs. Branches in `site/data/fastfood.js` were listed from Google Maps in December 2026, without those marked closed. Each front stands on the nearest mapped wall, up to 28 metres from the listed point. Three Dunkin’ branches are missing because no nearby wall could hold a front.

Search for **The Tiger and the Youth** (ვეფხი და მოყმე) to see Elguja Amashukeli’s sculpture of 1969 beside Marshal Gelovani Avenue. `site/monuments.js` shapes the figures after [a frontal photograph](https://www.atinati.com/news/690c58483da2a30038dd4583) and the sandstone block after [a street photograph](https://monumentalism.net/tbilisi-tiger-knight/); its position was compared on Google Maps and OpenStreetMap, and the plaza follows satellite pictures. Sizes are estimates, and the poem on the block is shown as raised marks, not readable text.

Search for **US Embassy** (აშშ-ის საელჩო) to see the embassy buildings in Dighomi. `site/embassy.js` uses mapped outlines. The walls, windows and entrance follow [a street photograph](https://commons.wikimedia.org/wiki/File:US_Embassy_Tbilisi.jpg) (CC BY-SA 2.0) and Google Street View; heights and smaller details are approximate.

Search for **m2** (m² მირცხულავაზე) to see the ten residential buildings of m² at Mirtskhulava in Didube. `site/mirtskhulava.js` stands them on their mapped outlines. The courtyards follow the site plan on the [developer’s page](https://m2.ge/en/projects/m2-mirtskhulavaze); fronts and roofs follow [the façade contractor’s aerial photographs](https://ips.ge/projects/m2-mirtskhulava) and street panoramas from 2024. Buildings 9 and 10 have the 24 and 25 storeys [their builder](https://www.ec.ge/projects/m2-mirtskhulava) gives and are shown finished; storeys of the others were counted on photographs, so they may be off by one or two. Old houses that the project replaced are hidden, and the height of Mega Didube next door is estimated from street photographs.

The same search lists 18 more places by the developer, or type one name: **m² at Chubinashvili**, **Chavchavadze**, **Hippodrome**, **Hippodrome 2**, **Kazbegi**, **Kazbegi 2**, **Chkondideli**, **Mtatsminda Park**, **Nutsubidze**, **Nutsubidze 2**, **Melikishvili**, **Tamarashvili**, **Gobronidze**, **m³ Saburtalo**, **m² Highlight**, **m² Outline**, **Optima Isani** or **Skyline Residence**. Georgian names work too. `site/m2.js` holds fronts and courtyards; outlines in `site/data/m2.js` are tidied from OpenStreetMap contributors (ODbL). Fronts, storeys and yards follow photographs, drawings and site plans on [m2.ge](https://m2.ge/en/projects) and satellite pictures; heights and small details are approximate. Highlight, Outline, the block beside the m³ park and part of Mtatsminda Park are under construction and shown finished. Gobronidze is planned for 2029 and is shown as designed in place of the small houses there today. Which blocks belong to Chubinashvili and Chkondideli is uncertain. Balconies, slats and yards are built around the camera.

Search for **Archi** (არქი), **Domus** (დომუსი), **Anagi** (ანაგი) or **Lisi Development** (ლისი დეველოპმენტი) to list the residential buildings of these four developers in Tbilisi: 72 places, among them **Archi Isani**, **Archi Tower**, **Domus Hippodrome**, **Park Home Vake** and **Lisi Green Town**. `site/residences.js` holds fronts and special shapes and shares its walls, windows and balconies with `site/m2.js`. Outlines in `site/data/residences.js` are tidied from OpenStreetMap contributors (ODbL) or measured on satellite pictures. Fronts and storeys follow photographs and drawings on [archi.ge](https://archi.ge/en/projects), [domusi.com](https://domusi.com), [anagi.ge](https://anagi.ge) and [lisi.ge](https://lisi.ge); heights, playgrounds and planting are approximate. Projects that are planned or still being built are shown as designed, and each card says so. The spots of Trump Tower Tbilisi, Grand Avenue, the long block of Archi Rivertown and the second tower of Domus Trees are approximate; which blocks belong to Archi Dighomi and Archi Dighomi 1 is uncertain.

Search for **petrol station** (ბენზინგასამართი) to list 242 stations, or for one chain: **Gulf** (გალფი), **Wissol** (ვისოლი), **Socar** (სოკარი), **Rompetrol** (რომპეტროლი), **Lukoil** (ლუკოილი), **Portal** (პორტალი), **Connect** (ქონექთი), **Neogas** (ნეოგაზი), **Frego** (ფრეგო), **Galoni** (გალონი), **Eco Energy** (ეკო ენერჯი), **Ekopetrol** (ეკოპეტროლი), **Wigo** (ვიგო) or **BP** (ბიპი).

The stations in `site/fuel.js` follow street photographs of the larger chains; signs of the smaller ones are simplified. Positions and brands in `site/data/fuel.js` were checked against Google Maps and the chains’ published lists in December 2026. Canopy outlines come from OpenStreetMap contributors (ODbL) and Overture, and some were estimated from aerial views. Heights, pumps, columns, forecourts and price signs are estimates, placed clear of mapped lanes and paths. Price boards are left blank. Some stations may have closed or changed brand, and most liquefied-gas filling points are not included.

Search for **Goodwill** (გუდვილი) or **Agrohub** (აგროჰაბი) to see the seven Tbilisi locations of each chain. Standalone stores have their own buildings. Stores in malls and residential or office blocks use the host building with a modelled street frontage. Labels and doors for indoor tenants indicate the store from outside. Heights, roof details and door positions are approximate.

The [Goodwill directory](https://www.goodwill.ge/en/about), [Agrohub branch photos](https://agrohub.com.ge/en/branches/) and [Studio 9 riverbank project](https://studio9.ge/projects/agrohub-tbilisi/) informed the models in `site/grocers.js`. Store locations, footprints and forecourts are in `site/data/grocers.js`.

Search for **Bank of Georgia** or **TBC** to list all of their branches and service centres in the city, or for **Solo** and **Valuto** for those brands. Georgian names work too. Offices inside metro stations, shopping centres, hotels and public buildings have a wall sign with a cash machine, or a terminal beside the entrance.

Bank models are in `site/banks.js`; positions, widths and paving are in `site/data/banks.js`. The branches come from the public lists of the two banks (December 2026) with positions from OpenStreetMap contributors (ODbL). Branches missing from those lists were added where street photos or current public map listings confirm them, among them the TBC head office on Ateni Street. Fronts were shaped from Google street panoramas and stand on the mapped walls; branches hidden from the street use the usual front of their bank. No imagery is included. Emblems are simplified drawings.

Search for **Tbilisi Reservoir Memorial** to visit the Chronicle of Georgia. Search for **Museum of Ethnography** or **Tropical Greenhouse** and select **Walk inside**. Press Escape to return to flight.

The ridge walk connects **Mother of Georgia** to **Narikala Cable Car Station**. Try the time slider after sunset. **Mtatsminda Park** includes five additional rides. **Lilo Mall** includes a new eastern terrain strip and market aisles.

## Folders
- `site` - the finished 3D city. `app.js` viewer, `geo.js` ground, buildings and roads, `landmarks.js` and `more.js` landmark models, `foot.js` and `foot2.js` landmark outlines, `lib` the three.js library, release 188 (MIT licence; `three.module.min.js` is its `build/three.module.js` bundled with `esbuild --bundle --format=esm --minify --legal-comments=inline`), `data` the packed city data.
- `source` - the scripts that made the data, for developers.
- `source/input` - the 2010 floor counts and the 2020-2026 completed buildings from ms.gov.ge.

To save memory, the viewer builds shop, bank and petrol station fronts, garden walls, footpaths and trees only around the camera and drops them again when it moves away (`stream` in `site/app.js`). Buildings, streets and the larger landmarks always stay. `site/pack.js` stores the shapes compactly, and the page keeps no second copy once the graphics card has them. A new builder with many small fronts can join the `streamed` list in `site/landmarks.js`.

The packed streets were once joined without looking at their direction, so some one-way roads ran backwards and some doubled back on themselves. `source/oneway.mjs` compares them with an OpenStreetMap extract and writes `site/data/oneways.js`: which roads to split, turn round, or mark as one-way or two-way. `source/ways-extract.py` (needs the `osmium` package) makes the `ways.json` it reads.

Heroes' Square and Varaziskhevi are rebuilt carriageway by carriageway. `source/heroes.mjs` takes their lines and directions from the same `ways.json`, with widths measured on satellite images, and writes `site/data/heroes.js`. `site/heroes.js` draws the highway cuttings, tunnel portals, islands, striped kerbs and footbridges. Deck and tunnel heights are set by eye from photographs so that traffic below has room; they are not surveyed.

After any change to the streets, run in this order: `oneway.mjs`, `heroes.mjs`, `passages.py`, `roads-tidy.py`, `corners.py`, `ground.py`, then the checks.

`source/ground.py` (NumPy, SciPy, Shapely 2, Pillow and contourpy; about two minutes) levels the ground under the streets and shapes the banks of the Mtkvari. The elevation data is a 30 m grid that smears cliffs and the river bed across the roads, so cells beside streets and the river are split into 7.5 m, streets lie level across their width with an even gradient, and the river is a surface of its own that only falls downstream. It writes `site/data/ground.txt` and `site/data/river.js`; `site/embankment.js` draws 25.8 km of embankment wall. Which banks have a wall, and what the parapet looks like, comes from street photographs listed in `research/road-surface`; wall heights and the road levels themselves are calculated, not surveyed.

Search for **university** (უნივერსიტეტი), **school** (სკოლა), **college** (კოლეჯი), a school number such as **school 51** or **№221**, or a name to find 431 sites of 363 schools, universities and colleges. 147 of the buildings are modelled from photographs and street views. The others show the ordinary city building.

The models in `site/education.js` stand on the mapped outlines (OpenStreetMap contributors, ODbL, and Overture). Wall colour, number of floors, window style, roof and entrance follow the pictures linked in `research/education/models.json`; heights, window counts, doors, canopies, steps and sign boards are approximate. Some flags are plain colours that stand in for the real ones, and murals are loose fields of colour, not copies. Where only part of a building could be seen, it has the usual entrance of its type. For the buildings marked `ASSUMED` in that file, the side with the entrance is a guess from the nearest street or the outline. In 13 buildings a street passes through, so they keep the city’s own walls and windows with a new colour, height and entrance. Ten more described buildings are not modelled again; `SKIP` in `source/education-features.py` gives the reason for each. Walls that touch a mapped street (22 buildings, `TIGHT` in the same file) stand 40 cm back, so that doors and sills stay off it. These buildings are not floodlit at night like the landmarks.

To change a model, edit its line in `source/education-features.py`, then run `node source/education-dump.mjs <folder>` and `python3 source/education.py <folder>` (Shapely 2) with any temporary folder. This writes `site/data/education.js` and the 13 entries in `site/data/mapped.js`. `research/education` holds the collected data, its sources and how certain each place is.

Streets that run through a building go through a real opening: 582 gateways and archways, plus 107 entrances where a tunnel road goes down under a building. `source/passages.py` (NumPy and Shapely 2) pairs the loose road ends, rejoins the streets, cuts the walls and writes `site/data/passages.js`; `passageWalls` in `site/geo.js` draws the sides, ceilings and arches. Openings measured from street photographs are listed in `SEEN` in the script. The others use a standard height for the kind of road, and shallow arches on low buildings in the old centre. Underpasses below other streets still end in a dark mouth.

`source/roads-tidy.py` (run it after `passages.py`) looks for drawing faults in the packed streets and writes `site/data/roadfixes.js`: bends drawn as one sharp corner are rounded where no building stands in the way, sudden width changes become gradual, and ends that stop just short of a street are joined to it. The road shader (`roadM` in `site/app.js`) draws every street in layers: kerb, painted edge, lane marks, asphalt. The asphalt of one street covers the kerbs and paint of another, so joined streets read as one surface with a kerb around the outside. For this to work, `follow` in `site/geo.js` cuts street surfaces along the folds of the terrain, so all of them keep exactly their own height. `roundCorners` curves the kerb from one street into the next (`source/corners.py` tightens the curve beside walls), and `kerbs` leaves out bridge parapets where another carriageway joins. The city has no traffic lights or road signs yet. `research/roads` holds the full street review.

The GLB model for Blender and other 3D programs is a separate download, `Tbilisi city model.zip`.

## Checking the packed city
Run `node source/verify-city.mjs` and `node source/verify-search.mjs` with Node 22 or later. It uses the bundled Three.js module. Run `python3 source/check-clearance.py` with NumPy and Shapely 2 to also check street, path and rail triangles against ordinary building footprints. It uses a temporary directory and needs about 200 MB of free disk space.

The clearance check reports ordinary footprint intersections above 0.001 m² per category and checks custom landmark faces within 4.5 m above car roads. It excludes intentional bridge geometry and allows raised passages. It does not measure street network connectivity.

## Rebuilding the data
The original build scripts below predate the packed corrections. Keep a copy of `site/data` before rebuilding. The styles in `site/data/mapped.js` use the chunk and building order of this release. Regenerate their associations if you change that order. The eastern terrain strip extends beyond the original 32,310 m land-cover raster. The viewer uses a dry ground material there.

You only need this to change the map data. Landmark models can be edited directly in `site/landmarks.js` and `site/more.js`. Park rides, rooms, terraces and market stalls are in `site/places.js`.
The scripts were written for one Linux workspace and are not a one-click build. Paths such as `/home/claude/work` must be changed, and the raw downloads are not included:
- Overture Maps release 2026-12-16.0: fetched by `ov.py` and `ov_lc.py`
- base building and terrain tiles from the GitHub repository klavacaplan/mze
- the OpenStreetMap extract from GvantsaMchedlidze/tbilisi-openstreetmap-data
Python packages: numpy, shapely, pyarrow, opencv-python, scipy, pillow, requests. Node package: three 0.188.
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
