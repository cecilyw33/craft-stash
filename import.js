'use strict';
/* Add a supply from a pasted shop link.
   Shops built on Shopify let other apps read their product details. Most other shops do not,
   so for those the name is guessed from the words in the link and the rest is left blank.
   Nothing here invents a value: a field is only filled in when the shop's page says it. */

// First match wins, so the more specific kinds come first (a paint brush is a tool, not paint).
const KIND_WORDS = [
  ['other', /\b(pattern(ed)? papers?|card ?stock|gift cards?)\b/i],
  ['kits', /\bkits?\b/i],
  ['patterns', /\bpatterns?\b/i],
  ['cutters', /\b(cookie|clay|fondant) cutters?\b/i],
  ['tools', /\b(hooks?|needles?|brush(es)?|scissors|shears|pliers|tweezers|glue guns?|rotary cutters?|cutting mats?|rulers?|looms?|stitch markers?|trimm(er|ing tool)s?|ribs?|scrapers?|squeegees?|sculpting tools?|clay tools?|sponges?|rolling pins?|kilns?|tools?|cutting machines?|cricut (?:maker|explore|joy|venture)|heat press(?:es)?|blades?|palette knife|punch)\b/i],
  ['stamps', /\bstamps?\b/i],
  ['vinyl', /^(?!.*\b(?:tape|fabric|upholstery)\b).*\b(?:vinyl|htv|iron[ -]on)\b/i],
  ['glue', /\b(glues?|adhesives?|tapes?|washi|mod podge)\b/i],
  ['glaze', /\b(under)?glazes?\b/i],
  ['paint', /\b(paints?|gouache|watercolou?rs?|acrylic colou?rs?)\b/i],
  ['beads', /\b(beads?|delicas?|glass pearls?)\b/i],
  ['yarn', /\b(yarns?|skeins?|hanks?|roving)\b/i],
  ['fabric', /\b(fabrics?|interfacing|fat quarters?|yard cut|yards? of|quilt backing|double knit|jersey knit|flannel|minky|tulle)\b/i],
  ['clay', /\b(clays?|porcelain|stoneware|earthenware|sculpey|fimo)\b/i],
  ['glass', /\b(stained glass|sheet glass|fusible glass|cathedral|opalescent|coe ?\d+|glass)\b/i]
];
const FIBERS = 'merino wool|merino|acrylic|wool|cotton|alpaca|mohair|silk|linen|bamboo|nylon|polyamide|polyester|chenille|cashmere|viscose|rayon|spandex|elastane|lycra|modal|tencel|lyocell|hemp|yak|camel|metallic';

function guessKind(p) {
  for (const text of [p.title, p.type, p.tags]) {
    const hit = KIND_WORDS.find(([, re]) => re.test(text));
    if (hit) return hit[0];
  }
  // Descriptions mention many things, so go by whichever word comes up most.
  const counts = KIND_WORDS.map(([k, re]) => [k, (p.body.match(new RegExp(re.source, 'gi')) || []).length]).sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 1 && counts[0][1] > counts[1][1] ? counts[0][0] : '';
}

const first = (re, ...texts) => { for (const t of texts) { const m = re.exec(t || ''); if (m) return m; } return null; };

// "95% Polyester, 5% Spandex". Only trusted when the parts add up to 100.
function fiberContent(text) {
  const parts = [];
  let sum = 0;
  for (const m of text.matchAll(new RegExp(`(\\d{1,3})\\s?%\\s+(?:[a-z-]+\\s+){0,2}?(${FIBERS})\\b`, 'gi'))) {
    parts.push([m[1], m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()]); sum += Number(m[1]);
    if (sum >= 100) break;
  }
  return sum !== 100 ? '' : parts.length === 1 ? parts[0][1] : parts.map(x => `${x[0]}% ${x[1]}`).join(', ');
}
function yarnWeight(p) {
  const table = [['6 Super bulky', 'super[ _-]?(?:bulky|chunky)'], ['7 Jumbo', 'jumbo'], ['5 Bulky', 'bulky|chunky'], ['3 DK', 'dk|double knit(?:ting)?|light worsted'], ['4 Worsted', 'worsted|aran'], ['1 Fingering', 'fingering|sock|super[ _-]?fine'], ['2 Sport', 'sport'], ['0 Lace', 'lace']];
  const find = (text, wrap) => table.find(([, w]) => new RegExp(wrap(w), 'i').test(text))?.[0];
  return find(p.title, w => `\\b(?:${w})\\b`) || find(p.body, w => `\\b(?:${w})[ -]weight\\b|#\\d\\s+(?:${w})\\b|\\bweight:?\\s*(?:#?\\d\\s*[-/(]?\\s*)?(?:${w})\\b`) || find(p.tags, w => `(?:^|[^a-z])(?:${w})(?:$|[^a-z])`) || '';
}

