(() => {
  'use strict';
  const STORAGE_KEY = 'south-island-plan-v1';
  const MAX_DAYS = 60, MAX_ITEMS = 1000, MAX_FILE_SIZE = 1024 * 1024;
  const $ = selector => document.querySelector(selector);
  const clone = value => JSON.parse(JSON.stringify(value));
  const uid = () => 'p-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined && text !== null) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function button(text, action, className = 'button') {
    const element = node('button', text, className);
    element.type = 'button'; element.addEventListener('click', action); return element;
  }
  function anchor(text, href, className) {
    const element = node('a', text, className); element.href = href;
    if (/^https:\/\//.test(href)) { element.target = '_blank'; element.rel = 'noopener noreferrer'; }
    return element;
  }
  function field(label, type, value, onInput, maxLength = 1000) {
    const wrapper = node('label', label);
    const input = node(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') input.type = type;
    input.value = value; input.maxLength = maxLength;
    input.addEventListener('input', () => onInput(input.value.slice(0, maxLength)));
    wrapper.append(input); return wrapper;
  }
  let state, template, catalog = [], byId, pickerDayId, storageAvailable = true, currentPickerFocus, lastSavedValue = null, areaById = new Map(), activeBundle = [];
  const placeRegion = place => areaById.get(place.areaId)?.englishName || place.region;
  const errorPanel = $('#planner-error');
  function report(message) { errorPanel.textContent = message; errorPanel.hidden = !message; }
  function save() {
    try {
      if (localStorage.getItem(STORAGE_KEY) !== lastSavedValue) {
        $('#save-status').textContent = '另一分頁已有新版，請先匯出目前行程';
        report('另一個分頁已修改行程。目前修改仍在這個頁面，未覆蓋另一分頁的資料；請先匯出目前版本，再重新整理。');
        updateSummary();
        return;
      }
      const serialized = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, serialized);
      lastSavedValue = serialized;
      storageAvailable = true;
      $('#save-status').textContent = '已儲存在此瀏覽器 · ' + new Date().toLocaleTimeString('zh-TW', {hour: '2-digit', minute: '2-digit'});
    } catch {
      storageAvailable = false;
      $('#save-status').textContent = '無法寫入瀏覽器，請匯出 JSON 保存';
      report('瀏覽器儲存空間不足或已停用。修改仍保留在這個頁面，離開前請匯出 JSON。');
    }
    updateSummary();
  }
  function string(value, name, limit, fallback = '') {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || value.length > limit) throw new Error(`${name}格式不正確，或超過 ${limit} 字。`);
    return value;
  }
  function validDate(value) {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }
  function validate(raw) {
    if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.days) || raw.days.length < 1 || raw.days.length > MAX_DAYS) throw new Error('請匯入本編輯器匯出的 JSON；行程需有 1–60 天，schemaVersion 必須為 1。');
    const result = {schemaVersion: 1, name: string(raw.name, '行程名稱', 100, '我的南島行程'), startDate: string(raw.startDate, '出發日期', 10), days: []};
    if (!validDate(result.startDate)) throw new Error('出發日期不是有效的 YYYY-MM-DD 日期。');
    let total = 0; const ids = new Set();
    function itemId(value) {
      const id = typeof value === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(value) ? value : uid();
      if (ids.has(id)) throw new Error('檔案包含重複的項目 ID。');
      ids.add(id); return id;
    }
    for (const day of raw.days) {
      if (!day || !Array.isArray(day.items)) throw new Error('每日行程必須包含 items 陣列。');
      const newDay = {id: itemId(day.id), title: string(day.title, '每日主題', 150, '自由安排'), base: string(day.base, '出發基地', 100), note: string(day.note, '每日備註', 3000), items: []};
      for (const item of day.items) {
        if (!item || typeof item.catalogId !== 'string' || !byId.has(item.catalogId)) throw new Error('檔案包含資料庫中不存在的景點或美食 ID。');
        const time = string(item.time, '時間', 5);
        if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('項目時間必須是 HH:MM。');
        newDay.items.push({id: itemId(item.id), catalogId: item.catalogId, time, note: string(item.note, '項目備註', 3000), descriptionOverride: string(item.descriptionOverride, '介紹', 4000)});
        total++; if (total > MAX_ITEMS) throw new Error('一份行程最多可保存 1000 個項目。');
      }
      result.days.push(newDay);
    }
    return result;
  }
  function displayDate(index) {
    if (!state.startDate) return '';
    const d = new Date(state.startDate + 'T12:00:00'); d.setDate(d.getDate() + index);
    return d.toLocaleDateString('zh-TW', {month: 'numeric', day: 'numeric', weekday: 'short'});
  }
  function updateSummary() {
    const items = state.days.flatMap(day => day.items);
    const attractionCount = items.filter(item => byId.get(item.catalogId).type === 'attraction').length;
    $('#plan-summary').textContent = `${state.days.length} 天 · ${attractionCount} 個景點 · ${items.length - attractionCount} 筆美食`;
    $('#add-day').disabled = state.days.length >= MAX_DAYS;
  }
  function renderNav() {
    const nav = $('#planner-day-nav'); nav.replaceChildren();
    state.days.forEach((day, index) => {
      const a = anchor('', '#plan-' + day.id);
      a.append(node('small', 'DAY ' + String(index + 1).padStart(2, '0')), node('span', day.title || '自由安排'));
      nav.append(a);
    });
  }
  function confirmChange(title, message, accept = '確定') {
    const dialog = $('#confirm-dialog');
    $('#confirm-title').textContent = title; $('#confirm-message').textContent = message; $('#confirm-accept').textContent = accept;
    return new Promise(resolve => {
      let resolved = false;
      const finish = value => {
        if (resolved) return; resolved = true;
        $('#confirm-accept').onclick = null; $('#confirm-cancel').onclick = null;
        dialog.removeEventListener('cancel', cancel); dialog.close(); resolve(value);
      };
      const cancel = event => { event.preventDefault(); finish(false); };
      $('#confirm-accept').onclick = () => finish(true);
      $('#confirm-cancel').onclick = () => finish(false);
      dialog.addEventListener('cancel', cancel); dialog.showModal();
    });
  }
  function scrollToDay(id) {
    document.getElementById('plan-' + id)?.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  function reorderDay(index, delta) {
    const target = index + delta; if (target < 0 || target >= state.days.length) return;
    const day = state.days.splice(index, 1)[0]; state.days.splice(target, 0, day); save(); render(); scrollToDay(day.id);
  }
  async function deleteDay(day) {
    if (state.days.length <= 1) return;
    if (!await confirmChange('刪除這一天？', '這一天的景點、美食與備註也會從目前行程移除。可先匯出 JSON 備份。', '刪除這一天')) return;
    state.days = state.days.filter(value => value.id !== day.id); save(); render();
  }
  function reorderItem(day, index, delta) {
    const target = index + delta; if (target < 0 || target >= day.items.length) return;
    const item = day.items.splice(index, 1)[0]; day.items.splice(target, 0, item); save(); render();
    document.getElementById('item-' + item.id)?.scrollIntoView({block: 'nearest'});
  }
  function moveItem(day, item, targetId) {
    const target = state.days.find(value => value.id === targetId); if (!target || target === day) return;
    day.items = day.items.filter(value => value.id !== item.id); target.items.push(item); save(); render();
    window.travelToast(`已移至第 ${state.days.indexOf(target) + 1} 天`); scrollToDay(target.id);
  }
  function renderItem(day, item, index) {
    const place = byId.get(item.catalogId); const card = node('article', null, 'plan-item'); card.id = 'item-' + item.id; card.dataset.catalogId = item.catalogId;
    const top = node('div', null, 'plan-item-top'); const info = node('div');
    info.append(node('span', `${place.type === 'food' ? '美食' : '景點'} · ${placeRegion(place)}`, 'small'), node('h3', place.name));
    if (place.englishName) info.append(node('p', place.englishName, 'small'));
    if (place.price) info.append(node('p', `兩人 NZD ${place.price} · ${place.priceBasis}`, 'small'));
    const controls = node('div', null, 'item-controls');
    const up = button('↑', () => reorderItem(day, index, -1)); up.disabled = index === 0; up.setAttribute('aria-label', '將 ' + place.name + ' 上移');
    const down = button('↓', () => reorderItem(day, index, 1)); down.disabled = index === day.items.length - 1; down.setAttribute('aria-label', '將 ' + place.name + ' 下移');
    const remove = button('移除', async () => {
      if (!await confirmChange('移除這個項目？', `將「${place.name}」從這一天移除，其他日的相同地點仍會保留。`, '移除')) return;
      day.items = day.items.filter(value => value.id !== item.id); save(); render();
    }); remove.setAttribute('aria-label', '移除 ' + place.name);
    controls.append(up, down, remove); top.append(info, controls); card.append(top);
    const edit = node('div', null, 'item-edit-grid');
    const time = field('時間（選填）', 'time', item.time, value => { item.time = value; save(); }, 5);
    const move = node('label', '移到其他天'); const select = node('select'); select.setAttribute('aria-label', '移到其他天');
    state.days.forEach((d, i) => { const opt = node('option', `第 ${i + 1} 天 · ${d.title}`); opt.value = d.id; opt.selected = d.id === day.id; select.append(opt); });
    select.addEventListener('change', () => moveItem(day, item, select.value)); move.append(select);
    const note = field('這一站的備註', 'textarea', item.note, value => { item.note = value; save(); }, 3000); note.className = 'item-note-field';
    edit.append(time, move, note); card.append(edit);
    const details = node('details'); details.append(node('summary', '景點介紹與行程副本'));
    const description = field('介紹（只修改這份行程的副本）', 'textarea', item.descriptionOverride || place.description, value => { item.descriptionOverride = value === place.description ? '' : value; save(); }, 4000);
    details.append(description);
    if (place.visit) details.append(node('p', '建議玩法：' + place.visit));
    if (place.access) details.append(node('p', '進出提醒：' + place.access));
    if (place.order) details.append(node('p', '建議點法：' + place.order));
    if (place.route) details.append(node('p', '順路安排：' + place.route));
    details.append(node('p', '地址／入口：' + place.address));
    const links = node('div', null, 'card-links'); links.append(anchor('Google Maps ↗', place.mapUrl), anchor('完整介紹', '../' + place.pageUrl), anchor('原始資料 ↗', place.sourceUrl)); details.append(links); card.append(details);
    return card;
  }
  function render() {
    $('#plan-name').value = state.name; $('#plan-date').value = state.startDate;
    const container = $('#plan-days'); container.replaceChildren();
    state.days.forEach((day, index) => {
      const section = node('section', null, 'plan-day'); section.id = 'plan-' + day.id;
      const header = node('div', null, 'plan-day-header'); const heading = node('div'); heading.append(node('h2', '第 ' + (index + 1) + ' 天'), node('span', displayDate(index), 'plan-day-date'));
      const tools = node('div', null, 'day-tools');
      const up = button('前移一天', () => reorderDay(index, -1)); up.disabled = index === 0;
      const down = button('後移一天', () => reorderDay(index, 1)); down.disabled = index === state.days.length - 1;
      const remove = button('刪除這天', () => deleteDay(day)); remove.disabled = state.days.length === 1;
      tools.append(up, down, remove); header.append(heading, tools); section.append(header);
      const fields = node('div', null, 'day-fields');
      fields.append(field('當日主題', 'text', day.title, value => { day.title = value; save(); renderNav(); }, 150), field('出發基地／住宿區', 'text', day.base, value => { day.base = value; save(); }, 100));
      const note = field('當日安排與備註', 'textarea', day.note, value => { day.note = value; save(); }, 3000); note.className = 'day-note-field'; fields.append(note); section.append(fields);
      const items = node('div', null, 'day-items');
      if (!day.items.length) items.append(node('p', '還沒有安排。從資料庫選取一處景點或一餐美食。', 'small'));
      day.items.forEach((item, i) => items.append(renderItem(day, item, i)));
      section.append(items, button('＋ 從資料庫加入景點或美食', event => openPicker(day.id, '', event.currentTarget), 'button primary'));
      container.append(section);
    });
    renderNav(); updateSummary();
  }
  const picker = $('#catalog-dialog');
  const bundlePanel = node('section', null, 'bundle-panel'); bundlePanel.id = 'bundle-panel'; bundlePanel.hidden = true;
  const bundleText = node('p');
  const bundleAdd = button('加入整組', () => {
    const day = state.days.find(value => value.id === pickerDayId); if (!day) return;
    const additions = activeBundle.filter(id => !day.items.some(item => item.catalogId === id));
    if (!additions.length) { window.travelToast('這一組已在這一天的行程裡。'); return; }
    if (state.days.flatMap(value => value.items).length + additions.length > MAX_ITEMS) { window.travelToast('一份行程最多 1000 個項目。'); return; }
    additions.forEach(id => day.items.push({id: uid(), catalogId: id, time: '', note: '', descriptionOverride: ''}));
    save(); render(); closePicker(); scrollToDay(day.id); window.travelToast(`已將 ${additions.length} 站加入第 ${state.days.indexOf(day) + 1} 天。`);
  }, 'button primary'); bundleAdd.id = 'add-bundle';
  const browseAll = button('改為瀏覽全部資料庫', () => { activeBundle = []; bundlePanel.hidden = true; $('#picker-type').value = ''; $('#picker-region').value = ''; $('#picker-search').value = ''; renderPicker(); }, 'text-button');
  bundlePanel.append(bundleText, bundleAdd, browseAll); $('.picker-tools').before(bundlePanel);
  const dayLabel = node('label', '加入哪一天'); const daySelect = node('select'); daySelect.id = 'picker-day'; dayLabel.append(daySelect); $('.picker-tools').prepend(dayLabel);
  daySelect.addEventListener('change', () => { pickerDayId = daySelect.value; updatePickerTitle(); updateBundle(); });
  function updateBundle() {
    bundlePanel.hidden = !activeBundle.length; if (!activeBundle.length) return;
    const day = state.days.find(value => value.id === pickerDayId); const index = state.days.indexOf(day);
    bundleText.textContent = '這個搭配組合：' + activeBundle.map(id => byId.get(id).name).join(' → ') + '。已在這一天的相同項目會略過。';
    bundleAdd.textContent = `把整組 ${activeBundle.length} 站加入第 ${index + 1} 天`;
    bundleAdd.disabled = activeBundle.every(id => day.items.some(item => item.catalogId === id));
  }
  function updatePickerTitle() {
    const index = state.days.findIndex(day => day.id === pickerDayId); $('#picker-title').textContent = '加入第 ' + (index + 1) + ' 天';
  }
  function openPicker(dayId, pendingId = '', trigger, bundleIds = []) {
    pickerDayId = dayId; currentPickerFocus = trigger; activeBundle = bundleIds;
    daySelect.replaceChildren(); state.days.forEach((day, i) => { const option = node('option', '第 ' + (i + 1) + ' 天 · ' + day.title); option.value = day.id; option.selected = day.id === dayId; daySelect.append(option); });
    $('#picker-type').value = ''; $('#picker-region').value = ''; $('#picker-search').value = pendingId && byId.has(pendingId) ? byId.get(pendingId).name : '';
    updatePickerTitle(); updateBundle(); renderPicker(); picker.showModal(); if (activeBundle.length) daySelect.focus(); else $('#picker-search').focus();
  }
  function closePicker() { picker.close(); currentPickerFocus?.focus(); }
  $('#close-picker').addEventListener('click', closePicker);
  function renderPicker() {
    const query = normalize($('#picker-search').value.trim()); const type = $('#picker-type').value; const region = $('#picker-region').value;
    const candidates = activeBundle.length ? activeBundle.map(id => byId.get(id)) : catalog;
    const results = candidates.filter(place => (!type || place.type === type) && (!region || place.areaId === region) && (!query || normalize([place.name, place.englishName, place.region, placeRegion(place), place.description, place.address, place.kind].filter(Boolean).join(' ')).includes(query)));
    $('#picker-count').textContent = `顯示 ${results.length} / ${candidates.length} 筆。${activeBundle.length ? '可一次加入整組，也能逐一挑選。' : '加入後可繼續選取，也可關閉視窗調整。'}`;
    const container = $('#picker-results'); container.replaceChildren();
    if (!results.length) container.append(node('p', '找不到符合的景點或美食，試試其他關鍵字。', 'picker-empty'));
    results.forEach(place => {
      const card = node('article', null, 'picker-card'); card.dataset.catalogId = place.id;
      card.append(node('p', `${place.type === 'food' ? '美食' : '景點'} · ${placeRegion(place)}`, 'small'), node('h3', place.name));
      if (place.englishName) card.append(node('p', place.englishName, 'small'));
      if (place.price) card.append(node('p', `兩人 NZD ${place.price} · ${place.priceBasis}`, 'small'));
      if (place.stay) card.append(node('p', `停留 ${place.stay} · ${place.base} 出發約 ${place.drive}`, 'small'));
      card.append(node('p', place.description));
      const details = node('details'); details.append(node('summary', '查看玩法與地址'));
      for (const key of ['visit', 'access', 'order', 'route']) if (place[key]) details.append(node('p', place[key]));
      details.append(node('p', place.address));
      const links = node('div', null, 'card-links'); links.append(anchor('完整介紹', '../' + place.pageUrl), anchor('Google Maps ↗', place.mapUrl)); details.append(links); card.append(details);
      card.append(button('＋ 加入這一天', () => {
        if (state.days.flatMap(day => day.items).length >= MAX_ITEMS) { window.travelToast('一份行程最多 1000 個項目。'); return; }
        const day = state.days.find(value => value.id === pickerDayId);
        if (!day) return;
        day.items.push({id: uid(), catalogId: place.id, time: '', note: '', descriptionOverride: ''});
        save(); render(); updateBundle(); window.travelToast(`已將「${place.name}」加入第 ${state.days.indexOf(day) + 1} 天`);
      }, 'button primary'));
      container.append(card);
    });
  }
  ['picker-type', 'picker-region'].forEach(id => $('#' + id).addEventListener('change', renderPicker)); $('#picker-search').addEventListener('input', renderPicker);
  $('#plan-name').addEventListener('input', event => { state.name = event.target.value.slice(0, 100); save(); });
  $('#plan-date').addEventListener('change', event => { const value = event.target.value; if (validDate(value)) { state.startDate = value; save(); render(); } });
  $('#add-day').addEventListener('click', () => {
    if (state.days.length >= MAX_DAYS) return;
    const day = {id: uid(), title: '自由安排', base: '', note: '', items: []}; state.days.push(day); save(); render(); scrollToDay(day.id);
  });
  $('#new-plan').addEventListener('click', async () => {
    if (!await confirmChange('建立空白行程？', '目前行程會被空白行程取代；需要保留時請先匯出 JSON。', '建立空白行程')) return;
    state = {schemaVersion: 1, name: '我的南島行程', startDate: '', days: [{id: uid(), title: '自由安排', base: '', note: '', items: []}]}; save(); render();
  });
  $('#restore-template').addEventListener('click', async () => {
    if (!await confirmChange('載入 16 天範例？', '目前行程會被公開範例取代；需要保留時請先匯出 JSON。', '載入範例')) return;
    state = clone(template); save(); render(); window.travelToast('已載入 16 天公開範例。');
  });
  $('#export-plan').addEventListener('click', () => {
    const file = {schemaVersion: 1, name: state.name, startDate: state.startDate, days: clone(state.days), exportedAt: new Date().toISOString()};
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], {type: 'application/json;charset=utf-8'}));
    const a = anchor('', url); a.download = 'south-island-my-plan.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    window.travelToast('已匯出 JSON，請保留下載檔案作為備份。');
  });
  $('#import-plan').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try {
      if (file.size > MAX_FILE_SIZE) throw new Error('JSON 檔案需小於 1 MB。');
      const imported = validate(JSON.parse(await file.text()));
      if (!await confirmChange('匯入這份行程？', `「${imported.name}」共有 ${imported.days.length} 天，會取代目前行程。`, '匯入')) return;
      state = imported; report(''); save(); render(); window.travelToast('行程已匯入，並儲存在此瀏覽器。');
    } catch (error) { report('無法匯入：' + (error instanceof SyntaxError ? 'JSON 格式不正確。' : error.message)); }
  });
  function renderPrint() {
    document.getElementById('print-plan-view')?.remove();
    const view = node('section', null, 'print-only'); view.id = 'print-plan-view'; view.append(node('h1', state.name || '我的南島行程'));
    if (state.startDate) view.append(node('p', '出發日期：' + state.startDate));
    state.days.forEach((day, index) => {
      const block = node('section', null, 'print-day'); block.append(node('h2', `第 ${index + 1} 天 ${displayDate(index)} · ${day.title}`));
      if (day.base) block.append(node('p', '基地：' + day.base)); if (day.note) block.append(node('p', day.note));
      day.items.forEach(item => {
        const place = byId.get(item.catalogId); const part = node('article');
        part.append(node('h3', `${item.time ? item.time + ' ' : ''}${place.name}${place.englishName ? ' / ' + place.englishName : ''}`));
        part.append(node('p', item.descriptionOverride || place.description));
        if (place.price) part.append(node('p', `兩人 NZD ${place.price} · ${place.priceBasis}`));
        part.append(node('p', place.address)); if (item.note) part.append(node('p', '備註：' + item.note)); block.append(part);
      }); view.append(block);
    }); $('#main').append(view);
  }
  $('#print-plan').addEventListener('click', () => { renderPrint(); window.print(); });
  window.addEventListener('beforeprint', () => { if (state) renderPrint(); });
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) report('另一個分頁已修改這份行程。先匯出目前版本，再重新整理以載入最新資料，避免覆蓋。');
  });
  async function start() {
    try {
      const urls = ['../data/attractions.json', '../data/foods.json', '../data/itinerary-template.json', '../data/areas.json','../data/nature.json'];
      const [attractions, foods, original, areaData, natureData] = await Promise.all(urls.map(async url => { const response = await fetch(url); if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }));
      areaById = new Map(areaData.areas.map(area => [area.id, area]));
      catalog = [...attractions.items, ...foods.items, ...natureData.items.filter(p=>!attractions.items.some(a=>a.id===p.id)).map(p=>({id:p.id,type:'attraction',name:p.name.zh,englishName:p.name.en,description:p.description.zh,region:p.region.en,areaId:'',stay:p.walkMinutes+' 分鐘',access:p.access.zh,sourceUrl:p.sourceUrl,mapUrl:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name.en+' New Zealand')}))]; byId = new Map(catalog.map(place => [place.id, place])); template = validate(original);
      let saved = null;
      try { saved = localStorage.getItem(STORAGE_KEY); lastSavedValue = saved; } catch { storageAvailable = false; }
      if (saved) {
        try { state = validate(JSON.parse(saved)); $('#save-status').textContent = '已載入此瀏覽器的行程'; }
        catch { state = clone(template); $('#save-status').textContent = '已暫時載入公開範例'; report('原儲存資料的格式無法讀取，先顯示範例，尚未覆寫舊資料。'); }
      } else {
        state = clone(template); $('#save-status').textContent = storageAvailable ? '已載入公開範例 · 修改後自動保存' : '無法使用瀏覽器儲存，請匯出備份';
      }
      areaData.areas.forEach(area => { const option = node('option', area.englishName + '｜' + area.name); option.value = area.id; $('#picker-region').append(option); });
      render();
      const params = new URLSearchParams(location.search); const addId = params.get('add'); const bundle = params.get('bundle');
      if (addId || bundle) {
        const cleanUrl = new URL(location.href); cleanUrl.searchParams.delete('add'); cleanUrl.searchParams.delete('bundle'); history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
        if (bundle) {
          const ids = [...new Set(bundle.split(','))];
          if (ids.length > 0 && ids.length <= 10 && ids.every(id => byId.has(id))) openPicker(state.days[0].id, '', undefined, ids);
          else report('這個搭配組合的資料不完整，請從資料庫重新選取。');
        } else if (byId.has(addId)) openPicker(state.days[0].id, addId);
        else report('找不到指定的景點或美食，請從資料庫重新選取。');
      }
    } catch (error) {
      $('#save-status').textContent = '資料尚未載入'; report('無法讀取行程資料。請確認網路連線並重新整理。' + (location.protocol === 'file:' ? ' 本機使用時請透過 HTTP 伺服器開啟。' : ''));
      document.querySelectorAll('.planner-toolbar button,.plan-actions button').forEach(control => { control.disabled = true; });
    }
  }
  start();
})();
