// Supplies to put in the stash with an update. Each one is added once, and skipped if it seems to be there already.
// has: words that show it is already saved (checked against the name, brand, color and link). pic: a photo the shop lets apps use.
const PREMIER = { cat: 'yarn', qty: 2, brand: 'Premier Yarns', colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '235', grams: '50' };
const OPAL = { cat: 'yarn', brand: 'Opal', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '465', grams: '100' };
const NAIF = { cat: 'yarn', name: 'Naif Mela', brand: 'Diana Collection', colorStyle: 'Self-striping', material: 'Cotton blend', weight: '2 Sport', yardage: '164', grams: '50', notes: '45% cotton, 42% wool, 13% nylon. Made in Italy.' };
const AGATE = { cat: 'yarn', name: 'Agate', brand: 'Puppy', colorStyle: 'Gradient or ombre', material: 'Cotton', weight: '3 DK', yardage: '148', grams: '50', notes: 'Made in Japan.' };
const premier = (name, page, variant, colorName, has) => ({ ...PREMIER, id: 'add-premier-' + variant, name, colorName, has, link: `https://premieryarns.com/products/${page}?variant=${variant}`, page, variant });
const ADDITIONS = [
  premier('Fruits Sock', 'fruits', '39670032695378', '2052-12 Strawberry', /premier|fruit/i),
  premier('Fruits Sock', 'fruits', '39670032171090', '2052-06 Pink Grapefruit', /premier|fruit/i),
  premier('Fruits Sock', 'fruits', '39670032269394', '2052-10 Grape', /premier|fruit/i),
  premier('Farmstand', 'pfarmstand', '42245246943314', '2195-03 Tomato', /premier|farmstand|fruit/i),
  premier('Farmstand', 'pfarmstand', '42245247041618', '2195-06 Cucumber', /premier|farmstand|fruit/i),
  premier('Farmstand', 'pfarmstand', '42245247008850', '2195-01 Purple Onion', /premier|farmstand|fruit/i),
  { cat: 'yarn', id: 'add-palette-24569', name: 'Palette', brand: 'Knit Picks', colorName: 'Cotton Candy', hex: '#dc7f9d', colorStyle: 'Solid', material: 'Wool', weight: '1 Fingering', yardage: '231', grams: '50', notes: '100% Peruvian Highland wool.', link: 'https://www.knitpicks.com/cotton-candy/p/24569', has: /palette|knit ?picks/i },
  { ...AGATE, id: 'add-agate-307', colorName: '307', has: /agate/i },
  { ...AGATE, id: 'add-agate-304', colorName: '304', has: /agate/i },
  { ...NAIF, id: 'add-naif-720', colorName: '720', has: /naif/i },
  { ...NAIF, id: 'add-naif-718', colorName: '718', hex: '#8fcfae', hexes: ['#8fcfae', '#1f9a78', '#dfe9a8', '#1f55a5', '#dd9040'], has: /naif/i },
  { ...OPAL, id: 'add-opal-kfs138', name: 'Kesennuma Festival', colorName: 'KFS138', has: /opal|kesennuma/i },
  { ...OPAL, id: 'add-opal-kfs158', name: 'Cremige Beere', colorName: 'KFS158', has: /opal|beere/i },
  { cat: 'kits', id: 'add-kit-wallet', name: 'Leather wallet making kit', craft: 'Leatherwork', status: 'Unopened', has: /wallet/i },
  { cat: 'kits', id: 'add-kit-checks', name: 'Checks & Stripes crochet socks', brand: "Annie's Hook & Needle Kit Club", craft: 'Crochet', status: 'Unopened', has: /checks/i }
];
const ADDED = 'additions-2027-01';

// The color is checked by its last word or number, so "Strawberry" and "2052-12 Strawberry" count as the same.
function alreadyHave(a) {
  const key = a.colorName ? a.colorName.match(/(?:purple onion|cotton candy|\d+|[a-z]+)$/i)[0].toLowerCase() : '';
  return data.items.some(i => i.id === a.id || (a.variant && (i.link || '').includes(a.variant)) || (i.cat === a.cat && a.has.test([i.name, i.brand, i.link].join(' ')) && (!key || [i.name, i.colorName].join(' ').toLowerCase().split(/[^a-z0-9]+/).join(' ').match(new RegExp(`(^| |[a-z])${key}( |$)`)))));
}
async function addAdditions() {
  // Only for a stash already in use, so a brand new copy of the app starts empty.
  if (meta.get(ADDED) || !data.items.length || navigator.onLine === false) return;
  const todo = ADDITIONS.filter(a => !alreadyHave(a));
  const shops = {}, photos = {};
  await Promise.all(todo.filter(a => a.variant).map(async a => {
    const p = await (shops[a.page] ||= readShop(a.link)), v = p?.variants.find(x => x.id === a.variant);
    const photo = v && await readShopPhoto(p, v);
    if (photo) photos[a.id] = photo;
  }));
  const fresh = todo.filter(a => !alreadyHave(a)), now = Date.now(); // look again: something may have been saved meanwhile
  if (fresh.length && !await commit(s => fresh.forEach(({ has, page, variant, ...a }, n) => {
    s('items').put({ qty: 1, low: false, link: '', brand: '', colorName: '', hex: '', location: '', notes: '', ...a, added: now + n, thumb: photos[a.id]?.thumb });
    if (photos[a.id]) s('photos').put({ id: a.id, data: photos[a.id].full });
  }))) return;
  meta.set(ADDED, '1');
  if (!fresh.length) return;
  if (idle()) render();
  toast(`${fresh.length} ${fresh.length === 1 ? 'supply' : 'supplies'} added to your stash`);
}
