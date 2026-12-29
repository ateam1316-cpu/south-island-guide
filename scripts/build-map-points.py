"""Rebuild the small map database from reviewed, cached public references.

No network requests, no guessed coordinates. Original catalogue text stays intact.
OpenStreetMap-derived position data is distributed under ODbL-1.0.
"""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
load=lambda name:json.loads((ROOT/'data'/name).read_text(encoding='utf-8'))
raw=load('map-candidates.json');features={x['type']+'/'+str(x['id']):x for x in raw['elements']}
address_path=ROOT/'data/map-address-results.json'
addresses=json.loads(address_path.read_text(encoding='utf-8')).get('results',{}) if address_path.exists() else {}
selections=load('map-location-selections.json')['locations']
catalog=load('attractions.json')['items']+load('foods.json')['items']
points=[];unlocated=[]
for item in catalog:
 id=item['id'];choice=selections.get(id)
 if not choice:unlocated.append(id);continue
 if choice.get('osm'):
  ref=choice['osm'];f=features.get(ref)
  if not f:raise ValueError('Reviewed OSM reference missing: '+id+' '+ref)
  lat=f.get('lat',f.get('center',{}).get('lat'));lng=f.get('lon',f.get('center',{}).get('lon'));label=f.get('tags',{}).get('name','')
 elif choice.get('address'):
  result=addresses.get(choice['address'],{}).get('items',[]);index=choice.get('index',0)
  if index>=len(result):raise ValueError('Reviewed address result missing: '+id)
  f=result[index];lat=float(f['lat']);lng=float(f['lon']);ref=f['osm_type']+'/'+str(f['osm_id']);label=f.get('name') or f.get('display_name','')
 else:raise ValueError('Location needs an auditable public source: '+id)
 if not isinstance(lat,(float,int)) or not isinstance(lng,(float,int)) or not(-45.6<lat<-43.4 and 168.0<lng<170.8):raise ValueError('Location outside trip region: '+id)
 points.append({'catalogId':id,'lat':lat,'lng':lng,'precision':choice.get('precision','point'),'label':label,'note':choice.get('note',''),'sourceUrl':'https://www.openstreetmap.org/'+ref})
out={'schemaVersion':1,'source':'OpenStreetMap contributors','license':'ODbL-1.0','sourceUrl':'https://www.openstreetmap.org/copyright','tileUrl':'https://tile.openstreetmap.org/{z}/{x}/{y}.png','checkedAt':raw['queriedAt'][:10],'points':points,'unlocatedIds':unlocated}
(ROOT/'data/map-points.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'mapped':len(points),'unlocated':unlocated},ensure_ascii=False))
