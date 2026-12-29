(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  let toastTimer;
  window.travelToast = message => {
    const box = $('#toast');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 4200);
  };
  const search = $('#catalog-search');
  if (search && document.body.dataset.catalogVersion !== '2') {
    const region = $('#catalog-region');
    const mood = $('#catalog-mood');
    const priority = $('#catalog-priority');
    const cards = [...document.querySelectorAll('.catalog-card')];
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const texts = new Map(cards.map(card => [card, normalize(card.textContent)]));
    const filter = () => {
      const q = normalize(search.value.trim());
      let count = 0;
      cards.forEach(card => {
        const show = (!q || texts.get(card).includes(q)) && (!region.value || card.dataset.region === region.value) && (!mood?.value || card.dataset.mood === mood.value) && (!priority?.checked || card.dataset.priority === 'true');
        card.hidden = !show;
        if (show) count++;
      });
      document.querySelectorAll('.catalog-group').forEach(group => { group.hidden = ![...group.querySelectorAll('.catalog-card')].some(card => !card.hidden); });
      $('#result-count').textContent = `顯示 ${count} / ${cards.length} 筆`;
      $('#no-results').hidden = count > 0;
    };
    search.addEventListener('input', filter);
    region.addEventListener('change', filter);
    mood?.addEventListener('change', filter);
    priority?.addEventListener('change', filter);
    filter();
    // A direct catalogue link must reveal the linked card even after browser form restoration.
    const target = document.getElementById(location.hash.slice(1));
    if (target?.classList.contains('catalog-card')) {
      search.value = ''; region.value = ''; if (mood) mood.value = ''; if (priority) priority.checked = false; filter();
    }
  }
  document.querySelectorAll('.add-plan').forEach(button => {
    button.addEventListener('click', () => {
      const destination = new URL('../planner/', location.href);
      destination.searchParams.set('add', button.dataset.catalogId);
      location.href = destination.href;
    });
  });
})();
