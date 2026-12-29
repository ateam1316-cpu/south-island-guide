"""Small one-time cached fixed-address task, never an interactive geocoder.

Policy: https://operations.osmfoundation.org/policies/nominatim/
One machine, one thread, >=1.2 seconds between requests, cache every query.
The application contains no Nominatim API calls or address-autocomplete service.
"""
from pathlib import Path
from datetime import datetime,timezone
import urllib.request,urllib.parse,json,time
ROOT=Path(__file__).resolve().parents[1]
AGENT='SouthIslandGuide/1.0 (+https://github.com/ateam1316-cpu/south-island-guide)'
cache=ROOT/'data/map-address-results.json'
result=json.loads(cache.read_text(encoding='utf-8')) if cache.exists() else {'schemaVersion':1,'source':'OpenStreetMap contributors / Nominatim','sourceUrl':'https://www.openstreetmap.org/copyright','license':'ODbL-1.0','results':{}}
queries=json.loads((ROOT/'data/map-lookup-queries.json').read_text(encoding='utf-8'))['queries']
for id,query in queries.items():
 if id in result['results']:continue
 params={'q':query,'format':'jsonv2','addressdetails':'1','limit':'5','countrycodes':'nz','bounded':'1','viewbox':'168.1,-43.5,170.7,-45.5'}
 url='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode(params)
 time.sleep(1.25)
 request=urllib.request.Request(url,headers={'User-Agent':AGENT,'Accept':'application/json','Referer':'https://ateam1316-cpu.github.io/south-island-guide/'})
 try:
  with urllib.request.urlopen(request,timeout=30) as response:items=json.load(response)
  keep=['osm_type','osm_id','lat','lon','class','category','type','name','display_name','address','boundingbox']
  result['results'][id]={'query':query,'checkedAt':datetime.now(timezone.utc).isoformat(),'items':[{k:r[k] for k in keep if k in r} for r in items]}
  cache.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
  print(id,len(items),flush=True)
 except Exception as error:
  print('Public address lookup stopped:',type(error).__name__,flush=True)
  break
if not cache.exists():raise RuntimeError('Address service unavailable; no repeated requests were attempted')
