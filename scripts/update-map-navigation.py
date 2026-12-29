"""Add the shared map entry and versioned assets to the static pages."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[1]
for slug in ['', 'attractions','food','map','itinerary','planner']:
 p=ROOT/slug/'index.html';html=p.read_text(encoding='utf-8');depth='' if not slug else '../'
 if slug!='map':
  nav='<nav aria-label="主要導覽">'+''.join('<a href="'+depth+key+'/"'+(' aria-current="page"' if key==slug else '')+'>'+label+'</a>' for key,label in [('attractions','景點圖鑑'),('food','美食指南'),('map','互動地圖'),('itinerary','範例行程'),('planner','編輯行程')])+'</nav>'
  html=re.sub(r'<nav aria-label="主要導覽">.*?</nav>',lambda _:nav,html,count=1,flags=re.S)
 html=re.sub(r'((?:src|href)="(?:\.\./)?assets/(?:site|catalog|planner|map)\.(?:css|js))(?:\?v=[^"]*)?"',lambda m:m[1]+'?v=map-v1"',html)
 p.write_text(html,encoding='utf-8')
print('Updated six pages with shared map navigation.')
