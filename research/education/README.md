# Schools and universities of Tbilisi: collected data

Collected 27 December 2026. The city’s models are made from this data by `source/education.py`; see the main README.

- `institutions.json`: one record per institution, with its sites (`campuses`) and the matching buildings of our data
- `models.json`: how the buildings look, linked by the campus `id`

## Counts

| Category | Institutions | Sites | Matched buildings | High confidence | Medium | Low | Described for modelling |
|---|---|---|---|---|---|---|---|
| Universities and other higher education | 46 | 100 | 100 | 72 | 22 | 6 | 78 |
| Public schools | 183 | 188 | 269 | 158 | 24 | 6 | 42 |
| Private and international schools | 104 | 109 | 151 | 47 | 59 | 3 | 29 |
| Vocational colleges | 30 | 34 | 34 | 0 | 28 | 6 | 8 |

363 institutions, 431 sites, 534 different buildings. Kindergartens, language courses and tutoring centres are left out.

## How to read the files

- `x`, `z` use the project's formula; `lat`, `lon` are the point the sources give. When that pin lay more than 40 m from the building, the point was moved onto the building and the original kept in `source_point`.
- `buildings[].chunk` and `index` point into `site/data/b*.txt` as read by `readChunks` in `site/geo.js`. The first building is the main one. Indexes change if the building data is rebuilt: match again by `x`, `z` then.
- `height_m` is the height in our data today, `height_source` says where that came from.
- `confidence` of a site: **high** = Google Maps agrees with OpenStreetMap or the register; **medium** = one map source, or two that differ a little; **low** = address only, or the building could not be told apart.
- `address_en_derived: true` means the English address was transliterated here from the Georgian one and can contain small mistakes. `name_en_source` says the same for names.
- `satellite_check`: whether a building still stands on the matched footprint in Google's satellite imagery (undated there). `null` means no separate note was kept for that site.
- `building_type` (schools and colleges): from pictures, or only from the roof outline; `building_type_source` says which.
- `null` means unknown. Nothing was filled in by guessing.

## Sources (all read 27 December 2026)

| Source | Used for |
|---|---|
| https://reestri.eqe.ge/ka/search (National Center for Educational Quality Enhancement) | the full list of authorised universities, addresses, websites |
| https://aimshobeli.ge/ka/education (copy of the state school register EMIS, data of 11 December 2026) | the full list of public and authorised private schools, addresses, pupils, authorisation dates |
| https://vet.ge/pages/datsesebulebebi | authorised vocational colleges |
| https://edu.aris.ge/schools/search/tbilisi | list of 292 schools, opened as an extra list but not compared name by name |
| Google Maps listings, photos, street views, satellite view | position, open or closed, appearance |
| https://download.geofabrik.de/europe/georgia-latest.osm.pbf (OpenStreetMap) | outlines of school grounds and buildings |
| University websites (tsu.ge, gtu.ge, iliauni.edu.ge, tsmu.edu, eu.edu.ge, tafu.edu.ge, alte.edu.ge, sportuni.ge, ssgacademy.ge and others) | lists of campus buildings |
| georgiatoday.ge, oc-media.org | the TSU and GTU merger, announced 29 January 2026 and cancelled 9 February 2026 |

Refused or unavailable, and not worked around:

- mes.gov.ge and mesy.gov.ge answer 403
- skolebi.emis.ge forbids automated reading in its robots.txt (one page had been fetched before that was read); the copy at aimshobeli.ge was used instead, so **the state register itself was not read directly**
- ug.edu.ge and giu.edu.ge answer 403; tma.edu.ge, policeacademy.gov.ge and catalog.edu.ge did not answer
- Overpass answered 406, so the Geofabrik file was used
- Wikimedia Commons answered 429 after a few searches
- Yandex Maps answered "limited" to the single search tried, so **no place was checked on Yandex**

## Method

1. The three registers gave the list of institutions.
2. Every one was searched on Google Maps, and compared with the OpenStreetMap outline and the register's own coordinate. A grid of 180 Google searches over the city looked for schools missing from the registers.
3. The point or outline was matched with our building footprints.
4. Pictures (Google Maps photos, street views, satellite) were looked at for the model data. No photo is stored in the project, only links and descriptions.

Agreement for public schools: 175 of 183 have a Google Maps position, 173 an OpenStreetMap outline, 168 both. Private schools: 103 of 104 on Google Maps, 48 with an outline, 48 both.

## Model data

