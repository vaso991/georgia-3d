# Bus stops and bus lanes of Tbilisi: collected data

Collected 27 December 2026. Research only: nothing here is used by the site yet, and nothing was measured on the street.

- `stops.json`: every numbered stop, its position, direction, kerb, equipment and routes; also terminals and stops that are mapped but not in the timetable
- `buslanes.json`: every bus lane found, as a path in our coordinates, plus announced lanes and bus-only roads
- `shelters.json`: what the shelters, poles, boards and road markings look like, with links to photos

## Main findings

| Stops | |
|---|---|
| Numbered stops in the timetable of 23 December 2026 | 2,360 |
| Inside our model | 2,344 |
| Matched to a kerb of our roads | 2,333 (11 have no road within 30 m) |
| Confidence high / medium / low / not rated | 1,985 / 264 / 95 / 16 |
| On a bus lane | 234 |
| In OpenStreetMap with a number, but not in the timetable | 358 |
| In OpenStreetMap without a number | 109 |
| Bus terminals | 14 (2 without a known position, 1 outside the model) |

| Bus lanes | |
|---|---|
| In use | 75.0 km, 191 pieces, 57 streets |
| of these, against the car traffic | 18.0 km |
| Confidence of the lanes in use | high 47.5 km, medium 27.5 km |
| Rustaveli Avenue, markings still to be painted | 2.5 km |
| Buses may drive against the traffic, no marked lane confirmed | 0.8 km |
| Announced, studied or reported, but not confirmed | 13 streets |
| Bus-only roads (terminal drives, service roads) | 81 pieces, 8.3 km |

A city official quoted 88 km of bus lanes to commersant.ge. Our total is lower, so some lanes may be missing or the city may count differently.

## What matters for modelling

- **Do not place a stop at its raw point.** 982 timetable points fall on our carriageway. Use `match.kerb` and `match.heading_deg`.
- **Two stop codes can share almost one place.** On the median platforms of Chavchavadze Avenue each side has its own code. They are not duplicates.
- **Some buses run against one-way traffic** (`match.against_one_way`, 70 stops). Their kerb is on the other side from the cars' right-hand kerb.
- **Most shelters are not known.** OpenStreetMap says yes for 562 stops, no for 354, and nothing for the rest. `equipment.type_basis` says whether the type was seen or assumed. Do not draw a shelter where `shelter` is `null` without marking it as a guess.
- **Our roads are often too narrow.** On about 50 km of bus lane, our road shows fewer lanes than the real street. The table below gives the width needed.
- **Lay-bys and raised platforms are unknown**, apart from the Chavchavadze platforms.

### Longest bus lanes

Length adds both directions. "Too few lanes" is the length where our road shows fewer lanes than are mapped; the last column is the largest width one carriageway needs with the app's own lane rule.

| Street | Bus lane, km | Too few lanes, km | Width needed, m |
|---|---|---|---|
| Tsminda Ketevan Dedoflis Avenue | 6.8 | 6.2 | 19.5 |
| Moscow Avenue | 6.6 | 5.3 | 19.5 |
| Akaki Tsereteli Avenue | 6.0 | 3.5 | 13.1 |
| Ilia Chavchavadze Avenue | 5.0 | 0.9 | 19.5 |
| Mikheil Tamarashvili Avenue | 3.3 | 2.8 | 13.1 |
| Emir Burjanadze Street | 3.0 | 3.0 | 13.1 |
| Beri Gabriel Salosi Avenue | 2.8 | 2.8 | 13.1 |
| Omar Khizanishvili Street | 2.7 | 0.2 | 9.9 |
| Ilia Vekua Street | 2.6 | 0.2 | 9.9 |
| Mirian Mepe Street | 2.5 | 1.3 | 16.3 |
| Alexander Kazbegi Avenue | 2.5 | 0.5 | 19.5 |
| Vakhtang Gorgasali Street | 2.4 | 1.9 | 13.1 |
| Grigol Robakidze Avenue | 2.3 | 0.7 | 13.1 |
| Tamar Mepe Avenue | 2.1 | 2.1 | 19.5 |
| David Aghmashenebeli Avenue | 1.9 | 1.9 | 9.9 |
| Pekini Avenue | 1.8 | 1.1 | 22.7 |
| Zhiuli Shartava Street | 1.6 | 1.4 | 16.3 |
| George Balanchine Street | 1.5 | 1.5 | 16.3 |
| Konstantine Gamsakhurdia Avenue | 1.2 | 1.2 | 19.5 |
| Sandro Akhmeteli Street | 1.2 | 1.2 | 6.7 |
| Kakheti Highway | 1.2 | 0.0 | 3.5 |
| Giorgi Mindeli Bridge | 1.1 | 1.1 | 16.3 |
| Viktor Kupradze Street | 0.9 | 0.0 | 9.9 |
| Kartul-Amerikuli Megobroba Avenue | 0.9 | 0.8 | 16.3 |
| Simon Kandelaki Street | 0.8 | 0.1 | 13.1 |
| Nikoloz Baratashvili Ascent | 0.8 | 0.8 | 16.3 |
| Petre Melikishvili Avenue | 0.7 | 0.5 | 16.3 |
| Vazha-Pshavela Avenue | 0.6 | 0.6 | 16.3 |
| Kosta Khetagurov Street | 0.6 | 0.3 | 16.3 |
| Heroes' Square | 0.6 | 0.2 | 13.1 |
| Petre Iberi Street | 0.6 | 0.3 | 6.7 |
| Petre Kavtaradze Street | 0.6 | 0.6 | 16.3 |
| Nikoloz Baratashvili Avenue | 0.6 | 0.5 | 16.3 |
| Zurab Anjaparidze Street | 0.5 | 0.5 | 13.1 |

