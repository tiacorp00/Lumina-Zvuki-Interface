// Lumina Звуки / Lumina Sounds. © 2026 TIA Corporation · Global Technology Systems — Toporov Igor Aleksandrovich, tiacorp00@gmail.com
(() => {
const $ = s => document.querySelector(s);
const PAGE = 60;
const cache = new Map();
let sounds = [], catsList = [], shown = PAGE, results = [], currentTerms = [];

const I18N = {
  ru: {
    credit: 'Звуки: LuminaBench lumina-sfx',
    title: 'Lumina Звуки',
    saveTo: 'Сохранять в:',
    settings: 'Настройки',
    libLabel: 'Папка lumina-sfx',
    saveLabel: 'Папка для сохранения WAV',
    pick: 'Выбрать…',
    cancel: 'Отмена',
    saveBtn: 'Сохранить',
    hint: 'Это папка, куда вы скачали lumina-sfx с GitHub. В ней должны лежать catalog.json, recipes и engine.',
    pickLib: 'Выберите папку lumina-sfx',
    pickSave: 'Выберите папку для сохранения',
    download: 'Скачать lumina-sfx',
    pickDownload: 'Куда скачать lumina-sfx? (создастся подпапка lumina-sfx)',
    downloading: 'Скачиваю… это может занять минуту.',
    downloaded: 'Готово, библиотека скачана и подключена.',
    dlFail: 'Не удалось скачать: ',
    dlExists: 'Папка lumina-sfx там уже есть. Выберите её в поле выше.',
    noGit: 'Git не найден. Скачайте вручную: ',
    ghPage: 'страница на GitHub',
    ghZip: 'ZIP-архив',
    ghZipHint: ' (распакуйте и укажите папку lumina-sfx-main).',
    libOk: 'Библиотека найдена.',
    e_empty: 'Укажите путь к папке lumina-sfx.',
    e_nofolder: 'Такой папки нет.',
    e_missing: m => 'Это не похоже на lumina-sfx. Не найдено: ' + m + '.',
    e_badcatalog: 'Файл catalog.json повреждён или пуст.',
    e_badsave: 'Не удалось создать папку для сохранения.',
    setupNotice: 'Укажите папку с lumina-sfx в настройках, чтобы начать.',
    openFolder: 'Открыть папку',
    quit: 'Выйти',
    quitTitle: 'Выключить программу',
    placeholder: 'Что ищем? Например: монета, взрыв, шаги, дождь, клик',
    allCats: 'Все категории',
    found: n => `Найдено: ${n}`,
    empty: 'Ничего не найдено. Попробуйте другое слово или уберите категорию.',
    more: 'Показать ещё',
    play: '▶ Послушать',
    preparing: 'Готовлю…',
    renderError: 'Не получилось создать звук: ',
    error: 'ошибка',
    variant: n => `Вариант ${n}`,
    save: 'Сохранить',
    saveOne: 'Сохранить только этот вариант',
    saveAll: n => n === 1 ? 'Сохранить WAV' : `Сохранить WAV (все ${n})`,
    saved: 'Сохранено: ',
    saveFail: 'Ошибка: ',
    loop: 'зацикленный',
    sec: 'с',
    quitConfirm: 'Выключить программу?',
    quitDone: 'Программа выключена. Окно можно закрыть.',
    chips: ['монета','взрыв','шаги','дождь','клик','выстрел','дверь','прыжок','магия','вода','машина','клавиатура'],
  },
  en: {
    credit: 'Sounds: LuminaBench lumina-sfx',
    title: 'Lumina Sounds',
    saveTo: 'Save to:',
    settings: 'Settings',
    libLabel: 'lumina-sfx folder',
    saveLabel: 'Folder for saved WAV files',
    pick: 'Browse…',
    cancel: 'Cancel',
    saveBtn: 'Save',
    hint: 'The folder where you downloaded lumina-sfx from GitHub. It must contain catalog.json, recipes and engine.',
    pickLib: 'Select the lumina-sfx folder',
    pickSave: 'Select the folder for saved files',
    download: 'Download lumina-sfx',
    pickDownload: 'Where to download lumina-sfx? (a lumina-sfx subfolder will be created)',
    downloading: 'Downloading… this may take a minute.',
    downloaded: 'Done, the library is downloaded and connected.',
    dlFail: 'Download failed: ',
    dlExists: 'A lumina-sfx folder already exists there. Select it in the field above.',
    noGit: 'Git was not found. Download it manually: ',
    ghPage: 'GitHub page',
    ghZip: 'ZIP archive',
    ghZipHint: ' (unzip it and select the lumina-sfx-main folder).',
    libOk: 'Library found.',
    e_empty: 'Enter the path to the lumina-sfx folder.',
    e_nofolder: 'This folder does not exist.',
    e_missing: m => 'This does not look like lumina-sfx. Not found: ' + m + '.',
    e_badcatalog: 'catalog.json is damaged or empty.',
    e_badsave: 'Could not create the save folder.',
    setupNotice: 'Set the lumina-sfx folder in Settings to get started.',
    openFolder: 'Open folder',
    quit: 'Quit',
    quitTitle: 'Shut down the program',
    placeholder: 'Search… e.g. coin, explosion, footsteps, rain, click',
    allCats: 'All categories',
    found: n => `Found: ${n}`,
    empty: 'Nothing found. Try another word or clear the category.',
    more: 'Show more',
    play: '▶ Play',
    preparing: 'Preparing…',
    renderError: 'Could not create the sound: ',
    error: 'error',
    variant: n => `Variant ${n}`,
    save: 'Save',
    saveOne: 'Save this variant only',
    saveAll: n => n === 1 ? 'Save WAV' : `Save WAV (all ${n})`,
    saved: 'Saved: ',
    saveFail: 'Error: ',
    loop: 'loop',
    sec: 's',
    quitConfirm: 'Shut down the program?',
    quitDone: 'The program is off. You can close this window.',
    chips: ['coin','explosion','footsteps','rain','click','gunshot','door','jump','magic','water','car','keyboard'],
  }
};

let lang = 'en';
try { const s = localStorage.getItem('lumina-lang'); if (s === 'en' || s === 'ru') lang = s; } catch {}
const t = () => I18N[lang];
const catName = c => (lang === 'ru' && RU_CATEGORIES[c]) || c;

function setLang(next, persist) {
  lang = next === 'en' ? 'en' : 'ru';
  if (persist !== false) try { localStorage.setItem('lumina-lang', lang); } catch {}
  applyLang();
}

function applyLang() {
  const i = t();
  document.documentElement.lang = lang;
  document.title = i.title;
  $('#appTitle').textContent = i.title;
  $('#creditSounds').textContent = i.credit;
  $('#lblSave').textContent = i.saveTo;
  $('#settingsBtn').title = i.settings;
  $('#sTitle').textContent = i.settings;
  $('#sLibLbl').textContent = i.libLabel;
  $('#sSaveLbl').textContent = i.saveLabel;
  $('#libPick').textContent = i.pick; $('#savePick').textContent = i.pick;
  $('#sCancel').textContent = i.cancel; $('#sSave').textContent = i.saveBtn;
  $('#sHint').textContent = i.hint;
  $('#dlBtn').textContent = i.download;
  $('#openDir').textContent = i.openFolder;
  $('#quit').textContent = i.quit;
  $('#quit').title = i.quitTitle;
  $('#q').placeholder = i.placeholder;
  $('#more').textContent = i.more;
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  const sel = $('#cat').value;
  $('#cat').innerHTML = '';
  const all = document.createElement('option'); all.value = ''; all.textContent = i.allCats; $('#cat').appendChild(all);
  for (const c of catsList) { const o = document.createElement('option'); o.value = c; o.textContent = catName(c); $('#cat').appendChild(o); }
  $('#cat').value = sel;
  $('#chips').innerHTML = '';
  i.chips.forEach(w => { const b = document.createElement('span'); b.className = 'chip'; b.textContent = w; b.onclick = () => { $('#q').value = w; run(); }; $('#chips').appendChild(b); });
  if (sounds.length) run();
  else if (!configured) $('#list').innerHTML = `<div class="notice">${esc(i.setupNotice)}</div>`;
  if (!$('#modal').hidden) showLibMsg();
}

// ---- dictionary ----
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
const stem = w => { w = norm(w); const s = w.replace(/[аяоеыиуюьй]+$/, ''); return s.length >= 2 ? s : w; };
const entries = RU_DICT.map(([ru, en]) => ({ ru: ru.split(' ').map(stem), en: en.split(' '), first: ru.split(' ')[0] }));
const reverse = new Map();
for (const e of entries) if (!reverse.has(e.en[0])) reverse.set(e.en[0], e.first);
const flat = t0 => ' ' + norm(t0).replace(/[^a-z0-9а-я]+/g, ' ') + ' ';
const isCyr = s => /[а-яё]/i.test(s);

const reCache = new Map();
const wordRe = w => { let r = reCache.get(w); if (!r) { r = new RegExp(' ' + w.replace(/[^a-z0-9]+/g, ' ') + '(s|es|ed|ing|er|ers)? '); reCache.set(w, r); } return r; };
function expand(token) {
  if (!isCyr(token)) return [{ w: token, dict: false, primary: 1 }];
  const t0 = stem(token), out = new Map();
  for (const e of entries)
    if (e.ru.some(r => t0.startsWith(r) || (t0.length >= 2 && r.startsWith(t0))))
      e.en.forEach((w, i) => { if (!out.has(w) || i === 0) out.set(w, i === 0 ? 1 : 0); });
  const mapped = [...out].map(([w, primary]) => ({ w, dict: true, primary }));
  mapped.push({ w: token, dict: false, primary: mapped.length ? 0 : 1 });
  return mapped;
}

// ---- data ----
let configured = false, status = null;
async function loadCatalog() {
  const r = await fetch('/api/catalog'); if (!r.ok) return false;
  const d = await r.json();
  $('#saveDir').textContent = d.saveDir;
  sounds = d.sounds.map(([id, name, cat, coll, tags, dur, loop]) => {
    const nameRu = translateName(name);
    const tagsRu = (tags || []).map(tg => translateTag(tg));
    return {
      id, name, nameRu, cat, coll, tags, tagsRu, dur, loop,
      nameL: flat([name, nameRu].join(' ')),
      hay: flat([name, nameRu, ...tags, ...tagsRu, id, coll].join(' ')),
      tagsL: new Set([...tags, ...tagsRu].map(norm)),
    };
  });
  catsList = [...new Set(sounds.map(s => s.cat))].sort();
  cache.clear();
  return true;
}
async function init() {
  const qp = new URLSearchParams(location.search);
  if (qp.get('lang') === 'en' || qp.get('lang') === 'ru') setLang(qp.get('lang'));
  status = await (await fetch('/api/status')).json();
  configured = status.configured;
  $('#saveDir').textContent = status.saveDir;
  if (configured) await loadCatalog();
  if (qp.get('q')) $('#q').value = qp.get('q');
  applyLang();
  if (!configured || qp.get('settings')) openSettings(!configured);
  if (qp.get('auto')) document.querySelector('.play')?.click();
}

function has(hay, a) { return a.dict ? wordRe(a.w).test(hay) : hay.includes(' ' + a.w); }

function run(fallback) {
  const q = norm($('#q').value.trim()), cat = $('#cat').value;
  const tokens = q.split(/\s+/).filter(Boolean).map(expand);
  currentTerms = tokens.flat().map(x => x.w);
  results = [];
  for (const s of sounds) {
    if (cat && s.cat !== cat) continue;
    let score = 0, ok = true;
    for (const alts of tokens) {
      let best = 0;
      for (const a of alts) {
        const hit = fallback && !a.dict ? s.hay.includes(a.w) : has(s.hay, a);
        if (!hit) continue;
        let v = 1;
        if (fallback && !a.dict ? s.nameL.includes(a.w) : has(s.nameL, a)) v = 3;
        else if (s.tagsL.has(a.w)) v = 2;
        if (s.hay.includes(' ' + a.w + ' ')) v += 2;
        if (a.primary) v += 1;
        if (v > best) best = v;
      }
      if (!best) { ok = false; break; }
      score += best;
    }
    if (ok) results.push([score, s]);
  }
  if (!results.length && tokens.length && !fallback) return run(true);
  if (tokens.length) results.sort((a, b) => b[0] - a[0] || a[1].dur - b[1].dur);
  results = results.map(r => r[1]);
  shown = PAGE; draw();
}

function draw() {
  const list = $('#list'); list.innerHTML = '';
  const i = t();
  $('#count').textContent = results.length ? i.found(results.length) : '';
  if (!results.length) list.innerHTML = `<div class="empty">${esc(i.empty)}</div>`;
  results.slice(0, shown).forEach(s => list.appendChild(row(s)));
  $('#more').hidden = results.length <= shown;
}

function row(s) {
  const el = document.createElement('div'); el.className = 'row'; el.dataset.id = s.id;
  const i = t();
  const displayName = lang === 'ru' ? (s.nameRu || s.name) : s.name;
  const tags = s.tags.slice(0, 8).map((tg, idx) => {
    const label = lang === 'ru' ? ((s.tagsRu && s.tagsRu[idx]) || translateTag(tg)) : tg;
    const hit = currentTerms.includes(norm(tg)) || currentTerms.includes(norm(label));
    return `<span class="tag${hit ? ' hit' : ''}">${esc(label)}</span>`;
  }).join('');
  el.innerHTML = `<div class="head"><div class="info">
      <div class="name">${esc(displayName)}</div>
      <div class="meta">${esc(catName(s.cat))} · ${s.dur} ${i.sec}${s.loop ? ' · ' + i.loop : ''}</div>
      <div class="tags">${tags}</div></div>
      <button class="play">${i.play}</button></div><div class="slot"></div>`;
  el.querySelector('.play').onclick = () => listen(s, el);
  if (cache.has(s.id)) showVariants(s, el, cache.get(s.id), false);
  return el;
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- rendering / playback ----
async function listen(s, el) {
  const btn = el.querySelector('.play'), slot = el.querySelector('.slot');
  const i = t();
  if (cache.has(s.id)) { const a = el.querySelector('audio'); if (a) { a.currentTime = 0; a.play(); } else showVariants(s, el, cache.get(s.id), true); return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + i.preparing; slot.innerHTML = '';
  try {
    const r = await fetch('/api/render?id=' + encodeURIComponent(s.id)); const d = await r.json();
    if (!r.ok) throw new Error(d.error || i.error);
    cache.set(s.id, d); showVariants(s, el, d, true);
  } catch (e) {
    slot.innerHTML = `<div class="err">${esc(t().renderError + String(e.message || e))}</div>`;
  } finally { btn.disabled = false; btn.innerHTML = t().play; }
}

function showVariants(s, el, d, autoplay) {
  const slot = el.querySelector('.slot');
  const i = t();
  slot.innerHTML = `<div class="vars">${d.variants.map(v => `
    <div class="var"><span class="t">${esc(i.variant(v.n))}</span><audio controls preload="auto" src="${v.url}"></audio>
    <button class="small sv" data-n="${v.n}" title="${esc(i.saveOne)}">${esc(i.save)}</button></div>`).join('')}
    <div class="actions"><button class="saveall">${esc(i.saveAll(d.variants.length))}</button><span class="saved"></span></div></div>`;
  const saved = slot.querySelector('.saved');
  const save = async variant => {
    const r = await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: s.id, variant }) });
    const j = await r.json();
    saved.style.color = r.ok ? '' : 'var(--err)';
    saved.textContent = r.ok ? t().saved + j.saved.join('  |  ') : t().saveFail + j.error;
  };
  slot.querySelector('.saveall').onclick = () => save();
  slot.querySelectorAll('.sv').forEach(b => b.onclick = () => save(Number(b.dataset.n)));
  slot.querySelectorAll('audio').forEach(a => a.addEventListener('play', () => document.querySelectorAll('audio').forEach(o => { if (o !== a) o.pause(); })));
  if (autoplay) slot.querySelector('audio').play().catch(() => {});
}