// Turn what the shop says into the app's own fields for this kind of supply.
function importFields(cat, p, choice) {
  const c = CATALOG[cat], out = {}, picked = choice.map(o => o.value).join(' ');
  const head = [picked, p.title, p.type].join(' \n '), all = head + ' \n ' + p.body;
  const has = k => c.fields.some(f => f.k === k);
  const set = (k, v) => { if (v && has(k) && !out[k]) out[k] = String(v); };

  if (cat === 'glaze') set('kind', /underglaze/i.test(all) ? 'Underglaze' : 'Glaze');
  if (cat === 'clay') set('kind', /polymer|oven[ -]?bake|sculpey|fimo/i.test(all) ? 'Polymer' : /stoneware|porcelain|earthenware|raku|\bcone\b|air[ -]?dry/i.test(all) ? 'Ceramic' : '');
  if (cat === 'fabric') set('kind', /interfacing/i.test(head) ? 'Interfacing' : 'Fabric');
  if (cat === 'glue') set('kind', /\b(tape|washi)\b/i.test(head) ? 'Tape' : 'Glue');

  if (cat === 'vinyl') {
    const v = CATALOG.vinyl.fields[0].opts;
    set('vinylType', /\bhtv\b|heat transfer|iron[ -]on/i.test(head) ? v[2] : /permanent/i.test(head) ? v[0] : /removable/i.test(head) ? v[1] : '');
    const s = first(/(\d+(?:\.\d+)?)\s?(?:"|”|in\b\.?|inch(?:es)?)?\s?x\s?(\d+(?:\.\d+)?)\s?(ft|feet|foot|'|yards?|yds?|"|”|in\b|inch(?:es)?)/i, picked, p.title);
    if (s) { set('width', s[1]); set('rollLength', s[2] + (/^(f|')/i.test(s[3]) ? ' ft' : /^y/i.test(s[3]) ? ' yd' : ' in')); }
  }
  if (cat === 'patterns') {
    // Whichever craft is named first, looking at the name before the description.
    const m = first(/crochet|amigurumi|knit|quilt|cross[ -]?stitch|embroider|sew/i, head, p.tags, p.body)?.[0].toLowerCase() || '';
    set('kind', /^(croch|amig)/.test(m) ? 'Crochet' : m === 'knit' ? 'Knitting' : m === 'quilt' ? 'Quilting' : /^(cross|emb)/.test(m) ? 'Embroidery or cross stitch' : m ? 'Sewing' : '');
    if (/^(Crochet|Knitting)$/.test(out.kind)) {
      set('yarnWeight', yarnWeight(p));
      const yd = first(/(\d[\d,]*)\s?(?:yds?|yards?)\b/i, p.title, p.body), mm = first(/(?:hooks?|needles?)\b[^.]{0,60}?(\d{1,2}(?:\.\d+)?)\s?mm\b/i, p.body);
      set('yarnNeeded', yd && yd[1] + ' yards'); set('needle', mm && mm[1] + ' mm');
    }
  }
  if (cat === 'yarn' || cat === 'fabric') set('material', fiberContent(p.body));
  if (cat === 'yarn') {
    set('weight', yarnWeight(p));
    const about = head + ' \n ' + p.tags;
    set('colorStyle', /self[ -]?strip/i.test(about) ? 'Self-striping' : /ombr[eé]|gradient/i.test(about) ? 'Gradient or ombre' : /variegated|multi-?colou?r/i.test(about) ? 'Variegated' : /speckle/i.test(about) ? 'Speckled' : /heather/i.test(about) ? 'Heathered' : /tweed/i.test(about) ? 'Tweed' : /marled/i.test(about) ? 'Marled' : '');
    const yd = first(/(\d[\d,]*(?:\.\d+)?)\s?(?:yds?|yards?)\b/i, p.title, p.body), m = first(/(\d{2,4})\s?(?:m|meters|metres)\b/i, p.title, p.body);
    set('yardage', yd ? Number(yd[1].replace(/,/g, '')) : m ? Math.round(m[1] * 1.0936) : '');
    set('grams', first(/(\d{2,4}(?:\.\d+)?)\s?(?:g|grams?)\b/i, picked, p.title, p.body)?.[1]);
    const mm = first(/(?:hooks?|needles?)\b[^.]{0,60}?(\d{1,2}(?:\.\d+)?)\s?mm\b/i, p.body);
    set('needle', mm && mm[1] + ' mm');
  }
  if (cat === 'beads') {
    const s = first(/\b(\d{1,2}\/0)\b/, head, p.body)?.[1];
    set('size', s && (c.fields[0].opts.includes(s) ? s : 'Other'));
    set('code', first(/\b(DB-?\d{2,4})\b/i, head, p.body)?.[1]);
    set('grams', first(/(\d+(?:\.\d+)?)\s?(?:g|grams?)\b/i, head, p.body)?.[1]);
  }
  if (cat === 'clay' || cat === 'glaze') {
    const cone = first(/\bcones?\s?(0?\d{1,2}(?:\s?[-/]\s?0?\d{1,2})?)\b/i, head, p.body);
    set('cone', cone && 'Cone ' + cone[1].replace(/\s/g, ''));
  }
  if (cat === 'clay' && out.kind === 'Polymer') {
    const f = first(/(\d{3})\s?°\s?F/i, p.body), t = first(/(\d{1,3}) ?(?:minutes|min)\b(?: per 1\/4\s?(?:in\b|inch|"|”))?/i, p.body);
    set('bakeTemp', f && f[1] + ' °F'); set('bakeTime', t && t[0]);
  }
  if (cat === 'glass') set('coe', first(/\bCOE\s?(\d{2,3})\b/i, head, p.body)?.[1]);
  if (cat === 'fabric') set('width', first(/(\d{2,3}(?:\.\d+)?)\s?(?:"|”|''|in\b\.?|inch(?:es)?)[\s-]*wide|width:?\s*(\d{2,3}(?:\.\d+)?)/i, p.title, p.body)?.slice(1).find(Boolean));
  const cut = cat === 'fabric' && first(/(\d+(?:\.\d+)?)[ -]yards? (?:of|cut)\b/i, p.title);
  if (cut) out.qty = cut[1];
  if (cat === 'stamps') set('pieces', first(/\b(\d{1,3})[ -](?:pieces?|stamps)\b/i, p.title, p.body)?.[1]);
  if (['paint', 'glaze', 'clay', 'glue'].includes(cat)) {
    const s = first(/(\d+(?:\.\d+)?)[ -]?(fl\.? ?oz|oz|ounces?|ml|lbs?|pounds?)\b/i, picked, p.title);
    const size = s && s[1] + ' ' + (/ml/i.test(s[2]) ? 'ml' : /lb|pound/i.test(s[2]) ? 'lb' : 'oz');
    set(cat === 'glue' ? 'glueSize' : 'size', size);
  }

  if (cat === 'tools' && NEEDLES.test(head)) {
    set('group', NEEDLE_GROUP);
    set('needleType', /tunisian/i.test(head) ? 'Tunisian hook' : /crochet|\bhooks?\b/i.test(head) ? 'Crochet hook' : /interchangeable/i.test(head) ? 'Interchangeable tips' : /circular/i.test(head) ? 'Circular' : /double[ -]?point|dpn/i.test(head) ? 'Double pointed' : /straight|single[ -]?point/i.test(head) ? 'Straight' : '');
    const len = first(/(\d{1,2})\s?(?:"|”|in\b|inch(?:es)?)/i, picked, p.title);
    set('needleLength', len && len[1] + ' in');
  }

  // Anything else with a list of choices: use a choice only if the product's own name says it.
  for (const f of c.fields) {
    if (!f.opts || out[f.k] || ['dies', 'foodSafe', 'cut', 'status', 'glueSize', 'coe', 'cone'].includes(f.k)) continue;
    if (f.when && !f.when.slice(1).includes(out[f.when[0]] || c.fields.find(x => x.k === f.when[0]).def)) continue;
    const word = [...f.opts].sort((a, b) => b.length - a.length).find(o => new RegExp(`(?:^|[^a-z0-9])${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i').test(head));
    set(f.k, word);
  }

  const extra = [];
  for (const o of choice) {
    if (/colou?r|shade/i.test(o.name)) out.colorName = o.value;
    else if (/size|length/i.test(o.name) && has('size') && cat !== 'beads') out.size = o.value;
    else extra.push(o.value);
  }
  if (out.needleType) {
    const mm = first(/(\d{1,2}(?:\.\d+)?)\s?mm\b/i, out.size, picked, p.title);
    if (mm) out.size = needleSizes(out.needleType).find(s => s.includes(`(${Number(mm[1])} mm)`)) || out.size || Number(mm[1]) + ' mm';
  }
  out.name = [p.title, ...extra].join(', ').slice(0, 200);
  out.brand = p.brand;
  return out;
}

// Finds the web address in whatever was pasted. Phones often share a title along with the link.
function findLink(text) {
  const u = /https?:\/\/[^\s<>"]+/i.exec(text)?.[0].replace(/[),.;!]+$/, '');
  return cleanLink(u || text);
}
// "/product/caron-simply-soft-yarn-10203" becomes "Caron simply soft yarn".
function nameFromLink(link) {
  const parts = new URL(link).pathname.split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const best = parts.filter(s => /[a-z]{3,}[-_+ ][a-z0-9]/i.test(s)).sort((a, b) => b.length - a.length)[0] || '';
  const words = best.replace(/\.\w{2,5}$/, '').split(/[-_+\s]+/).filter(Boolean);
  while (words.length > 1 && /\d/.test(words.at(-1)) && /^[a-z]*\d{4,}[a-z0-9]*$/i.test(words.at(-1))) words.pop(); // item numbers
  const s = words.join(' ').slice(0, 200);
  return s && s[0].toUpperCase() + s.slice(1);
}

const importGet = url => fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });

// Returns the product, or null when the shop will not share it.
async function readShop(link) {
  const u = new URL(link), handle = /\/products\/([^/]+)/.exec(u.pathname)?.[1].replace(/\.(json|js)$/, '');
  if (!handle) return null;
  let q;
  try { const r = await importGet(`https://${u.host}/products/${handle}.json`); q = r.ok && (await r.json()).product; }
  catch { return null; }
  if (!q || typeof q.title !== 'string' || !q.title.trim() || !Array.isArray(q.variants)) return null;
  const clean = s => String(s ?? '').replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();
  const page = new DOMParser().parseFromString(String(q.body_html || '').replace(/</g, ' <'), 'text/html');
  page.querySelectorAll('script, style').forEach(x => x.remove());
  const vendor = clean(q.vendor), type = clean(q.product_type).replace(/_/g, ' ');
  const options = (Array.isArray(q.options) ? q.options : []).map(o => ({ name: clean(o.name), values: (o.values || []).map(String) }));
  return {
    title: clean(q.title), type, tags: clean(q.tags).slice(0, 2000), body: clean(page.body.textContent).slice(0, 20000),
    brand: /^\d*$/.test(vendor) || vendor === type ? '' : vendor.slice(0, 200), // some shops keep codes here
    options, images: (Array.isArray(q.images) ? q.images : []).filter(i => /^https:\/\//.test(i?.src || '')),
    variants: q.variants.map(v => ({ id: String(v.id), image: v.image_id, picks: options.map((_, n) => String(v['option' + (n + 1)] ?? '')) }))
  };
}
async function readShopPhoto(p, v) {
  const img = p.images.find(i => i.id === v?.image) || p.images[0];
  if (!img) return null;
  try {
    const u = new URL(img.src);
    if (u.hostname === 'cdn.shopify.com') u.searchParams.set('width', '1200');
    const blob = await (await importGet(u)).blob();
    return blob.type.startsWith('image/') ? await readPhoto(blob) : null;
  } catch { return null; }
}

/* ---------- screens ---------- */
let importing = null, importRun = 0;
const importBox = cat => `<form data-form="import" data-cat="${cat || ''}" class="note importbox" novalidate><label><b>Add from a link</b>
  <input name="link" inputmode="url" maxlength="4000" placeholder="Paste a shop link" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></label><button class="btn">Get details</button></form>`;

// Runs a slow step without freezing the app. Gives up quietly if the person has moved on.
async function importStep(form, work) {
  const run = ++importRun, btn = form.querySelector('button:not([type=button])'), label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Reading the shop page…';
  try { const r = await work(); return run === importRun && form.isConnected && dlg.open ? { r } : null; }
  finally { btn.disabled = false; btn.textContent = label; }
}
async function startImport(form) {
  const el = form.elements.link, link = findLink(el.value);
  if (!link) { toast(link === null ? 'That does not look like a web address.' : 'Paste a link first.'); el.focus(); return; }
  const got = await importStep(form, () => navigator.onLine === false ? null : readShop(link));
  if (!got) return;
  const p = got.r;
  importing = { link, p, cat: form.dataset.cat, offline: navigator.onLine === false };
  if (!p) { importing.p = { title: nameFromLink(link), type: '', tags: '', body: '', brand: '', options: [], images: [], variants: [] }; importing.guess = true; return finishImport(form); }
  const want = new URL(link).searchParams.get('variant'), v = p.variants.find(x => x.id === want);
  if (v || p.variants.length < 2) { importing.v = v || p.variants[0]; return finishImport(form); }
  openSheet(`${bar('Which one do you have?', undefined, 'Back')}<form data-form="importPick" novalidate><p class="soft">${esc(p.title)}</p>
    ${p.options.map((o, n) => `<label class="f"><span>${esc(o.name)}</span><select name="o${n}">${o.values.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>`).join('')}
    <button class="btn wide">Next</button></form>`, pickCategory);
}
function pickImport(form) {
  const want = importing.p.options.map((_, n) => form.elements['o' + n].value);
  // If the shop no longer sells that exact combination, keep what was picked and use a photo of the same color.
  const { variants, options } = importing.p, color = options.findIndex(o => /colou?r|shade/i.test(o.name));
  const v = variants.find(x => x.picks.every((y, n) => y === want[n])) || variants.find(x => color >= 0 && x.picks[color] === want[color]);
  importing.v = { image: v?.image, picks: want };
  return finishImport(form);
}
async function finishImport(form) {
  const now = importing;
  const got = await importStep(form, () => now.guess ? null : readShopPhoto(now.p, now.v));
  if (!got) return;
  now.photo = got.r;
  const cat = now.cat || guessKind(now.p);
  if (cat) importForm(cat); else importKinds();
}
function importKinds() {
  openSheet(`${bar('What kind of supply is it?', undefined, 'Back')}<p class="soft">${esc(importing.p.title || siteName(importing.link))}</p>
    <div class="cats">${Object.keys(CATALOG).map(k => `<button data-act="importKind" data-cat="${k}">${icon(k)}${CATALOG[k].label}</button>`).join('')}</div>`, pickCategory);
}
// The color, size and so on that was picked, leaving out options that say nothing ("One size", "Ships now").
const choicesOf = (p, v) => p.options.map((o, n) => ({ name: o.name, value: v?.picks[n] || '', only: o.values.length < 2 }))
  .filter(o => o.value && !/^(default title|(one|single) size)$|\bships?\b/i.test(o.value) && (!o.only || /colou?r|shade|size|length/i.test(o.name)));
function importForm(cat) {
  const { p, v, photo, link, guess, offline } = importing, site = siteName(link);
  const choice = choicesOf(p, v);
  const same = data.items.find(i => i.link === link);
  const said = offline ? 'You are offline, so the shop page could not be read.' : `${site} did not share this product's details.`;
  const note = `<div class="note${guess ? ' warn' : ''}"><b>${guess ? 'Only part of this could be filled in' : `Filled in from ${esc(site)}`}</b>
    <p>${guess ? `${esc(said)} ${p.title ? 'The name comes from the link. ' : ''}Add the rest, and a photo if you like.` : `Check it over, then save.${photo ? '' : ' The photo could not be copied.'}`}</p>
    ${same ? `<p>You already have <b>${esc(same.name)}</b> from this link.</p>` : ''}
    <div class="linkkeys"><button type="button" class="btn quiet small" data-act="importKinds">Not ${esc(CATALOG[cat].label.toLowerCase())}? Change the kind</button></div></div>`;
  itemForm(cat, { ...preset(cat), ...importFields(cat, p, choice), link, thumb: photo?.thumb }, pickCategory, note);
  if (photo) formPhoto = photo;
  dirty = true;
}