Shorter ones are only in `buslanes.json`.

### Rustaveli Avenue

It reopened on 1 December 2026 after rebuilding. The bus lanes are planned but the paint was reported for after New Year, so they have the status `markings_pending`. Check again before modelling them as finished.

### Lanes that are not confirmed

- Reported in use, not confirmed: Takaishvili Street (Varketili, 2022 report), Aleksidze Street (2021 list)
- Under study, November 2025: Aghmashenebeli Alley, Gelovani Avenue
- Announced in 2021, no lane found: Politkovskaya, Dadiani, Gagarin, Petritsi, Parnavaz Mepe, Guramishvili, Archil Mepe, Abkhazi, Khmelnitsky. The last three were not viewed from above.

### How they look

- With the traffic: one solid yellow line. Against it: a double yellow line. The asphalt is plain, not coloured.
- Yellow BUS and BUS STOP lettering, zigzag lines at stops, blue sign with an arrow over a bus.
- Six types of stop furniture are described: the common curved-roof shelter, the long median canopy, the slim glass shelter of 2026, terminal canopies, a pole alone, and the LED board. Lengths come partly from City Hall reports and satellite images; most heights and panel sizes are estimated from photos.

## How to read the files

- `x` = metres east, `z` = metres south, by the project's formula. Headings are degrees clockwise from north.
- `null` means unknown.
- `match.kerb`: nearest point on the right-hand edge of our road for the bus. `free_depth_behind_kerb_m`: free space there before a building.
- `heading_source`: whether the direction comes from route lines or from the neighbouring stops.
- Lane `path` runs in the direction of bus travel along the middle of the bus lane. If our roads are rebuilt, fit stops and lanes again.
- `flags` name each known problem of a stop: point across the centre line (159, of which OpenStreetMap supports the side for 114), OpenStreetMap point more than 30 m away (104), direction uncertain (33), building within 1.5 m of the kerb (33), point inside a building (18), far from the road (11).

## Method

1. Stops, names, routes and order came from the timetable feed. 29 metro and cable-car stops were left out.
2. They were joined by stop number to OpenStreetMap, which gave equipment and route lines.
3. Each stop was matched to our road by distance, side, direction, road class and street name.
4. Bus lanes came from the bus-lane tags of OpenStreetMap, joined into runs per street and fitted to our roads, then viewed on Google satellite: of the lanes in use, the line is visible on about 35 km, hidden by trees, shade or image quality on about 29 km, and about 11 km was not viewed.
5. News and City Hall pages were read for recent changes, looks and dimensions.

## Sample check

48 random stops were compared by eye with the stop markers on Google's satellite map.

| Result | Stops |
|---|---|
| Within about 5 m | 38 |
| About 8 to 13 m apart (1824, 1913, 2597, 2744) | 4 |
| No Google marker there, so not confirmed (1202, 1437, 2503, 2772, 2930, 3143) | 6 |

So no stop was found more than about 13 m wrong, 4 of the 42 comparable ones (10%) differ by 8 to 13 m, and 6 of 48 (13%) could not be compared. The matched kerb looked doubtful for 2 of 48 (4%): 2930 and 3943. Trees hide many kerbs. Google may use the same data from the transport company, so this is not a fully independent check.

