"""Build the two catalogue pages from the public JSON files. No private inputs."""
from pathlib import Path
from html import escape
import json,re

ROOT=Path(__file__).resolve().parents[1]
load=lambda name:json.loads((ROOT/'data'/name).read_text(encoding='utf-8'))
meta=load('areas.json');notes=load('catalog-notes.json')
attractions=load('attractions.json')['items'];foods=load('foods.json')['items']
all_items={x['id']:x for x in attractions+foods};areas={x['id']:x for x in meta['areas']}
photos={x['key']:x for x in load('photos.json')['items']}
e=lambda s:escape(str(s),quote=True)
def a(label,url,cls=''):
 return f'<a class="{cls}" href="{e(url)}"'+(' target="_blank" rel="noopener noreferrer"' if url.startswith('https://') else '')+'>'+e(label)+'</a>'
def thumb(item):
 if not item.get('photo'):return ''
 p=photos[item['photo']]
 return f'<figure class="catalog-thumb"><img src="../{e(p["asset"])}" alt="{e(p["name"])}" width="120" height="90" loading="lazy" decoding="async"><figcaption>{a(p["author"],p["source"])} · {a(p["license"],p["license_url"])}</figcaption></figure>'
def place_link(id):
 item=all_items[id]
 label=item['name']
 detail=item.get('stay') if item['type']=='attraction' else '兩人 NZD '+item['price']
 return f'<li>{a(label,"../"+item["pageUrl"])}<span>{e(detail)}</span></li>'
def area_panel(area,slug):
 scene=''.join(place_link(i) for i in area['featuredAttractions'])
 food=''.join(place_link(i) for i in area['featuredFoods'])
 if not food:food='<li><span>這區未收錄可靠餐飲，先在 Twizel 採買。</span>'+a('Four Square Mackenzie 補給介紹','../food/?area=twizel#f08')+'</li>'
 other='food' if slug=='attractions' else 'attractions';other_label='看這區全部美食' if other=='food' else '看這區全部景點'
 c=area['combo'];bundle='../planner/?bundle='+','.join(c['ids'])
 chain=''.join(f'<span>{e(all_items[id]["name"])}</span>' for id in c['ids'])
 return f'''<section class="area-panel" data-area-overview="{area['id']}" hidden><div class="area-panel-heading"><div><p class="eyebrow">{e(area['englishName'])}</p><h2>{e(area['tagline'])}</h2></div>{a(other_label+' →','../'+other+'/?area='+area['id'],'button')}</div><p class="area-description">{e(area['description'])}</p><dl class="area-facts"><div><dt>時間怎麼留</dt><dd>{e(area['timeHint'])}</dd></div><div><dt>飲食怎麼選</dt><dd>{e(area['foodHint'])}</dd></div></dl><div class="area-picks"><div><h3>先認識這些景點</h3><ul>{scene}</ul></div><div><h3>在這區可以吃什麼</h3><ul>{food}</ul></div></div><div class="area-combo"><div><span class="mini-label">一個輕鬆組合</span><h3>{e(c['name'])}</h3><div class="combo-stops">{chain}</div><p>{e(c['description'])}</p></div>{a('把這組帶進行程 →',bundle,'button primary')}</div><p class="area-caution">{e(area['caution'])}</p><a class="jump-results" href="#catalog-results">往下看介紹卡片 ↓</a></section>'''