// ---- controls ----
let timer;
$('#q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(), 60); });
$('#cat').addEventListener('change', () => run());
$('#more').onclick = () => { shown += PAGE; draw(); };
document.querySelectorAll('.lang-btn').forEach(b => b.onclick = () => setLang(b.dataset.lang));
const post = (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).then(r => r.json());
$('#openDir').onclick = () => post('/api/open-folder');
$('#quit').onclick = async () => { if (!confirm(t().quitConfirm)) return; await post('/api/quit'); document.body.innerHTML = `<div class="empty">${esc(t().quitDone)}</div>`; };

// ---- settings dialog ----
let libMsgState = null, mustConfigure = false, dlTimer = null;
function openSettings(must) {
  mustConfigure = !!must;
  $('#libDir').value = status?.libDir || '';
  $('#saveDirInput').value = status?.saveDir || '';
  $('#sCancel').hidden = mustConfigure;
  libMsgState = status?.libError ? { err: status.libError } : null;
  showLibMsg();
  $('#dlInfo').innerHTML = '';
  $('#modal').hidden = false;
}
function errText(e) {
  const i = t();
  if (!e) return '';
  if (e.code === 'missing' || e.error === 'missing') return i.e_missing((e.missing || []).join(', '));
  const k = 'e_' + (e.code || e.error);
  const v = i[k]; return typeof v === 'function' ? v('') : (v || String(e.code || e.error));
}
function showLibMsg() {
  const m = $('#libMsg');
  if (!libMsgState) { m.textContent = ''; m.className = 'msg'; return; }
  if (libMsgState.err) { m.textContent = errText(libMsgState.err); m.className = 'msg err'; }
  else if (libMsgState.ok) { m.textContent = t().libOk; m.className = 'msg ok'; }
  else if (libMsgState.text) { m.textContent = libMsgState.text; m.className = 'msg ' + (libMsgState.cls || ''); }
}
const closeSettings = () => { $('#modal').hidden = true; if (dlTimer) { clearInterval(dlTimer); dlTimer = null; } };
$('#settingsBtn').onclick = () => openSettings(false);
$('#sCancel').onclick = closeSettings;
$('#libPick').onclick = async () => { const d = await post('/api/pick-folder', { initial: $('#libDir').value, title: t().pickLib }); if (d.dir) $('#libDir').value = d.dir; };
$('#savePick').onclick = async () => { const d = await post('/api/pick-folder', { initial: $('#saveDirInput').value, title: t().pickSave }); if (d.dir) $('#saveDirInput').value = d.dir; };
async function saveSettings() {
  const r = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ libDir: $('#libDir').value, saveDir: $('#saveDirInput').value }) });
  const j = await r.json();
  if (!r.ok) { libMsgState = { err: j }; showLibMsg(); return false; }
  status = j; configured = j.configured;
  if (!(await loadCatalog())) return false;
  libMsgState = { ok: true }; showLibMsg();
  closeSettings(); applyLang();
  return true;
}
$('#sSave').onclick = saveSettings;
$('#dlBtn').onclick = async () => {
  const i = t();
  if (!status.git) {
    $('#dlInfo').innerHTML = `${esc(i.noGit)}<a href="${status.repoUrl}" target="_blank" rel="noopener">${esc(i.ghPage)}</a> · <a href="${status.zipUrl}" target="_blank" rel="noopener">${esc(i.ghZip)}</a>${esc(i.ghZipHint)}`;
    return;
  }
  const d = await post('/api/pick-folder', { initial: '', title: i.pickDownload });
  if (!d.dir) return;
  const res = await fetch('/api/clone', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ parent: d.dir }) });
  const j = await res.json();
  if (!res.ok) {
    if (j.error === 'exists') { $('#libDir').value = j.dir; $('#dlInfo').textContent = i.dlExists; }
    else $('#dlInfo').textContent = i.dlFail + (j.error || '');
    return;
  }
  $('#dlBtn').disabled = true; $('#dlInfo').textContent = i.downloading;
  dlTimer = setInterval(async () => {
    const c = await (await fetch('/api/clone-status')).json();
    if (c.state === 'running') return;
    clearInterval(dlTimer); dlTimer = null; $('#dlBtn').disabled = false;
    if (c.state === 'done') {
      status = await (await fetch('/api/status')).json(); configured = status.configured;
      await loadCatalog();
      $('#libDir').value = status.libDir; $('#dlInfo').textContent = t().downloaded;
      libMsgState = { ok: true }; showLibMsg(); applyLang();
    } else $('#dlInfo').textContent = t().dlFail + (c.log || '').trim().split('\n').pop();
  }, 1500);
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && !mustConfigure) closeSettings(); });
init();
})();
