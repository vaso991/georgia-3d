# River walls and uneven roads in the model · 27 December 2026

This is a check only. Nothing in `site` or `source` was changed. Measured on a copy taken at 21:24 (commit 5477c0a plus the edits open then). `embankments.json` holds the river stretches and `uneven.json` the road measurements.

## Main findings

1. **There is no river wall because the river is only paint.** The ground is one surface. `cover.webp` colours part of it as water in the ground shader (`groundM` in `site/app.js`). There is no separate water surface, and the bank is a grass or paving slope.
2. **Real walls stand on most of the central river.** Of 29 bank stretches, 22 need a wall, about 25.7 km in all: 16.4 km with high confidence, 6.5 km medium and 2.7 km low.
3. **Nearly half of the main roads are uneven.** 48% of class 0 and 47% of class 1 road length is over the limits below. On the river roads through the city it is 87%.
4. **Sideways tilt is the main fault, more than bumps.** River roads lean towards the water at 99-100% of the cross-sections measured. The typical lean is 15-22%; a real road has about 2%, and 6% at most on a bend.
5. **Smoothing the present 30 m grid will not fix it.** On river roads that only moved 87% to 86%. Grading the roads into a finer height field near streets gave 17%.

## 1. Mtkvari embankments

**How the model draws water.** The edge is where the red channel of `cover.webp` crosses 0.502. One pixel is 5.7 m. The height is simply the ground height. When the terrain was built, `source/build.py` pushed river grid points down to a local low level. As the grid is 30 m, the slope from bank to river runs under the road.

* Beside main roads the ground at the river side of the carriageway is typically only 3-6 m above the drawn water, and it slopes all the way down.
* The drawn river runs uphill in 31% of 50 m steps (up to 2.6 m), and its two sides often differ by 0.5 m, or 2.2 m in the worst tenth.
* About 1.3 km of riverside footpath is painted over water, most of it on the right bank near x 1997, z 6511 and x -592, z 4502.

**What is really there**

| Bank | Stretch | Reality |
|---|---|---|
| Left | Didube to Vakhushti Bridge | Tall vertical wall, baluster parapet, pavement and plane trees |
| Left | Vakhushti to Queen Tamar bridge | The same, with a vegetated slope at the foot |
| Left | Queen Tamar to the Dry Bridge | Stone or concrete wall behind a tree strip; parapet not seen close up |
| Left | Dry Bridge to Metekhi | Lower wall, about 3-4 m; boat quay and stairs at Rike |
| Left | Metekhi to Avlabari | **Rock cliff with houses. No wall** |
| Left | Below the cliff to 300 Aragveli | Low wall, about 2 m |
| Right | Dighomi, north of Shalikashvili Bridge | Natural bank, no wall seen |
| Right | Shalikashvili Bridge to Metekhi | Continuous wall. Balusters or solid panels, lamp posts on the parapet |
| Right | Metekhi to Ortachala | Tall wall, low solid parapet, plane trees |
| Both | Below the dam | Wall on the Right Embankment; Leuville Embankment has a tree-covered bank; natural further down |

The parapet is about 1 m high, weathered grey to buff. It alternates open balusters with solid concrete panels. The wall is vertical, roughly 5-9 m above the water in the north and 3-6 m in the centre, where the dam holds the river up.

**Using the lines.** Each `wall_top_edge` is a list of polylines. They cross no ground-level carriageway, path or building in the copy (0 hits). `gaps` lists breaks for paths and stairs. `bridges` gives each crossing: carry the wall under a high deck, but stop the parapet at the bridge's own end. Where a stretch says the distance to the drawn water is negative, the wall stands over painted water, so the water edge must move to the wall.

**How to build it.** Bring the ground up to pavement level at the wall line. Draw water as its own surface, ending at the wall, at one height across the river that only falls downstream. Do not draw ground on the river side of the wall; the tunnel cuttings already use this kind of shader test (`CUTTING_TEST`). Bridge piers take their foot from `T.at`, so they will need a separate river-bed height.

## 2. Uneven roads

**What counts as uneven.** Steady hills are not counted.

| Road class | Change of slope within 20 m | Sideways tilt |
|---|---|---|
| 0 major | over 4% | over 6% |
| 1 secondary | over 5% | over 6% |
| 2 street | over 6% | over 8% |
| 3 lane | over 8% | over 10% |

A 4% change in 20 m is a curve of 500 m radius, too sharp for a city main road. Tilt above 6% is more than streets are built with, even on hillsides, where a real road is cut level.

**Share of road length over the limits, now and in the trial**

| Class | Length | Slope kinks | Tilt | Either | After trial |
|---|---|---|---|---|---|
| 0 | 282 km | 10.1% | 45.1% | 47.8% | 15.2% |
| 1 | 642 km | 5.0% | 45.8% | 47.1% | 3.7% |
| 2 | 1,687 km | 3.5% | 33.0% | 34.0% | 2.4% |
| 3 | 2,152 km | 2.5% | 16.3% | 17.3% | 2.6% |

**Causes**