def card(item,slug):
 area=areas[item['areaId']];scene=slug=='attractions';id=item['id']
 attrs=f'data-area="{e(item["areaId"])}" data-region="{e(item["region"])}" data-number="{item["number"]}"'
 if scene:attrs+=f' data-mode="{item["planningMode"]}" data-mood="{e(item["quiet"])}"'
 else:attrs+=f' data-food-modes="{" ".join(item["foodModes"])}" data-budget="{item["budgetTier"]}" data-budget-cap="{item["budgetCap"]}" data-priority="{str(item["priority"]).lower()}"'
 name=f'<h3>{e(item["name"])}</h3>'+(f'<p class="english-name">{e(item["englishName"])}</p>' if scene else f'<p class="english-name">{e(item["kind"])}</p>')
 head=f'<div class="catalog-card-top"><div><p class="card-area">{e(area["englishName"])} · {e(area["name"])}</p>{name}</div>{thumb(item) if scene else ""}</div>'
 summary=f'<p class="quick-take">{e(item["summary"])}</p>'
 if scene:
  badges=f'<span>{e(item["planningLabel"])}</span><span>{e(item["quiet"])}</span>'
  facts=f'<dl class="quick-facts"><div><dt>停留抓多久</dt><dd>{e(item["stay"])}</dd></div><div><dt>從哪裡出發</dt><dd>{e(item["base"])} · 單程約 {e(item["drive"])}</dd></div></dl>'
  details=f'<details class="place-details"><summary>完整介紹、玩法與停車入口</summary><p>{e(item["description"])}</p><p><strong>怎麼玩</strong> {e(item["visit"])}</p><p><strong>地址／入口</strong> {e(item["address"])}</p><p><strong>停車與進出</strong> {e(item["access"])}</p><p class="small">玩法分類是依原指南整理的選擇提示；步道坡度、階梯及開放情況仍請看完整說明。</p></details>'
  other=a('搭配這區美食 →','../food/?area='+area['id'],'pair-link')
 else:
  badge_names={'meal':'正餐／早午餐','cafe':'咖啡／點心','takeaway':'外帶簡餐','grocery':'採買／野餐補給'}
  badges=''.join('<span>'+badge_names[x]+'</span>' for x in item['foodModes'])
  if item['priority']:badges+='<span class="recommended">原指南優先推薦</span>'
  facts=f'<div class="quick-price"><div><span>兩人合計 · NZD</span><strong>{e(item["price"])}</strong></div><span class="price-basis">{e(item["priceBasis"])}<small>{"依菜單估算" if item["priceBasis"]=="M" else "預算估值" if item["priceBasis"]=="B" else "依餐型區分"}</small></span></div><p class="order-take"><span>可以點什麼</span>{e(item["order"])}</p>'
  details=f'<details class="place-details"><summary>完整介紹、地址與供餐提醒</summary><p>{e(item["description"])}</p><p><strong>地址</strong> {e(item["address"])}</p><p><strong>順路與供餐</strong> {e(item["route"])}</p></details>'
  other=a('搭配這區景點 →','../attractions/?area='+area['id'],'pair-link')
 maps=a('在互動地圖看位置','../map/?place='+id)+a('Google Maps ↗',item['mapUrl'])
 source=a('官方資料 ↗' if scene else '菜單／店家資料 ↗',item['sourceUrl'])
 return f'<article class="place-card catalog-card quick-card" id="{id}" {attrs}><div class="card-body">{head}<div class="card-tags">{badges}</div>{summary}{facts}{details}<div class="card-links">{maps}{source}</div><div class="quick-card-actions"><button class="button primary add-plan" data-catalog-id="{id}" type="button">＋ 加入行程</button>{other}</div></div></article>'

