# Tbilisi street review · 27 December 2026

Snapshot taken at 18:42 Tbilisi time before testing. Only apply the traffic patch after checking for concurrent edits. The snapshot has 56,232 packed records, 57,003 with metro and passage additions, 1,067,201 segments and 3,983 crossings. There are 37,675 flags, often several on the same road. They are screening results, not a count of incorrect streets.

## Apply first

In site/app.js lines 429–455 the car heading blends neighbouring segments, but its lateral position uses the raw segment normal. The patch uses the blended unit normal for both. At 82,128 reachable internal vertices on 1,692 eligible routes, calculating the viewer's position immediately on either side of each vertex gave **3,594 → 0 discontinuities over 0.25 m**. This tests the nominal position before wheel fitting, along increasing distance, positive lane. Reversing the offset preserves the magnitude. It does not test animation frames or prevent fallback to the centre, hiding a car when wheel fitting fails, or wrapping. No geometry changes. All geometric flags remain.

In an isolated copy with site and source, put audit.mjs in source. Run from its root with Node 22 and Python 3. Substitute the path to this fixes folder for FIX below.

```sh
node source/audit.mjs
python3 FIX/generate.py > candidate.patch
diff -u FIX/traffic.patch candidate.patch
patch -p1 < candidate.patch
node --check site/app.js
node source/audit.mjs
python3 source/check-clearance.py
```

The audit writes issues.json in the working directory. The shift screen intentionally models the original offset even after patching. The separate checked/jumps output evaluates the loaded app code. Clearance invokes verify-city.mjs itself and requires NumPy and Shapely 2.

## Reading issues.json

Zero-based road and point, other pair where relevant. Appended indices start at 56232 and depend on snapshot order. x,z are local metres at the indexed vertex or segment start. cross indexes extras.cross. Values are metres except angles in degrees, grades as rise/run magnitudes, class as the other k, flow as 0 for two starts or 1 for two ends. High means prioritize investigation. Medium indicates a renderer limitation. Review requires local evidence. Do not bulk snap, smooth, delete or reverse these records.

* **Connections** — site/geo.js 363–403, 469–500. Shared x,z vertices within motor, foot or rail groups. For motor ends without a shared vertex or tunnel flag, project onto another motor segment within 5 m and under 0.6 m vertical difference. 246 gap candidates exceed combined half widths, 7,930 misses are within them and over 5 cm. Round caps can hide misses. 960 motor records lack either kind of contact and tunnel flags. Interior intersections without common vertices can evade this test. Six shared pairs differ by 0.5–3 m in estimated elevation, including 21224/21592 at 1.1 m. Verify decks before merging. Heights use terrain at centre or higher bridge height, excluding class lift, edge draping and cap offsets.
* **Widths and overlaps** — 21 motor segment pairs within 5° of parallel, over 4 m projected overlap, under 35% of narrower width lateral separation and under 1 m start-height difference. Merges can qualify. One width step ≥2 m in under 6 m. For two named end pieces with only one peer, 92 width steps ≥3 m, 53 class transitions and nine sharp joins over 45° for k0–1 or 85° otherwise. Check taper space against buildings. No lane count field exists in readRoads. site/app.js 159–168 estimates lanes from width and kerb allowance. This cannot verify bus lanes, turn pockets or dual carriageway restrictions.
* **Shape** — 69 zero horizontal segments, 390 reversals over 145°, 3,429 other tight bends. In class order 0–5, deflection above 30/40/65/80/105/25° and effective radius below 25/18/9/6/3/50 m, using sum of adjacent lengths divided by four times sine of half deflection. 1,341 alternating turns over 22° less than 4 m apart. No extra coarse flags beyond the recorded results for major bends over 18° with both legs over 12 m. Check repeated coordinates and short reversals first. Ordinary grid corners, mountain switchbacks and path stairs can be intentional. No roundabout tag survives decoding. 3,086 grade and 84 bridge/ramp flags on runs ≥2 m above 15/18/25/30/55/8% respectively. These include terrain artefacts. Check the deck and terrain profile before editing source heights.
* **Direction and traffic** — nine named one-way endpoint pairs both entering or both leaving, including roads 5 and 15 at their respective joins. Verify against current restrictions. site/app.js 406–455 follows increasing point order for one-way roads and uses the right normal (-dz,dx) for two-way traffic in south-positive coordinates. Parking follows the direction flag at 650–665. The offset model flags 3,604 shifts including vertices outside the actual travel interval. 1,651 eligible routes have endpoints over 12 m apart and wrap by modulo. Connect legal successors and respawn out of view at dead ends. Individual real-world directions, lane access and parked-car clearance remain unverified.
* **Paint and crossings** — 14,602 interior k0–2 shared motor vertices beyond the shader fade distance of 0.55 widths plus 2.5 m. geo.js 474 and app.js 159–168 use distance to endpoints only. Filter for same-level branching approaches and fade paint there. This count includes continuations and roads without stripes. geo.js 545–555 draws crossings across the stored heading. Nearest motor segment screening found 88 offsets over 30° and two additional span differences over 4 m, no centre beyond estimated half width. Check divided roads and skewed crosswalks manually. Nearest segment may be the wrong deck.
* **Controls** — no network traffic light, regulatory sign or stop-line inventory or placement pass found in site scripts or extras. Facing, setbacks, completeness and path obstruction cannot be certified. app.js 169 adds periodic night glow. areas.js 67,160,172,195,232,378,399 places actual lamps. Of 66 candidate positions before doorway filtering, two fall inside estimated motor widths near 8447 and 8840 by 0.81 and 0.48 m. Check kerbs and suppression before relocating. This does not test every footway or model prop.

