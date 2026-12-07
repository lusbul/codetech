(() => {
  'use strict';
  const storageKey = 'codetech-09-playlist-v1';
  const cap = 8;
  const seed = [
    { id: 1, name: 'Сигнал' },
    { id: 2, name: 'Орбіта' },
    { id: 3, name: 'Пульс' }
  ];
  const names = { py: 'Python', js: 'JavaScript', cpp: 'C++' };
  const structures = {
    list: { py: 'list', js: 'Array', cpp: 'std::vector' },
    queue: { py: 'collections.deque', js: 'Array як черга', cpp: 'std::queue' }
  };
  const clean = () => ({
    list: { items: [...seed], before: null, action: null, done: false, status: 'Готово до вставки.' },
    queue: { items: [...seed], before: null, action: null, done: false, played: [], target: null, status: 'Перший у черзі: «Сигнал».' }
  });
  let mode = 'list', lang = 'py', nextId = 4, data = clean();
  function track(item) {
    return item && Number.isSafeInteger(item.id) && item.id > 0 && typeof item.name === 'string' && item.name.length <= 72;
  }
  const trackList = val => Array.isArray(val) && val.length <= cap && val.every(track);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && ['list', 'queue'].includes(saved.mode) && Object.hasOwn(names, saved.lang)
        && [saved.list, saved.queue].every(o => o && trackList(o.items) && (o.before === null || trackList(o.before))
          && typeof o.status === 'string' && o.status.length <= 320)
        && trackList(saved.queue.played) && Number.isSafeInteger(saved.nextId) && saved.nextId >= 4) {
      mode = saved.mode;
      lang = saved.lang;
      nextId = saved.nextId;
      data = { list: saved.list, queue: saved.queue };
    }
  } catch {}
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify({ mode, lang, nextId, ...data })); } catch {} };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const literal = value => JSON.stringify(value);
  const isInsert = action => action?.type === 'insert' && Number.isInteger(action.index) && track(action.item);
  const isEnqueue = action => action?.type === 'enqueue' && track(action.item);
  function snippets(experiment, l, action) {
    const title = literal(isInsert(action) || isEnqueue(action) ? action.item.name : 'Ехо');
    const i = isInsert(action) ? action.index : 1;
    if (experiment === 'list') {
      return { py: `playlist.insert(${i}, ${title})`,
        js: `playlist.splice(${i}, 0, ${title});`,
        cpp: `playlist.insert(playlist.begin() + ${i}, ${title});` }[l];
    }
    if (isEnqueue(action)) return { py: `queue.append(${title})`, js: `queue.push(${title});`, cpp: `queue.push(${title});` }[l];
    return {
      py: 'if queue:\n    current = queue.popleft()',
      js: 'if (queue.length > 0) {\n  const current = queue.shift();\n}',
      cpp: 'if (!queue.empty()) {\n    auto current = queue.front();\n    queue.pop();\n}'
    }[l];
  }
  function setup(experiment, l, baseline) {
    const array = baseline.map(item => literal(item.name)).join(', ');
    if (experiment === 'list') return {
      py: `playlist = [${array}]`, js: `const playlist = [${array}];`,
      cpp: `#include <string>\n#include <vector>\n// Усередині main():\nstd::vector<std::string> playlist = {${array}};`
    }[l];
    return {
      py: `from collections import deque\nqueue = deque([${array}])`, js: `const queue = [${array}];`,
      cpp: `#include <queue>\n#include <string>\n// Усередині main():\nstd::queue<std::string> queue;\n${baseline.map(it => `queue.push(${literal(it.name)});`).join('\n')}`
    }[l];
  }
  function draw(items, before, action, experiment) {
    if (!items.length) return '<p class="pl-empty">Порожньо</p>';
    return '<ol class="pl-tracks">' + items.map((item, index) => {
      const inserted = (isInsert(action) || isEnqueue(action)) && action.item.id === item.id;
      const oldIndex = before?.findIndex(t => t.id === item.id) ?? -1;
      const shifted = experiment === 'list' && oldIndex >= 0 && oldIndex !== index;
      const badge = experiment === 'list' ? `[${index}]` : index === 0 ? 'Початок' : index === items.length - 1 ? 'Кінець' : '';
      return `<li class="pl-track${inserted ? ' pl-new' : shifted ? ' pl-moved' : ''}" data-track-id="${item.id}">
        ${badge ? `<span class="pl-pos">${badge}</span>` : ''}
        <span class="pl-name">${esc(item.name)}</span>
        ${inserted ? '<small>Додано</small>' : shifted ? `<small>Індекс ${oldIndex} → ${index}</small>` : ''}</li>`;
    }).join('') + '</ol>';
  }
  function mount(root) {
    const $ = selector => root.querySelector(selector);
    root.innerHTML = '<section class="pl-lab" aria-labelledby="pl-heading"><div data-pl-content></div><div class="pl-sr" role="status" aria-live="polite" aria-atomic="true" data-pl-live></div></section>';
    const container = $('[data-pl-content]');
    const live = $('[data-pl-live]');
    const announce = msg => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = msg; }); };
    function render(focusId) {
      const current = data[mode];
      const list = mode === 'list';
      const before = current.before ?? current.items;
      const statement = snippets(mode, lang, current.action);
      const start = setup(mode, lang, before);
      const hasCurrent = !list && current.played.length > 0;
      const latest = hasCurrent ? current.played.at(-1).name : '';
      container.innerHTML = `<div class="pl-hero"><div>
        <p class="pl-kicker">ПРАКТИКА · СТРУКТУРИ ДАНИХ</p><h2 id="pl-heading">Плейлист</h2>
        <p>Вставте трек або поставте його в чергу. Подивіться, що змінилося і яка команда це зробила.</p></div>
        <div class="pl-art" aria-hidden="true"><svg viewBox="0 0 140 110" fill="none"><rect x="19" y="14" width="108" height="78" rx="18" fill="#203e6f"/><rect x="10" y="23" width="108" height="78" rx="18" fill="#f5d86f"/><circle cx="49" cy="62" r="24" fill="#142e55"/><circle cx="49" cy="62" r="14" stroke="#91acd0" stroke-width="1.5"/><circle cx="49" cy="62" r="4.5" fill="#f8e0a1"/><path d="M85 50h17M85 61h17M85 72h11" stroke="#183961" stroke-width="4" stroke-linecap="round"/></svg></div>
      </div>
      <div class="pl-switch" aria-label="Оберіть дослід">
        <button id="pl-list" type="button" data-pl-mode="list" aria-pressed="${list}">1. Вставити трек</button>
        <button id="pl-queue" type="button" data-pl-mode="queue" aria-pressed="${!list}">2. Відтворити наступний</button>
      </div>
      <section class="pl-panel" aria-labelledby="pl-mode-title">
        <div class="pl-task"><h3 id="pl-mode-title">${list ? 'Послідовність з індексами' : 'Черга: хто перший, той виходить першим'}</h3>
        <p>${list ? 'Вставте один власний трек другим. Три початкові треки мають залишитися в тому самому порядку.' : 'Додайте власний трек у кінець, а потім дійдіть до нього кнопкою «Відтворити наступний».'}</p>
        <span class="pl-badge${current.done ? ' pl-badge-done' : ''}">${current.done ? '✓ Завдання виконано' : 'Спробуйте самі'}</span></div>
        <form class="pl-form" novalidate>
          <label for="pl-track-input">Назва треку<input id="pl-track-input" type="text" maxlength="32" placeholder="Наприклад, Ехо" autocomplete="off"></label>
          ${list ? `<label for="pl-position">Позиція<select id="pl-position">${Array.from({length:current.items.length+1},(_,i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>${i+1} (індекс ${i})</option>`).join('')}</select></label>` : ''}
          <button type="submit" id="pl-add" class="gold">${list ? 'Вставити трек' : 'Додати в кінець'}</button>
        </form>
        <div class="pl-actions">
          ${list ? '' : '<button class="primary" type="button" id="pl-play">▶ Відтворити наступний</button>'}
          <button type="button" id="pl-reset">↺ Почати спочатку</button>
        </div>
        <div class="pl-boards">
          <div class="pl-board"><h4>${current.before ? 'Було' : 'На початку'}</h4>${draw(before, null, null, mode)}</div>
          <div class="pl-board pl-after"><h4>${current.before ? 'Стало' : 'Зараз'}</h4>${draw(current.items, current.before, current.action, mode)}</div>
        </div>
        ${hasCurrent ? `<p class="pl-playing"><strong>Зараз відтворюється:</strong> ${esc(latest)} <span>(без звуку)</span></p>` : ''}
        <p class="pl-feedback" id="pl-feedback" data-error="${Boolean(current.error)}">${esc(current.status)}</p>
      </section>
      <section class="pl-panel pl-code" aria-labelledby="pl-code-title">
        <div class="pl-code-head"><div><p class="pl-kicker">ТА САМА ДІЯ В КОДІ</p><h3 id="pl-code-title">${current.action ? 'Команда останньої дії' : 'Приклад команди'}</h3></div>
        <div class="pl-switch pl-langs" aria-label="Мова програмування">${Object.entries(names).map(([id, title]) => `<button type="button" id="pl-lang-${id}" data-pl-lang="${id}" aria-pressed="${lang===id}">${title}</button>`).join('')}</div></div>
        <p class="pl-type">Контейнер: <code>${esc(structures[mode][lang])}</code></p>
        <pre class="pl-source" tabindex="0"><code>${esc(statement)}</code></pre>
        <details class="pl-context"><summary>Показати початкові дані для цієї команди</summary><pre class="pl-source" tabindex="0"><code>${esc(start)}</code></pre></details>
        <p class="pl-note">${list ? 'Індекси починаються з 0. Друге місце має індекс 1. У цих прикладах працюємо з динамічними послідовностями.' : lang==='cpp' ? 'У C++ front() читає перший трек, а pop() вилучає його й нічого не повертає.' : lang==='js' ? 'У JavaScript shift() повертає перший елемент і прибирає його. Тут масив невеликий; для великих черг краще не зсувати масив на кожному кроці.' : 'У Python popleft() повертає перший елемент і прибирає його з deque.'}</p>
      </section>
      <div class="pl-end"><p><strong>Далі:</strong> у поглибленні є підрахунок слів із підготовленими тестами.</p><button type="button" id="pl-deeper">До вправи з кодом →</button></div>`;
      const focus = focusId && root.querySelector('#'+focusId);
      if (focus) focus.focus({preventScroll:true});
      root.querySelectorAll('[data-pl-mode]').forEach(b => b.onclick = () => {
        mode = b.dataset.plMode;
        save();
        render(b.id);
      });
      root.querySelectorAll('[data-pl-lang]').forEach(b => b.onclick = () => {
        const name = $('#pl-track-input').value, pos = $('#pl-position')?.value, expanded = $('.pl-context').open;
        lang = b.dataset.plLang;
        save();
        render(b.id);
        $('#pl-track-input').value = name;
        if (pos !== undefined && $('#pl-position')) $('#pl-position').value = pos;
        $('.pl-context').open = expanded;
      });
      function error(message) {
        const p = $('#pl-feedback');
        p.textContent = message;
        p.dataset.error = 'true';
        announce(message);
      }
      $('.pl-form').onsubmit = event => {
        event.preventDefault();
        const value = $('#pl-track-input').value.replace(/[\u0000-\u001F\u007F\u2028\u2029]/g, ' ').trim();
        if (!value) {
          error('Впишіть назву треку.');
          $('#pl-track-input').focus();
          return;
        }
        if (current.items.length >= cap) {
          error('У тренажері до 8 треків. Почніть спочатку або звільніть місце в черзі.');
          return;
        }
        const item = { id: nextId++, name: value.slice(0,32) };
        current.before = [...current.items];
        if (list) {
          const i = Number($('#pl-position').value);
          current.items.splice(i, 0, item);
          const moved = current.items.length-i-1;
          current.action = { type: 'insert', index: i, item };
          current.status = `«${item.name}» має індекс ${i}. Зсунуто елементів праворуч: ${moved}.`;
          current.done ||= current.items.length===4 && current.items[1].id===item.id
            && current.items.filter(t=>t.id!==item.id).every((t,j)=>t.id===seed[j].id);
        } else {
          current.items.push(item);
          current.target ??= item.id;
          current.action = { type: 'enqueue', item };
          current.status = `«${item.name}» у кінці черги. Перший трек: «${current.items[0].name}».`;
        }
        current.error = false;
        save();
        render('pl-add');
        announce(current.status + (current.done ? ' Завдання виконано.' : ''));
      };
      if ($('#pl-play')) $('#pl-play').onclick = () => {
        current.before = [...current.items];
        current.action = { type: 'play' };
        if (!current.items.length) {
          current.status = 'Черга порожня. Додайте трек, щоб відтворити його.';
          current.error = true;
        } else {
          const item = current.items.shift();
          current.played.push(item);
          if (current.played.length>cap) current.played.shift();
          current.done ||= current.target===item.id;
          current.status = `«${item.name}» вийшов із початку черги. ${current.items.length ? `Наступний: «${current.items[0].name}».` : 'Більше треків немає.'}`;
          current.error = false;
        }
        save();
        render('pl-play');
        announce(current.status + (current.done ? ' Завдання виконано.' : ''));
      };
      $('#pl-reset').onclick = () => {
        data[mode] = clean()[mode];
        save();
        render('pl-reset');
        announce('Відновлено три початкові треки.');
      };
      $('#pl-deeper').onclick = () => document.querySelector('#app button[data-tab="more"]')?.click();
    }
    render();
  }
  if (window.matchMedia('(max-width: 840px)').matches) {
    const theory = document.querySelector('body[data-lesson="9"] .it-theory details');
    if (theory) theory.open = false;
  }
  window.CodeTechPlaylist = { mount };
})();
