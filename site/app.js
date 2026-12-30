/* Cookbook app. No framework, no build step.
   Routes: /  /s/<section>  /toddler  /r/<recipe-id>  /saved  /backlog
   Recipe data comes from /recipes/*.js, which push objects onto window.R
   (see CLAUDE.md for the schema). Everything personal (ticks, servings,
   saved, timers, cook log) lives in localStorage on the device. */
(() => {
'use strict';

/* ---------- data ---------- */
const SECTIONS = [
  {id:'breakfast', hue:45, name:'Breakfast', emoji:'🍳'},
  {id:'lunch', hue:150, name:'Lunch', emoji:'🥙'},
  {id:'dinner', hue:20, name:'Dinner', emoji:'🍲'},
  {id:'soup', hue:35, name:'Soup', emoji:'🥣'},
  {id:'salads', hue:110, name:'Salads', emoji:'🥗'},
  {id:'sides', hue:80, name:'Sides', emoji:'🍚'},
  {id:'snacks', hue:280, name:'Snacks', emoji:'🥨'},
  {id:'party', hue:330, name:'Party snacks', emoji:'🎉'},
  {id:'baking', hue:25, name:'Baking', emoji:'🥧'},
  {id:'desserts', hue:350, name:'Desserts', emoji:'🍰'},
  {id:'drinks', hue:200, name:'Drinks', emoji:'☕'},
  {id:'video', hue:230, name:'Video recipes', emoji:'▶️', note:'Dishes we’ve made from a video. The video is the recipe.'},
];
const RECIPES = (window.R || []).filter(r => r && r.id);
const BY_ID = new Map(RECIPES.map(r => [r.id, r]));
const BACKLOG = window.BACKLOG || [];
const TODDLER = RECIPES.filter(r => r.toddler);
const secOf = id => SECTIONS.find(s => s.id === id) || {id, name: id};

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FR = [[0,''],[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾'],[1,'']];
const frac = x => {
  let w = Math.floor(x), r = x - w, best = FR[0];
  for (const f of FR) if (Math.abs(r - f[0]) < Math.abs(r - best[0])) best = f;
  if (best[0] === 1) { w += 1; best = FR[0]; }
  if (w === 0 && !best[1]) return '⅛';
  return (w ? w : '') + best[1];
};
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
const hay = r => norm([r.name, r.ar, r.lede, secOf(r.section).name, r.toddler ? 'toddler friendly' : '', (r.ingredients || []).map(g => g.item).join(' ')].join(' '));
const isAr = s => /[\u0600-\u06FF]/.test(s);
const fmtMin = m => m < 1 ? Math.round(m * 60) + ' sec' : m >= 60 ? (m / 60 | 0) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min';
const fmtDate = d => new Date(d).toLocaleDateString(undefined, {month:'short', day:'numeric', year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : 'numeric'});
const sub = r => r.kind === 'video' ? 'Video recipe' : r.kind === 'note' ? 'Notes only' : (r.time || (r.serves ? 'Serves ' + r.serves : r.makes) || '');

const I = {
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  clear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 9 6 6m0-6-6 6" stroke="var(--surface-2)" stroke-width="2" stroke-linecap="round"/></svg>',
  chev:'<svg class="chev" viewBox="0 0 8 14"><path d="m1 1 6 6-6 6"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.7-7.5 10.1-7.5 10.1z"/></svg>',
  heartFill:'<svg class="heart" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.7-7.5 10.1-7.5 10.1z"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/></svg>',
  print:'<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  timer:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  ext:'<svg class="go" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

/* ---------- personal state ---------- */
const saved = new Set(store.get('cb:saved', []));
const toggleSaved = id => { saved.has(id) ? saved.delete(id) : saved.add(id); store.set('cb:saved', [...saved]); return saved.has(id); };
const pushRecent = id => store.set('cb:recent', [id, ...store.get('cb:recent', []).filter(x => x !== id)].slice(0, 10));
const cookLog = id => store.get('cb:log', {})[id] || [];
const logCooked = id => { const l = store.get('cb:log', {}); l[id] = [Date.now(), ...(l[id] || [])].slice(0, 50); store.set('cb:log', l); };

/* ---------- routing ---------- */
const app = $('#app');
const scrollMem = new Map();
history.scrollRestoration = 'manual';

function parse(path){
  const p = path.replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return {view:'home'};
  if (p === '/saved') return {view:'saved'};
  if (p === '/toddler') return {view:'toddler'};
  if (p === '/backlog') return {view:'backlog'};
  if ((m = p.match(/^\/s\/([\w-]+)$/)) && SECTIONS.some(s => s.id === m[1])) return {view:'home', sec:m[1]};
  if ((m = p.match(/^\/r\/([\w-]+)$/)) && BY_ID.has(m[1])) return {view:'recipe', r:BY_ID.get(m[1])};
  return {view:'home', missing:true};
}

let inApp = false;
let currentRecipe = null;
function go(path, {replace = false, from = null, dir = 'push'} = {}){
  inApp = true;
  scrollMem.set(location.pathname, scrollY);
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  navigate(dir, () => render(true), from);
}
function goBack(){
  if (inApp) { history.back(); return; }
  const v = parse(location.pathname);
  go(v.view === 'recipe' ? '/s/' + v.r.section : '/', {replace: true, dir: 'back'});
}

/* Page transitions. Push slides the new page in from the right, back slides it out,
   tab switches cross-fade, and a recipe's name morphs from its list row into the page
   heading: both carry view-transition-name "title" (the heading always, the row only
   for the length of one transition). */
function navigate(dir, fn, from, leaving){
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { fn(); return; }
  const root = document.documentElement;
  root.dataset.nav = dir;
  const named = from && from.querySelector('.vt');
  if (named && !named.closest('.recipe')) named.style.viewTransitionName = 'title';
  const t = document.startViewTransition(() => {
    fn();
    if (dir === 'back' && leaving) { const el = $(`a[href="/r/${leaving}"] .vt`); if (el) el.style.viewTransitionName = 'title'; }
  });
  t.finished.finally(() => { delete root.dataset.nav; $$('.row .vt,.tile .vt').forEach(e => e.style.viewTransitionName = ''); });
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const href = a.getAttribute('href');
  if (!href.startsWith('/') || href.startsWith('//')) return;
  e.preventDefault();
  if (href === location.pathname) { scrollTo({top:0, behavior:'smooth'}); return; }
  go(href, {from: a, dir: a.closest('#tabbar') ? 'tab' : 'push'});
});
addEventListener('popstate', () => { const leaving = currentRecipe; navigate('back', () => render(false), null, leaving); });

/* Swipe in from the left edge to go back. Only in the installed app: Safari already
   does this itself, and two backs from one swipe would be worse than none. */
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let edge = null;
addEventListener('touchstart', e => {
  const t = e.touches[0];
  edge = standalone && t.clientX < 24 && location.pathname !== '/' && !document.body.matches('.cooking,.sheet-open') ? {x: t.clientX, y: t.clientY} : null;
}, {passive:true});
addEventListener('touchend', e => {
  if (!edge) return;
  const t = e.changedTouches[0], dx = t.clientX - edge.x, dy = Math.abs(t.clientY - edge.y);
  edge = null;
  if (dx > 70 && dx > dy * 1.5) goBack();
}, {passive:true});

/* old cookbook links used #recipe-id */
if (location.hash.length > 1) {
  const h = decodeURIComponent(location.hash.slice(1));
  const to = BY_ID.has(h) ? '/r/' + h : h.startsWith('s-') ? '/s/' + h.slice(2) : h === 'backlog' ? '/backlog' : null;
  if (to) history.replaceState(null, '', to);
}

let cleanup = [];
function render(isPush){
  cleanup.forEach(f => f()); cleanup = [];
  document.body.classList.remove('scrolled');
  const v = parse(location.pathname);
  currentRecipe = v.view === 'recipe' ? v.r.id : null;
  $$('#tabbar a').forEach(a => a.toggleAttribute('aria-current', false));
  const tab = v.view === 'saved' ? 'saved' : v.view === 'backlog' ? 'backlog' : 'home';
  $(`#tabbar a[data-tab=${tab}]`).setAttribute('aria-current', 'page');
  if (v.view === 'recipe') renderRecipe(v.r);
  else if (v.view === 'saved') renderSaved();
  else if (v.view === 'backlog') renderBacklog();
  else if (v.view === 'toddler') renderToddler();
  else if (v.sec) renderSection(v.sec);
  else renderHome();
  const y = isPush ? 0 : (scrollMem.get(location.pathname) || 0);
  scrollTo(0, y);
  onScroll();
}

let scrollThreshold = 40;
function onScroll(){ document.body.classList.toggle('scrolled', scrollY > scrollThreshold); }
addEventListener('scroll', onScroll, {passive:true});

/* ---------- shared bits ---------- */
const count = id => RECIPES.filter(r => r.section === id).length;
const meta = r => [
  cookLog(r.id).length ? '<span class="badge">Cooked</span>' : '',
  esc(sub(r)),
  r.toddler ? 'Toddler' : '',
  r.ar ? `<span class="ar" dir="rtl" lang="ar">${esc(r.ar)}</span>` : '',
].filter(Boolean).join('<span class="dot"></span>');
const row = r => `<a class="row" href="/r/${r.id}">
  <span class="tx"><b class="vt">${esc(r.name)}</b><small>${meta(r)}</small></span>
  ${saved.has(r.id) ? I.heartFill : ''}${I.chev}</a>`;
const tile = r => {
  const l = cookLog(r.id);
  return `<a class="tile" href="/r/${r.id}"><span class="k">${l.length ? 'Cooked ' + esc(fmtDate(l[0])) : esc(secOf(r.section).name)}</span><b class="vt">${esc(r.name)}</b><small>${esc(sub(r))}</small></a>`;
};
const topbar = title => `<header class="topbar"><div class="in"><span class="mini">${esc(title)}</span></div></header>`;
const backbar = (title, href, acts = '<span class="round-space"></span>') => `<div class="float-bar">
  <a class="round" href="${href}" id="back" aria-label="Back">${I.back}</a>
  <span class="t">${esc(title)}</span>${acts}</div>`;
function wireBack(){
  $('#back').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); goBack(); });
}

/* ---------- home ---------- */
function cookedLately(){
  const log = store.get('cb:log', {});
  const cooked = Object.keys(log).filter(id => BY_ID.has(id) && log[id].length).sort((a, b) => log[b][0] - log[a][0]);
  return [...new Set([...cooked, ...store.get('cb:recent', [])])].map(id => BY_ID.get(id)).filter(Boolean).slice(0, 8);
}

function renderHome(){
  scrollThreshold = 50;
  const lately = cookedLately();
  app.innerHTML = `<div class="view">
    ${topbar('Cookbook')}
    <div class="wrap">
      <div class="big"><h1>Cookbook</h1><p class="sub">${RECIPES.length} recipes</p></div>
      <button class="search-btn" id="find" aria-label="Search recipes">${I.search}<span>Recipes, ingredients, <span class="ar" lang="ar">عربي</span></span></button>
      ${TODDLER.length ? `<div class="list quick"><a class="row" href="/toddler"><span class="tx"><b>Toddler friendly</b></span><small>${TODDLER.length}</small>${I.chev}</a></div>` : ''}
      ${lately.length ? `<section class="sec"><div class="sec-h plain"><h2>Cooked lately</h2></div><div class="rail">${lately.map(tile).join('')}</div></section>` : ''}
      <section class="sec"><div class="sec-h plain"><h2>Sections</h2></div>
        <div class="grid">${SECTIONS.filter(s => count(s.id)).map(s =>
          `<a class="stile" href="/s/${s.id}" style="--h:${s.hue}"><b>${esc(s.name)}</b><span>${count(s.id)}</span></a>`).join('')}</div>
      </section>
      <p class="foot">Ticks, servings, timers and favourites are kept on this phone.</p>
    </div></div>`;
  $('#find').addEventListener('click', openSearch);
}

function renderSection(sec){
  scrollThreshold = 50;
  const s = secOf(sec), rs = RECIPES.filter(r => r.section === sec);
  app.innerHTML = `<div class="view">
    ${backbar(s.name, '/')}
    <div class="wrap">
      <div class="big"><h1>${esc(s.name)}</h1><p class="sub">${rs.length} recipes${s.note ? '. ' + esc(s.note) : ''}</p></div>
      <div class="list top">${rs.map(row).join('')}</div>
    </div></div>`;
  wireBack();
}

/* Every recipe with a `toddler` note, in section order, with the note under its name. */
function renderToddler(){
  scrollThreshold = 50;
  app.innerHTML = `<div class="view">
    ${backbar('Toddler friendly', '/')}
    <div class="wrap">
      <div class="big"><h1>Toddler friendly</h1><p class="sub">${TODDLER.length} recipes, with what to change for a toddler</p></div>
      ${SECTIONS.map(s => [s, TODDLER.filter(r => r.section === s.id)]).filter(([, rs]) => rs.length).map(([s, rs]) =>
        `<section class="sec"><div class="sec-h"><h2>${esc(s.name)}</h2></div><div class="list">${rs.map(r =>
          `<a class="row" href="/r/${r.id}"><span class="tx"><b class="vt">${esc(r.name)}</b><small>${esc(r.toddler)}</small></span>${saved.has(r.id) ? I.heartFill : ''}${I.chev}</a>`).join('')}</div></section>`).join('')}
    </div></div>`;
  wireBack();
}

/* ---------- search sheet ---------- */
function searchHits(q){
  const words = norm(q.trim()).split(/\s+/).filter(Boolean);
  return RECIPES.filter(r => { const h = hay(r); return words.every(w => h.includes(w)); })
    .sort((a, b) => (norm(b.name).includes(words[0]) - norm(a.name).includes(words[0])));
}
function openSearch(){
  const el = document.createElement('div');
  el.className = 'search-sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Search');
  el.innerHTML = `<div class="ss-top">
      <form class="search" role="search">${I.search}
        <input type="search" placeholder="Recipes, ingredients, عربي" aria-label="Search recipes or ingredients" autocomplete="off" autocorrect="off" enterkeyhint="search">
        <button class="clear" type="button" aria-label="Clear search">${I.clear}</button></form>
      <button class="cancel" type="button">Cancel</button></div>
    <div class="ss-body wrap"></div>`;
  document.body.appendChild(el);
  document.body.classList.add('sheet-open');
  const q = $('input', el), form = $('form', el), body = $('.ss-body', el);
  q.focus();
  requestAnimationFrame(() => el.classList.add('open'));
  const remember = () => { const v = q.value.trim(); if (v) store.set('cb:searches', [v, ...store.get('cb:searches', []).filter(x => x !== v)].slice(0, 6)); };
  const draw = () => {
    const v = q.value.trim();
    form.classList.toggle('has', !!v);
    if (!v) {
      const recent = store.get('cb:searches', []);
      body.innerHTML = recent.length
        ? `<div class="sec-h plain"><h2>Recent</h2><button class="mini-btn" data-clear-recent>Clear</button></div>
           <ul class="recents">${recent.map(s => `<li><button data-q="${esc(s)}">${I.search}<span>${esc(s)}</span></button></li>`).join('')}</ul>`
        : `<p class="ss-hint">Search by name, by an ingredient you have, or in Arabic.</p>`;
      return;
    }
    const hits = searchHits(v);
    body.innerHTML = hits.length
      ? `<p class="ss-count">${hits.length} ${hits.length === 1 ? 'recipe' : 'recipes'}</p><div class="list top">${hits.map(row).join('')}</div>`
      : `<div class="empty"><b>Nothing for “${esc(v)}”</b>Try an ingredient, like dill or lamb.</div>`;
  };
  const close = (animate = true) => {
    document.body.classList.remove('sheet-open');
    document.removeEventListener('keydown', key);
    if (!animate) { el.remove(); return; }
    el.classList.remove('open'); setTimeout(() => el.remove(), 350);
  };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  q.addEventListener('input', draw);
  form.addEventListener('submit', e => { e.preventDefault(); remember(); q.blur(); });
  $('.clear', el).addEventListener('click', () => { q.value = ''; draw(); q.focus(); });
  $('.cancel', el).addEventListener('click', () => close());
  body.addEventListener('click', e => {
    const r = e.target.closest('[data-q]');
    if (r) { q.value = r.dataset.q; draw(); return; }
    if (e.target.closest('[data-clear-recent]')) { store.set('cb:searches', []); draw(); return; }
    if (e.target.closest('a.row')) { remember(); close(false); }
  });
  draw();
}

