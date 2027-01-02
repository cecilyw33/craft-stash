'use strict';
/* Everything is stored in this browser's IndexedDB. Nothing is sent anywhere. */

const APP = 30; // the same number as VERSION in sw.js, shown in Settings
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const niceDate = s => s ? new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const view = $('#view'), dlg = $('#dlg'), sheet = $('#sheet');

/* ---------- storage ---------- */
const STORES = ['items', 'projects', 'shop', 'photos', 'tests'];
let db;
const data = { items: [], projects: [], shop: [], tests: [] };

function openDB() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('craft-stash', 2);
    r.onupgradeneeded = () => STORES.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); });
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => no(r.error);
  });
}
const ask = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
// Runs all writes in one transaction, so a failure never leaves half a change behind.
function write(fn) {
  return new Promise((ok, no) => {
    const t = db.transaction(STORES, 'readwrite');
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => no(t.error);
    fn(name => t.objectStore(name));
  });
}
const readAll = s => ask(db.transaction(s).objectStore(s).getAll());
async function reload() {
  for (const s of Object.keys(data)) data[s] = await readAll(s);
  data.items.forEach(i => { if (i.cat === 'patterns' && !i.kind) i.kind = patternKind(i); });
}
async function commit(fn) {
  try { await write(fn); await reload(); return true; }
  catch (e) {
    console.error(e);
    await reload();
    toast(e && e.name === 'QuotaExceededError' ? 'Your phone is out of storage. That was not saved.' : 'That was not saved. Please try again.');
    return false;
  }
}
const getPhoto = async id => (await ask(db.transaction('photos').objectStore('photos').get(id)))?.data;
const item = id => data.items.find(i => i.id === id);
const test = id => data.tests.find(t => t.id === id);
const project = id => data.projects.find(p => p.id === id);

/* ---------- shared bits ---------- */
let ui = { tab: 'supplies', craft: '', all: false, cat: '', facet: '', facet2: '', q: '', sort: 'name', testQ: '' };
const PROJECT_CRAFTS = ['Knitting', 'Crochet', 'Weaving', 'Ceramics', 'Sewing', 'Quilting', 'Embroidery', 'Painting', 'Polymer clay', 'Beading', 'Stained glass', 'Paper crafts', 'Vinyl', 'Other'];
let goBack = null, dirty = false, formPhoto, formCtx, toastTimer, readyBackup;

