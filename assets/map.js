(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const node = (tag, text, className) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (className) el.className = className; return el; };
  function button(text, onClick, className = 'button') { const el = node('button', text, className); el.type = 'button'; el.addEventListener('click', onClick); return el; }
  function anchor(text, href, className = '') { const el = node('a', text, className); el.href = href; if (/^https:\/\//.test(href)) { el.target = '_blank'; el.rel = 'noopener noreferrer'; } return el; }
  let catalog = [], catalogById, areas = new Map(), locations = new Map(), photos = new Map(), filtered = [], selectedId = '', subset = null, map, markerLayer, tileLayer, config, tileErrors = 0, searchTimer;
  const areaSelect = $('#map-area'), search = $('#map-search'), attractionCheck = $('#map-attractions'), foodCheck = $('#map-foods');
  const panel = $('#map-panel-content'), sidebar = $('#map-results'), panelTitle = $('#map-panel-title'), actions = $('#map-panel-actions');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getAreaName = item => areas.get(item.areaId)?.englishName || item.region;
  const hasLocation = item => locations.has(item.id);
  function updateUrl() {
    const url = new URL(location.href);
    if (areaSelect.value) url.searchParams.set('area', areaSelect.value); else url.searchParams.delete('area');
    const kind = attractionCheck.checked && foodCheck.checked ? '' : attractionCheck.checked ? 'attractions' : foodCheck.checked ? 'foods' : 'none';
    if (kind) url.searchParams.set('type', kind); else url.searchParams.delete('type');
    if (selectedId) url.searchParams.set('place', selectedId); else url.searchParams.delete('place');
    history.replaceState(null, '', url.pathname + url.search);
  }
  function setCount() {
    const placed = filtered.filter(hasLocation).length, a = filtered.filter(item => item.type === 'attraction').length;
    $('#map-count').textContent = `${filtered.length} 筆結果 · 景點 ${a}／美食 ${filtered.length - a} · ${placed} 筆地圖位置${placed < filtered.length ? '，其餘見名單' : ''}`;
  }
  function pointLabel(item) {
    const quality = locations.get(item.id)?.precision;
    return `${item.type === 'attraction' ? '景點' : '美食'}：${item.name}${['area','trail','street','approach'].includes(quality) ? '（範圍參考）' : quality === 'address' ? '（地址定位）' : ''}`;
  }
  function makeLegend(type) { const el = node('span', type === 'attraction' ? '景' : '食', 'legend-icon ' + (type === 'attraction' ? 'attraction' : 'food')); el.setAttribute('aria-hidden', 'true'); return el; }
  function fitResults(items = filtered) {
    if (!map) return;
    const points = items.filter(hasLocation).map(item => { const p = locations.get(item.id); return [p.lat, p.lng]; });
    if (points.length === 1) map.setView(points[0], 15, {animate: !reducedMotion});
    else if (points.length > 1) map.fitBounds(points, {padding: [35, 35], maxZoom: 16, animate: !reducedMotion});
  }
  function showList(items = filtered, heading = '地點名單') {
    sidebar.dataset.mode = 'list'; selectedId = ''; panelTitle.textContent = heading; $('#map-back').hidden = !subset; actions.hidden = true; actions.replaceChildren(); panel.replaceChildren();
    if (subset) panel.append(button('查看這個地區的全部結果', () => { subset = null; showList(); renderMarkers(); updateUrl(); }, 'text-button map-list-reset'));
    panel.append(node('p', items.length ? '點選名單或地圖標記，可看介紹、導航並加入行程。' : '沒有符合的地點。請改選地區、清除搜尋，或開啟景點／美食。', 'map-list-intro'));
    const list = node('div', undefined, 'map-item-list');
    items.forEach(item => {
      const row = button('', () => selectItem(item.id), 'map-list-item'); row.dataset.catalogId = item.id; row.setAttribute('aria-label', '查看' + pointLabel(item));
      const text = node('span', undefined, 'map-list-copy'); text.append(node('strong', item.name));
      text.append(node('small', getAreaName(item) + ' · ' + (item.type === 'food' ? '兩人 NZD ' + item.price : item.stay)));
      if (!hasLocation(item)) text.append(node('span', '座標待確認，可先查看介紹與導航', 'map-item-hint'));
      row.append(makeLegend(item.type), text); list.append(row);
    }); panel.append(list); panel.scrollTop = 0; updateUrl();
  }
  function fact(dl, label, value) { const block = node('div'); block.append(node('dt', label), node('dd', value)); dl.append(block); }
  function selectItem(id, options = {}) {
    const item = catalogById.get(id); if (!item) return;
    selectedId = id; sidebar.dataset.mode = 'detail'; panelTitle.textContent = item.type === 'attraction' ? '景點介紹' : '美食介紹'; $('#map-back').hidden = false; panel.replaceChildren(); actions.replaceChildren(); actions.hidden = false;
    const box = node('article', undefined, 'map-selected'); box.dataset.catalogId = id;
    box.append(node('p', getAreaName(item) + ' · ' + (item.type === 'food' ? '美食' : '景點'), 'map-kind-label'), node('h3', item.name));
    if (item.englishName || item.kind) box.append(node('p', item.englishName || item.kind, 'map-english'));
    box.append(node('p', item.description, 'map-description'));
    if (item.type === 'food') {
      const price = node('div', undefined, 'map-price'); price.append(node('small', `兩人合計 NZD · ${item.priceBasis}（原指南估值）`), node('strong', item.price)); box.append(price, node('p', '建議點法：' + item.order, 'map-description'));
    } else {
      const facts = node('dl', undefined, 'map-detail-facts'); fact(facts, '建議停留', item.stay); fact(facts, '出發基地／單程車程', item.base + ' · 約 ' + item.drive); box.append(facts);
    }
    const location = locations.get(id);
    if (!location) box.append(node('p', '此筆尚未確認座標，不在地圖上放置推測標記。可使用下方 Google Maps 對照入口。', 'map-location-note'));
    else if (location.note || location.precision !== 'point') box.append(node('p', location.note || '標記用於比較景區位置；請以導航與官方入口資訊為準。', 'map-location-note'));
    const detail = node('details'); detail.append(node('summary', '地址、玩法與現場提醒'));
    detail.append(node('p', '地址／入口：' + item.address));
    if (item.visit) detail.append(node('p', '玩法：' + item.visit)); if (item.access) detail.append(node('p', '進出提醒：' + item.access)); if (item.route) detail.append(node('p', '順路與供餐：' + item.route));
    box.append(detail);
    const links = node('div', undefined, 'map-detail-links'); links.append(anchor('完整介紹', '../' + item.pageUrl), anchor('官方／店家資訊 ↗', item.sourceUrl));
    if (location?.sourceUrl) links.append(anchor('位置資料來源 ↗', location.sourceUrl)); box.append(links); panel.append(box);
    const add = button('＋ 加入行程', () => { const url = new URL('../planner/', window.location.href); url.searchParams.set('add', id); window.location.href = url.href; }, 'button primary'); add.id = 'map-add-to-plan';
    // Keep actions visible while the longer introduction scrolls independently.
    actions.append(add, anchor('Google Maps ↗', item.mapUrl, 'button'));
    panel.scrollTop = 0; updateUrl();
    if (map && location && options.pan !== false) {
      const zoom = Math.max(map.getZoom(), 14); map.setView([location.lat, location.lng], zoom, {animate: !reducedMotion});
    }
    renderMarkers();
    if (options.focus !== false) {
      panelTitle.focus({preventScroll: true});
      if (sidebar.getBoundingClientRect().bottom > innerHeight) sidebar.scrollIntoView({block: 'end', behavior: reducedMotion ? 'auto' : 'smooth'});
    }
  }
  function clusterPoints(items) {
    const zoom = map.getZoom(), positioned = items.filter(hasLocation).map(item => ({item, location: locations.get(item.id), pixel: map.project([locations.get(item.id).lat, locations.get(item.id).lng], zoom)}));
    const parents = positioned.map((_, i) => i); const find = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const radius = matchMedia('(max-width:650px)').matches ? 48 : 43;
    for (let i = 0; i < positioned.length; i++) for (let j = 0; j < i; j++) {
      if (positioned[i].pixel.distanceTo(positioned[j].pixel) < radius) { const x = find(i), y = find(j); if (x !== y) parents[x] = y; }
    }
    const groups = new Map(); positioned.forEach((point, i) => { const key = find(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(point); }); return [...groups.values()];
  }
  function renderMarkers() {
    if (!map || !markerLayer) return;
    markerLayer.clearLayers();
    for (const points of clusterPoints(filtered)) {
      const items = points.map(point => point.item), cluster = points.length > 1, single = items[0];
      const lat = points.reduce((sum, p) => sum + p.location.lat, 0) / points.length, lng = points.reduce((sum, p) => sum + p.location.lng, 0) / points.length;
      const scenic = items.filter(item => item.type === 'attraction').length;
      const mobile = matchMedia('(max-width:650px)').matches, size = cluster ? mobile ? 46 : 44 : mobile ? 40 : 36;
      const cls = cluster ? 'pin-cluster ' + (scenic === points.length ? 'pin-attraction-only' : scenic === 0 ? 'pin-food-only' : '') : (single.type === 'food' ? 'pin-food' : 'pin-attraction');
      const selected = items.some(item => item.id === selectedId) ? ' pin-selected' : '';
      const reference = !cluster && ['area','trail','street','approach'].includes(locations.get(single.id)?.precision) ? ' pin-reference' : '';
      const icon = L.divIcon({className: 'travel-marker' + (cluster ? ' travel-cluster' : ''), html: `<span class="pin ${cls}${selected}${reference}" aria-hidden="true">${cluster ? points.length : single.type === 'food' ? '食' : '景'}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2]});
      const label = cluster ? `查看附近 ${points.length} 個地點：景點 ${scenic}、美食 ${points.length - scenic}` : pointLabel(single);
      const marker = L.marker([lat, lng], {icon, keyboard: true, title: label, alt: label, riseOnHover: true});
      const activate = () => {
        if (!cluster) { selectItem(single.id); return; }
        subset = items; showList(items, '這裡有 ' + items.length + ' 個地點'); panelTitle.focus({preventScroll: true});
        if (map.getZoom() < 15) fitResults(items);
      };
      marker.on('click', activate);
      const tooltip = node('span', label); marker.bindTooltip(tooltip, {direction: 'top', offset: [0, -12]}); marker.addTo(markerLayer);
      const markerElement = marker.getElement();
      markerElement?.setAttribute('aria-label', label); markerElement?.setAttribute('data-map-ids', items.map(item => item.id).join(','));
      markerElement?.setAttribute('role', 'button');
      markerElement?.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); activate(); }
      });
    }
  }
  function filter(options = {}) {
    const q = normalize(search.value.trim());
    filtered = catalog.filter(item => (!areaSelect.value || item.areaId === areaSelect.value) && (item.type === 'attraction' ? attractionCheck.checked : foodCheck.checked) && (!q || normalize([item.name, item.englishName, item.kind, item.description, item.address, getAreaName(item)].filter(Boolean).join(' ')).includes(q)));
    subset = null; selectedId = ''; setCount(); showList(); renderMarkers(); if (options.fit !== false) fitResults(); updateUrl();
  }
  $('#map-back').addEventListener('click', () => { subset = null; showList(); renderMarkers(); });
  areaSelect.addEventListener('change', () => { search.value = ''; filter(); });
  [attractionCheck, foodCheck].forEach(input => input.addEventListener('change', () => filter()));
  search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => filter(), 150); });
  $('#map-fit').addEventListener('click', () => fitResults());
  $('#map-retry-tiles').addEventListener('click', () => { if (!tileLayer) { window.location.reload(); return; } tileErrors = 0; $('#map-load-error').hidden = true; tileLayer.redraw(); });
  async function json(url) { const response = await fetch(url); if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }
  async function start() {
    try {
      const [a, f, areaData, mapData] = await Promise.all([json('../data/attractions.json'), json('../data/foods.json'), json('../data/areas.json'), json('../data/map-points.json')]);
      catalog = [...a.items, ...f.items]; catalogById = new Map(catalog.map(item => [item.id, item])); areas = new Map(areaData.areas.map(area => [area.id, area])); config = mapData;
      locations = new Map(mapData.points.filter(point => Number.isFinite(point.lat) && Number.isFinite(point.lng) && point.lat > -47 && point.lat < -42 && point.lng > 167 && point.lng < 172 && catalogById.has(point.catalogId)).map(point => [point.catalogId, point]));
      areaData.areas.forEach(area => { const option = node('option', area.englishName + '｜' + area.name); option.value = area.id; areaSelect.append(option); });
      const params = new URLSearchParams(location.search), incoming = params.get('place');
      if (areas.has(params.get('area'))) areaSelect.value = params.get('area');
      const type = params.get('type'); if (type === 'attractions') foodCheck.checked = false; else if (type === 'foods') attractionCheck.checked = false; else if (type === 'none') { attractionCheck.checked = false; foodCheck.checked = false; }
      if (window.L) {
        map = L.map('travel-map', {scrollWheelZoom: false, minZoom: 7, maxZoom: 18, zoomControl: true, preferCanvas: true, zoomAnimation: !reducedMotion, fadeAnimation: !reducedMotion, markerZoomAnimation: !reducedMotion}).setView([-44.6, 169.5], 8);
        markerLayer = L.layerGroup().addTo(map);
        tileLayer = L.tileLayer(config.tileUrl || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, updateWhenIdle: true, updateWhenZooming: false, keepBuffer: 1, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}).addTo(map);
        tileLayer.on('tileerror', () => { tileErrors++; if (tileErrors >= 2) $('#map-load-error').hidden = false; });
        map.on('zoomend', renderMarkers); map.on('resize', renderMarkers);
        const observer = new ResizeObserver(() => map.invalidateSize({pan: false})); observer.observe($('#travel-map'));
      } else { $('#map-load-error').hidden = false; $('#map-load-error p').textContent = '互動地圖未能載入，仍可使用地點名單查看介紹並加入行程。'; }
      filter();
      if (incoming && catalogById.has(incoming)) {
        const target = catalogById.get(incoming); areaSelect.value = target.areaId; attractionCheck.checked = true; foodCheck.checked = true; filter({fit: false}); selectItem(incoming, {focus: false});
      }
      $('#map-loading').hidden = true;
      const unknown = catalog.length - locations.size;
      $('#map-data-note').textContent = `位置資料 © OpenStreetMap contributors，依 ODbL 提供。${unknown ? unknown + ' 筆座標待確認，仍可在名單中查看。' : ''}步道入口與餐車位置以官方及現場資訊為準。`;
    } catch (error) {
      $('#map-loading').hidden = true; $('#map-count').textContent = '地點資料載入失敗'; panel.replaceChildren(node('p', '請確認網路後重新整理，或先使用景點／美食頁面。', 'map-empty')); $('#map-load-error').hidden = false;
      $('#map-load-error p').textContent = '地圖資料暫時無法讀取。可先從景點或美食頁面加入行程。';
    }
  }
  start();
})();
