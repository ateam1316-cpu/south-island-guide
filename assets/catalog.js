(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const config = JSON.parse($('#catalog-config').textContent);
  const areas = new Map(config.areas.map(area => [area.id, area]));
  const scene = config.page === 'attractions';
  const cards = [...document.querySelectorAll('.catalog-card')];
  const byId = new Map(cards.map(card => [card.id, card]));
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const texts = new Map(cards.map(card => [card, normalize(card.textContent)]));
  const region = $('#catalog-region'), search = $('#catalog-search');
  const mode = $('#catalog-mode'), mood = $('#catalog-mood');
  const foodMode = $('#catalog-food-mode'), budget = $('#catalog-budget'), priority = $('#catalog-priority');
  let showAll = false;
  function filterCount() { return [mode?.value, mood?.value, foodMode?.value, budget?.value, priority?.checked].filter(Boolean).length; }
  function updateUrl(keepHash = false) {
    const url = new URL(location.href);
    if (region.value) url.searchParams.set('area', region.value); else url.searchParams.delete('area');
    if (!keepHash) url.hash = '';
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  function render(options = {}) {
    const area = areas.get(region.value), q = normalize(search.value.trim());
    const preferred = area ? area[scene ? 'featuredAttractions' : 'featuredFoods'] : config.featured;
    const useAll = showAll || Boolean(q) || filterCount() > 0;
    let count = 0, inArea = 0;
    cards.forEach(card => {
      const matchesArea = !area || card.dataset.area === area.id;
      if (matchesArea) inArea++;
      const visible = matchesArea && (useAll || preferred.includes(card.id)) && (!q || texts.get(card).includes(q)) && (!mode?.value || card.dataset.mode === mode.value) && (!mood?.value || card.dataset.mood === mood.value) && (!foodMode?.value || card.dataset.foodModes.split(' ').includes(foodMode.value)) && (!budget?.value || card.dataset.budget === budget.value) && (!priority?.checked || card.dataset.priority === 'true');
      card.hidden = !visible; if (visible) count++;
    });
    document.querySelectorAll('[data-area-overview]').forEach(panel => { panel.hidden = panel.dataset.areaOverview !== region.value; });
    document.querySelectorAll('[data-select-area]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.selectArea === region.value)));
    $('#catalog-featured').setAttribute('aria-pressed', String(!useAll));
    $('#catalog-all').setAttribute('aria-pressed', String(useAll));
    $('#catalog-heading').textContent = area ? `${area.name} · ${useAll ? '完整名單' : '精選'}` : useAll ? '完整名單' : '精選先看';
    $('#result-count').textContent = `${area ? area.name + '：' : ''}顯示 ${count} / ${inArea} 筆${area ? ` · 全站 ${cards.length} 筆` : ''}${useAll ? '' : ' · 可切換完整名單'}`;
    $('#no-results').hidden = count !== 0;
    $('#filter-count').textContent = filterCount() ? `(${filterCount()})` : '';
    $('#clear-filters').disabled = !region.value && !q && filterCount() === 0 && !showAll;
    if (options.url !== false) updateUrl(Boolean(options.keepHash));
  }
  function clearConditions() {
    search.value = ''; [mode, mood, foodMode, budget].filter(Boolean).forEach(select => { select.value = ''; }); if (priority) priority.checked = false;
  }
  function chooseArea(id, scroll = false) {
    region.value = areas.has(id) ? id : ''; clearConditions(); showAll = false; render();
    if (scroll && region.value) document.querySelector(`[data-area-overview="${region.value}"]`).scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  region.addEventListener('change', () => chooseArea(region.value, true));
  document.querySelectorAll('[data-select-area]').forEach(button => button.addEventListener('click', () => chooseArea(button.dataset.selectArea, true)));
  search.addEventListener('input', () => { render(); });
  [mode, mood, foodMode, budget].filter(Boolean).forEach(select => select.addEventListener('change', () => { showAll = true; render(); }));
  priority?.addEventListener('change', () => { showAll = true; render(); });
  $('#catalog-featured').addEventListener('click', () => { clearConditions(); showAll = false; render(); });
  $('#catalog-all').addEventListener('click', () => { showAll = true; render(); });
  $('#clear-filters').addEventListener('click', () => { clearConditions(); region.value = ''; showAll = false; history.replaceState(null, '', location.pathname); render(); });
  function revealHash() {
    let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return false; }
    const target = byId.get(id);
    if (!target) return false;
    region.value = target.dataset.area; clearConditions(); showAll = true; render({keepHash: true});
    target.scrollIntoView({block: 'start'}); return true;
  }
  window.addEventListener('hashchange', revealHash);
  const incomingArea = new URLSearchParams(location.search).get('area');
  if (incomingArea && areas.has(incomingArea)) region.value = incomingArea; else region.value = '';
  clearConditions();
  if (!revealHash()) {
    render();
    if (region.value) document.querySelector(`[data-area-overview="${region.value}"]`).scrollIntoView({block:'start'});
  }
})();