function toast(msg) {
  $('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  (dlg.open ? dlg : document.body).append(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3200);
}
const isLow = i => !!i.low || (num(i.qty) <= 0 && !['kits', 'patterns'].includes(i.cat));
const unit = (i, n = i.qty) => CATALOG[i.cat].unit[num(n) === 1 ? 0 : 1];
// A supply can have several colors. hex is the first one, and hexes lists them all when there is more than one.
const MAX_COLORS = 8;
const colorsOf = o => o.hexes?.length ? o.hexes : o.hex ? [o.hex] : [];
const paint = o => {
  const c = colorsOf(o), at = n => tidy(n * 100 / c.length) + '%';
  return c.length < 2 ? c[0] || '' : `linear-gradient(135deg, ${c.map((x, n) => `${x} ${at(n)} ${at(n + 1)}`).join(', ')})`;
};
const swatch = (o, color, pic) => o.thumb
  ? `<img class="sw" src="${esc(o.thumb)}" alt="">`
  : pic && !o.hex ? `<span class="sw pic">${icon(pic)}</span>`
  : `<span class="sw ${o.hex ? '' : 'blank'}" style="--c:${esc(paint(o) || color || '#888')}"></span>`;
const itemMain = i => `${swatch(i, CATALOG[i.cat].color, iconOf(i))}<span class="main"><span class="name">${esc(i.name)}</span>
  <span class="sub" style="display:block">${esc(join(i.brand, i.colorName, CATALOG[i.cat].line(i)))}</span>${inUse(i) ? `<span class="sub using">${esc(inUse(i))}</span>` : ''}${isLow(i) ? '<span class="low">Running low</span>' : ''}</span>`;
const itemRow = (i, act) => `<li><button class="row" data-act="${act}" data-id="${esc(i.id)}">${itemMain(i)}
  <span class="count">${esc(tidy(num(i.qty)))}<small>${unit(i)}</small></span></button></li>`;
const options = (list, sel, blank) => (blank !== undefined ? `<option value="">${esc(blank)}</option>` : '') +
  [...new Set(sel ? [...list, sel] : list)].map(o => `<option${o === sel ? ' selected' : ''}>${esc(o)}</option>`).join('');
const matches = (i, q) => {
  const hay = [CATALOG[i.cat].label, ...placesOf(i), i.name, i.brand, i.colorName, i.hexes?.length > 1 ? 'multicolor multi-color multicolored' : '', i.location, i.notes, ...CATALOG[i.cat].fields.map(f => i[f.k])].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
};
const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
function hue(i) {
  if (!i.hex) return 999;
  const [r, g, b] = [1, 3, 5].map(n => parseInt(i.hex.slice(n, n + 2), 16) / 255);
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (d < .08 && !(i.hexes?.length > 1)) return 400 + (1 - mx) * 100; // grays after colors, light to dark
  const turn = ((mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) * 60;
  return i.hexes?.length > 1 ? 361 + turn / 10 : turn; // several colors: together, after the single colors
}

function openSheet(html, back) {
  closePicks(); sheet.innerHTML = html; dropEmptyLists(); goBack = back || null; dirty = false;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const bar = (title, right = '<span></span>', left = 'Close') => `<div class="bar"><button data-act="back">${left}</button><b>${esc(title)}</b>${right}</div>`;
function leave() {
  if (dirty && !confirm('Leave without saving your changes?')) return;
  dirty = false;
  if (goBack) goBack(); else { dlg.close(); render(); }
}
dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });

/* ---------- tabs ---------- */
function render() {
  document.querySelectorAll('.tabs button').forEach(b => b.dataset.tab === (ui.tab === 'tests' ? 'supplies' : ui.tab) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({ supplies: vSupplies, projects: vProjects, tests: vTests, shopping: vShopping, settings: vSettings })[ui.tab]();
}

function vSupplies() {
  const home = !ui.craft && !ui.all;
  const pool = ui.craft ? data.items.filter(i => placesOf(i).includes(ui.craft)) : data.items;
  const count = (list, k) => list.filter(i => i.cat === k).length;
  const chips = home ? [] : Object.keys(CATALOG).filter(k => count(pool, k));
  if (!chips.includes(ui.cat)) ui.cat = CRAFTS[ui.craft]?.holds || '';
  const f = ui.cat && CATALOG[ui.cat].fields.find(x => x.k === CATALOG[ui.cat].facet);
  const vals = f ? [...new Set(pool.filter(i => i.cat === ui.cat).map(i => i[f.k]).filter(Boolean))].sort() : [];
  if (!vals.includes(ui.facet)) ui.facet = '';
  const f2 = ui.facet && CATALOG[ui.cat].fields.find(x => x.k === CATALOG[ui.cat].facet2);
  const vals2 = f2 ? [...new Set(pool.filter(i => i.cat === ui.cat && i[f.k] === ui.facet).map(i => i[f2.k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
  if (!vals2.includes(ui.facet2)) ui.facet2 = '';
  view.innerHTML = `${home ? '' : `<div class="crumbs"><button class="up" data-act="craft" data-craft="">‹ All crafts</button>${ui.craft === 'Ceramics' ? '<button class="up" data-act="tab" data-tab="tests">Glaze log ›</button>' : ''}</div>`}
    <div class="head">${home ? '<img class="logo" src="logo.svg" alt="">' : ''}<h1>${esc(ui.craft || (ui.all ? 'All supplies' : 'Supplies'))}</h1><button class="btn" data-act="add">Add supply</button></div>
    ${installNote()}${home ? backupNote() : ''}
    ${pool.length ? `<input type="search" id="q" placeholder="Search ${ui.craft ? esc(ui.craft.toLowerCase()) : 'all supplies'}" aria-label="Search" value="${esc(ui.q)}" autocomplete="off">` : ''}
    ${home ? `<div class="crafts">${Object.entries(CRAFTS).map(([k, c]) => `<button data-act="craft" data-craft="${k}" style="--c:${c.color};--i:${c.ink}"><b>${k}</b><span>${data.items.filter(i => placesOf(i).includes(k)).length}</span>${icon(c.icon)}</button>`).join('')}
      ${data.items.length ? '<button class="btn quiet" data-act="allSupplies">See all supplies in one list</button>' : ''}</div>`
    : pool.length ? `${chips.length > 1 ? `<div class="chips"><button class="chip" data-act="cat" data-cat="" aria-pressed="${!ui.cat}">All ${pool.length}</button>
    ${chips.map(k => `<button class="chip" style="--c:${CATALOG[k].color}" data-act="cat" data-cat="${k}" aria-pressed="${ui.cat === k}"><i></i>${CATALOG[k].label} ${count(pool, k)}</button>`).join('')}</div>` : ''}
    <div class="filters">${vals.length ? `<select id="facet" aria-label="${esc(f.label)}">${options(vals, ui.facet, f.label + ': all')}</select>` : ''}${vals2.length > 1 ? `<select id="facet2" aria-label="${esc(f2.label)}">${options(vals2, ui.facet2, f2.label + ': all')}</select>` : ''}
      <select id="sort" aria-label="Sort">${[['name', 'Sort: name'], ['new', 'Sort: newest'], ['color', 'Sort: color']].map(([v, l]) => `<option value="${v}"${ui.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
    <div id="results"></div>`;
  results();
}
function results() {
  const f = ui.cat && CATALOG[ui.cat].facet, f2 = ui.cat && CATALOG[ui.cat].facet2, q = ui.q.trim(), tiles = $('.crafts');
  // The first screen shows the crafts; a search swaps them for matching supplies.
  if (tiles) { tiles.hidden = !!q; if (!q) { $('#results').innerHTML = ''; return; } }
  const list = data.items.filter(i => (!ui.craft || placesOf(i).includes(ui.craft)) && (!ui.cat || i.cat === ui.cat) && (!ui.facet || i[f] === ui.facet) && (!ui.facet2 || i[f2] === ui.facet2) && (!q || matches(i, q)));
  list.sort(ui.sort === 'new' ? (a, b) => b.added - a.added : ui.sort === 'color' ? (a, b) => hue(a) - hue(b) || byName(a, b) : byName);
  $('#results').innerHTML = list.length ? `<ul class="list">${list.map(i => itemRow(i, 'open')).join('')}</ul>`
    : q || ui.facet ? '<div class="empty"><strong>Nothing matches</strong>Try a different search or filter.</div>'
    : '<div class="empty"><strong>Nothing here yet</strong>Tap Add supply to add the first one.</div>';
}

function vProjects() {
  const groups = PROJECT_STATUS.map(s => [s, data.projects.filter(p => p.status === s).sort((a, b) => b.added - a.added)]).filter(g => g[1].length);
  view.innerHTML = `<div class="head"><h1>Projects</h1><button class="btn" data-act="newProject">New project</button></div>
    ${groups.map(([s, ps]) => `<h2>${s}</h2><ul class="list">${ps.map(p => {
      const d = p.steps.filter(x => x.done).length;
      return `<li><button class="row" data-act="openProject" data-id="${esc(p.id)}">${swatch(p, '#7ac74f', projectIcon(p))}<span class="main"><span class="name">${esc(p.name)}</span>
        <span class="sub" style="display:block">${esc(join(p.craft, p.steps.length && `${d} of ${p.steps.length} steps done`, p.supplies.length && `${p.supplies.length} ${p.supplies.length === 1 ? 'supply' : 'supplies'}`))}</span>${s !== 'Finished' && nextLine(p) ? `<span class="sub upnext">Next: ${esc(nextLine(p))}</span>` : ''}</span></button></li>`;
    }).join('')}</ul>`).join('') || '<div class="empty"><strong>No projects yet</strong>Start one to list its steps and the supplies it uses.</div>'}`;
}

/* ---------- glaze log ---------- */
const glazeLabel = i => i.name + (i.brand ? ` (${i.brand})` : '');
const layerName = l => { const i = item(l.itemId); return i ? glazeLabel(i) : l.name; };
const layerText = l => layerName(l) + (num(l.coats) ? ` × ${tidy(num(l.coats))}` : '');
const testRow = t => `<li><button class="row" data-act="openTest" data-id="${esc(t.id)}">${swatch(t, CATALOG.glaze.color, 'glaze')}<span class="main"><span class="name">${esc(t.name)}</span>
  <span class="sub" style="display:block">${esc(t.layers.map(layerText).join(' + '))}</span><span class="sub" style="display:block">${esc(join(t.cone, t.clay, t.result))}</span></span></button></li>`;
function vTests() {
  view.innerHTML = `<button class="up" data-act="craft" data-craft="Ceramics">‹ Ceramics</button><div class="head"><h1>Glaze log</h1><button class="btn" data-act="newTest">Add test</button></div>
    ${data.tests.length ? `<input type="search" id="testQ" placeholder="Search glazes, clay, cone or result" aria-label="Search your glaze log" value="${esc(ui.testQ)}" autocomplete="off">` : ''}<div id="testList" style="margin-top:12px"></div>`;
  testResults();
}
function testResults() {
  const words = ui.testQ.trim().toLowerCase().split(/\s+/);
  const list = data.tests.filter(t => { const hay = [t.name, t.clay, t.cone, t.result, t.notes, ...t.layers.map(layerName)].join(' ').toLowerCase(); return words.every(w => hay.includes(w)); })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.added - a.added);
  $('#testList').innerHTML = list.length ? `<ul class="list">${list.map(testRow).join('')}</ul>`
    : data.tests.length ? '<div class="empty"><strong>Nothing matches</strong>Try a different search.</div>'
    : '<div class="empty"><strong>No glaze tests yet</strong>Record a test tile with its layers, coats and cone, so you can repeat the ones you love.</div>';
}
async function showTest(id, back) {
  const t = test(id);
  if (!t) return leave();
  const photo = t.thumb && (await getPhoto(id) || t.thumb);
  const facts = [['Result', t.result], ['Cone', t.cone], ['Clay', t.clay], ['Date', niceDate(t.date)], ['Notes', t.notes]].filter(f => f[1]);
  openSheet(`${bar('Glaze test', `<button data-act="editTest" data-id="${esc(id)}">Edit</button>`, back ? 'Back' : 'Close')}
    ${photo ? `<img class="hero" style="--c:var(--card)" src="${esc(photo)}" alt="Photo of ${esc(t.name)}">` : ''}
    <h1>${esc(t.name)}</h1>
    <h2>Layers, first to last</h2>
    ${t.layers.length ? `<dl>${t.layers.map((l, n) => `<div><dt>${n + 1}. ${esc(layerName(l))}</dt><dd>${num(l.coats) ? `${esc(tidy(num(l.coats)))} ${num(l.coats) === 1 ? 'coat' : 'coats'}` : ''}</dd></div>`).join('')}</dl>` : '<p class="soft">No layers recorded.</p>'}
    ${facts.length ? `<h2>Details</h2><dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`, back);
  showTest.back = back;
}
const layerRow = l => `<div class="layer"><input data-layer value="${esc(l.name)}" data-list="dl-glaze" maxlength="300" placeholder="Glaze name" aria-label="Glaze name" autocomplete="off"><input type="number" inputmode="decimal" min="0" step="any" value="${esc(l.coats)}" aria-label="Coats"><button type="button" class="x" data-act="dropLayer" aria-label="Remove layer">×</button></div>`;
function testForm(t, back) {
  const isNew = !t.id;
  formPhoto = undefined; formCtx = { id: t.id };
  openSheet(`${bar(isNew ? 'New glaze test' : 'Edit glaze test', '<button form="testForm" type="submit">Save</button>', 'Cancel')}
    <form id="testForm" data-form="test" novalidate>
      <label class="f"><span>Name or tile number</span><input name="name" value="${esc(t.name)}" maxlength="200" autocomplete="off"></label>
      ${photoField(t)}
      <div class="f"><span>Layers and coats, first to last</span><div id="layers">${(t.layers?.length ? t.layers.map(l => ({ name: layerName(l), coats: l.coats })) : [{ name: '', coats: 3 }]).map(layerRow).join('')}</div>
      <button type="button" class="btn quiet small" data-act="addLayer">Add a layer</button></div>
      ${suggest('dl-glaze', data.items.filter(i => i.cat === 'glaze').map(glazeLabel))}
      <div class="pair"><label class="f"><span>Cone</span><input name="cone" value="${esc(t.cone)}" maxlength="100" data-list="dl-cone" autocomplete="off"></label>
      <label class="f"><span>Date</span><input type="date" name="date" value="${esc(isNew ? today() : t.date)}"></label></div>
      ${suggest('dl-cone', [...CATALOG.glaze.fields.find(f => f.k === 'cone').opts, ...data.tests.map(x => x.cone)])}
      <label class="f"><span>Clay</span><input name="clay" value="${esc(t.clay)}" maxlength="200" data-list="dl-clay" autocomplete="off"></label>
      ${suggest('dl-clay', ['Porcelain', 'White stoneware', 'Speckled stoneware', 'Red stoneware', 'Earthenware', ...data.items.filter(i => i.cat === 'clay' && i.kind === 'Ceramic').map(glazeLabel), ...data.tests.map(x => x.clay)])}
      <label class="f"><span>How it turned out</span><select name="result">${options(TEST_RESULTS, t.result, 'Not fired yet')}</select></label>
      <label class="f"><span>Notes</span><textarea name="notes" maxlength="4000" placeholder="Runs, color changes, where it sat in the kiln">${esc(t.notes)}</textarea></label>
      <button class="btn wide" type="submit">Save</button>
      ${isNew ? '' : `<button class="btn danger wide" type="button" data-act="deleteTest" data-id="${esc(t.id)}">Delete this test</button>`}
    </form>`, back);
}
async function saveTest(form) {
  const el = form.elements, glazes = data.items.filter(i => i.cat === 'glaze');
  const bad = [...form.querySelectorAll('input[type=number]')].find(n => !n.checkValidity());
  if (bad) { toast('Use a number that is zero or more.'); bad.focus(); return; }
  const layers = [...form.querySelectorAll('.layer')].map(r => {
    const [n, c] = r.querySelectorAll('input'), name = n.value.trim(), low = name.toLowerCase();
    const hit = glazes.find(i => glazeLabel(i).toLowerCase() === low) || glazes.find(i => i.name.toLowerCase() === low);
    return { name, coats: num(c.value), itemId: hit ? hit.id : null };
  }).filter(l => l.name);
  const name = el.name.value.trim() || layers.map(l => l.name).join(' + ').slice(0, 200);
  if (!name) { toast('Add a name or at least one glaze.'); el.name.focus(); return; }
  const old = formCtx.id ? test(formCtx.id) : { id: uid(), added: Date.now() };
  const next = { id: old.id, added: old.added, name, layers, thumb: formPhoto === undefined ? old.thumb : formPhoto?.thumb };
  for (const k of ['cone', 'date', 'clay', 'result', 'notes']) next[k] = el[k].value.trim();
  if (await commit(s => { s('tests').put(next); savePhoto(s, next.id); })) { dirty = false; showTest(next.id, formCtx.id ? showTest.back : null); }
}

function vShopping() {
  const low = data.items.filter(isLow).sort(byName);
  view.innerHTML = `<div class="head"><h1>Shopping</h1></div>
    <form data-form="shop" class="addline" style="margin:0"><input name="name" placeholder="Something to buy" aria-label="Something to buy" required maxlength="200"><button class="btn">Add</button></form>
    ${data.shop.length ? `<h2>To buy</h2><ul class="list">${data.shop.map(s => `<li class="row"><label class="check main"><input type="checkbox" data-change="shopDone" data-id="${esc(s.id)}"${s.done ? ' checked' : ''}><span class="${s.done ? 'done' : ''}">${esc(s.name)}</span></label></li>`).join('')}</ul>
    ${data.shop.some(s => s.done) ? '<button class="btn quiet wide" data-act="clearShop">Clear checked items</button>' : ''}` : ''}
    <h2>Running low</h2>
    ${low.length ? `<ul class="list">${low.map(i => `<li class="row">${itemMain(i)}<button class="btn quiet small" data-act="restock" data-id="${esc(i.id)}">Restock</button></li>`).join('')}</ul>`
      : '<p class="soft">Supplies you mark as running low, or that reach zero, show up here.</p>'}`;
}

const meta = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* optional */ } } };
function vSettings() {
  const mode = applyTheme();
  const last = meta.get('lastBackup');
  view.innerHTML = `<div class="head"><h1>Settings</h1></div>
    <h2 style="margin-top:0">Appearance</h2>
    <div class="modes">${[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button data-act="theme" data-theme-choice="${v}" aria-pressed="${mode === v}">${l}</button>`).join('')}</div>
    <p class="soft">Automatic follows your phone's setting.</p>
    <h2>Backup</h2>
    <div class="note"><p><b>${last ? 'Last backup: ' + esc(niceDate(last)) : 'You have not made a backup yet'}</b></p>
    <p class="soft">Your ${data.items.length} supplies, ${data.projects.length} projects and ${data.tests.length} glaze tests are stored only on this device. If you delete the app or lose the phone, a backup file is the only way to get them back.</p></div>
    <button class="btn wide" data-act="backup">Save a backup file</button>
    <p class="soft">On iPhone, choose Save to Files, then pick iCloud Drive.</p>
    <h2>Restore</h2>
    <p class="soft">Open a backup file to bring everything back. It replaces what is in the app now.</p>
    <div class="photo"><label class="btn quiet">Choose a backup file<input type="file" id="restore" accept=".json,application/json"></label></div>
    <h2>App version</h2>
    <p>You have version ${APP}.</p>
    <button class="btn quiet wide" data-act="update">Check for an update</button>
    <p class="soft">Craft Stash also looks for updates by itself when you open it. Updating keeps everything you have added.</p>`;
}

// A nudge when it has been a month since the last backup, or a week of use without one.
function backupNote() {
  if (data.items.length + data.projects.length + data.tests.length < 5 || Date.now() < num(meta.get('backupSnooze'))) return '';
  const last = meta.get('lastBackup'), first = Math.min(...[...data.items, ...data.projects, ...data.tests].map(x => x.added || Date.now()));
  const days = (Date.now() - (last ? new Date(last + 'T12:00').getTime() : first)) / 864e5;
  if (days < (last ? 30 : 7)) return '';
  return `<div class="note warn"><b>${last ? 'Time for a new backup' : 'Make your first backup'}</b><p>${last ? `Your last one was ${esc(niceDate(last))}. ` : ''}Your stash is only on this device until you save a copy.</p>
    <div class="linkkeys"><button class="btn small" data-act="tab" data-tab="settings">Back up</button><button class="btn quiet small" data-act="snooze">Remind me later</button></div></div>`;
}

function installNote() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (standalone || !ios) return '';
  return `<div class="note warn"><b>Add this to your Home Screen first</b><p>In Safari, tap Share, then Add to Home Screen, and open it from the new icon. Supplies you add here in Safari will not appear in the Home Screen app.</p></div>`;
}

/* ---------- supply: detail and form ---------- */
// How many yards a pattern needs, from text like "400 yards" or "350 (400, 450) m". Several sizes: the largest.
function yardsNeeded(text) {
  const t = String(text || ''), found = [];
  for (const m of t.matchAll(/((?:\d[\d,.]*[\s()\[\]\-–—,\/:]*(?:to\s+)?)+)(yds?|yards?|m|met(?:er|re)s?)\b/gi))
    for (const n of m[1].match(/\d{1,3}(?:,\d{3})+(?!\d)|\d+(?:\.\d+)?/g) || []) found.push(Number(n.replace(/,/g, '')) * (/^m/i.test(m[2]) ? 1.0936 : 1));
  if (!found.length && /^\s*\d[\d,]*\s*$/.test(t)) found.push(Number(t.replace(/\D/g, '')));
  return found.length ? Math.ceil(Math.max(...found)) : 0;
}
function yarnCheck(i) {
  if (i.cat !== 'patterns' || !/Knitting|Crochet/.test(i.kind)) return '';
  if (!i.yarnWeight) return '<h2>Do I have enough yarn?</h2><p class="soft">Tap Edit and choose a yarn weight to see which of your yarns could work.</p>';
  const need = yardsNeeded(i.yarnNeeded);
  const list = data.items.filter(y => y.cat === 'yarn' && y.weight === i.yarnWeight && num(y.qty) > 0).map(y => ({ y, have: Math.floor(num(y.yardage) * num(y.qty)) }))
    .sort((a, b) => b.have - a.have || byName(a.y, b.y));
  const says = have => !have ? 'Add its yards per skein to check' : !need ? `${have} yards` : have >= need ? `Enough: you have ${have} yards` : `${need - have} yards short: you have ${have}`;
  const planned = y => data.projects.filter(p => p.status !== 'Finished' && p.supplies.some(s => s.itemId === y.id && s.taken == null)).map(p => p.name).join(', ');
  return `<h2>Do I have enough yarn?</h2><p class="soft">${need ? `Your ${esc(i.yarnWeight)} yarn, checked for ${need} yards of one yarn.` : `Your ${esc(i.yarnWeight)} yarn. Tap Edit and fill in Yarn needed, like "400 yards", to see if you have enough.`}</p>
    ${list.length ? `<ul class="list">${list.map(({ y, have }) => `<li><button class="row" data-act="openYarn" data-id="${esc(y.id)}" data-from="${esc(i.id)}">${swatch(y, CATALOG.yarn.color, 'yarn')}<span class="main"><span class="name">${esc(y.name)}</span><span class="sub" style="display:block">${esc(join(y.brand, y.colorName))}</span><span class="${need && have >= need ? 'enough' : 'sub'}" style="display:block">${says(have)}</span>${planned(y) ? `<span class="sub" style="display:block">Planned for ${esc(planned(y))}</span>` : ''}</span></button></li>`).join('')}</ul>` : `<div class="note">You have no ${esc(i.yarnWeight)} yarn saved.</div>`}`;
}
async function showItem(id, back) {
  const i = item(id);
  if (!i) return leave();
  const c = CATALOG[i.cat], used = data.projects.filter(p => p.patternId === id || p.needles?.includes(id) || p.supplies.some(s => s.itemId === id)), tried = data.tests.filter(t => t.layers.some(l => l.itemId === id));
  const facts = [
    ['Brand', i.brand], ['Color', i.colorName],
    ...c.fields.map(f => [f.label, f.type === 'crafts' ? craftsOf(i).join(', ') : i[f.k]]), ...(c.totals ? c.totals(i) : []),
    ['Stored in', i.location], ['Notes', i.notes]
  ].filter(f => f && f[1]);
  const photo = i.thumb && (await getPhoto(id) || i.thumb);
  openSheet(`${bar(c.label, `<button data-act="edit" data-id="${esc(id)}">Edit</button>`, back ? 'Back' : 'Close')}
    ${photo ? `<img class="hero" style="--c:var(--card)" src="${esc(photo)}" alt="Photo of ${esc(i.name)}">` : ''}${i.hex ? `<div class="hero flat${photo ? ' slim' : ''}" style="--c:${esc(paint(i))}"></div>` : ''}
    <h1>${esc(i.name)}</h1>
    <div class="note" style="margin-top:14px"><div class="stepper"><button data-act="step" data-id="${esc(id)}" data-by="-1" aria-label="One less">−</button>
      <div aria-live="polite"><b>${esc(tidy(num(i.qty)))}</b>${unit(i)}</div><button data-act="step" data-id="${esc(id)}" data-by="1" aria-label="One more">+</button></div>
      <label class="check"><input type="checkbox" data-change="low" data-id="${esc(id)}"${i.low ? ' checked' : ''}>Running low (adds it to Shopping)</label></div>
    ${facts.length ? `<dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${safeLink(i.link) ? `<a class="btn quiet wide" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">Open ${i.cat === 'patterns' ? 'pattern ' : ''}on ${esc(siteName(i.link))}</a>` : ''}
    ${i.cat === 'patterns' ? `<button class="btn wide" data-act="startProject" data-id="${esc(id)}">Start a project with this</button>` : ''}
    ${yarnCheck(i)}
    ${used.length ? `<h2>Used in</h2><ul class="list">${used.map(p => `<li><button class="row" data-act="openProject" data-id="${esc(p.id)}"><span class="main"><span class="name">${esc(p.name)}</span><span class="sub" style="display:block">${esc(p.status)}</span></span></button></li>`).join('')}</ul>` : ''}
    ${tried.length ? `<h2>Glaze tests</h2><ul class="list">${tried.map(testRow).join('')}</ul>` : ''}`, back);
  showItem.back = back;
}

const photoField = o => `<div class="photo" id="photoBox">${photoInner(o.thumb)}</div>`;
const photoInner = thumb => `${thumb ? `<img src="${esc(thumb)}" alt="Current photo">` : ''}<label class="btn quiet">${thumb ? 'Change photo' : 'Add photo'}<input type="file" id="photo" accept="image/*"></label>${thumb ? '<button type="button" class="btn danger" data-act="dropPhoto">Remove</button>' : ''}`;
const suggest = (id, list) => `<datalist id="${id}">${[...new Set(list.filter(Boolean))].sort().map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;

function field(f, v, cat) {
  if (f.type === 'crafts') return `<fieldset class="f"><legend>${f.label} (pick all that fit)</legend><div class="multi">${CRAFT_TAGS.map(c => `<label><input type="checkbox" name="crafts" value="${c}"${v.includes(c) ? ' checked' : ''}><span>${c}</span></label>`).join('')}</div></fieldset>`;
  const past = data.items.filter(i => i.cat === cat).map(i => i[f.k]);
  const ctl = f.type === 'select' ? `<select name="${f.k}">${options(f.opts, v, f.def ? undefined : 'Not set')}</select>`
    : f.type === 'number' ? `<input name="${f.k}" type="number" inputmode="decimal" min="0" step="any" value="${esc(v)}">`
    : `<input name="${f.k}" value="${esc(v)}" maxlength="200" autocomplete="off"${f.type === 'suggest' ? ` data-list="dl-${f.k}"` : ''}>${f.type === 'suggest' ? suggest('dl-' + f.k, [...f.opts, ...past]) : ''}`;
  return `<label class="f"${f.when ? ` data-when="${f.when[0]}" data-is="${esc(f.when.slice(1).join('|'))}"` : ''}${f.words ? ' data-words' : ''}><span>${f.label}</span>${ctl}</label>`;
}
function applyWhen(form) {
  form.querySelectorAll('[data-when]').forEach(el => { el.hidden = !el.dataset.is.split('|').includes(form.elements[el.dataset.when].value); });
  if (formCtx.cat === 'tools') needleFields(form);
}
// Needles and hooks get extra boxes, sizes to pick from, and a name written from their details.
function needleFields(form) {
  const el = form.elements, on = NEEDLES.test(el.group.value + ' ' + el.name.value) || !!el.needleType.value;
  form.querySelectorAll('[data-words]').forEach(x => { x.hidden = !on; });
  const past = k => data.items.filter(i => i.cat === 'tools' && !!i.needleType === on).map(i => i[k]);
  const fill = (k, list) => {
    const all = [...new Set([...list, ...past(k)].filter(Boolean))];
    document.getElementById('dl-' + k).innerHTML = all.map(o => `<option value="${esc(o)}">`).join('');
    if (all.length) el[k].dataset.list = 'dl-' + k; else el[k].removeAttribute('data-list');
  };
  fill('size', on ? needleSizes(el.needleType.value) : []);
  fill('needleLength', /double/i.test(el.needleType.value) ? ['5 in', '6 in', '7 in', '8 in'] : /straight/i.test(el.needleType.value) ? ['7 in', '9 in', '10 in', '12 in', '14 in'] : /circular/i.test(el.needleType.value) ? ['9 in', '12 in', '16 in', '24 in', '29 in', '32 in', '36 in', '40 in', '47 in', '60 in'] : []);
  if (!on) return;
  if (el.needleType.value) el.size.value = fullSize(el.needleType.value, el.size.value);
  if (el.needleType.value && !el.group.value.trim()) el.group.value = NEEDLE_GROUP;
  // Only writes a name when the box is empty or still holds one the app wrote.
  if (el.name.value.trim() && el.name.value !== form.dataset.autoName) return;
  const name = needleName({ needleType: el.needleType.value, size: el.size.value.trim(), needleLength: el.needleLength.value.trim(), material: el.material.value.trim() });
  if (name) { el.name.value = name; form.dataset.autoName = name; }
}

// Color boxes: one for each color, then an empty one with a plus for adding another.
const colorPick = hex => `<span class="pick${hex ? '' : ' plus'}"><input type="color" name="hex" class="${hex ? '' : 'unset'}" value="${esc(hex || '#888888')}" aria-label="${hex ? 'Change this color' : 'Add a color'}"><button type="button" data-act="dropColor" aria-label="Remove this color">×</button></span>`;
function nextColor(box) {
  const all = [...box.querySelectorAll('[name=hex]')];
  all.forEach(x => { if (!x.classList.contains('unset')) { x.setAttribute('aria-label', 'Change this color'); x.parentElement.classList.remove('plus'); } });
  if (all.length < MAX_COLORS && !all.some(x => x.classList.contains('unset'))) box.insertAdjacentHTML('beforeend', colorPick(''));
}
function itemForm(cat, i, back, note) {
  const c = CATALOG[cat], isNew = !i.id;
  formPhoto = undefined; formCtx = { cat, id: i.id, back };
  openSheet(`${bar(isNew ? 'Add ' + c.label.toLowerCase() : 'Edit', '<button form="itemForm" type="submit">Save</button>', isNew ? 'Back' : 'Cancel')}
    ${note || (isNew ? importBox(cat) : '')}
    <form id="itemForm" data-form="item" novalidate>
      <label class="f"><span>Name</span><input name="name" value="${esc(i.name)}" maxlength="200" autocomplete="off"${i.group === NEEDLE_GROUP ? ' placeholder="Written for you from the details below"' : ''}></label>
      ${photoField(i)}
      <div class="pair">
        <label class="f"><span>${c.unit[1][0].toUpperCase() + c.unit[1].slice(1)} you have</span><input name="qty" type="number" inputmode="decimal" min="0" step="any" value="${esc(i.qty ?? 1)}"></label>
        <label class="f"><span>Brand</span><input name="brand" value="${esc(i.brand)}" maxlength="200" data-list="dl-brand" autocomplete="off"></label>
      </div>
      <div class="f"><span id="colorLabel">Colors</span><div class="colors">${[...colorsOf(i), ...(colorsOf(i).length < MAX_COLORS ? [''] : [])].map(colorPick).join('')}</div><input name="colorName" value="${esc(i.colorName)}" maxlength="200" placeholder="Color name" aria-labelledby="colorLabel" autocomplete="off"></div>
      ${c.fields.map(f => field(f, f.type === 'crafts' && !isNew ? craftsOf(i) : i[f.k] ?? f.def ?? '', cat)).join('')}
      <label class="f"><span>Where it's stored</span><input name="location" value="${esc(i.location)}" maxlength="200" data-list="dl-loc" autocomplete="off"></label>
      <label class="f"><span>Shop link</span><input name="link" inputmode="url" value="${esc(i.link)}" maxlength="4000" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></label>
      <label class="f"><span>Notes</span><textarea name="notes" maxlength="4000">${esc(i.notes)}</textarea></label>
      <label class="check"><input type="checkbox" name="low"${i.low ? ' checked' : ''}>Running low</label>
      ${suggest('dl-brand', data.items.map(x => x.brand))}${suggest('dl-loc', data.items.map(x => x.location))}
      <button class="btn wide" type="submit">Save</button>
      ${isNew ? '<button class="btn quiet wide" type="submit" value="more">Save and add another like it</button>' : `<button class="btn danger wide" type="button" data-act="deleteItem" data-id="${esc(i.id)}">Delete this supply</button>`}
    </form>`, back);
  applyWhen($('#itemForm'));
}
// Fill in what we already know when adding from inside a craft.
const preset = cat => !ui.craft ? {} : cat === 'clay' ? { kind: ui.craft === 'Ceramics' ? 'Ceramic' : 'Polymer' } : !CRAFT_TAGS.includes(ui.craft) ? (CATALOG[cat].fields.some(f => f.type === 'crafts') ? { crafts: [] } : {}) : cat === 'patterns' ? { kind: ui.craft === 'Fiber arts' ? 'Knitting' : 'Sewing' } : cat === 'kits' ? { craft: ui.craft } : CATALOG[cat].fields.some(f => f.type === 'crafts') ? { crafts: [ui.craft] } : {};
function pickCategory() {
  const names = { fabric: 'Fabric and interfacing', glaze: 'Glazes and underglazes', clay: ui.craft === 'Ceramics' ? 'Ceramic clay' : ui.craft === 'Polymer clay' ? 'Polymer clay' : 'Polymer and ceramic clay' };
  openSheet(`${bar('What are you adding?')}${importBox()}<div class="cats">${(ui.craft ? CRAFTS[ui.craft].cats : Object.keys(CATALOG)).map(k => `<button data-act="newItem" data-cat="${k}">${icon(k)}${k === 'tools' && ui.craft === 'Tools' ? 'Any other tool' : names[k] || CATALOG[k].label}</button>${k === 'tools' && ['', 'Fiber arts', 'Tools'].includes(ui.craft) ? `<button data-act="newItem" data-cat="tools" data-needles="1">${icon('needles')}Needles and hooks</button>` : ''}`).join('')}</div>`);
}
const savePhoto = (store, id) => {
  if (formPhoto === null) store('photos').delete(id);
  else if (formPhoto) store('photos').put({ id, data: formPhoto.full });
};

async function saveItem(form, more) {
  const { cat, id, back } = formCtx, c = CATALOG[cat], el = form.elements;
  const name = el.name.value.trim();
  if (!name) { toast('Give it a name first.'); el.name.focus(); return; }
  const bad = [...form.querySelectorAll('input[type=number]')].find(n => !n.checkValidity());
  if (bad) { toast('Use a number that is zero or more.'); bad.focus(); return; }
  const link = cleanLink(el.link.value);
  if (link === null) { toast('That shop link does not look like a web address.'); el.link.focus(); return; }
  const old = id ? item(id) : { id: uid(), added: Date.now() };
  const next = { id: old.id, added: old.added, cat, name, qty: num(el.qty.value), low: el.low.checked, link };
  for (const k of ['brand', 'colorName', 'location', 'notes']) next[k] = el[k].value.trim();
  const colors = [...form.querySelectorAll('[name=hex]:not(.unset)')].map(x => x.value);
  next.hex = colors[0] || ''; next.hexes = colors.length > 1 ? colors : undefined;
  for (const f of c.fields) if (f.type === 'crafts') next.crafts = [...form.querySelectorAll('[name=crafts]:checked')].map(x => x.value);
    else if (!el[f.k].closest('[hidden]')) next[f.k] = el[f.k].value.trim();
  next.thumb = formPhoto === undefined ? old.thumb : formPhoto?.thumb;
  if (!await commit(s => { s('items').put(next); savePhoto(s, next.id); })) return;
  dirty = false;
  if (more) {
    const like = { ...next, id: undefined, name: '', colorName: '', hex: '', hexes: undefined, thumb: undefined, notes: '', low: false, qty: 1, code: '', dyeLot: '', link: '' };
    itemForm(cat, like, back); toast(`${name} saved`); $('#itemForm').elements.name.focus();
  } else if (id) showItem(id, showItem.back);
  else { dlg.close(); render(); toast(`${name} saved`); }
}

/* ---------- projects ---------- */
async function showProject(id) {
  const p = project(id);
  if (!p) return leave();
  const photo = p.thumb && (await getPhoto(id) || p.thumb);
  openSheet(`${bar('Project', `<button data-act="editProject" data-id="${esc(id)}">Edit</button>`)}
    ${photo ? `<img class="hero" style="--c:var(--card)" src="${esc(photo)}" alt="Photo of ${esc(p.name)}">` : ''}
    <h1>${esc(p.name)}</h1><p class="soft">${esc(join(p.craft, p.started && 'Started ' + niceDate(p.started)))}</p>
    <label class="f"><span>Status</span><select data-change="projectStatus" data-id="${esc(id)}">${options(PROJECT_STATUS, p.status)}</select></label>
    ${p.notes ? `<div class="note" style="white-space:pre-wrap">${esc(p.notes)}</div>` : ''}
    ${counterHTML(p)}${patternHTML(p)}
    <h2>Steps</h2>
    ${p.steps.length ? `<ul class="list">${p.steps.map((s, n) => `<li class="row"><label class="check main"><input type="checkbox" data-change="stepDone" data-id="${esc(id)}" data-n="${n}"${s.done ? ' checked' : ''}><span class="${s.done ? 'done' : ''}">${esc(s.text)}</span></label><button class="x" data-act="dropStep" data-id="${esc(id)}" data-n="${n}" aria-label="Remove step">×</button></li>`).join('')}</ul>` : ''}
    <form data-form="step" data-id="${esc(id)}" class="addline"><input name="text" placeholder="Next step" aria-label="Next step" required maxlength="300" autocomplete="off"><button class="btn quiet">Add</button></form>
    ${needlesHTML(p)}
    <h2>Supplies</h2>
    ${p.supplies.length ? `<ul class="list">${p.supplies.map((s, n) => supplyRow(p, s, n)).join('')}</ul>` : '<p class="soft">Link supplies from your stash. When you use one, its amount is subtracted for you.</p>'}
    <button class="btn quiet wide" data-act="pickSupply" data-id="${esc(id)}">Add a supply from your stash</button>`);
}
const projectIcon = p => Object.values(CRAFTS).find(c => c.like?.test(p.craft || ''))?.icon;
const usesRows = p => p.counter || /knit|crochet|yarn|loom|weav/i.test(p.craft || '');
function counterHTML(p) {
  const at = `data-id="${esc(p.id)}"`;
  if (!usesRows(p)) return `<button class="btn quiet wide" data-act="addCounter" ${at}>Add a row counter</button>`;
  const c = p.counter || { n: 0, goal: '' }, plan = planOf(p);
  return `<h2>${plan?.word || 'Row'} counter</h2><div class="note counter"><div aria-live="polite"><b id="rowN">${esc(c.n)}</b><span class="soft" id="rowGoal">${esc(goalText(c, plan))}</span></div>
    <div class="keys"><button data-row="-1" ${at} aria-label="Back one row">−</button><button data-row="1" ${at} aria-label="Next row">+</button></div>
    ${plan ? `<div id="nextUp" class="nextup" aria-live="polite">${nextHTML(p, plan)}</div>` : ''}
    <label class="f next"><span>${plan ? 'Your note' : "What's next"}</span><textarea data-next ${at} rows="2" maxlength="2000" placeholder="${plan ? 'Anything to remember' : 'The next stitch or row, like k2, p2 to the end'}">${esc(p.next)}</textarea></label>
    <button class="btn quiet wide" data-act="editRounds" ${at}>${plan ? "Change the pattern's rounds" : "Paste the pattern's rounds"}</button>
    <div class="goal"><label>Goal<input type="number" inputmode="numeric" min="0" step="1" value="${esc(c.goal)}" data-change="goal" ${at}></label><button class="btn quiet small" data-act="resetRows" ${at}>Start over</button></div></div>`;
}
// The counter is how many rounds are finished, so the one to work is the one after it.
const planOf = p => { const r = p.rounds ? readRounds(p.rounds) : null; return r?.length ? r : null; };
const nextRound = (p, plan) => { const n = num(p.counter?.n) + 1, g = plan.get(n); return { n, ...g }; };
function nextHTML(p, plan) {
  const r = nextRound(p, plan);
  if (!r.text) return `<span class="soft">${r.n > plan.length && !plan.endless ? `That was the last ${plan.word.toLowerCase()}. Nice work!${plan.after ? ' ' + esc(plan.after) : ''}` : `Nothing written for ${plan.word.toLowerCase()} ${r.n}.`}</span>`;
  return `<strong>Next: ${plan.word.toLowerCase()} ${r.n}</strong><p>${esc(r.text)}</p>${r.src !== r.n || r.note ? `<span class="soft">${esc(join(r.src !== r.n && `Pattern's ${plan.word.toLowerCase()} ${r.src}`, r.note && 'Repeat ' + r.note, plan.endless && plan.after && 'Then: ' + plan.after))}</span>` : ''}`;
}
function nextLine(p) {
  const plan = usesRows(p) && planOf(p), r = plan && nextRound(p, plan);
  return r?.text ? `${plan.word} ${r.n}: ${r.text}` : p.next?.trim() || '';
}
function roundsForm(id) {
  const p = project(id);
  openSheet(`${bar("Pattern's rounds", '<button form="roundsForm" type="submit">Save</button>', 'Cancel')}
    <form id="roundsForm" data-form="rounds" data-id="${esc(id)}" novalidate>
      <label class="f"><span>Paste the rounds or rows</span><textarea name="rounds" maxlength="40000" rows="10" placeholder="Round 1: k2, p2 to the end&#10;Round 2: knit&#10;Repeat rounds 1 to 2 until round 20" autocapitalize="off" spellcheck="false">${esc(p.rounds)}</textarea></label>
      <p class="soft">Put each round on its own line. Repeats work too, like "repeat rounds 3 to 6 four times" or "until round 30".</p>
      <div id="roundsPreview"></div>
      <button class="btn wide" type="submit">Save</button>
    </form>`, () => showProject(id));
  drawRounds();
}
function drawRounds() {
  const text = $('#roundsForm').elements.rounds.value, r = readRounds(text), w = r.word.toLowerCase(), show = Math.min(r.show, 80);
  $('#roundsPreview').innerHTML = !text.trim() ? '' : !r.length ? '<div class="note">No rounds found yet.</div>' : `<h2>What the app will show</h2>
    ${r.warnings.map(x => `<div class="note low">${esc(x)}</div>`).join('')}
    <p class="soft">${r.length} ${w}${r.length === 1 ? '' : 's'}${r.endless ? ', then the repeat keeps going' : ''}. Check these against your pattern.</p>
    <ul class="list">${Array.from({ length: show }, (_, k) => r.get(k + 1)).map((g, k) => `<li class="row"><span class="main"><span class="name">${r.word} ${k + 1}</span><span class="sub" style="display:block;white-space:pre-wrap">${esc(g?.text || 'Nothing written')}</span></span></li>`).join('')}</ul>
    ${r.length > show ? `<p class="soft">And ${r.length - show} more.</p>` : ''}${r.after ? `<p class="soft">At the end: ${esc(r.after)}</p>` : ''}`;
}
const goalText = (c, plan) => {
  const w = (plan?.word || 'Row').toLowerCase() + 's';
  return !num(c.goal) ? w + ' done' : c.n >= num(c.goal) ? `Goal of ${c.goal} ${w} reached` : `of ${c.goal} ${w} done`;
};
// Counter taps skip the usual save-and-redraw so quick taps are never missed.
function countRow(id, by) {
  const p = project(id);
  p.counter = { goal: '', ...p.counter, n: Math.max(0, num(p.counter?.n) + by) };
  $('#rowN').textContent = p.counter.n; $('#rowGoal').textContent = goalText(p.counter, $('#nextUp') && planOf(p));
  const plan = $('#nextUp') && planOf(p);
  if (plan) $('#nextUp').innerHTML = nextHTML(p, plan);
  write(s => s('projects').put(p)).catch(e => { console.error(e); toast('Your row count was not saved. Please try again.'); });
}
// Saved with every letter, so nothing is lost if the phone locks or the app closes mid-row.
function saveNext(id, text) {
  const p = project(id);
  p.next = text;
  write(s => s('projects').put(p)).catch(e => { console.error(e); toast('Your note was not saved. Please try again.'); });
}
const safeLink = u => /^https?:\/\//i.test(u || '') ? u : '';
// Accepts "ravelry.com/..." or a full address. Returns null if it isn't a web address.
function cleanLink(text) {
  let u = text.trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  return safeLink(u) && !/\s/.test(u) && URL.canParse(u) && new URL(u).hostname.includes('.') ? u : null;
}
const siteName = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'the web'; } };
function patternHTML(p) {
  const pages = p.pattern || [], link = safeLink(p.link), own = p.patternId && item(p.patternId);
  return `<h2>Pattern</h2>
    ${own ? `<ul class="list" style="margin-bottom:10px"><li><button class="row" data-act="openPattern" data-id="${esc(own.id)}" data-from="${esc(p.id)}">${itemMain(own)}</button></li></ul>` : ''}
    ${pages.length ? `<div class="pages">${pages.map((g, n) => `<button data-act="openPage" data-id="${esc(p.id)}" data-n="${n}"><img src="${esc(g.thumb)}" alt="Pattern page ${n + 1}"></button>`).join('')}</div>` : ''}
    ${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open pattern on ${esc(siteName(link))}</a>
    <div class="linkkeys"><button class="btn quiet small" data-act="changeLink">Change link</button><button class="btn danger small" data-act="dropLink" data-id="${esc(p.id)}">Remove link</button></div>` : ''}
    <form data-form="link" data-id="${esc(p.id)}" class="addline" style="margin-bottom:10px" novalidate${link ? ' hidden' : ''}><input name="link" inputmode="url" value="${esc(link)}" maxlength="2000" placeholder="Paste a pattern link" aria-label="Pattern link" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><button class="btn quiet">Save</button></form>
    <div class="photo"><label class="btn quiet">Add pattern photos<input type="file" accept="image/*" multiple data-change="pages" data-id="${esc(p.id)}"></label></div>
    <p class="soft">Links need a connection. Pattern photos work offline.</p>`;
}
async function showPage(id, n) {
  const g = project(id).pattern[n], src = await getPhoto(g.id) || g.thumb;
  openSheet(`${bar(`Page ${Number(n) + 1}`, undefined, 'Back')}<img class="full" src="${esc(src)}" alt="Pattern page ${Number(n) + 1}">
    <p class="soft">Pinch to zoom in.</p><button class="btn danger wide" data-act="dropPage" data-id="${esc(id)}" data-n="${n}">Remove this page</button>`, () => showProject(id));
}
async function addPages(id, files) {
  const added = []; let failed = 0;
  for (const f of files) { try { added.push({ id: `${id}:${uid()}`, ...await readPhoto(f, 2200) }); } catch { failed++; } }
  if (added.length) {
    const p = structuredClone(project(id));
    p.pattern = [...(p.pattern || []), ...added.map(a => ({ id: a.id, thumb: a.thumb }))];
    if (!await commit(s => { s('projects').put(p); added.forEach(a => s('photos').put({ id: a.id, data: a.full })); })) return;
    const y = dlg.scrollTop; await showProject(id); dlg.scrollTop = y;
  }
  if (failed) toast(failed === 1 ? 'One photo could not be opened.' : `${failed} photos could not be opened.`);
}
// Needles and hooks are borrowed, not used up. Finishing a project frees them.
const usersOf = i => data.projects.filter(p => ['In progress', 'Paused'].includes(p.status) && (p.needles?.includes(i.id) || p.supplies.some(s => s.itemId === i.id && s.taken == null)));
function inUse(i) {
  if (!isNeedle(i)) return '';
  const by = usersOf(i), have = num(i.qty);
  return !by.length ? '' : `${by.length < have ? `${by.length} of ${tidy(have)} in use` : 'In use'}: ${by.map(p => p.name).join(', ')}`;
}
function needlesHTML(p) {
  const list = p.needles || [];
  if (!list.length && !usesRows(p)) return '';
  return `<h2>Needles and hooks</h2>${list.length ? `<ul class="list">${list.map((id, n) => {
    const i = item(id), x = `<button class="x" data-act="dropNeedle" data-id="${esc(p.id)}" data-n="${n}" aria-label="Remove ${esc(i?.name || 'needles')} from project">×</button>`;
    return `<li class="row">${i ? itemMain(i) : '<span class="main"><span class="sub">No longer in your stash</span></span>'}${x}</li>`;
  }).join('')}</ul>` : '<p class="soft">Pick what you are using, and your needles will show as in use until the project is finished.</p>'}
    <button class="btn quiet wide" data-act="pickNeedle" data-id="${esc(p.id)}">Add needles or a hook</button>`;
}
function supplyRow(p, s, n) {
  const i = item(s.itemId), at = `data-id="${esc(p.id)}" data-n="${n}"`;
  if (!i) return `<li class="supply"><div class="row"><span class="main"><span class="name">${esc(s.name)}</span><span class="sub" style="display:block">No longer in your stash</span></span><button class="x" data-act="dropSupply" ${at} aria-label="Remove supply">×</button></div></li>`;
  const used = s.taken != null, short = !used && num(s.amount) > num(i.qty);
  return `<li class="supply"><div class="row">${swatch(i, CATALOG[i.cat].color, iconOf(i))}<span class="main"><span class="name">${esc(i.name)}</span>
    <span class="sub" style="display:block">${esc(tidy(num(i.qty)))} ${unit(i)} in stash</span>${short ? '<span class="low">Not enough in stash</span>' : ''}</span><button class="x" data-act="dropSupply" ${at} aria-label="Remove ${esc(i.name)} from project">×</button></div>
    <div class="amt">${used ? `<span class="soft">Used ${esc(tidy(s.taken))} ${unit(i, s.taken)}</span><button class="btn quiet small" data-act="untake" ${at}>Put back</button>`
      : `<input type="number" inputmode="decimal" min="0" step="any" value="${esc(s.amount)}" data-change="amount" ${at} aria-label="Amount needed"><span class="soft">${unit(i, s.amount)} needed</span><button class="btn small" data-act="take" ${at}>Use it</button>`}</div></li>`;
}
function projectForm(p, back) {
  const isNew = !p.id, mine = data.items.filter(i => i.cat === 'patterns').sort(byName);
  formPhoto = undefined; formCtx = { id: p.id };
  openSheet(`${bar(isNew ? 'New project' : 'Edit project', '<button form="projectForm" type="submit">Save</button>', 'Cancel')}
    <form id="projectForm" data-form="project" novalidate>
      <label class="f"><span>Name</span><input name="name" value="${esc(p.name)}" maxlength="200" autocomplete="off"></label>
      ${photoField(p)}
      <label class="f"><span>Craft</span><select name="craft">${options(PROJECT_CRAFTS, p.craft, 'Choose a craft')}</select></label>
      <div class="pair"><label class="f"><span>Status</span><select name="status">${options(PROJECT_STATUS, p.status || 'In progress')}</select></label>
      <label class="f"><span>Started</span><input type="date" name="started" value="${esc(isNew ? today() : p.started)}"></label></div>
      ${mine.length ? `<label class="f"><span>Pattern from your stash</span><select name="patternId"><option value="">None</option>${mine.map(i => `<option value="${esc(i.id)}"${i.id === p.patternId ? ' selected' : ''}>${esc(i.name)} (${esc(i.kind.toLowerCase())})</option>`).join('')}</select></label>` : ''}
      <label class="f"><span>Pattern link</span><input name="link" type="url" inputmode="url" value="${esc(p.link)}" maxlength="2000" placeholder="https://" autocapitalize="off" autocomplete="off"></label>
      <label class="f"><span>Notes</span><textarea name="notes" maxlength="8000">${esc(p.notes)}</textarea></label>
      <button class="btn wide" type="submit">Save</button>
      ${isNew ? '' : `<button class="btn danger wide" type="button" data-act="deleteProject" data-id="${esc(p.id)}">Delete this project</button>`}
    </form>`, back);
}
async function saveProject(form) {
  const el = form.elements, name = el.name.value.trim();
  if (!name) { toast('Give it a name first.'); el.name.focus(); return; }
  const link = cleanLink(el.link.value);
  if (link === null) { toast('That link does not look like a web address.'); el.link.focus(); return; }
  const old = formCtx.id ? project(formCtx.id) : { id: uid(), added: Date.now(), steps: [], supplies: [] };
  // A pattern from the stash brings its link along, unless the project already has one.
  const patternId = el.patternId?.value || '', own = item(patternId);
  const next = { ...old, name, patternId, link: link || (patternId !== (old.patternId || '') && safeLink(own?.link)) || '', craft: el.craft.value, status: el.status.value, started: el.started.value, notes: el.notes.value.trim(), thumb: formPhoto === undefined ? old.thumb : formPhoto?.thumb };
  if (await commit(s => { s('projects').put(next); savePhoto(s, next.id); })) { dirty = false; showProject(next.id); }
}
// Change a copy of the project, save it, then redraw in place.
async function editProjectData(id, fn, alsoItem) {
  const p = structuredClone(project(id));
  fn(p);
  await commit(s => { s('projects').put(p); if (alsoItem) s('items').put(alsoItem); });
  const y = dlg.scrollTop; await showProject(id); dlg.scrollTop = y;
}
function pickSupply(id, needles = false) {
  const have = new Set([...project(id).supplies.map(s => s.itemId), ...(project(id).needles || [])]);
  const draw = q => data.items.filter(i => !have.has(i.id) && (!needles || isNeedle(i)) && (!q || matches(i, q))).sort(byName).map(i => itemRow(i, 'chooseSupply')).join('');
  openSheet(`${bar(needles ? 'Choose needles or a hook' : 'Choose a supply', undefined, 'Back')}<input type="search" id="pickQ" placeholder="Search your supplies" aria-label="Search your supplies" autocomplete="off"><div id="pickList" style="margin-top:12px"></div>`, () => showProject(id));
  pickSupply.id = id;
  pickSupply.draw = v => { const h = draw(v); $('#pickList').innerHTML = h ? `<ul class="list">${h}</ul>` : '<div class="empty"><strong>Nothing to choose</strong>Add it in Supplies first, or try another search.</div>'; };
  pickSupply.draw('');
}

/* ---------- photos ---------- */
async function readPhoto(file, size = 1200) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const shrink = (max, q) => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', q);
    };
    return { full: shrink(size, .8), thumb: shrink(160, .75) };
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- backup ---------- */
async function backup() {
  // iPhone only opens the share sheet right after a tap. If gathering photos takes too long, a second tap finishes it.
  if (!readyBackup) {
    const out = { app: 'craft-stash', version: 1, saved: new Date().toISOString() };
    for (const s of STORES) out[s] = await readAll(s);
    readyBackup = new File([JSON.stringify(out)], `craft-stash-backup-${today()}.json`, { type: 'application/json' });
  }
  const file = readyBackup;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) {
      if (e.name === 'AbortError') { readyBackup = null; return; }
      toast('Your backup is ready. Tap the button again to save it.'); return;
    }
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  readyBackup = null; meta.set('lastBackup', today()); render(); toast('Backup file created');
}
function checkBackup(b) {
  if (b && b.tests === undefined) b.tests = []; // backups made before the glaze log
  const ok = b && b.app === 'craft-stash' && b.version === 1 && STORES.every(s => Array.isArray(b[s]) && b[s].every(r => r && typeof r.id === 'string'))
    && b.items.every(i => Object.hasOwn(CATALOG, i.cat) && typeof i.name === 'string' && (i.crafts === undefined || Array.isArray(i.crafts)) && (!i.hex || /^#[0-9a-f]{6}$/i.test(i.hex)) && (i.hexes === undefined || (Array.isArray(i.hexes) && i.hexes.length <= MAX_COLORS && i.hexes.every(h => /^#[0-9a-f]{6}$/i.test(h)))))
    && b.projects.every(p => typeof p.name === 'string' && PROJECT_STATUS.includes(p.status) && Array.isArray(p.steps) && Array.isArray(p.supplies) && (p.pattern === undefined || Array.isArray(p.pattern)) && (p.needles === undefined || Array.isArray(p.needles)) && (p.rounds === undefined || typeof p.rounds === 'string'))
    && b.tests.every(t => typeof t.name === 'string' && Array.isArray(t.layers));
  if (!ok) throw new Error('not a backup');
}
async function restore(file) {
  let b;
  try { b = JSON.parse(await file.text()); checkBackup(b); }
  catch { toast('That is not a Craft Stash backup file. Nothing was changed.'); return; }
  if (!confirm(`Replace everything in the app with this backup?\n\nIt has ${b.items.length} supplies and ${b.projects.length} projects, plus ${b.tests.length} glaze tests. The ${data.items.length} supplies, ${data.projects.length} projects and ${data.tests.length} glaze tests in the app now will be removed.`)) return;
  if (await commit(s => STORES.forEach(n => { s(n).clear(); b[n].forEach(r => s(n).put(r)); }))) { render(); toast('Backup restored'); }
}

/* ---------- actions ---------- */
const acts = {
  tab: el => { ui.tab = el.dataset.tab; Object.assign(ui, { craft: '', all: false, cat: '', facet: '', q: '' }); readyBackup = null; render(); scrollTo(0, 0); },
  back: leave,
  add: () => ui.cat && ui.craft !== 'Tools' ? itemForm(ui.cat, preset(ui.cat), pickCategory) : pickCategory(),
  newItem: el => itemForm(el.dataset.cat, { ...preset(el.dataset.cat), ...(el.dataset.needles ? { group: NEEDLE_GROUP, crafts: ['Fiber arts'] } : {}) }, pickCategory),
  update: async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) { toast('Updates are not available in this browser.'); return; }
    try { await reg.update(); } catch { toast('Could not check. Make sure you are online.'); return; }
    if (updated) { restart(); return; }
    const next = reg.installing;
    if (!next && !reg.waiting) { toast('You have the latest version.'); return; }
    toast('Getting the update. This takes a few seconds.');
    next?.addEventListener('statechange', () => { if (next.state === 'redundant' && !updated) toast('The update did not finish. Please try again.'); });
  },
  importKinds, importKind: el => importForm(el.dataset.cat),
  craft: el => { Object.assign(ui, { tab: 'supplies', craft: el.dataset.craft, all: false, cat: '', facet: '', q: '' }); render(); scrollTo(0, 0); },
  theme: el => { meta.set('theme', el.dataset.themeChoice); render(); },
  allSupplies: () => { ui.all = true; render(); scrollTo(0, 0); },
  cat: el => {
    const x = $('.chips').scrollLeft;
    ui.cat = el.dataset.cat; ui.facet = ''; render(); $('.chips').scrollLeft = x;
  },
  open: el => showItem(el.dataset.id),
  edit: el => { const id = el.dataset.id, back = showItem.back; itemForm(item(id).cat, item(id), () => showItem(id, back)); },
  step: async el => {
    const i = item(el.dataset.id), by = num(el.dataset.by) * (CATALOG[i.cat].step || 1);
    await commit(s => s('items').put({ ...i, qty: Math.max(0, Math.round((num(i.qty) + by) * 100) / 100) }));
    const y = dlg.scrollTop; await showItem(i.id, showItem.back); dlg.scrollTop = y;
    $(`[data-act=step][data-by="${el.dataset.by}"]`)?.focus({ preventScroll: true });
  },
  deleteItem: async el => {
    const i = item(el.dataset.id);
    if (!confirm(`Delete ${i.name}? This can't be undone.`)) return;
    if (await commit(s => { s('items').delete(i.id); s('photos').delete(i.id); })) { dlg.close(); render(); toast(`${i.name} deleted`); }
  },
  dropColor: el => {
    const box = el.closest('.colors');
    el.closest('.pick').remove(); nextColor(box); dirty = true;
    box.querySelector('.pick:last-child input').focus();
  },
  dropPhoto: () => { formPhoto = null; dirty = true; $('#photoBox').innerHTML = photoInner(); },
  restock: async el => {
    const i = item(el.dataset.id), v = prompt(`How many ${CATALOG[i.cat].unit[1]} of ${i.name} did you buy?`, '1');
    if (v === null) return;
    const n = Number(v);
    if (!(n > 0 && isFinite(n))) { toast('Enter a number greater than zero.'); return; }
    if (await commit(s => s('items').put({ ...i, qty: Math.round((num(i.qty) + n) * 100) / 100, low: false }))) { render(); toast(`${i.name} restocked`); }
  },
  clearShop: async () => { await commit(s => data.shop.filter(x => x.done).forEach(x => s('shop').delete(x.id))); render(); },
  newProject: () => projectForm({}),
  startProject: el => {
    const i = item(el.dataset.id), back = showItem.back, craft = i.kind.startsWith('Embroidery') ? 'Embroidery' : i.kind;
    projectForm({ name: i.name, craft: craft === 'Other' ? '' : craft, link: i.link, patternId: i.id }, () => showItem(i.id, back));
  },
  openPattern: el => { const from = el.dataset.from; return showItem(el.dataset.id, () => showProject(from)); },
  openProject: el => showProject(el.dataset.id),
  editProject: el => projectForm(project(el.dataset.id), () => showProject(el.dataset.id)),
  deleteProject: async el => {
    const p = project(el.dataset.id);
    if (!confirm(`Delete ${p.name}? This can't be undone. Supplies you already used will stay subtracted from your stash.`)) return;
    if (await commit(s => { s('projects').delete(p.id); s('photos').delete(p.id); (p.pattern || []).forEach(g => s('photos').delete(g.id)); })) { dlg.close(); render(); toast(`${p.name} deleted`); }
  },
  newTest: () => testForm({}),
  openTest: el => { const from = sheet.querySelector('[data-act=step]')?.dataset.id, b = showItem.back; return showTest(el.dataset.id, dlg.open && from ? () => showItem(from, b) : null); },
  editTest: el => { const id = el.dataset.id, b = showTest.back; testForm(test(id), () => showTest(id, b)); },
  deleteTest: async el => {
    const t = test(el.dataset.id);
    if (!confirm(`Delete ${t.name}? This can't be undone.`)) return;
    if (await commit(s => { s('tests').delete(t.id); s('photos').delete(t.id); })) { dlg.close(); render(); toast(`${t.name} deleted`); }
  },
  addLayer: () => { $('#layers').insertAdjacentHTML('beforeend', layerRow({ name: '', coats: 1 })); dropEmptyLists(); dirty = true; $('#layers .layer:last-child input').focus(); },
  dropLayer: el => { el.closest('.layer').remove(); dirty = true; },
  changeLink: () => { const f = $('[data-form=link]'); f.hidden = false; f.elements.link.focus(); f.elements.link.select(); },
  dropLink: el => { if (confirm('Remove this pattern link?')) return editProjectData(el.dataset.id, p => { p.link = ''; }); },
  snooze: () => { meta.set('backupSnooze', String(Date.now() + 7 * 864e5)); render(); },
  addCounter: el => editProjectData(el.dataset.id, p => { p.counter = { n: 0, goal: '' }; }),
  resetRows: el => { if (confirm('Set the row count back to 0?')) return editProjectData(el.dataset.id, p => { p.counter = { goal: '', ...p.counter, n: 0 }; }); },
  openPage: el => showPage(el.dataset.id, el.dataset.n),
  dropPage: async el => {
    if (!confirm('Remove this pattern page?')) return;
    const p = structuredClone(project(el.dataset.id)), [g] = p.pattern.splice(el.dataset.n, 1);
    if (await commit(s => { s('projects').put(p); s('photos').delete(g.id); })) showProject(p.id);
  },
  dropStep: el => editProjectData(el.dataset.id, p => p.steps.splice(el.dataset.n, 1)),
  dropSupply: el => editProjectData(el.dataset.id, p => p.supplies.splice(el.dataset.n, 1)),
  editRounds: el => roundsForm(el.dataset.id),
  pickNeedle: el => pickSupply(el.dataset.id, true),
  dropNeedle: el => editProjectData(el.dataset.id, p => p.needles.splice(el.dataset.n, 1)),
  openYarn: el => { const from = el.dataset.from, back = showItem.back; return showItem(el.dataset.id, () => showItem(from, back)); },
  pickSupply: el => pickSupply(el.dataset.id),
  chooseSupply: el => { const i = item(el.dataset.id); editProjectData(pickSupply.id, p => isNeedle(i) ? (p.needles ||= []).push(i.id) : p.supplies.push({ itemId: i.id, name: i.name, amount: 1, taken: null })); },
  take: el => {
    const s = project(el.dataset.id).supplies[el.dataset.n], i = item(s.itemId), n = Math.min(num(s.amount), num(i.qty));
    if (n <= 0) { toast(num(i.qty) <= 0 ? 'There is none left in your stash.' : 'Enter how much you need first.'); return; }
    return editProjectData(el.dataset.id, p => { p.supplies[el.dataset.n].taken = n; }, { ...i, qty: Math.round((num(i.qty) - n) * 100) / 100 });
  },
  untake: el => {
    const s = project(el.dataset.id).supplies[el.dataset.n], i = item(s.itemId);
    return editProjectData(el.dataset.id, p => { p.supplies[el.dataset.n].taken = null; }, { ...i, qty: Math.round((num(i.qty) + num(s.taken)) * 100) / 100 });
  },
  backup
};
let busy = false; // ignore double taps while a save is finishing
async function once(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { console.error(e); toast('Something went wrong. Please try again.'); } finally { busy = false; } }

document.addEventListener('click', e => {
  const row = e.target.closest('[data-row]');
  if (row) { if (!busy) countRow(row.dataset.id, num(row.dataset.row)); return; }
  const el = e.target.closest('[data-act]');
  if (el) once(() => acts[el.dataset.act](el));
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, kind = f.dataset.form;
  const slow = { import: startImport, importPick: pickImport }[kind];
  if (slow) { if (!busy) Promise.resolve(slow(f)).catch(err => { console.error(err); toast('Something went wrong. Please try again.'); }); return; }
  once(async () => {
    if (kind === 'item') await saveItem(f, e.submitter?.value === 'more');
    if (kind === 'test') await saveTest(f);
    if (kind === 'project') await saveProject(f);
    if (kind === 'shop') {
      const name = f.elements.name.value.trim(); if (!name) return;
      await commit(s => s('shop').put({ id: uid(), name, done: false })); render(); $('[data-form=shop] input').focus();
    }
    if (kind === 'link') {
      const link = cleanLink(f.elements.link.value);
      if (!link) { toast(link === null ? 'That link does not look like a web address.' : 'Paste a link first.'); f.elements.link.focus(); return; }
      await editProjectData(f.dataset.id, p => { p.link = link; });
    }
    if (kind === 'rounds') { const text = f.elements.rounds.value.trim(); dirty = false; await editProjectData(f.dataset.id, p => { p.rounds = text; }); dlg.scrollTop = 0; }
    if (kind === 'step') {
      const text = f.elements.text.value.trim(); if (!text) return;
      await editProjectData(f.dataset.id, p => p.steps.push({ text, done: false })); $('[data-form=step] input').focus({ preventScroll: true });
    }
  });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { ui.q = t.value; results(); }
  if (t.id === 'testQ') { ui.testQ = t.value; testResults(); }
  if (t.matches('[data-next]')) saveNext(t.dataset.id, t.value);
  if (t.id === 'pickQ') pickSupply.draw(t.value.trim());
  if (t.type === 'color') { t.classList.remove('unset'); nextColor(t.closest('.colors')); }
  if (t.closest('#roundsForm')) drawRounds();
  if (t.closest('#itemForm, #projectForm, #testForm, #roundsForm')) dirty = true;
});
document.addEventListener('change', async e => {
  const t = e.target, { id, n } = t.dataset;
  if (t.id === 'facet') { ui.facet = t.value; if (CATALOG[ui.cat].facet2) { render(); $('#facet').focus(); } else results(); }
  if (t.id === 'facet2') { ui.facet2 = t.value; results(); }
  if (t.id === 'sort') { ui.sort = t.value; results(); }
  if (t.closest('#itemForm')) applyWhen($('#itemForm'));
  if (t.id === 'photo' && t.files[0]) {
    try { formPhoto = await readPhoto(t.files[0]); dirty = true; $('#photoBox').innerHTML = photoInner(formPhoto.thumb); }
    catch { toast('That photo could not be opened. Try another one.'); }
  }
  if (t.id === 'restore' && t.files[0]) { await restore(t.files[0]); t.value = ''; }
  switch (t.dataset.change) {
    case 'low': await commit(s => s('items').put({ ...item(id), low: t.checked })); break;
    case 'shopDone': await commit(s => s('shop').put({ ...data.shop.find(x => x.id === id), done: t.checked })); render(); break;
    case 'projectStatus': await editProjectData(id, p => { p.status = t.value; }); break;
    case 'stepDone': await editProjectData(id, p => { p.steps[n].done = t.checked; }); break;
    case 'goal': await editProjectData(id, p => { p.counter = { n: 0, ...p.counter, goal: Math.max(0, Math.floor(num(t.value))) || '' }; }); break;
    case 'pages': await once(() => addPages(id, [...t.files])); break;
    case 'amount': await editProjectData(id, p => { p.supplies[n].amount = Math.max(0, num(t.value)); }); break;
  }
});

/* ---------- suggestion lists ----------
   Boxes you can type in or pick from. Drawn by the app because browsers show their built-in version unreliably. */
let picksFor = null;
function closePicks() {
  $('.picks')?.remove();
  picksFor?.setAttribute('aria-expanded', 'false'); picksFor = null;
}
// No arrow on a box that has nothing to suggest yet.
function dropEmptyLists() {
  sheet.querySelectorAll('input[data-list]').forEach(i => { if (!document.getElementById(i.dataset.list)?.options.length) i.removeAttribute('data-list'); });
}
function openPicks(input, all) {
  closePicks();
  const every = [...(document.getElementById(input.dataset.list)?.options || [])].map(o => o.value);
  const q = input.value.trim().toLowerCase();
  const list = all || !q ? every : every.filter(o => o.toLowerCase().includes(q) && o.toLowerCase() !== q);
  if (!list.length) return;
  const box = document.createElement('div');
  box.className = 'picks'; box.id = 'picks'; box.setAttribute('role', 'listbox');
  box.innerHTML = list.map((o, n) => `<button type="button" role="option" tabindex="-1" id="pick${n}" aria-selected="false">${esc(o)}</button>`).join('');
  input.closest('.layer, .f').append(box);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', 'picks'); input.setAttribute('aria-expanded', 'true');
  picksFor = input;
  box.scrollIntoView({ block: 'nearest' });
}
function choosePick(btn) {
  const input = picksFor;
  input.value = btn.textContent;
  input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  closePicks();
}
document.addEventListener('mousedown', e => { if (e.target.closest('.picks')) e.preventDefault(); }); // keep the box focused
document.addEventListener('click', e => {
  const btn = e.target.closest('.picks button');
  if (btn) { e.preventDefault(); choosePick(btn); return; }
  if (e.target.matches('input[data-list]')) { if (picksFor !== e.target) openPicks(e.target, true); }
  else if (picksFor && !e.target.closest('.picks')) closePicks();
});
document.addEventListener('input', e => { if (e.isTrusted && e.target.matches('input[data-list]')) openPicks(e.target); });
document.addEventListener('focusout', e => { if (e.target === picksFor) closePicks(); });
document.addEventListener('keydown', e => {
  if (!e.target.matches('input[data-list]')) return;
  if (!picksFor) { if (e.key === 'ArrowDown') { e.preventDefault(); openPicks(e.target, true); } return; }
  const btns = [...document.querySelectorAll('.picks button')], at = btns.findIndex(b => b.ariaSelected === 'true');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const n = (at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + btns.length) % btns.length;
    btns.forEach((b, k) => b.setAttribute('aria-selected', k === n));
    btns[n].scrollIntoView({ block: 'nearest' }); picksFor.setAttribute('aria-activedescendant', btns[n].id);
  } else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); choosePick(btns[at]); }
  else if (e.key === 'Escape') { e.preventDefault(); closePicks(); }
});

/* ---------- updates ----------
   A new version downloads in the background, then the app restarts itself when nothing is being typed or saved. */
let updated = false; // a newer version is ready and waiting for a restart
function restart() {
  try { sessionStorage.setItem('updated', '1'); } catch { /* optional */ }
  location.reload();
}
const idle = () => !busy && !dlg.open && ![...view.querySelectorAll('input:not([type=checkbox]), textarea')].some(x => x.value);
function watchUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let had = !!sw.controller; // the very first install is not an update
  sw.addEventListener('controllerchange', () => { if (!had) { had = true; return; } updated = true; if (idle()) restart(); });
  // Phones keep an app open for days, so look again each time it comes back on screen.
  document.addEventListener('visibilitychange', () => {
    if (updated) { if (idle()) restart(); }
    else if (!document.hidden) sw.getRegistration().then(reg => reg?.update()).catch(() => {});
  });
  sw.register('sw.js').catch(console.error);
  try { if (sessionStorage.getItem('updated')) { sessionStorage.removeItem('updated'); toast(`Updated to version ${APP}`); } } catch { /* optional */ }
}

/* ---------- start ---------- */
(async () => {
  try { db = await openDB(); await reload(); render(); }
  catch (e) {
    console.error(e);
    view.innerHTML = '<div class="empty"><strong>Craft Stash could not open its storage</strong>If you are in a private browsing window, open it in a regular one.</div>';
    return;
  }
  navigator.storage?.persist?.().catch(() => {});
  watchUpdates();
  addAdditions().then(addCorrections).then(addSwatches).catch(console.error);
})();
