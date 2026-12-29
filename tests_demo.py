from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote
import json,xml.etree.ElementTree as ET,re,hashlib
R=Path(__file__).parent
class Page(HTMLParser):
 def __init__(self,s):super().__init__();self.links=[];self.canon=[];self.alt=[];self.h1=0;self.feed(s)
 def handle_starttag(self,t,a):
  d=dict(a)
  if t=='h1':self.h1+=1
  if t in ['script','link','a','img']:
   u=d.get('src')or d.get('href');
   if u:self.links.append(u)
  if t=='link' and d.get('rel')=='canonical':self.canon.append(d['href'])
  if t=='link' and d.get('rel')=='alternate':self.alt.append(d)
n=json.loads((R/'data/nature.json').read_text());items=n['items'];assert len(items)==100 and len({p['id'] for p in items})==100
for p in items:
 assert p['sourceUrl'].startswith('https://') and p['coordinateSource'].startswith('https://')
 assert -47<p['lat']<-40 and 166<p['lng']<175,p['id']
 assert p['walkMinutes']>0 and p['stayMinutes']>=p['walkMinutes']
 assert p['description']['zh'] and p['description']['en'] and p['access']['en'] and p['walkBasis']['en']
 assert p['checkedAt'] in ['2026-12-11','2026-12-29']
 assert p['name']['en'] != p['name']['zh']
 assert all(k in ['lake','mountain','forest','river','waterfall','coast','glacier','geology','wetland','wildlife'] for k in p['tags'])
assert next(p for p in items if p['id']=='n032')['lng']<173.1,'Totaranui beach must not be confused with Queen Charlotte Sound'
base='https://ateam1316-cpu.github.io/south-island-guide/'
urls=ET.parse(R/'sitemap.xml').findall('.//{*}loc');assert len(urls)==len({u.text for u in urls})
for u in urls:
 relative=u.text[len(base):];path=relative+'index.html';s=(R/path).read_text();p=Page(s);assert p.h1==1,path
 assert p.canon==[u.text],(path,p.canon)
 assert '<meta name="description"' in s and '<meta name="viewport"' in s
 if '/places/' in path or path in json.loads((R/'data/generated-pages.json').read_text()) and not path.startswith(('attractions/','food/','itinerary/','planner/','map/')):
  assert len(p.alt)==3,path
  for a in p.alt:assert (R/(a['href'][len(base):]+'index.html')).exists(),(path,a)
 for link in p.links:
  if link.startswith(('http:','https:','data:','#','mailto:')):continue
  q=link.split('?')[0].split('#')[0]
  dest=(R/path).parent/q
  if not q:continue
  if q.endswith('/'):dest/='index.html'
  assert dest.exists(),(path,link)
# Repeat builds must not rewrite dates or content.
print(len(items),'nature records;',len(urls),'canonical pages; local links, bilingual metadata and coordinates verified')
