"""Chromium integration tests using local bytes at the production URL. External calls blocked."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
import json,re
R=Path(__file__).parent;ORIGIN='https://ateam1316-cpu.github.io';BASE=ORIGIN+'/south-island-guide/'
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':os.environ['SOUTH_CHROMIUM']} if os.getenv('SOUTH_CHROMIUM') else {}))
 errors=[];blocked=[]
 def routing(route):
  u=route.request.url.split('?')[0].split('#')[0]
  if not u.startswith(BASE):blocked.append(u);return route.abort()
  f=R/u[len(BASE):]
  if u.endswith('/'):f/='index.html'
  if not f.exists():return route.fulfill(status=404,body='missing')
  route.fulfill(path=str(f),content_type={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'}.get(f.suffix,'text/plain'))
 context=browser.new_context(viewport={'width':390,'height':844},has_touch=True)
 context.route('**/*',routing)
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def go(path):
  page.goto(BASE+path);page.wait_for_selector('body[data-ready=true]')
 def overflow():assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),page.url
 def count():return page.locator('#results>.place').count()
 go('explore/');assert count()==100
 page.locator('#region').select_option(label='特威澤爾');before=count();page.locator('#include-food').check();assert count()>before
 page.locator('#include-food').uncheck();page.locator('#region').select_option('')
 assert not page.evaluate('window.dataLayer')
 page.get_by_role('button',name='拒絕',exact=True).click();page.reload();page.wait_for_selector('body[data-ready=true]');assert not page.evaluate('window.dataLayer')
 page.get_by_role('button',name='使用統計設定 · 關閉',exact=True).click();page.get_by_role('button',name='允許',exact=True).click()
 assert page.evaluate('dataLayer.filter(a=>a[0]==="config").length')==1
 page.locator('#landscape').select_option('waterfall');assert count()>0 and count()<100
 page.locator('#walk').select_option('15');assert count()>=2
 ids=page.locator('#results>.place').evaluate_all('(es)=>es.map(e=>e.dataset.placeId)')
 nature=json.loads((R/'data/nature.json').read_text())['items'];lookup={x['id']:x for x in nature}
 assert all(lookup[i]['walkMinutes']<=15 and 'waterfall' in lookup[i]['tags'] for i in ids)
 page.locator('.base-options summary').click();page.get_by_role('button',name='清除篩選',exact=True).click();page.locator('#near-base').select_option('twizel');page.locator('#near-radius').select_option('25');assert 1<count()<30
 page.get_by_role('button',name='在地圖點住宿位置',exact=True).click();page.locator('#nature-map').click(position={'x':170,'y':140});assert page.locator('#near-base').input_value()=='custom'
 page.get_by_role('button',name='清除篩選',exact=True).click()
 for i in range(3):page.locator('#results>.place').nth(i).get_by_role('button',name='比較',exact=True).click()
 page.locator('#results>.place').nth(3).get_by_role('button',name='比較',exact=True).click();assert '最多' in page.locator('#notice').inner_text()
 page.get_by_role('button',name='比較 3',exact=True).click();assert page.locator('.compare-facts>article').count()==3;overflow();page.locator('#modal').get_by_role('button',name='關閉',exact=True).click()
 page.locator('#results>.place').first.get_by_role('button',name='介紹／位置').click();assert page.locator('#selected-place h3').inner_text()
 page.locator('#selected-place').get_by_role('button',name='＋ 加入行程').click();page.locator('#modal').get_by_role('button',name='確認加入行程').click();saved=json.loads(page.evaluate('localStorage.getItem("south-island-plan-v1")'));assert saved['days'][0]['items']
 data=page.evaluate('dataLayer.map(x=>Array.from(x))');assert any(x[0]=='event' and x[1]=='itinerary_add' for x in data)
 assert not any('note' in str(x) or '住宿位置' in str(x) for x in data)
 go('en/plan/');assert page.locator('.plan-card').count()>0;overflow()
 page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='New empty plan',exact=True).click();page.wait_for_selector('body[data-ready=true]');assert page.locator('.plan-card').count()==0
 page.locator('.plan-day').get_by_role('button',name='＋ Add place',exact=True).click();page.get_by_role('searchbox',name='Search nature places or food').fill('Thunder');page.locator('#modal').get_by_role('button',name='Add',exact=True).click();page.locator('#modal').get_by_role('button',name='Close',exact=True).click()
 page.locator('.plan-day').get_by_role('button',name='＋ Add place',exact=True).click();page.get_by_role('searchbox',name='Search nature places or food').fill('Fantail');page.locator('#modal').get_by_role('button',name='Add',exact=True).click();page.locator('#modal').get_by_role('button',name='Close',exact=True).click()
 assert page.locator('.plan-card').count()==2
 page.locator('.plan-card').first.get_by_label('Personal notes',exact=True).fill('<img src=x onerror=alert(1)>');page.locator('#plan-name').click()
 page.locator('.plan-card').first.get_by_role('button',name='Down',exact=True).click();assert page.locator('.plan-card').first.inner_text().find('Fantail')>=0
 page.set_viewport_size({'width':1440,'height':1400});page.locator('.plan-card').first.scroll_into_view_if_needed();page.locator('.plan-card').first.get_by_role('button',name='Drag to reorder').drag_to(page.locator('.plan-card').nth(1));assert page.locator('.plan-card').first.inner_text().find('Thunder')>=0
 page.set_viewport_size({'width':390,'height':1450});page.locator('.plan-card').first.evaluate('(e)=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-120)')
 page.wait_for_function('document.querySelectorAll(".plan-card")[1].getBoundingClientRect().top+35 < innerHeight-100')
 handle=page.locator('.plan-card').first.get_by_role('button',name='Drag to reorder').bounding_box();target=page.locator('.plan-card').nth(1).bounding_box()
 cdp=context.new_cdp_session(page);x=handle['x']+handle['width']/2;y=handle['y']+handle['height']/2;end=target['y']+35
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 for step in range(1,9):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+(end-y)*step/8}]})
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 page.wait_for_function('document.querySelector(".plan-card").textContent.includes("Fantail")')
 # Restore order for the cross-day backup checks.
 page.locator('.plan-card').first.get_by_role('button',name='Down',exact=True).click()
 page.get_by_role('button',name='＋ Add day',exact=True).click();page.locator('.plan-card').first.get_by_label('Move to another day',exact=True).select_option(index=1);assert page.locator('.plan-day').nth(1).locator('.plan-card').count()==1
 page.locator('.plan-day').first.get_by_role('button',name='Show order on map').click();assert page.locator('#plan-map .leaflet-marker-icon').count()==1
 with page.expect_download() as dl:page.get_by_role('button',name='Export JSON',exact=True).click()
 dest=Path('/tmp/south-plan-test.json');dl.value.save_as(dest);export=json.loads(dest.read_text());assert export['days'][1]['items'][0]['note']=='<img src=x onerror=alert(1)>'
 go('plan/');assert page.locator('.plan-card').count()==2;assert not page.locator('.plan-card img').count();overflow()
 # Import round trip and invalid input rejection without overwriting existing plan.
 page.once('dialog',lambda d:d.accept());page.locator('#import-file').set_input_files(str(dest));assert page.locator('.plan-card').count()==2
 raw=page.evaluate('localStorage.getItem("south-island-plan-v1")');bad=Path('/tmp/bad-south.json');bad.write_text('{"schemaVersion":1,"days":[]}');page.locator('#import-file').set_input_files(str(bad));assert raw==page.evaluate('localStorage.getItem("south-island-plan-v1")')
 # Legacy editor can consume new IDs and the same backup.
 page.goto(BASE+'planner/');page.wait_for_function('document.querySelectorAll(".plan-item").length===2');assert '無法讀取' not in page.locator('#planner-error').inner_text()
 go('en/explore/?tag=lake&walk=60');assert count()>0;assert not page.locator('#results').inner_text().find('官方')>=0
 for width in [360,375,650,1440]:page.set_viewport_size({'width':width,'height':850});overflow()
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path='/tmp/south-explore.png')
 go('en/places/n001/');assert page.get_by_role('heading',level=1).inner_text()=='Thunder Creek Falls';overflow()
 # No query values or personal notes appear in analytics.
 assert page.evaluate('dataLayer.find(x=>x[0]==="config")[2].page_location').endswith('/en/places/n001/')
 page.get_by_role('button',name='Analytics settings · On',exact=True).click();page.get_by_role('button',name='Decline',exact=True).click();page.wait_for_selector('body[data-ready=true]');assert not page.evaluate('window.dataLayer')
 assert not errors,errors
 print('Passed filters, map base selection, compare limit, bilingual add, reorder, drag, cross-day move, local persistence, malicious-text display, export/import, legacy compatibility, 4 widths, consent and withdrawal. External analytics and tiles blocked.')
 browser.close()