The files were also checked by script: valid JSON, unique stop codes and ids, consistent coordinates, no duplicate lanes, all references exist, all 14 photo pages open.

## Sources (read 27 December 2026)

| Source | Used for | Licence |
|---|---|---|
| [Tbilisi timetable feed](https://jbb.ghsq.de/gtfs/ge-tbilisi.gtfs.zip), a community conversion of Tbilisi Transport Company data | stops, routes | none stated in the feed; clear this before publishing |
| [OpenStreetMap](https://www.openstreetmap.org/copyright), Georgia extract by Geofabrik, data of 26 December 2026 | equipment, bus lanes, route lines, terminals | ODbL, credit required |
| Google Maps satellite view | checking by eye only | copyright; no image kept |
| Wikimedia Commons | looks | per photo in `shelters.json` |
| News and City Hall pages below | changes, looks, dimensions | copyright; facts and links only |

- <http://ghn.ge/com/news/view/152330>
- <https://1tv.ge/lang/en/news/tbilisi-city-hall-constructs-transport-hub-at-avto-varazi-and-agaraki-streets-intersection>
- <https://advokato.ge/ka/news/khizanishvilis-gachereba-misatsvdomi-transporti>
- <https://agenda.ge/en/news/2016/984>
- <https://agenda.ge/en/news/2020/2394>
- <https://civil.ge/archives/364069>
- <https://commersant.ge/news/infrastructure/tbilisshi-mgzavrta-60-akhali-mosatsdeli-damontazhdeba>
- <https://formulanews.ge/News/130334>
- <https://formulanews.ge/News/50477>
- <https://georgiatoday.ge/kaladze-and-kobakhidze-open-renovated-rustaveli-avenue-in-tbilisi>
- <https://gtradio.ge/tseretlis-gamzirze-gzis-reabilitacia-dasrulda-da-saavtomobilo-modzraoba-ormkhrivad-gaikhsna-kakha-kaladze>
- <https://jam-news.net/app/uploads/2026/12/Tbilisi_remont_12.jpg>
- <https://jam-news.net/rehabilitation-after-restoration-how-tbilisis-rustaveli-avenue-became-headache-for-citys-mayor>
- <https://netgazeti.ge/news/611360>
- <https://netgazeti.ge/news/613245>
- <https://netgazeti.ge/news/621044>
- <https://netgazeti.ge/news/623637>
- <https://netgazeti.ge/news/812975>
- <https://newsreport.ge/177693>
- <https://rustavi2.ge/en/news/373161>
- <https://tbilisi.gov.ge/news/8705>
- <https://www.bpn.ge/article/137737-tbilisshi-mgzavrta-60-axali-mosacdeli-damontazhdeba-rogori-ikneba-poto>

## Refused or unchecked

- **Yandex Maps** limited the scripted visit, so it was not used. No stop or lane was checked there.
- **The transport company's live service** was not used, as it is believed to need a key. The timetable was not compared with the official live list.
- `ttc.com.ge` and `transit.ttc.com.ge` tell named AI crawlers to keep out; only the home page and the rules file were read.
- Google search and place pages were left alone, following Google's rules for robots.
- `sivrce.ge` refused; `cdia.asia`, `greenalt.org`, `mepa.gov.ge` and KartaView did not answer.
- The shelter size in the 2016 agenda.ge report is known only from a search extract; the page itself showed no readable text.

## Limits

- **Why a stop is mapped but not in the timetable is unknown**: closed, moved, paused or renumbered. 219 of the 358 lie within 30 m of a stop in use, so they are probably old numbers.
- Minibus or bus (`vehicle`) is inferred from the route number.
- Lane width of 3.25 m is assumed. Hours and camera positions per lane are unknown; reports on fines disagree.
- Shelter types marked as assumed follow the street and the tags, not a photo of that stop.
- Lines and lettering were seen in photos of a few streets and assumed elsewhere.
- Two lane paths are longer than the mapped lane because our road runs differently: `alexander-kazbegi-avenue-3` (293 against 246 m) and `akaki-tsereteli-avenue-15` (279 against 203 m). `george-balanchine-street-3` and `shota-rustaveli-avenue-3` have a sharp bend. Look at these four before use.
- The two new hubs, Khizanishvili Street and Avto Varazi/Agaraki, have no confirmed position.