157 sites are described: 153 with the number of floors, 147 with the direction of the front. Confidence: 83 high, 50 medium, 24 low. Heights are estimates from the number of floors, colours are read by eye from daylight photos.

Schools: 297 sites, 71 described from pictures. The type of building is recorded in `institutions.json` for 65 from pictures and for 107 from the roof outline only, where the number of floors stays unknown; for 125 it is not known. The usual public school is a Soviet block of three or four storeys, cream, white or yellow plaster, often two parallel wings joined by a passage, with a fence and a sports pitch.

Known gaps:

- 22 university sites have no usable picture and are not in `models.json`: `uni-tsu-6`, `uni-gtu-8`, `uni-gtu-10`, `uni-sport-2`, `uni-security-academy-1`, `uni-agruni-north`, `uni-webster-1`, `uni-gipa-brosse`, `uni-gipa-government`, `uni-ibsu-b`, `uni-seu-old`, `uni-sangu-2`, `uni-nvu-2`, `uni-eu-c`, `uni-eu-d`, `uni-eu-e`, `uni-eeu-2`, `uni-thu-1`, `uni-kwiu-2`, `uni-eastwest-1`, `uni-giu-1`, `uni-neu-1`
- In `main_front`, a method that starts with ASSUMED is only the side towards the nearest street
- Street views are user-made and often old or blocked by trees; about two thirds of the ordinary schools have none within reach

### Heights that differ by 6 m or more from our data

| Site | Building | Ours, m | From pictures, m |
|---|---|---|---|
| `uni-tsmu-admin` | 11,12:808 | 13.4 | about 30 (8 floors) |
| `uni-tsmu-3` | 11,12:821 | 13.4 | about 30 (8 floors) |
| `uni-dtmu-1` | 13,7:238 | 10.3 | about 26 (7 floors) |
| `uni-tsu-library` | 9,13:36 | 32 | about 20 (4 floors) |
| `school-public-69-1` | 18,3:562 | 22.7 | about 11 (3 floors) |
| `college-bta-1` | 18,11:28 | 4.1 | about 15 (4 floors) |
| `uni-galoba-1` | 8,13:322 | 22.7 | about 12 (3 floors) |
| `uni-cu-1` | 16,14:600 | 10.3 | about 20 (3 floors) |
| `uni-gau-1` | 14,13:142 | 10.3 | about 20 (4 floors) |
| `school-european-school-1` | 11,13:294 | 13.4 | about 23 (6 floors) |
| `uni-ug-3` | 14,13:1 | 16.5 | about 26 (7 floors) |
| `uni-eu-b` | 15,5:279 | 16.5 | about 26 (7 floors) |
| `uni-eu-a` | 15,7:640 | 16.5 | about 26 (7 floors) |
| `uni-ug-1` | 13,12:396 | 28.9 | about 38 (10 floors) |
| `uni-kwiu-1` | 15,7:935 | 4.1 | about 13 (3 floors) |
| `school-logos-1` | 8,10:22 | 4.1 | about 13 (3 floors) |
| `uni-alterbridge-1` | 9,14:118 | 7.2 | about 16 (4 floors) |
| `uni-tafu-1` | 15,15:187 | 10.3 | about 19 (4 floors) |
| `uni-gtu-2` | 14,13:13 | 19.6 | about 28 (6 floors) |
| `school-xxi-century-1` | 10,13:220 | 4.1 | about 12 (3 floors) |
| `school-aia-gess-1` | 16,5:412 | 7.2 | about 15 (4 floors) |
| `uni-gtu-3-4` | 13,13:232 | 10.3 | about 18 (4 floors) |
| `uni-gtu-9` | 13,12:395 | 22.7 | about 15 (3 floors) |
| `school-public-39-1` | 17,5:468 | 22.7 | about 15 (4 floors) |
| `uni-alte-1` | 10,13:213 | 25.8 | about 33 (9 floors) |
| `uni-ciu-1` | 15,7:1221 | 28.9 | about 22 (6 floors) |
| `uni-iliauni-s` | 11,14:373 | 28.9 | about 22 (6 floors) |
| `school-public-23-1` | 15,14:175 | 10.3 | about 17 (3 floors) |
| `school-public-classical-gymnasium-1` | 15,15:848 | 10.3 | about 17 (3 floors) |
| `uni-tsu-8` | 13,14:402 | 13.4 | about 20 (5 floors) |
| `uni-gtu-admin` | 13,12:250 | 13.4 | about 20 (4 floors) |
| `uni-gtu-6` | 13,12:413 | 32 | about 38 (10 floors) |