## Independent checks and limits

Checked 27 December 2026. Counts below are name matches for k0–2, not unique carriageways. No outside images stored.

* [Chavchavadze design](https://sts.com.ge/ilia-chavchavadze-avenue-complete-street-design/) documents contraflow bus lanes. 27 of 31 pieces are one-way. The viewer lacks corresponding bus access metadata.
* [Caucasus Road Project](https://crp.ge/index.php?full=project&lang=eng&page=full&project=38) describes overpasses serving Heroes Square and the right bank. All 25 Heroes pieces are one-way, four have bridge bits. Of 96 Embankment matches, 70 are one-way and two have bridge bits. These counts cannot establish individual ramp destinations.
* [Freedom Square aerial photo description](https://www.pexels.com/photo/aerial-view-of-freedom-square-in-tbilisi-georgia-35292221/) identifies a roundabout. All 11 square pieces are one-way. Rustaveli has 17 of 18 one-way. [2010 approach photograph](https://commons.wikimedia.org/wiki/File:View_of_Freedom_Square_through_Rustaveli_Ave.jpg) and [2022 embankment photograph](https://commons.wikimedia.org/wiki/File:Right_Embankment,_Tbilisi,_Georgia._November_2022.jpg) were located only as references. Direct preview unavailable, image search returned HTTP 429 and was stopped. Yandex Maps returned no usable map evidence. No direct Google, satellite or street-image validation completed. The project OSM/Overture-derived geometry alone cannot establish current signs, lane counts or legal movements.

## Regression results

Both copies passed verify-city.mjs with 198,239 buildings, 53,019 steep samples, 1,405 bridge samples and maximum tyre gap 0.128324 m. Both check-clearance.py runs exited 1 with byte-identical output in fixes/baseline.txt and fixes/patched.txt. Building overlaps over 0.001 m² were 6 → 6 motor, 2 → 2 path, 0 → 0 rail. Landmark obstructions were 23 → 23. These existing failures need separate work. The checker reports building centroids and sample obstruction positions without road IDs, so these are in the logs separately from the indexed screening flags. Only site/app.js differed between site copies.
