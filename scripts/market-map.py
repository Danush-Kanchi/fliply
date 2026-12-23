"""Build a small, offline SVG and matching point coordinates from Natural Earth."""
import json
from pathlib import Path
from urllib.request import urlopen

base = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
def features(name):
    filename = name+'.geojson'
    cache = Path('/tmp/fliply-'+filename)
    if not cache.exists():
        cache.write_bytes(urlopen(base+filename).read())
    return json.loads(cache.read_bytes())['features']

# Equirectangular projection scaled at the middle latitude.
def xy(point):
    lon,lat=point[:2]
    return [round((lon+102.7)*32.8,2),round((42.6-lat)*40,2)]

states = features('ne_110m_admin_1_states_provinces')
labels={'TX':(-100,30.9),'OK':(-98.3,35.3),'KS':(-99.3,38.3),'MO':(-92.2,38.1),'AR':(-92.8,34.5),'LA':(-92,31.25),'MS':(-89.65,32.2),'AL':(-86.8,32.4),'GA':(-83.3,32),'FL':(-81.7,28.6),'TN':(-86,35.7),'IL':(-89.5,40.2),'IA':(-93.3,41.75),'KY':(-84.9,37.5),'OH':(-82.4,40.1),'IN':(-86,41.5),'NE':(-99.5,41.25)}
svg=['<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 780 620"><rect width="780" height="620" fill="#cee5eb"/>']
for f in states:
    if f['properties']['iso_a2']!='US':continue
    abbr=f['properties']['postal']
    geom=f['geometry']
    for poly in [geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates']:
        pts=[xy(v) for v in poly[0]]
        if not any(-100<=x<=880 and -100<=y<=720 for x,y in pts):continue
        line='M'+' '.join(f'{x},{y}' for x,y in pts)+'Z'
        svg.append(f'<path d="{line}" fill="#e9efe6" stroke="#bbcdbd" stroke-width="1.6"/>')
for name,loc in labels.items():
    x,y=xy(loc)
    svg.append(f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="14" letter-spacing="2" text-anchor="middle" fill="#869989">{name}</text>')
Path('public/markets.svg').write_text('\n'.join(svg+['</svg>']))
cities={p['city']:p['state'] for file in ['properties','additional'] for p in json.loads(Path(f'src/data/{file}.json').read_text())}
locations={}
for scale in ['50m','10m']:
    for f in features('ne_'+scale+'_populated_places_simple'):
        name=f['properties']['name'].replace('Ft.  Worth','Fort Worth')
        if name in cities and name not in locations and f['properties']['iso_a2']=='US':
            locations[name]=xy(f['geometry']['coordinates'])
assert set(locations)==set(cities)
Path('src/data/markets.json').write_text(json.dumps(locations,indent=2)+'\n')