## Not confirmed (low confidence)

- `uni-tsmu-west` Tbilisi State Medical University: Inside the mapped university grounds; function not confirmed
- `uni-sport-2` Georgian State University of Sport: Address from the university's site, placed by Google's geocoder; shares the address with the state sport college
- `uni-security-academy-1` State Security Academy: Same address as the Interior Ministry academy; the exact block is not confirmed
- `uni-eu-d` European University: Address from the university's site, placed by Google's geocoder; no listing of its own
- `uni-kwiu-2` Ken Walker International University: Register address placed by Google's geocoder; the building was not confirmed
- `uni-eastwest-2` East-West University: Google only
- `school-public-14-1` Tbilisi Public School №14: Satellite imagery shows the plot at the school point as cleared ground, so the school was probably demolished or is being rebuilt; the matched building is only the nearest neighbour
- `school-public-200-1` Tbilisi Public School №200: No school building can be made out at the point on satellite imagery, and a street view of August 2023 shows building machines in front, so it may be demolished or under rebuilding; the listed buildings are the old outlines inside the school grounds
- `school-public-113-1` Tbilisi Public School №113 named after Tsotne Dadiani: No Google listing, OSM outline or register coordinate: only the address, placed by Google's geocoder. Satellite imagery shows what looks like a building site here
- `school-public-203-1` Tbilisi Public School №203: The register gives this address for first-grade admissions; the listing at the old address is marked permanently closed
- `school-public-203-2` Tbilisi Public School №203: Google Maps marks the school at this address permanently closed
- `school-public-96-1` Tbilisi Public School №96: Google Maps marks the school temporarily closed; the register lists it with 1,199 pupils. Satellite imagery shows cleared ground beside the point, so part of the school may be demolished or under rebuilding; the matched building is the nearest large intact one, not a confirmed one. A panorama of December 2016 shows the old school as a long 4-storey grey-beige block
- `school-tsodna-1` School Tsodna: Placed by Google's geocoder; the Google listing at Gela Chedia St 23 is marked permanently closed
- `school-british-georgian-academy-2` British-Georgian Academy: Current use of this address not confirmed
- `school-vake-gahs-2` Vake Georgian-American High School: School outline w1275389297 is next to the pin; which building it uses is not clear
- `college-high-achievements-1` International Academy of High Achievements of Georgia: Placed by Google's geocoder
- `college-bta-2` Academy of Business and Technologies: position or building not confirmed
- `college-bta-3` Academy of Business and Technologies: position or building not confirmed
- `college-tegeta-1` Tegeta Academy: Placed at the head office of Tegeta Motors, same address
- `college-sport-college-1` Georgian State College of Physical Education and Sport: Placed by Google's geocoder
- `college-natali-1` Community College Natali Academy: Register address, placed by Google's geocoder

## Building missing or out of date in our data

These need a new or corrected building before modelling:

- `school-public-10-1` Tbilisi Public School №10: Satellite imagery shows a building site with new concrete frames at the school point, so the building in our data (the old school outline) is probably gone; Google Maps marks the school temporarily closed and a street view of 2024 shows a hoarding
- `school-public-11-1` Tbilisi Public School №11: Satellite imagery shows a building site at the school point, so the building in our data (the old school outline) is probably gone; a street view of August 2024 shows a hoarding along the front
- `school-public-14-1` Tbilisi Public School №14: Satellite imagery shows the plot at the school point as cleared ground, so the school was probably demolished or is being rebuilt; the matched building is only the nearest neighbour
- `school-public-200-1` Tbilisi Public School №200: No school building can be made out at the point on satellite imagery, and a street view of August 2023 shows building machines in front, so it may be demolished or under rebuilding; the listed buildings are the old outlines inside the school grounds
- `school-public-113-1` Tbilisi Public School №113 named after Tsotne Dadiani: No Google listing, OSM outline or register coordinate: only the address, placed by Google's geocoder. Satellite imagery shows what looks like a building site here
- `school-public-4-1` Tbilisi Public School №4: Satellite imagery shows a building site with foundations and no roof at the school point, so the building in our data (the old school outline) is probably gone; a street view of July 2024 shows a hoarding along the front
- `school-public-152-1` Tbilisi Public School №152: Satellite imagery shows cleared ground at the school point, so the buildings in our data are probably gone. One of the Google listings for this school is marked permanently closed; the register lists 722 pupils
- `school-public-179-1` Tbilisi Public School №179: Satellite imagery shows cleared ground at the school point, so the building in our data (the old school outline) is probably gone; a new building stands on the west side of the plot, not confirmed as the school
- `school-public-218-1` Tbilisi Public School №218: Satellite imagery shows a larger grey hipped-roof building around a small yard than our footprint
- `school-public-89-1` Tbilisi Public School №89: BUILDING MISSING IN OUR DATA. The point is certain (register and Google agree within 2 m). Satellite imagery shows a long grey hipped-roof building of roughly 60 x 18 m on the corner of Ketevan Dedopali Ave and Telavi St that has no footprint in our map; it must be added before the school can be modelled
- `school-public-96-1` Tbilisi Public School №96: Google Maps marks the school temporarily closed; the register lists it with 1,199 pupils. Satellite imagery shows cleared ground beside the point, so part of the school may be demolished or under rebuilding; the matched building is the nearest large intact one, not a confirmed one. A panorama of December 2016 shows the old school as a long 4-storey grey-beige block
- `school-albioni-1` School Albioni: Building at the Google pin. The OSM school outline starts 40 m further east (buildings 20,16:1315 and 20,16:1518), and satellite imagery shows one more large flat-roofed building just south of the pin that is missing in our data; which of them belong to the school is not confirmed