/* ---------- saved ---------- */
function renderSaved(){
  scrollThreshold = 50;
  const rs = [...saved].map(id => BY_ID.get(id)).filter(Boolean);
  app.innerHTML = `<div class="view">${topbar('Saved')}<div class="wrap">
    <div class="big"><h1>Saved</h1><p class="sub">${rs.length} recipes</p></div>
    ${rs.length ? `<div class="list" style="border-top:.5px solid var(--line);margin-top:10px">${rs.map(row).join('')}</div>`
      : `<div class="empty"><b>Nothing saved yet</b>Tap the heart on a recipe to keep it here.</div>`}
  </div></div>`;
}

/* ---------- backlog ---------- */
function renderBacklog(){
  scrollThreshold = 50;
  const n = BACKLOG.reduce((a, g) => a + g.items.length, 0);
  app.innerHTML = `<div class="view">${topbar('To try')}<div class="wrap">
    <div class="big"><h1>To try</h1><p class="sub">${n} dishes we want to make someday</p></div>
    ${BACKLOG.map(g => `<section class="bl"><h2>${esc(g.group)}</h2><ul>${g.items.map(i => {
      const t = `<span class="tx"><span${isAr(i.t) ? ' class="ar" dir="rtl" lang="ar"' : ''}>${esc(i.t)}</span>${i.note ? `<small>${esc(i.note)}</small>` : ''}</span>`;
      return `<li>${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener">${t}${I.ext}</a>` : `<div class="it">${t}</div>`}</li>`;
    }).join('')}</ul></section>`).join('')}
  </div></div>`;
}

/* ---------- recipe ---------- */
function ingText(g, f){
  const q = g.text ? g.text : g.q != null ? frac(g.q * f) + (g.u ? ' ' + g.u : '') : '';
  return `${q ? `<span class="q">${esc(q)}</span> ` : ''}${esc(g.item)}${g.opt ? ` <span class="opt">(${esc(g.opt)})</span>` : ''}`;
}

function renderRecipe(r){
  pushRecent(r.id);
  const key = 'cb:' + r.id;
  const base = r.serves || 1;
  const st = Object.assign({serves: base, ing: [], steps: [], tab: 0}, store.get(key, {}));
  const save = () => store.set(key, st);
  const ings = r.ingredients || [], steps = r.steps || [], tips = r.tips || [];
  const hasBoth = ings.length && steps.length;
  const log = cookLog(r.id);
  const nSteps = steps.filter(s => !s.h).length;
  const facts = [
    r.serves ? ['Serves', r.serves] : r.makes ? ['Makes', r.makes.replace(/^Makes\s+/i, '')] : null,
    r.time ? ['Time', r.time.replace(/^About\s+/i, '~')] : null,
    nSteps ? ['Steps', nSteps] : null,
  ].filter(Boolean);
  const pills = [
    log.length ? `Made ${log.length}× · last ${fmtDate(log[0])}` : r.cooked,
    r.verdict,
  ].filter(Boolean);

  app.innerHTML = `<div class="view recipe">
    ${backbar(r.name, '/s/' + r.section, `<div class="acts">
        <button class="round" id="share" aria-label="Share">${I.share}</button>
        <button class="round ${saved.has(r.id) ? 'on' : ''}" id="save" aria-label="Save" aria-pressed="${saved.has(r.id)}">${I.heart}</button>
      </div>`)}
    ${r.photo ? `<div class="hero"><img src="${esc(r.photo)}" alt="${esc(r.name)}"></div>` : ''}
    <div class="wrap wide"><div class="head">
      <a class="crumb" href="/s/${r.section}">${esc(secOf(r.section).name)}</a>
      <div class="title"><h1 class="vt" style="view-transition-name:title">${esc(r.name)}</h1>${r.ar ? `<span class="ar" dir="rtl" lang="ar">${esc(r.ar)}</span>` : ''}</div>
      ${r.lede ? `<p class="lede">${esc(r.lede)}</p>` : ''}
      ${r.toddler ? `<p class="kid"><a href="/toddler">Toddler friendly</a> ${esc(r.toddler)}</p>` : ''}</div>
      ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${pills.length ? `<div class="verdict">${pills.map(p => `<span class="pill">${I.check.replace('<svg', '<svg width="16" height="16" style="fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"')}${esc(p)}</span>`).join('')}</div>` : ''}
      ${(r.links || []).length ? `<div class="links">${r.links.map((l, i) => `<a class="btn ${i ? 'ghost' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${i ? '' : I.play}${esc(l.t)}</a>`).join('')}</div>` : ''}
      ${hasBoth ? `<div class="seg" role="tablist" data-on="${st.tab}"><span class="knob"></span>
        <button role="tab" aria-selected="${st.tab === 0}" data-tab="0">Ingredients</button>
        <button role="tab" aria-selected="${st.tab === 1}" data-tab="1">Steps</button></div>` : ''}
      <div class="cols">
        ${ings.length ? `<section class="pane pane-ing" ${hasBoth && st.tab !== 0 ? 'hidden' : ''}>
          <h2>Ingredients</h2>
          ${r.serves ? `<div class="scale"><div><b>Servings</b><small>${st.serves !== base ? `Recipe is for ${base}` : 'Quantities scale'}</small></div>
            <div class="stepper"><button data-s="-1" aria-label="Fewer servings">−</button><output aria-live="polite">${st.serves}</output><button data-s="1" aria-label="More servings">+</button></div></div>` : ''}
          <ul class="ings">${ings.map((g, i) => g.h ? `<li class="grp">${esc(g.h)}</li>` :
            `<li><label><input type="checkbox" data-i="${i}" ${st.ing.includes(i) ? 'checked' : ''}><span class="tick">${I.check}</span><span class="ing">${ingText(g, st.serves / base)}</span></label></li>`).join('')}</ul>
          <button class="mini-btn" id="clear">Clear ticks</button>
        </section>` : ''}
        ${steps.length ? `<section class="pane pane-steps" ${hasBoth && st.tab !== 1 ? 'hidden' : ''}>
          <h2>Method</h2>
          <ol class="steps">${stepsHtml(steps, st)}</ol>
        </section>` : ''}
      </div>
      ${tips.length ? `<section class="tips"><h2>Tips</h2>${tips.map(t => `<div class="tip"><h3>${esc(t.h)}</h3><p>${esc(t.p)}</p></div>`).join('')}</section>` : ''}
      <div class="end-acts">
        <button class="btn ghost" id="made">${I.check}We made this</button>
        <button class="btn ghost" id="print">${I.print}Print</button>
      </div>
    </div>
    ${nSteps ? `<div class="cook-cta"><button class="btn" id="cook"><span>${I.play}Start cooking</span><small>${nSteps} steps</small></button></div>` : ''}
  </div>`;

  scrollThreshold = 70;

  wireBack();
  $('#save').addEventListener('click', e => {
    const on = toggleSaved(r.id);
    e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', on);
    toast(on ? 'Saved' : 'Removed from saved');
    if (navigator.vibrate) navigator.vibrate(10);
  });
  $('#share').addEventListener('click', async () => {
    const data = {title: r.name, text: r.lede || r.name, url: location.href};
    if (navigator.share) { try { await navigator.share(data); } catch {} }
    else { try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch {} }
  });
  $('#print').addEventListener('click', () => {
    $$('.pane').forEach(p => p.hidden = false);
    print();
    if (hasBoth) $$('.pane').forEach((p, i) => p.hidden = i !== st.tab);
  });
  $('#made').addEventListener('click', () => { logCooked(r.id); toast('Logged as cooked'); render(false); });

  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    st.tab = +b.dataset.tab; save();
    $('.seg').dataset.on = st.tab;
    $$('.seg button').forEach(x => x.setAttribute('aria-selected', +x.dataset.tab === st.tab));
    $$('.pane').forEach((p, i) => p.hidden = i !== st.tab);
    const seg = $('.seg'), top = seg.getBoundingClientRect().top;
    if (top < 100) scrollTo({top: scrollY + top - 100 + 1});
  }));
  $$('[data-s]').forEach(b => b.addEventListener('click', () => {
    st.serves = Math.max(1, Math.min(40, st.serves + +b.dataset.s)); save();
    $('.stepper output').textContent = st.serves;
    $('.scale small').textContent = st.serves !== base ? `Recipe is for ${base}` : 'Quantities scale';
    $$('.ings input').forEach(c => c.nextElementSibling.nextElementSibling.innerHTML = ingText(ings[+c.dataset.i], st.serves / base));
  }));
  $$('.ings input').forEach(c => c.addEventListener('change', () => {
    const i = +c.dataset.i;
    st.ing = c.checked ? [...st.ing, i] : st.ing.filter(x => x !== i); save();
    if (c.checked && navigator.vibrate) navigator.vibrate(8);
  }));
  const clear = $('#clear');
  if (clear) clear.addEventListener('click', () => { st.ing = []; st.steps = []; save(); $$('.ings input').forEach(c => c.checked = false); $$('.steps .done').forEach(li => li.classList.remove('done')); });
  $$('.steps [data-step]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.step, on = !st.steps.includes(i);
    st.steps = on ? [...st.steps, i] : st.steps.filter(x => x !== i); save();
    b.closest('li').classList.toggle('done', on);
  }));
  $$('.steps [data-min]').forEach(b => b.addEventListener('click', () => startTimer(+b.dataset.min, `${r.name}, ${b.dataset.lab}`)));
  const cook = $('#cook');
  if (cook) cook.addEventListener('click', () => openCook(r, st, save));

  /* hide the cook button while scrolling down, show it scrolling up, and keep it
     hidden while the Ingredients/Steps toggle sits low enough on screen to be covered */
  const cta = $('.cook-cta');
  if (cta) {
    let last = scrollY, down = false;
    const f = () => {
      const y = scrollY;
      if (Math.abs(y - last) > 6) { down = y > last && y > 200; last = y; }
      const s = $('.seg') || $('.cols');
      const low = s && s.getBoundingClientRect().top > innerHeight - 170;
      cta.classList.toggle('hide', down || !!low);
    };
    f();
    addEventListener('scroll', f, {passive:true});
    cleanup.push(() => removeEventListener('scroll', f));
  }
}

function stepsHtml(steps, st){
  let n = 0;
  return steps.map((s, i) => {
    if (s.h) return `<li class="sub"><h3>${esc(s.h)}</h3></li>`;
    n++;
    return `<li class="${st.steps.includes(i) ? 'done' : ''}">
      <button class="num" data-step="${i}" aria-label="Mark step ${n} done">${n}</button>
      <div class="txt">${s.tag ? `<span class="tag">${esc(s.tag)}</span>` : ''}<p>${s.t}</p>
        ${s.min ? `<button class="tbtn" data-min="${s.min}" data-lab="step ${n}">${I.timer}${fmtMin(s.min)}</button>` : ''}</div></li>`;
  }).join('');
}

/* ---------- cook mode ---------- */
let wakeLock = null;
async function keepAwake(on){
  try {
    if (on && 'wakeLock' in navigator && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen');
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch {}
}

function openCook(r, st, save){
  unlockAudio();
  const cards = [];
  let head = '';
  (r.steps || []).forEach((s, i) => { if (s.h) head = s.h; else cards.push({...s, i, head}); });
  const ings = r.ingredients || [];
  let at = Math.max(0, cards.findIndex(c => !st.steps.includes(c.i)));
  if (at < 0) at = 0;

  const el = document.createElement('div');
  el.className = 'cook'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Cook mode: ' + r.name);
  el.innerHTML = `
    <div class="top"><button class="x" data-close aria-label="Close cook mode">${I.x}</button><span class="nm">${esc(r.name)}</span>
      ${ings.length ? `<button class="ingbtn" data-ings>Ingredients</button>` : '<span style="width:40px"></span>'}</div>
    <div class="prog">${cards.map(() => '<i></i>').join('')}<i></i></div>
    <div class="stage"></div>
    <div class="nav"><button class="prev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button class="next"></button></div>
    ${ings.length ? `<div class="scrim"></div><div class="ing-drawer" aria-label="Ingredients"><div class="grab"></div><h3>Ingredients</h3><ul>
      ${ings.map((g, i) => g.h ? `<li class="g">${esc(g.h)}</li>` : `<li class="${st.ing.includes(i) ? 'done' : ''}">${ingText(g, (st.serves || 1) / (r.serves || 1))}</li>`).join('')}</ul></div>` : ''}`;
  document.body.appendChild(el);
  document.body.classList.add('cooking');
  document.documentElement.style.overflow = 'hidden';
  keepAwake(true);
  const vis = () => { if (document.visibilityState === 'visible') keepAwake(true); };
  document.addEventListener('visibilitychange', vis);

  const stage = $('.stage', el), prev = $('.prev', el), next = $('.next', el);
  function show(dir){
    const old = $('.card', stage);
    const c = cards[at];
    const card = document.createElement('div');
    if (at >= cards.length) {
      card.className = 'card end';
      card.innerHTML = `<div class="mark">${I.check}</div><h2>Sahtein!</h2><p>That’s every step of ${esc(r.name)}.</p>`;
    } else {
      card.className = 'card';
      card.innerHTML = `<div class="k">Step ${at + 1} of ${cards.length}</div>
        ${c.head ? `<div class="sh">${esc(c.head)}</div>` : ''}${c.tag ? `<div class="tg">${esc(c.tag)}</div>` : ''}
        <p>${c.t}</p>
        ${c.min ? `<button class="ctm" data-min="${c.min}">${I.timer} Start ${fmtMin(c.min)} timer</button>` : ''}`;
      const tb = $('.ctm', card);
      if (tb) tb.addEventListener('click', () => startTimer(c.min, `${r.name}, step ${at + 1}`));
    }
    if (dir && old) {
      card.style.transform = `translateX(${dir * 40}px)`; card.style.opacity = '0';
      stage.appendChild(card);
      requestAnimationFrame(() => requestAnimationFrame(() => { card.style.transform = ''; card.style.opacity = ''; old.style.transform = `translateX(${-dir * 40}px)`; old.style.opacity = '0'; }));
      setTimeout(() => old.remove(), 400);
    } else { stage.innerHTML = ''; stage.appendChild(card); }
    $$('.prog i', el).forEach((b, i) => b.classList.toggle('on', i <= at));
    prev.disabled = at === 0;
    next.textContent = at >= cards.length ? 'We made it' : at === cards.length - 1 ? 'Finish' : 'Next step';
  }
  function move(d){
    if (d > 0 && at >= cards.length) { logCooked(r.id); close(); toast('Logged as cooked'); render(false); return; }
    if (d > 0 && cards[at] && !st.steps.includes(cards[at].i)) { st.steps.push(cards[at].i); save(); }
    const n = Math.max(0, Math.min(cards.length, at + d));
    if (n === at) return;
    at = n; show(d);
  }
  function close(){
    keepAwake(false);
    document.removeEventListener('visibilitychange', vis);
    document.removeEventListener('keydown', key);
    document.body.classList.remove('cooking');
    document.documentElement.style.overflow = '';
    el.remove();
    $$('.steps [data-step]').forEach(b => b.closest('li').classList.toggle('done', st.steps.includes(+b.dataset.step)));
  }
  const key = e => { if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  $('[data-close]', el).addEventListener('click', close);
  const drawer = $('.ing-drawer', el), scrim = $('.scrim', el);
  if (drawer) {
    const tog = o => { drawer.classList.toggle('open', o); scrim.classList.toggle('open', o); };
    $('[data-ings]', el).addEventListener('click', () => tog(!drawer.classList.contains('open')));
    scrim.addEventListener('click', () => tog(false));
    $('.grab', drawer).addEventListener('click', () => tog(false));
  }
  let sx = 0, sy = 0;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  stage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  }, {passive:true});
  show(0);
}

/* ---------- timers ---------- */
let timers = store.get('cb:timers', []).filter(t => t.end > Date.now() - 10 * 60e3);
const tWrap = $('#timers');
let actx = null;
function unlockAudio(){
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0);
  } catch {}
}
function beep(){
  if (!actx) return;
  const t0 = actx.currentTime;
  [0, .18, .36].forEach(d => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.35, t0 + d + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + d + .16);
    o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + .17);
  });
}
function startTimer(min, lab){
  unlockAudio();
  timers.push({id: Date.now() + Math.random(), end: Date.now() + min * 60e3, lab});
  store.set('cb:timers', timers);
  drawTimers();
  toast(`${fmtMin(min)} timer started`);
}
function drawTimers(){
  document.body.style.setProperty('--tn', timers.length);
  tWrap.innerHTML = timers.map(t => `<div class="tm" data-id="${t.id}"><span class="lab">${esc(t.lab)}</span><span class="t"></span><button data-stop>${'Stop'}</button></div>`).join('');
  $$('[data-stop]', tWrap).forEach(b => b.addEventListener('click', () => {
    const id = +b.closest('.tm').dataset.id;
    timers = timers.filter(t => t.id !== id); store.set('cb:timers', timers); drawTimers();
  }));
  tickTimers();
}
let lastBeep = 0;
function tickTimers(){
  let ringing = false;
  for (const t of timers) {
    const el = tWrap.querySelector(`[data-id="${t.id}"]`);
    if (!el) continue;
    const left = Math.max(0, Math.round((t.end - Date.now()) / 1000));
    $('.t', el).textContent = (left >= 3600 ? Math.floor(left / 3600) + ':' + String(Math.floor(left / 60) % 60).padStart(2, '0') : Math.floor(left / 60)) + ':' + String(left % 60).padStart(2, '0');
    if (!left) { ringing = true; if (!el.classList.contains('ring')) { el.classList.add('ring'); $('[data-stop]', el).textContent = 'Done'; } }
  }
  if (ringing && Date.now() - lastBeep > 1500 && Date.now() - Math.max(...timers.filter(t => t.end <= Date.now()).map(t => t.end)) < 60e3) {
    lastBeep = Date.now(); beep(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
}
setInterval(tickTimers, 250);

/* ---------- toast ---------- */
let toastT;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- go ---------- */
render(false);
drawTimers();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
