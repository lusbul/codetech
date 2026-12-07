(() => {
'use strict';
const items = window.STRUCTURE_DEMOS;
const key = 'codetech-structures-09-v2';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copyState = o => JSON.parse(JSON.stringify(o));
const labs = Object.fromEntries(items.map(d=>[d.id,{state:copyState(d.initial),log:[],done:false,note:'',code:d.py,result:null}]));
let ident = {student:'',group:'',summary:''}, index = 0, language = 'py';
const langs={py:'Python',js:'JavaScript',cpp:'C++'};
try {
  const saved = JSON.parse(localStorage.getItem(key)||'null');
  if(saved?.v===1) {
    items.forEach(d=>{if(saved.labs[d.id])Object.assign(labs[d.id],saved.labs[d.id]);});
    Object.assign(ident,saved.ident||{});
    if(Number.isInteger(saved.index)&&saved.index>=0&&saved.index<items.length) index=saved.index;
  }
} catch {}
function save(){try{localStorage.setItem(key,JSON.stringify({v:1,index,labs,ident}));}catch{}}
let worker, pending, timer, request=0;
function kill(){
  worker?.terminate();worker=null;pending=null;clearTimeout(timer);
}
function normalized(s){return String(s).trim().split(/\r?\n/).map(l=>l.trim()).join('\n');}
function runCode(d){
  if(pending) return;
  if(!labs[d.id].code.trim()){codePanel();$('py-output').textContent='Введіть код.';return;}
  if(typeof Worker==='undefined'){ $('py-output').textContent='У цьому браузері недоступний фоновий запуск. Скопіюйте приклад Python до іншого середовища.';return; }
  const id=++request;
  const startFail='Не вдалося завантажити Python. Для першого запуску потрібен інтернет. Можна скопіювати код і запустити його в іншому середовищі.';
  function finish(packet){
    if(!pending||pending.id!==id)return;
    pending=null;clearTimeout(timer);
    labs[d.id].result=packet;save();report();
    if(items[index].id===d.id&&language==='py') updateOutput();
  }
  try {
    if(!worker)worker=new Worker('../assets/structures-python-worker.js?v=2');
    pending={id,d:d.id};
    worker.onmessage=({data})=>{
      if(!pending||data.id!==id)return;
      if(data.type==='ready'){
        clearTimeout(timer);
        timer=setTimeout(()=>{finish({kind:'error',text:'Виконання тривало понад 8 секунд. Перевірте, чи завершується цикл.'});kill();},8000);
        return;
      }
      if(data.type==='done')finish({kind:normalized(data.output)===normalized(d.expect)?'pass':'different',text:data.output});
      else if(data.type==='error')finish({kind:'error',text:data.message});
    };
    worker.onerror=()=>{finish({kind:'error',text:startFail});kill();};
    timer=setTimeout(()=>{finish({kind:'error',text:startFail});kill();},50000);
    worker.postMessage({id,code:labs[d.id].code});
    updateOutput();
  } catch {kill();labs[d.id].result={kind:'error',text:startFail};save();updateOutput();report();}
}
function updateOutput(){
  if(!$('py-output'))return;
  const st=labs[items[index].id], going=pending?.d===items[index].id;
  $('py-run').disabled=Boolean(pending);
  $('py-stop').disabled=!pending;
  $('py-code').readOnly=going;
  const status=going?'Завантаження або виконання Python…':
    st.result?.kind==='pass'?'Результат збігається з еталоном':
    st.result?.kind==='different'?'Результат відрізняється від еталона':
    st.result?.kind==='error'?'Помилка запуску':
    st.result?.kind==='stopped'?'Виконання зупинено':'Ще не запускали';
  $('py-status').textContent=status;
  $('py-status').dataset.status=going?'busy':st.result?.kind||'none';
  $('py-output').textContent=going?'Зачекайте.':st.result?.text || (st.result?'(немає виведення)':'Тут з’явиться виведення програми.');
}
const tile = (v,label='',mark=false,trail='')=>`<div class="datum${mark?' mark':''}">${label?`<small>${esc(label)}</small>`:''}<b>${esc(v)}</b>${trail?`<small>${esc(trail)}</small>`:''}</div>`;
const arrow = (char='→')=>`<span class="arrow" aria-hidden="true">${char}</span>`;
const strip = arr=>`<div class="strip">${arr.join('')||'<span class="sub">Порожньо</span>'}</div>`;
function svg(nodes,edges,description){
 const lines=edges.map(([from,to,em])=>{const a=nodes.find(n=>n[0]===from),b=nodes.find(n=>n[0]===to);return `<line x1="${a[2]}" y1="${a[3]}" x2="${b[2]}" y2="${b[3]}" stroke="${em?'#9d5c02':'#6585a7'}" stroke-width="${em?5:3}" stroke-linecap="round"/>`;}).join('');
 const circles=nodes.map(([id,name,x,y,em])=>`<g><rect x="${x-47}" y="${y-17}" width="94" height="34" rx="12" fill="${em?'#ffdc83':'#e5effb'}" stroke="${em?'#9d5c02':'#7899bd'}"/><text x="${x}" y="${y+4}" text-anchor="middle" fill="#142d50" font-size="13" font-weight="700">${esc(name)}</text></g>`).join('');
 return `<svg class="network" viewBox="0 0 340 166" role="img" aria-label="${esc(description)}">${lines}${circles}</svg>`;
}
function model(d,r,reporting=false){
 const s=r.state;
 if(d.id==='playlist'){
  const actions=(side)=>reporting?'':d.actions.filter(a=>a.side===side).map((a,i)=>actionButton(a,i===0)).join('');
  return `<div class="twin">
    <div class="visual"><h4>Плейлист · доступ за позицією</h4>${strip(s.list.map((v,i)=>tile(v,'Індекс '+i,v==='Ехо',s.list.length===4&&i>1?'Було '+(i-1):'')))}<div class="actions">${actions('list')}</div></div>
    <div class="visual"><h4>Черга · спочатку перший</h4>${strip(s.queue.map((v,i)=>tile(v,i===0?'Початок':i===s.queue.length-1?'Кінець':'',v==='Ехо')))}<div class="actions">${actions('queue')}</div><p class="now"><b>Зараз:</b> ${esc(s.playing||'ще не відтворювали')} <small>(без звуку)</small></p></div></div>`;
 }
 if(d.id==='linked')return `<div class="visual"><h4>Голова → вузли → кінець</h4>${strip(s.items.map((v,i)=>tile(v,`next: ${s.items[i+1]||'∅'}`,s.at===v)+(i<s.items.length-1?arrow():'')))}<p class="sub">Поточний вузол: <b>${esc(s.at)}</b>.</p></div>`;
 if(d.id==='stack')return `<div class="visual"><h4>Вершина стека</h4><div class="stack">${[...s.items].reverse().map((v,i)=>tile(v,i===0?'Вершина':'',!i)).join('')||'<span class="sub">Стек порожній</span>'}</div><p class="sub">Скасовано: <b>${esc(s.undone||'ще нічого')}</b>.</p></div>`;
 if(d.id==='set')return `<div class="visual"><h4>Множина · ${s.items.length} унікальних позначок</h4><div class="set-area">${strip(s.items.map(v=>tile(v,'',s.mark===v)))}</div><p class="sub">Позиції умовні: множину не читаємо за індексами.</p></div>`;
 if(d.id==='map')return `<div class="visual"><h4>Ключ → кількість прослуховувань</h4><div class="map-rows">${s.items.map(([k,v])=>strip([tile(k,'Ключ',s.mark===k),arrow(),tile(v,'Значення',s.mark===k)])).join('')}</div></div>`;
 if(d.id==='hash')return `<div class="visual"><h4>Хеш-таблиця · k % 3</h4><div class="bucket-grid">${s.buckets.map((b,i)=>`<div class="bucket${s.key!==null&&s.key%3===i?' bucket-active':''}"><b>Комірка ${i}</b>${strip(b.map(v=>tile(v,'Ключ',s.key===v)))}</div>`).join('')}</div></div>`;
 if(d.id==='tree'){
  const nodes=[['P','Проєкт',170,24,s.path],['M','Музика',92,75,s.path],['V','Відео',249,75,false],['T','Треки',55,132,false]];
  const edges=[['P','M',s.path],['P','V',false],['M','T',false]];
  if(s.added){nodes.push(['X','Мікси',157,132,true]);edges.push(['M','X',s.path]);}
  return `<div class="visual"><h4>Ієрархія папок</h4>${svg(nodes,edges,s.added?'Проєкт містить Музику та Відео. Музика містить Треки та Мікси.':'Проєкт містить Музику та Відео. Музика містить Треки.')}</div>`;
 }
 const nodes=[['A','A',61,123,s.found],['B','B',170,41,s.found],['C','C',279,123,s.found&&s.added]];
 const edges=[['A','B',s.found],['B','C',false]];
 if(s.added)edges.push(['A','C',true]);
 return `<div class="visual"><h4>Кімнати та переходи</h4>${svg(nodes,edges,s.added?'Є ребра A—B, B—C і A—C.':'Є лише ребра A—B та B—C.')}
 <div class="adjacency" aria-label="Список суміжності">A: ${s.added?'B, C':'B'} · B: A, C · C: ${s.added?'A, B':'B'}</div></div>`;
}
const pictures = {
  array: ['Ряд комірок із кольоровими предметами', 'Уявіть, що комірки пронумеровані: щоб знайти предмет, потрібен номер позиції. У коді перший індекс — 0.'],
  queue: ['Покупці стоять один за одним біля каси супермаркету', 'Новий покупець стає в кінець. Каса обслуговує того, хто стоїть першим. Так працює FIFO.'],
  linked: ['Три вагони, з’єднані один за одним', 'Щоб дістатися до наступного вагона, йдемо за зв’язком. У списку це посилання next.'],
  stack: ['Кольорові кульки в прозорій трубі, доступній лише згори', 'Щоб дістати нижню кульку, спочатку виймаємо всі над нею. Останню поклали — першою вийняли: LIFO.'],
  set: ['Лоток з різними фігурами і повторна зірка поза лотком', 'Повторну зірку не додаємо: така фігура вже є в множині.'],
  map: ['Різні ключі ведуть до відповідних шафок', 'Ключ відкриває свою шафку. Так само ключ у словнику знаходить відповідне значення.'],
  hash: ['Два різні предмети прямують в одну комірку шафки', 'Два різні ключі можуть отримати той самий номер комірки. Це колізія.'],
  tree: ['Від верхньої папки відходять гілки до вкладених папок', 'У дерева папок є корінь. Кожна вкладена папка має одну батьківську папку.'],
  graph: ['Точки на карті з’єднані лініями, частина з яких утворює кільце', 'Один пункт може мати кілька сусідів. У графі можна прокласти шлях по колу.']
};
function picture(id){
  const title={array:'Масив',queue:'Черга',linked:'Зв’язний список',stack:'Стек',set:'Множина',map:'Словник',hash:'Хеш-таблиця',tree:'Дерево',graph:'Граф'}[id];
  const [alt,caption]=pictures[id];
  return `<figure class="concept-picture"><img src="../assets/structures-illustrations/${id}.png" alt="${esc(alt)}" width="418" height="418" decoding="async"><figcaption><strong>${esc(title)}</strong><br>${esc(caption)}</figcaption></figure>`;
}
function actionButton(a,main=false){return `<button type="button" data-operation="${a.id}"${main?' class="gold"':''}>${esc(a.label)}</button>`;}
function nav(){
 $('stations').innerHTML=items.map((d,i)=>`<button type="button" data-station="${i}" aria-pressed="${i===index}"><span>${String(i+1).padStart(2,'0')}</span> ${esc(d.title)}${labs[d.id].done?' <span aria-label="виконано">✓</span>':''}</button>`).join('');
}
function change(i, scroll=false){
 if(i<0||i>=items.length)return;
 index=i;language='py';save();nav();station();
 if(scroll){$('station-title').focus({preventScroll:true});$('practice').scrollIntoView({behavior:'auto',block:'start'});}
}
$('stations').onclick=e=>{const n=e.target.closest('[data-station]');if(n)change(+n.dataset.station,true);};
function station(){
 const d=items[index],r=labs[d.id];
 $('station').innerHTML=`<article class="sheet" aria-labelledby="station-title">
  <div class="station-head"><div><p class="eyebrow">ДОСЛІД ${index+1} ІЗ ${items.length} · ${esc(d.title)}</p><h3 tabindex="-1" id="station-title">${esc(d.name)}</h3></div><span id="milestone"></span></div>
  <p class="goal"><b>Ваше завдання:</b> ${esc(d.goal)}</p><div id="model"></div>
  ${d.id==='playlist'?'':`<div class="actions model-actions">${d.actions.map((a,i)=>actionButton(a,i===0)).join('')}</div>`}
  <div class="feedback" id="model-feedback"></div>
  <div class="concept-strip${d.id==='playlist'?' concept-pair':''}">${d.id==='playlist'?picture('array')+picture('queue'):picture(d.id)}</div>
  <details id="why"><summary>Що показує дослід?</summary><p>${esc(d.rule)}</p></details>
  <div class="actions model-actions"><button id="reset-model" type="button">Почати дослід спочатку</button></div>
  <div class="code-wrap"><p class="eyebrow">ПРИКЛАД НА ТРЬОХ МОВАХ</p><div class="code-head"><h4>Від схеми до коду</h4>
  <div class="languages" aria-label="Приклад мовою">${Object.entries(langs).map(([l,n])=>`<button type="button" data-language="${l}" aria-pressed="${language===l}">${n}</button>`).join('')}</div></div>
  <p class="sub">У коді наведено окремий короткий приклад за тим самим правилом. ${d.id==='playlist'?'A: «Сигнал», B: «Орбіта», C: «Пульс», X: «Ехо».':''}</p><div id="code-panel"></div></div>
  <label class="reflection">Поясніть одним реченням: ${esc(d.question)}<textarea id="reflection" rows="2" maxlength="1000" placeholder="Ваша відповідь для звіту"></textarea></label>
  <div class="station-footer">${index<items.length-1?`<button type="button" class="primary" id="next-station">Далі: ${esc(items[index+1].title)} →</button>`:'<a class="primary cta" href="#report">Перейти до звіту ↓</a>'}</div>
 </article>`;
 $('reflection').value=r.note;
 $('reflection').oninput=e=>{r.note=e.target.value;save();report();};
 $('station').onclick=e=>{
  const op=e.target.closest('[data-operation]');
  const l=e.target.closest('[data-language]');
  if(op) apply(d,op.dataset.operation,op);
  if(l){language=l.dataset.language;rootLang();codePanel();}
 };
 $('reset-model').onclick=()=>{
  r.state=copyState(d.initial);r.log=[];r.done=false;save();renderModel(d,r);nav();report();$('announcement').textContent='Початковий стан відновлено.';
 };
 if($('next-station'))$('next-station').onclick=()=>change(index+1,true);
 renderModel(d,r);codePanel();
}
function rootLang(){document.querySelectorAll('[data-language]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.language===language));}
function renderModel(d,r){
 $('model').innerHTML=model(d,r);
 $('model-feedback').textContent=r.log.at(-1)?.message||'Виконайте першу дію й подивіться, що зміниться.';
 $('milestone').textContent=r.done?'✓ Дослід виконано':'Ще в роботі';
 $('milestone').className=r.done?'done':'open';
}
function apply(d,id,button){
 const r=labs[d.id], a=d.actions.find(x=>x.id===id);
 if(!a)return;
 const before=JSON.stringify(r.state), message=a.run(r.state);
 r.log.push({id, label:a.label, message, changed:before!==JSON.stringify(r.state)});
 if(r.log.length>24)r.log.shift();
 r.done=r.done||d.done(r.state,r.log);
 if(r.done)$('why').open=true;
 save();renderModel(d,r);nav();report();$('announcement').textContent=message;
 if(!button.isConnected)$('model').querySelector('[data-operation="'+id+'"]')?.focus({preventScroll:true});
}
function codePanel(){
 const d=items[index],r=labs[d.id];
 if(language==='py'){
  $('code-panel').innerHTML=`<label for="py-code">Код Python (можна змінити)</label><textarea id="py-code" class="source" spellcheck="false" rows="${Math.min(12,d.py.split('\n').length+1)}"></textarea>
    <div class="actions"><button class="primary" id="py-run" type="button">▶ Запустити Python</button><button id="py-stop" type="button">Зупинити</button>
    <button id="restore-code" type="button">Початковий код</button><button id="copy-code" type="button">Скопіювати Python</button></div>
    <p id="copy-status" class="sub" role="status"></p><p id="py-status" role="status"></p><pre id="py-output" class="console" tabindex="0"></pre>
    <details><summary>Очікуване виведення</summary><pre class="console">${esc(d.expect)}</pre></details>
    <p class="sub">На першому запуску завантажується Python. Для цього потрібен інтернет.</p>`;
  $('py-code').value=r.code;
  $('py-code').oninput=e=>{r.code=e.target.value;r.result=null;save();updateOutput();report();};
  $('py-run').onclick=()=>runCode(d);
  $('py-stop').onclick=()=>{
    const other=pending?.d;
    kill();
    if(other){labs[other].result={kind:'stopped',text:''};save();report();}
    updateOutput();
  };
  $('restore-code').onclick=()=>{if(pending?.d===d.id)kill();r.code=d.py;r.result=null;save();codePanel();report();};
  updateOutput();
 } else {
  $('code-panel').innerHTML=`<label for="copy-source">Код ${langs[language]}</label><textarea id="copy-source" rows="${Math.min(12,d[language].split('\n').length+1)}" spellcheck="false" class="source" readonly></textarea>
    <div class="actions"><button class="primary" id="copy-code" type="button">Скопіювати ${langs[language]}</button></div><p id="copy-status" class="sub" role="status"></p>
    <p class="sub">Вставте код у своє середовище. На цій сторінці запускається тільки Python.</p>`;
  $('copy-source').value=d[language];
 }
 $('copy-code').onclick=async()=>{
  const field=$('py-code')||$('copy-source');
  try {await navigator.clipboard.writeText(field.value);if($('copy-status'))$('copy-status').textContent='Скопійовано.';}
  catch {field.focus();field.select();if($('copy-status'))$('copy-status').textContent='Код виділено. Скористайтеся командою «Копіювати».';}
 };
}
function report(){
 const done=items.filter(d=>labs[d.id].done).length, passes=items.filter(d=>labs[d.id].result?.kind==='pass').length;
 let html=`<p class="report-count">Досліди: <b>${done} / ${items.length}</b> · Python збігся з еталоном: <b>${passes} / ${items.length}</b></p>`;
 html+=items.map(d=>{
  const r=labs[d.id];
  const state=r.done?'Виконано':r.log.length?'Почато':'Не виконано';
  const py=r.result?.kind==='pass'?'Збіг з еталоном':r.result?.kind==='different'?'Виведення відрізняється':r.result?.kind==='error'?'Помилка запуску':r.result?.kind==='stopped'?'Зупинено':'Не запускали';
  const steps=r.log.map(e=>`<li><b>${esc(e.label)}.</b> ${esc(e.message)}</li>`).join('');
  return `<section class="line-report"><h3>${esc(d.title)} <small>${state}</small></h3>
   <p><b>Python:</b> ${py}</p>${r.result?.text?`<pre>${esc(r.result.text.slice(0,1200))}</pre>`:''}
   ${steps?`<div class="report-diagram">${model(d,r,true)}</div><ol>${steps}</ol>`:''}
   ${r.note.trim()?`<p class="written"><b>Моє пояснення:</b> ${esc(r.note)}</p>`:''}</section>`;
 }).join('');
 $('report-body').innerHTML=html;
 $('report-meta').innerHTML=`<p><b>Учень / учениця:</b> ${esc(ident.student||'не вказано')} · <b>Клас або група:</b> ${esc(ident.group||'не вказано')}</p>
 <p><b>Дата:</b> ${new Intl.DateTimeFormat('uk-UA').format(new Date())}</p>
 <p class="written"><b>Висновок:</b> ${esc(ident.summary||'не додано')}</p>`;
}
for(const k of ['student','group','summary']){
 $(k).value=ident[k];
 $(k).oninput=e=>{ident[k]=e.target.value;save();report();};
}
$('print-report').onclick=()=>{report();window.print();};
change(index);report();
})();