## Closed, or doubtful status

- `uni-tsu-4` Ivane Javakhishvili Tbilisi State University: temporarily closed on Google Maps
- `school-public-10-1` Tbilisi Public School №10: temporarily closed on Google Maps
- `school-public-120-1` Tbilisi Public School №120: temporarily closed on Google Maps
- `school-public-203-2` Tbilisi Public School №203: permanently closed on Google Maps
- `school-public-96-1` Tbilisi Public School №96: temporarily closed on Google Maps
- `school-public-99-1` Tbilisi Public School №99: temporarily closed on Google Maps
- `school-public-84-1` Tbilisi Public School №84: open in the register, permanently closed on Google Maps
- `school-shavnabada-1` Independent Secular Gymnasium Shavnabada: temporarily closed on Google Maps

## Other notes per institution

- `uni-tsu` Ivane Javakhishvili Tbilisi State University: A merger of TSU and GTU was announced on 2026-01-29 and cancelled on 2026-02-09 (georgiatoday.ge, oc-media.org), so they stay separate.
- `uni-gtu` Georgian Technical University: A merger of TSU and GTU was announced on 2026-01-29 and cancelled on 2026-02-09 (georgiatoday.ge, oc-media.org), so they stay separate.
- `uni-sport` Georgian State University of Sport: The register showed the authorisation period ending on 2026-05-08 while the status still read "authorised" on 2026-12-27; renewal not confirmed.
- `uni-british` British University in Georgia: The register showed the authorisation period ending on 2026-12-07 while the status still read "authorised" on 2026-12-27; renewal not confirmed.
- `school-public-203` Tbilisi Public School №203: Probably moved from Nutsubidze St 5 to Shavishvili St 2; needs a phone call or visit to confirm.
- `school-public-46` Tbilisi Public School №46 named after Vakhtang Chabukiani: Two addresses 2.2 km apart: the register gives Vekua St 1, Google Maps Chubinashvili St 49. The school may be in temporary premises.
- `school-french-caucasus` French School of the Caucasus (Caucasus French School): Not found in the Georgian register of authorised schools (copy of 2026-12-11); it has its own site, a Google listing and an OSM outline.
- `school-kandidi` Kandidi School: The register also lists Omar Khizanishvili St 61; no separate listing was found.
- `school-european-school` European School: The register also lists Kalistrate Kutateladze St 10, 10a, 10b (the same grounds), Kazbegi Ave 47 (Google: "European School Tbilisi", 41.72429, 44.74375) and Aghmashenebeli Alley 64. OSM shows a further "European School" at 41.674, 44.7656 (way 1039611729) that no other source confirms.
- `school-mtsignobartukhutsesi` School-Lyceum Mtsignobartukhutsesi: Google Maps also lists a "School-Lyceum Mtsignobartukhutsesi" at Besarion Zhghenti St 37 (41.73003, 44.7239); whether it is still used is not confirmed.
- `school-projector` Projector School: OSM also shows a "Projector" school outline at 41.73477, 44.76601 (way 722172994) that no other source confirms.
- `school-gogebashvili` Iakob Gogebashvili School, Kiketi: The register copy shows the authorisation period ending on 2026-08-11; renewal not confirmed. A second Google listing in Old Tbilisi (Kote Afkhazi St) is marked permanently closed.

