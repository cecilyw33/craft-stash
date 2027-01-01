// Supplies to put in the stash with an update. Each one is added once, and skipped if it seems to be there already.
// Each list has its own name, remembered on the phone once it has been added. To add more, start a new list.
// has: words that show it is already saved (checked against the name, brand, color and link). photo: a shop page whose photo apps may use.
const PREMIER = { cat: 'yarn', qty: 2, brand: 'Premier Yarns', colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '235', grams: '50' };
const OPAL = { cat: 'yarn', brand: 'Opal', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '465', grams: '100' };
const NAIF = { cat: 'yarn', name: 'Naif Mela', brand: 'Diana Collection', colorStyle: 'Self-striping', material: 'Cotton blend', weight: '2 Sport', yardage: '164', grams: '50', notes: '45% cotton, 42% wool, 13% nylon. Made in Italy.' };
const AGATE = { cat: 'yarn', name: 'Agate', brand: 'Puppy', colorStyle: 'Gradient or ombre', material: 'Cotton', weight: '3 DK', yardage: '148', grams: '50', notes: 'Made in Japan.' };
const premier = (name, page, variant, colorName, has) => ({ ...PREMIER, id: 'add-premier-' + variant, name, colorName, has, link: `https://premieryarns.com/products/${page}?variant=${variant}`, page, variant });
const glaze = (id, name, brand, code, cone, finish, foodSafe, hex, has, more) => ({ cat: 'glaze', kind: 'Glaze', id: 'add-glaze-' + id, name, brand, colorName: code, cone, finish, foodSafe, hex, has, key: '', ...more });
const under = (id, name, brand, code, cone, hex, has) => ({ cat: 'glaze', kind: 'Underglaze', id: 'add-underglaze-' + id, name, brand, colorName: code, cone, hex, has, key: '' });
const shop = url => ({ link: url, photo: url });
const AMACO = 'Amaco', GOOD = 'https://goodearthclays.com/products/', KRUEGER = 'https://kruegerpottery.com/products/', STUDIO = 'https://craftonline.com.au/products/speedball-studio-plus-473ml-';
const ADDITIONS = {
'additions-2027-01': [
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
],
'additions-2027-01-socks': [
  { cat: 'yarn', id: 'add-world-free-sock', name: 'World Selection Free Sock', brand: 'Yuzawaya', colorName: 'Blue and purple', hex: '#3f6fc4', hexes: ['#3f6fc4', '#7d4fa8'], colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', notes: 'Made for Yuzawaya in Japan. Several versions exist, so copy the yardage from the label.', has: /world selection|yuzawaya/i, key: '' },
  { cat: 'yarn', id: 'add-viola', name: 'Viola', brand: 'Schachenmayr nomotta', colorName: 'Maybe K1039', colorStyle: 'Tweed', material: 'Acrylic', weight: '2 Sport', yardage: '159', grams: '50', notes: '75% acrylic, 18% cotton, 7% nylon. Discontinued.', has: /viola/i, key: '' },
  { cat: 'yarn', id: 'add-wool-free-berry', name: 'Wool-Free Sock Stripes', brand: 'Premier Yarns', colorName: 'Berry Stripes', colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '235', grams: '50', notes: '93% acrylic, 7% PBT. Discontinued.', has: /wool[ -]?free/i, key: 'berry' },
  { cat: 'yarn', id: 'add-kroy-55301', name: 'Kroy Socks Stripes', brand: 'Patons', colorName: '55301', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '166', grams: '50', notes: '75% wool, 25% nylon.', has: /kroy/i },
  { cat: 'yarn', id: 'add-wacki-saki', name: 'Wacki Saki', brand: 'Wisdom Yarns', colorName: 'Kooky Meadow', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '462', grams: '100', notes: '50% merino wool, 25% bamboo, 25% nylon. Discontinued.', has: /saki/i, key: 'kooky' },
  { cat: 'yarn', id: 'add-sugar-hot-green', name: "Sugar'n Cream Super Size", brand: 'Lily', colorName: 'Hot Green', hex: '#8cc63f', colorStyle: 'Solid', material: 'Cotton', weight: '4 Worsted', yardage: '200', grams: '113', notes: '100% cotton.', has: /sugar/i, key: 'hot green', link: 'https://www.yarnspirations.com/products/lily-sugarn-cream-super-size-yarn?variant=47071317819707', page: 'sugar-super', variant: '47071317819707' }
],
'additions-2027-01-glazes': [
  glaze('oil-spot', 'Cosmic Oil Spot', AMACO, 'PC-66', 'Cone 5-6', 'Gloss', 'Yes', '#2f332f', /oil ?spot/i, { ...shop(GOOD + 'pc-66-cosmic-oilspot'), notes: "Potter's Choice. Discontinued." }),
  glaze('tea-dust', 'Cosmic Tea Dust', AMACO, 'PC-63', 'Cone 5-6', 'Satin', 'Yes', '#6b4a1f', /tea ?dust/i, { ...shop(GOOD + 'pc-63-cosmic-tea-dust'), notes: "Potter's Choice. Discontinued." }),
  glaze('orion', 'Orion', 'Coyote', 'MBG174', 'Cone 5-6', 'Gloss', 'Check label', '#3d5a80', /orion/i, { ...shop(KRUEGER + 'mbg174'), notes: 'Constellation series. Brown where thin, blue where thick.' }),
  glaze('nt-br', 'Clear One Brushing', 'Mayco', 'NT-BR', 'Cone 06', 'Gloss', 'Yes', '#e4eef0', /nt-?br|clear one|mayco clear|clear brush/i, shop(KRUEGER + 'mayco-br')),
  glaze('obsidian', 'Obsidian', 'Chrysanthos', '', 'Cone 6', 'Gloss', 'Check label', '#15171c', /obsidian/i, { ...shop('https://theclaydept.com/products/obsidian-stoneware-exotic-pint-cone-6'), notes: 'Can run, so keep the coats even and protect the shelf. Check the firing range on the jar.' }),
  glaze('merlot', 'Smokey Merlot', AMACO, 'PC-57', 'Cone 5-6', 'Satin', 'Yes', '#5f4652', /merlot|melot/i, { ...shop(KRUEGER + 'amaco-pc57'), notes: "Potter's Choice.", qty: 2 }),
  glaze('jasper', 'Blue Jasper Art', 'Western', '4538', 'Cone 5-6', 'Gloss', 'Yes', '#3f7286', /blue jasper/i, { ...shop(KRUEGER + 'western-4538p'), notes: 'Art glazes can run if applied thick.' }),
  glaze('palladium', 'Palladium', AMACO, 'PC-4', 'Cone 5-6', 'Satin', 'No', '#8b8378', /pall?a?dium/i, { ...shop(KRUEGER + 'amaco-pc4'), notes: "Potter's Choice. Metallic, not food safe." }),
  glaze('storm', 'Storm', AMACO, 'C-27', 'Cone 5-6', 'Celadon', 'Yes', '#1d3a4a', /(^| )storm( |$)/i, shop(KRUEGER + 'amaco-c27')),
  glaze('mint', 'Satin Matte Mint', AMACO, 'SM-42', 'Cone 5-6', 'Satin', 'Yes', '#b5cf62', /mint/i, shop(KRUEGER + 'amaco-sm42')),
  glaze('berry-pop', 'Studio Plus Berry Pop', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#dd7f92', /ber+y pop/i, { photo: STUDIO + 'berry-pop' }),
  glaze('caribbean', 'Studio Plus Caribbean', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#6cb9c2', /caribbean/i, { photo: STUDIO + 'caribbean' }),
  glaze('morning-fog', 'Studio Plus Morning Fog', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#a3ab9d', /morning fog/i, { photo: STUDIO + 'morning-fog' }),
  { cat: 'glaze', kind: 'Underglaze', id: 'add-underglaze-black', name: 'Black underglaze', brand: 'Speedball', colorName: 'Black', cone: 'Cone 05-6', hex: '#1b1b1b', notes: 'For greenware or bisque.', has: /speedball.*black|black.*speedball/i, key: '' },
  glaze('tuxedo', 'Stroke & Coat Tuxedo', 'Mayco', 'SC-15', 'Cone 06-6', 'Gloss', 'Yes', '#1c1c1e', /tuxedo/i),
  glaze('cotton-tail', 'Stroke & Coat Cotton Tail', 'Mayco', 'SC-16', 'Cone 06-6', 'Gloss', 'Yes', '#f7f5ef', /cotton ?tail/i),
  glaze('thin-white', '3D Thin Trailing Glaze', 'Chrysanthos', 'White', '', '', 'Check label', '#f4f2ec', /3d.*trail/i, { key: 'white', notes: 'Comes in low fire and high fire (H) versions, so copy the cone from the bottle. Use with a clear glaze.' }),
  glaze('thin-green', '3D Thin Trailing Glaze', 'Chrysanthos', 'Green', '', '', 'Check label', '#3f8f4f', /3d.*trail/i, { key: 'green', notes: 'Comes in low fire and high fire (H) versions, so copy the cone from the bottle. Use with a clear glaze.' }),
  glaze('copper-adventurine', 'Elements Copper Adventurine', 'Mayco', 'EL-121', 'Cone 06-6', 'Gloss', 'Yes', '#4a2f22', /copper a[dv]/i),
  glaze('black-ice', 'Elements Black Ice', 'Mayco', 'EL-120', 'Cone 06-6', 'Gloss', 'No', '#23262b', /black ice/i, { notes: 'Not dinnerware safe.' }),
  glaze('lustre-green', 'Elements Lustre Green', 'Mayco', 'FN-219', 'Cone 06-6', 'Gloss', 'No', '#3d4a2c', /lust(re|er) green/i, { notes: 'Not dinnerware safe. Moves a lot, so go thin near the bottom.' }),
  glaze('dark-flux', 'Dark Flux', 'Mayco', 'SW-402', 'Cone 5-6', 'Gloss', 'Yes', '#5a4030', /dark flux/i, { notes: 'Makes other glazes flow. Health caution label.' }),
  glaze('clear-flux', 'Clear Flux', 'Mayco', 'SW-407', 'Cone 5-6', 'Gloss', 'Yes', '#dfe5e2', /clear flux/i, { notes: 'Makes other glazes flow.' }),
  under('pansy-purple', 'Fundamentals Pansy Purple', 'Mayco', 'UG-94', 'Cone 06-10', '#5b3a86', /pansy purple/i),
  under('bright-yellow', 'Fundamentals Bright Yellow', 'Mayco', 'UG-46', 'Cone 06-10', '#f6cf1f', /bright yellow/i),
  under('electra-blue', 'Fundamentals Electra Blue', 'Mayco', 'UG-19', 'Cone 06-10', '#1f4fa8', /electra blue/i),
  under('fire-engine-red', 'Fundamentals Fire Engine Red', 'Mayco', 'UG-206', 'Cone 06-10', '#c8202b', /fire engine red/i),
  under('bright-blue', 'Fundamentals Bright Blue', 'Mayco', 'UG-97', 'Cone 06-10', '#2468c4', /bright blue/i),
  under('leaf-green', 'Fundamentals Leaf Green', 'Mayco', 'UG-21', 'Cone 06-10', '#3f7d3a', /leaf green/i),
  under('medium-blue', 'Velvet Medium Blue', 'Amaco', 'V-326', 'Cone 05-10', '#2c5fb0', /medium blue/i)
],
'additions-2027-01-sinfonia': [
  { cat: 'yarn', id: 'add-sinfonia-bosque', qty: 4, name: 'Sinfonia Matizado', brand: 'Omega', colorName: 'Bosque', colorStyle: 'Variegated', material: 'Cotton', weight: '2 Sport', yardage: '218', grams: '100', notes: '100% mercerized cotton. Color 846.', has: /sinfonia/i },
  { cat: 'tools', id: 'add-hot-fix', name: 'Hot fix tool', crafts: ['Sewing'], group: 'Rhinestone tools', has: /hot[ -]?fix/i, key: '' },
  { cat: 'tools', id: 'add-rhinestoner', name: 'Rhinestoner', crafts: ['Sewing'], group: 'Rhinestone tools', has: /rhinestoner/i, key: '' }
]
};

// The color is checked by its last word or number, so "Strawberry" and "2052-12 Strawberry" count as the same.
function alreadyHave(a) {
  const key = a.key ?? (a.colorName ? a.colorName.match(/(?:purple onion|cotton candy|\d+|[a-z]+)$/i)[0].toLowerCase() : '');
  return data.items.some(i => i.id === a.id || (a.variant && (i.link || '').includes(a.variant)) || (i.cat === a.cat && a.has.test([i.name, i.brand, i.link].join(' ')) && (!key || [i.name, i.colorName].join(' ').toLowerCase().split(/[^a-z0-9]+/).join(' ').match(new RegExp(`(^| |[a-z])${key}( |$)`)))));
}
async function addAdditions() {
  // Only for a stash already in use, so a brand new copy of the app starts empty.
  const lists = Object.keys(ADDITIONS).filter(k => !meta.get(k)), wanted = lists.flatMap(k => ADDITIONS[k]);
  if (!wanted.length || !data.items.length || navigator.onLine === false) return;
  const todo = wanted.filter(a => !alreadyHave(a));
  const shops = {}, photos = {};
  await Promise.all(todo.filter(a => a.variant || a.photo).map(async a => {
    const p = await (shops[a.page || a.photo] ||= readShop(a.photo || a.link)), v = p && (a.variant ? p.variants.find(x => x.id === a.variant) : p.variants[0]);
    const photo = v && await readShopPhoto(p, v);
    if (photo) photos[a.id] = photo;
  }));
  const fresh = todo.filter(a => !alreadyHave(a)), now = Date.now(); // look again: something may have been saved meanwhile
  if (fresh.length && !await commit(s => fresh.forEach(({ has, key, page, variant, photo, ...a }, n) => {
    s('items').put({ qty: 1, low: false, link: '', brand: '', colorName: '', hex: '', location: '', notes: '', ...a, added: now + n, thumb: photos[a.id]?.thumb });
    if (photos[a.id]) s('photos').put({ id: a.id, data: photos[a.id].full });
  }))) return;
  lists.forEach(k => meta.set(k, '1'));
  if (!fresh.length) return;
  if (idle()) render();
  toast(`${fresh.length} ${fresh.length === 1 ? 'supply' : 'supplies'} added to your stash`);
}
