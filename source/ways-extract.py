# Vehicle streets of the city from an OpenStreetMap extract (needs osmium): [id, tags, [[x,z]...]]
#   python source/ways-extract.py georgia.osm.pbf ways.json
import osmium,json,sys
KEEP=('highway','oneway','junction','lanes','bridge','tunnel','layer','surface','name:en','name','width','turn:lanes')
VEH={'motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','road'}
out=[]
for o in osmium.FileProcessor(sys.argv[1],osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway')):
    h=o.tags.get('highway','')
    if h.replace('_link','') not in VEH: continue
    p=[[round((n.lon-44.82)*83213.047,2),round((41.73-n.lat)*111068.964,2)] for n in o.nodes if n.location.valid()]
    if len(p)<2 or not any(-17400<x<15930 and -12300<z<11700 for x,z in p): continue
    out.append([o.id,{k:o.tags[k] for k in KEEP if k in o.tags},p])
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False); print(len(out))