## Buildings shared by several institutions

- 10,14:266: Business and Technology University; Saint George International School; Webster University Georgia (Tbilisi branch)
- 13,10:424: Abkhazia Public School №2 (Tbilisi); College Icarus
- 13,12:362: Tbilisi Public School №198; Tbilisi Public School №62 named after Zhiuli Shartava
- 13,14:73: British-Georgian Academy; Vake Georgian-American High School
- 13,14:238: Gichi School Jejili; Tbilisi Public School №41 named after Mykhailo Hrushevsky
- 13,14:402: Ivane Javakhishvili Tbilisi State University; Vake Georgian-American High School
- 13,3:578: Free University of Tbilisi; Tbilisi Free School
- 14,10:407: New Higher Education Institute – NewUni; Pegasi School (Pegas School)
- 14,13:3: The University of Georgia; UG School
- 15,12:778: Medskill Edu; Swiss International School in Tbilisi
- 15,12:789: Academy of Business and Technologies; Tbilisi Public School №112 named after Shota Rustaveli
- 15,13:452: Georgian State College of Physical Education and Sport; Georgian State University of Sport
- 15,14:883: Saint King Tamar University of the Patriarchate of Georgia; TSU College of Media and Television Art
- 16,4:178: Public Security and Police Academy; State Security Academy
- 17,17:527: Tbilisi Public School №73; Tbilisi Public School №75 named after 300 Aragvians
- 18,17:490: Medskill Edu; Skillwill
- 9,10:16: British International School of Tbilisi; British-Georgian Academy
- 9,10:20: British International School of Tbilisi; British-Georgian Academy
- 9,10:25: British International School of Tbilisi; British-Georgian Academy

## Found but left out

- Public School №219 (Tsinubani): 100 m outside the eastern edge of the model
- Universities outside Tbilisi in the register (20 entries)
- On maps, but not in the register of authorised universities: Georgian-European University or Academy (Kazbegi Ave 16), Georgian American Medical University (41.78426, 44.77885), International Teaching University of Georgia (Ksani St 3/6), Tbilisi Teaching University, Technological Institute of Georgia, Medea Chakhava Academy, Georgian Film Academy, High School of Justice (trains judges)
- Schools on Google Maps or OpenStreetMap that are not in the school register, status unknown: New Georgian School (Gelovani Ave 25), School Graali (Gamrekeli St 51), New Generation School (Kalandadze St 3), Nana's School (Odesa St 4), School Geniosi (Kasteli St), Niko Bagrationi School (Jano Bagrationi St 6), Evergreen Swiss International School (Egrisi St 19), Happy School (41.7225, 44.7533), Khikhani (41.767, 44.7904), Lashari (Isaakiani Dead End 5), Tbilisi International Academy
- Old public schools still on maps but not in the register: №15 (Gudamakari St 3), №34, №185, №201, №110 (marked "former")
- Research institutes, dormitories, art and sports schools

## Already in the city

- The hand-made landmark "Tbilisi State University" stands at Building II (13,14:521), the curved front with four columns. Photos and Google confirm that this is Building II. Building I (13,14:525) is the four-storey block at Chavchavadze Ave 1 and is still an ordinary building.
- The Conservatoire landmark hides 15,15:180.
- Some search entries point to old or wrong places: Free University (−8538, 168) should be at the Bendukidze campus in Dighomi, Grigol Robakidze University (−4520, 540) moved to Enukidze St 3, and one International Black Sea University entry (10907, 4471) is far from the campus.

## Suggested order for modelling

1. **Landmark universities on main streets**: GTU administrative building and Building II, GTU Building I with its rotunda, TSU Buildings I, VIII and X, Theatre and Film University on Rustaveli, Ilia State University A and F, Tbilisi State Medical University
2. **Landmark schools**: Classical Gymnasium (Rustaveli 10), Sixth Author School (neo-Gothic), №43 (Art Nouveau), №23, №53, №30, №51, №61, №100, №221
3. **Large modern campuses**: Bendukidze campus, University of Georgia, Caucasus University, BTU, Alte, European University, Newton, Geo Sky, Logos, German School, European School, BIST, American Academy, QSI
4. **Other universities**, one building each
5. **Ordinary public schools** as two or three reusable types (three to four storeys, long block with a centre entrance, sports yard and fence), coloured from `models.json`
6. **Vocational colleges**: mostly tenants, so a sign and a search entry are enough
7. In every step also add the sign and the search entry with the Georgian and English names
