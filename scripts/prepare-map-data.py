"""One-time, cached public map inputs; never runs in a visitor's browser."""
from pathlib import Path
from datetime import datetime,timezone
import urllib.request,urllib.parse,json,time,hashlib

ROOT=Path(__file__).resolve().parents[1]
AGENT='SouthIslandGuide/1.0 (+https://github.com/ateam1316-cpu/south-island-guide)'
def fetch(url,data=None):
 request=urllib.request.Request(url,data=data,headers={'User-Agent':AGENT,'Accept':'application/json,text/plain,*/*'})
 with urllib.request.urlopen(request,timeout=80) as response:return response.read()

vendor=ROOT/'assets/vendor/leaflet';vendor.mkdir(parents=True,exist_ok=True)
sources={
 'leaflet.js':'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
 'leaflet.css':'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
 'LICENSE':'https://raw.githubusercontent.com/Leaflet/Leaflet/v1.9.4/LICENSE',
}
for name,url in sources.items():
 target=vendor/name
 if not target.exists():
  content=fetch(url)
  if len(content)<100:raise RuntimeError('Unexpected vendor response: '+name)
  target.write_bytes(content)
print('Pinned Leaflet assets ready',flush=True)

cache=ROOT/'data/map-candidates.json'
if cache.exists():
 print('Public OSM features already cached; not querying again.');raise SystemExit(0)
brands="Mint Folk|Poppies|Country Salmon|Four Square|Musterers|Ministry of Works|Jasmine|Foodelicious|Alpine Lavender|Hillary|Mountaineer|Chamois|Alpine Restaurant|Kohan|Blue Lake Eatery|Greedy Cow|Jack Rabbit|Better Batter|Dolce|Astro Caf|Wrinkly Rams|Boots and Jandals|Stoaker|Grain.{0,8}Seed|Mrs Jones|Jones Family|New World|Boat Shed|Buzz.{0,3}Stop|Saigon|Tanoshi|Giovi|Frank.s|Shelter|PAK|Woolworths|Ferg|Patagonia|Erik.s|Caribe|Bespoke|Flame|Blue Kanu|Provisions|Slow Cuts|Dishery|Arrowtown Bakery|Mora|Aosta|Woolly|Glens|Big Fig|Federal Diner|Burrito Craft|Scroggin|Kika|Pembroke|Cardrona Hotel|Kinross|Cheesery|Jack.s Restaurant|Kingston Flyer"
places="Ruataniwha|Pukaki|Pūkaki|Twizel River|Ohau|Ōhau|Middleton|Clay Cliffs|Hot Tubs|Lindis|Benmore|Stargaz|Hooker|Kea Point|Tasman|Glencoe|Governors Bush|Mount Cook|Aoraki|Red Tarns|Good Shepherd|Mt John|Mount John|Tekapo Peninsula|Cowans Hill|Tekapo Regional|Alexandrina|McGregor|Springs|Dark Sky|Frankton Beach|Frankton Marina|Kelvin|Jardine|Jack.s Point|Tewa|Tucker Beach|Lake Hayes|Deer Park Heights|Queenstown Gardens|Marine Parade|Skyline|Bob.s Peak|Sunshine Bay|Wilson Bay|Bob.s Cove|Bobs Cove|Twelve Mile|Moke Lake|Dispute|Bennetts Bluff|Glenorchy Wharf|Glenorchy Lagoon|Routeburn|Arrow River|Arrowtown|Gibbston|Kawarau|Cromwell Heritage|Dunstan|Bannockburn|Wanaka|Wānaka|Waterfall Creek|Eely Point|Bremner Bay|Glendhu Bay|Hawea|Hāwea|Diamond Lake|Mount Iron|Devil.s Staircase|Kingston|Sealy|Queenstown Hill|Ben Lomond|Roys Peak|White Horse Hill"
query='[out:json][timeout:60];nwr["name"~"'+brands+'|'+places+'",i](-45.5,168.1,-43.5,170.7);out center tags;'
payload=urllib.parse.urlencode({'data':query}).encode()
# The non-profit host explicitly permits free public use, including commercial projects.
endpoint='https://overpass.private.coffee/api/interpreter'
result=json.loads(fetch(endpoint,payload))
if 'remark' in result:raise RuntimeError(result['remark'])
elements=result.get('elements',[])
if len(elements)<50:raise RuntimeError('Incomplete map extract; refusing an empty cache')
cache.write_text(json.dumps({'schemaVersion':1,'source':'OpenStreetMap contributors','sourceUrl':'https://www.openstreetmap.org/copyright','license':'ODbL-1.0','queriedAt':datetime.now(timezone.utc).isoformat(),'endpoint':endpoint,'bbox':[-45.5,168.1,-43.5,170.7],'elements':elements},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Cached',len(elements),'named public features',flush=True)