for slug,items in [('attractions',attractions),('food',foods)]:
 scene=slug=='attractions';total=len(items);featured=meta['featuredAttractions' if scene else 'featuredFoods']
 title='這一區，怎麼玩？' if scene else '這一區，吃什麼？'
 description='選地區，一次看懂景點、玩法與停留時間。' if scene else '選地區，比較餐型、兩人預算與順路選擇。'
 body=f'<div class="content catalog-content" id="top"><section class="catalog-intro"><p class="eyebrow">{"EXPLORE / 01" if scene else "TASTE / 02"}</p><h1>{title}</h1><p>{description}</p><div class="catalog-meta"><span>{total} {"處景點" if scene else "筆飲食選擇"}</span><span>13 個旅遊地區</span><span>{"中英名稱對照" if scene else "價格皆為兩人合計 NZD"}</span></div></section>'
 short_names={'cook':'庫克山','pukaki':'Pukaki','tekapo':'Tekapo','queenstown':'皇后鎮'}
 body+='<section class="area-navigation" id="area-nav" aria-label="依旅遊地區認識景點與美食"><div class="area-select-row"><label for="catalog-region">你想認識哪個地方？</label><select id="catalog-region"><option value="">全部地區</option>'+''.join(f'<option value="{x["id"]}">{e(x["englishName"])}｜{e(x["name"])}</option>' for x in meta['areas'])+'</select></div><div class="quick-areas" aria-label="常用地區">'+''.join(f'<button type="button" data-select-area="{id}" aria-pressed="false">{e(short_names.get(id,areas[id]["englishName"].replace(" / Kelvin Heights","")))}</button>' for id in meta['quickAreas'])+'</div><p class="area-select-hint">下拉選單含其他地區；選定後會一起介紹當地景點、美食與一個搭配組合。</p></section>'
 body+='<div id="area-overviews">'+''.join(area_panel(area,slug) for area in meta['areas'])+'</div>'
 body+='<section class="catalog-tools quick-tools" aria-label="搜尋與篩選"><div class="search-field"><label for="catalog-search">'+('搜尋景點' if scene else '搜尋美食')+'</label><input id="catalog-search" type="search" placeholder="搜尋中文、英文、特色或店名" autocomplete="off"></div><details class="refine-filters"><summary>更多條件 <span id="filter-count"></span></summary><div class="refine-fields">'
 if scene:
  body+='<label>想怎麼玩<select id="catalog-mode"><option value="">不限玩法</option><option value="view">少走路看景</option><option value="stroll">散步可分段</option><option value="hike">步道／有起伏</option><option value="activity">泡湯／觀星體驗</option></select></label><label>遊玩氣氛<select id="catalog-mood"><option value="">不限</option><option>較清幽</option><option>時段性清幽</option><option>熱門</option></select></label>'
 else:
  body+='<label>這餐想怎麼吃<select id="catalog-food-mode"><option value="">不限餐型</option><option value="meal">正餐／早午餐</option><option value="cafe">咖啡／點心</option><option value="takeaway">外帶簡餐</option><option value="grocery">採買／野餐補給</option></select></label><label>兩人預算分組<select id="catalog-budget"><option value="">不限預算</option><option value="low">估值上限 60 以內</option><option value="mid">估值上限 61–100</option><option value="high">估值上限超過 100</option></select></label><label class="check-field"><input type="checkbox" id="catalog-priority">原指南優先推薦</label>'
 body+='</div>'+('' if scene else '<p class="filter-explanation">預算分組依原估值的上限，不是保證報價。點心、輕食與正餐份量不同，請同時看卡片餐型。</p>')+'</details><button type="button" id="clear-filters" class="text-button">清除條件</button></section>'
 body+='<section class="catalog-listing" id="catalog-results"><div class="listing-heading"><div><h2 id="catalog-heading">精選先看</h2><p id="result-count" role="status" aria-live="polite"></p></div><div class="view-switch" role="group" aria-label="名單顯示方式"><button type="button" id="catalog-featured" aria-pressed="true">先看重點</button><button type="button" id="catalog-all" aria-pressed="false">完整名單</button></div></div><p class="catalog-help" id="catalog-help">依原指南挑選；搜尋會涵蓋完整內容。</p>'
 if not scene:body+='<p class="price-guide">兩人合計 NZD · M 菜單估算／B 預算估值，非保證報價。</p>'
 body+='<p id="no-results" class="empty-state" hidden>目前沒有符合的項目。可清除條件，或改看其他地區；同區搭配仍可參考上方總覽。</p><div class="card-grid quick-card-grid">'+''.join(card(item,slug) for item in items)+'</div></section>'
 refs=notes[slug]
 body+='<details class="catalog-reference"><summary>需要更多資料？查看原指南的預算、路線與補充說明</summary>'+refs['intro']+refs['reading']+'</details>'+refs['credits']+'<a class="back-to-areas" href="#area-nav">回到地區選擇 ↑</a></div>'
 config={'page':slug,'featured':featured,'areas':[{k:x[k] for k in ['id','name','englishName','featuredAttractions','featuredFoods']} for x in meta['areas']]}
 body+='<script type="application/json" id="catalog-config">'+json.dumps(config,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 p=ROOT/slug/'index.html';html=p.read_text(encoding='utf-8');prefix,tail=html.split('<main id="main">',1);_,suffix=tail.split('</main>',1)
 prefix=re.sub(r'<body[^>]*>',f'<body data-page="{slug}" data-catalog-version="2">',prefix)
 if '../assets/catalog.css' not in prefix:prefix=prefix.replace('</head>','<link rel="stylesheet" href="../assets/catalog.css"><script defer src="../assets/catalog.js"></script></head>')
 p.write_text(prefix+'<main id="main">'+body+'</main>'+suffix,encoding='utf-8')
for slug in ['attractions','food']:
 p=ROOT/slug/'index.html';html=p.read_text(encoding='utf-8')
 html=html.replace('<section class="area-navigation"','<a class="catalog-map-entry" href="../map/">在同一張地圖比較景點與美食 →</a><section class="area-navigation"',1)
 for area in meta['areas']:
  marker='<section class="area-panel" data-area-overview="'+area['id']+'" hidden>'
  html=html.replace(marker,marker+'<a class="area-map-link" href="../map/?area='+area['id']+'">在地圖看這區景點＋美食 →</a>',1)
 p.write_text(html,encoding='utf-8')
print('Built attractions and food catalogues with shared map links.')