* **Roads are laid on raw ground.** Each edge takes the height below it, so a road along a slope leans with the slope. This is the largest cause.
* **River points pull roads down.** Worst on the embankments: kinks are 24% there, against 6-16% for main roads across the same area.
* **Flat triangles of the 30 m grid.** Roads fold where triangles meet. The same points joined by a smooth curve cut kinks over 4% on class 0-1 ground roads from 8.2% to 3.3%.
* **Noise in the elevation model.** Light smoothing as well cuts it to 1.4%. The source probably includes roofs and trees: heavily built grid points sit 0.29 m higher on average.
* **10 cm height steps do not matter.** Adding the same rounding error again changed 8.23% to 8.27%.
* **Steps where pieces join are rare.** There are 28 over 8 cm. One is serious: 3.0 m at the south-west end of Galaktion Tabidze Bridge (x -2324, z 2498). One is 0.4 m and the rest are under 0.3 m.

**Worst places** (full ranked lists in `uneven.json`)

1. Heydar Aliyev Embankment, x -2974, z 1083: 6.2 m sag, 76% tilt
2. Zviad Gamsakhurdia Embankment, x -1862, z 2974: 5.2 m sag, 72% tilt
3. Noe Zhordania Embankment, x 53, z 4628: 4.4 m sag, 57% tilt
4. Heydar Aliyev Embankment at Queen Tamar bridge, x -2766, z 1475
5. Heydar Aliyev Embankment, x -2869, z 1278
6. Right Embankment, x 2092, z 6548
7. Zviad Gamsakhurdia Embankment at Metekhi, x -932, z 4322

Away from the river: Tbilisi Bypass Road (x -7123, z -10756), Nugzar Shanava Street (x 3350, z -1999), Marneuli Highway (x 5992, z 8017).

## Recommended repair

Do this once in the ground, not in the road drawing, so everything that asks `T.at` agrees.

1. Put a point about every 8 m along ground-level roads. Shared junction points stay shared. Deck ends keep their height.
2. Solve for heights that stay near the ground but bend little.
3. **Tie carriageways that run side by side to the same height.** On river roads this took the result from 44% to 17%.
4. Make a 7.5 m height field near roads. Lay each road level across its width plus about 8 m, then blend back over 12 m.
5. Use it in `T.at` and in the ground mesh cells it touches, as the Rustaveli strip already does. `follow` must cut on the finer folds as well, because it now assumes 30 m ones.
6. Build the river wall in the same step, so that the blend stops at the wall.
7. Refresh stored heights: buildings keep `lo` and `gd` from the old ground. Then rerun the crossing, car and clearance checks.

Typical height change on a road was 5 cm; 27 cm at the 90th percentile and 94 cm at the 99th. A few points moved up to 8.5 m, so check moves over 1 m by eye.

**Cost.** Class 0-1 needs about 86,000 of the 30 m cells including neighbours (1.4 million fine points). Adding class 2 makes it 215,000 cells (3.4 million). Start with class 0-1, or refine only near the camera.

**What the repair does not solve.** Of the 105 worst main-road places, 31 came fully within the limits. Their middle tilt fell from 41% to 9%. The rest need hand work, mostly roads at different levels side by side that need a retaining wall between them. The worst place, on Heydar Aliyev Embankment, did not improve. Marneuli Highway keeps tilts of 34-53%.

## Other faults seen

* Lanes are drawn 17 cm lower than streets (0.27 m against 0.44 m above the ground), so there is a small lip at about 6,800 lane and street joints.
* At Ortachala dam the drawn water changes by about 10 m with no dam face or spillway.

## Sources and limits

* **Google Maps:** street panoramas from 2019-2026 and satellite views. Links are in `embankments.json`. A link may open a different date later. Several places had no picture, chiefly the left bank between Queen Tamar bridge and the Dry Bridge.
* **Yandex Maps: not checked.** It answered with a rate limit, and I did not try to get round it.
* **Wikimedia Commons: mostly not checked,** also because of a rate limit.
* **OpenStreetMap** contributors (ODbL): retaining walls and steps. It lacks many of the walls seen in photographs.
* **News:** [City Hall on the damaged left-bank wall, April 2025](https://1tv.ge/lang/en/news/tbilisi-city-hall-embankment-restoration-starts-traffic-movement-safe/), [repairs on the Rustavi-Ortachala highway wall](https://bm.ge/en/news/tbilisi-allocates-gel-34-mln-for-emergency-repairs-on-rustavi-ortachala-highway-after-structural-damage), [works near 13a Kosmonavtebi Embankment](https://georgiatoday.ge/traffic-restricted-on-tbilisis-left-bank-of-mtkvari-river-for-three-months/), [new embankment lamps, February 2026](https://georgiatoday.ge/new-decorative-lighting-installed-along-mtkvari-river-embankments/). Walls at these places may look different now.
* **No published wall heights were found.** Heights are estimated from picture angles and may be 30-40% out. Wall positions are good to about 3 m. No site survey was used.
* Road heights were recalculated from the drawing rules in `site/geo.js`, not read from the screen. The Rustaveli strip by Parliament is already regraded in the viewer, but was measured on the raw ground here, so ignore results there. The trial has not been seen in the viewer.
* Trial figures by class are for the whole city without the side ties. The 17% figure is for 40 km of river carriageway in the central area, with ties.
