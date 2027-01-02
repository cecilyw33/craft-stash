// Supplies to put in the stash with an update. Each one is added once, and skipped if it seems to be there already.
// Each list has its own name, remembered on the phone once it has been added. To add more, start a new list.
// has: words that show it is already saved (checked against the name, brand, color and link). photo: a shop page whose photo apps may use. pic: the photo itself.
const PREMIER = { cat: 'yarn', qty: 2, brand: 'Premier Yarns', colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '235', grams: '50' };
const OPAL = { cat: 'yarn', brand: 'Opal', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '465', grams: '100' };
const NAIF = { cat: 'yarn', name: 'Naif Mela', brand: 'Diana Collection', colorStyle: 'Self-striping', material: 'Cotton blend', weight: '2 Sport', yardage: '164', grams: '50', notes: '45% cotton, 42% wool, 13% nylon. Made in Italy.' };
const AGATE = { cat: 'yarn', name: 'Agate', brand: 'Puppy', colorStyle: 'Gradient or ombre', material: 'Cotton', weight: '3 DK', yardage: '148', grams: '50', notes: 'Made in Japan.' };
const premier = (name, page, variant, colorName, has) => ({ ...PREMIER, id: 'add-premier-' + variant, name, colorName, has, link: `https://premieryarns.com/products/${page}?variant=${variant}`, page, variant });
const glaze = (id, name, brand, code, cone, finish, foodSafe, hex, has, more) => ({ cat: 'glaze', kind: 'Glaze', id: 'add-glaze-' + id, name, brand, colorName: code, cone, finish, foodSafe, hex, has, key: '', ...more });
const under = (id, name, brand, code, cone, hex, has) => ({ cat: 'glaze', kind: 'Underglaze', id: 'add-underglaze-' + id, name, brand, colorName: code, cone, hex, has, key: '' });
const shop = url => ({ link: url, photo: url });
const AMACO = 'Amaco', GOOD = 'https://goodearthclays.com/products/', KRUEGER = 'https://kruegerpottery.com/products/', STUDIO = 'https://craftonline.com.au/products/speedball-studio-plus-473ml-';
const COTTON = { cat: 'yarn', name: 'I Love This Cotton!', brand: 'Hobby Lobby', colorStyle: 'Solid', material: 'Cotton', weight: '4 Worsted', yardage: '180', grams: '99', notes: '100% cotton.', has: /love this/i };
const WOOL_FREE = { ...PREMIER, qty: 1, name: 'Wool-Free Sock', notes: '93% acrylic, 7% PBT. Discontinued.', has: /wool[ -]?free/i };
const YUZAWAYA = 'https://cdn.shopify.com/s/files/1/0649/7314/4202/files/', LION = 'https://www.lionbrand.com/products/', LION_PIC = 'https://cdn.shopify.com/s/files/1/0286/1504/9309/';
const sockNeedle = (us, mm) => {
  const a = { needleType: 'Circular', size: `US ${us} (${mm} mm)`, needleLength: '9 in', material: 'Metal' };
  return { cat: 'tools', id: 'add-circular-9in-us-' + us, name: needleName(a), group: 'Needles and hooks', crafts: ['Fiber arts'], ...a, has: new RegExp(`^(?=.*\\bus ?${us.replace('.', '\\.')}(?![\\d.]))(?=.*circular)(?=.*\\b9[ -]?in)`, 'i'), key: '' };
};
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
  { cat: 'yarn', id: 'add-viola', name: 'Viola', brand: 'Schachenmayr nomotta', colorName: 'F1039', colorStyle: 'Tweed', material: 'Acrylic', weight: '2 Sport', yardage: '159', grams: '50', notes: '75% acrylic, 18% cotton, 7% nylon. Discontinued.', has: /viola/i, key: '' },
  { cat: 'yarn', id: 'add-wool-free-berry', name: 'Wool-Free Sock Stripes', brand: 'Premier Yarns', colorName: 'Berry Stripes', colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '235', grams: '50', notes: '93% acrylic, 7% PBT. Discontinued.', has: /wool[ -]?free/i, key: 'berry' },
  { cat: 'yarn', id: 'add-kroy-55301', name: 'Kroy Socks Stripes', brand: 'Patons', colorName: '55301', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '166', grams: '50', notes: '75% wool, 25% nylon.', has: /kroy/i },
  { cat: 'yarn', id: 'add-wacki-saki', name: 'Wacki Saki', brand: 'Wisdom Yarns', colorName: 'Kooky Meadow', colorStyle: 'Self-striping', material: 'Wool blend', weight: '1 Fingering', yardage: '462', grams: '100', notes: '50% merino wool, 25% bamboo, 25% nylon. Discontinued.', has: /saki/i, key: 'kooky' },
  { cat: 'yarn', id: 'add-sugar-hot-green', name: "Sugar'n Cream Super Size", brand: 'Lily', colorName: 'Hot Green', hex: '#8cc63f', colorStyle: 'Solid', material: 'Cotton', weight: '4 Worsted', yardage: '200', grams: '113', notes: '100% cotton.', has: /sugar/i, key: 'hot green', link: 'https://www.yarnspirations.com/products/lily-sugarn-cream-super-size-yarn?variant=47071317819707', page: 'sugar-super', variant: '47071317819707' }
],
'additions-2027-01-glazes': [
  glaze('oil-spot', 'Cosmic Oil Spot', AMACO, 'PC-66', 'Cone 5-6', 'Gloss', 'Yes', '#484537', /oil ?spot/i, { ...shop(GOOD + 'pc-66-cosmic-oilspot'), notes: "Potter's Choice. Discontinued." }),
  glaze('tea-dust', 'Cosmic Tea Dust', AMACO, 'PC-63', 'Cone 5-6', 'Satin', 'Yes', '#443e2a', /tea ?dust/i, { ...shop(GOOD + 'pc-63-cosmic-tea-dust'), notes: "Potter's Choice. Discontinued." }),
  glaze('orion', 'Orion', 'Coyote', 'MBG174', 'Cone 5-6', 'Gloss', 'Check label', '#655a4c', /orion/i, { ...shop(KRUEGER + 'mbg174'), notes: 'Constellation series. Brown where thin, blue where thick.' }),
  glaze('nt-br', 'Clear One Brushing', 'Mayco', 'NT-BR', 'Cone 06', 'Gloss', 'Yes', '#e4eef0', /nt-?br|clear one|mayco clear|clear brush/i, shop(KRUEGER + 'mayco-br')),
  glaze('obsidian', 'Obsidian', 'Chrysanthos', '', 'Cone 6', 'Gloss', 'Check label', '#2f2825', /obsidian/i, { ...shop('https://theclaydept.com/products/obsidian-stoneware-exotic-pint-cone-6'), notes: 'Can run, so keep the coats even and protect the shelf. Check the firing range on the jar.' }),
  glaze('merlot', 'Smokey Merlot', AMACO, 'PC-57', 'Cone 5-6', 'Satin', 'Yes', '#6b585f', /merlot|melot/i, { ...shop(KRUEGER + 'amaco-pc57'), notes: "Potter's Choice.", qty: 2 }),
  glaze('jasper', 'Blue Jasper Art', 'Western', '4538', 'Cone 5-6', 'Gloss', 'Yes', '#303c47', /blue jasper/i, { ...shop(KRUEGER + 'western-4538p'), notes: 'Art glazes can run if applied thick.' }),
  glaze('palladium', 'Palladium', AMACO, 'PC-4', 'Cone 5-6', 'Satin', 'No', '#c3b594', /pall?a?dium/i, { ...shop(KRUEGER + 'amaco-pc4'), notes: "Potter's Choice. Metallic, not food safe." }),
  glaze('storm', 'Storm', AMACO, 'C-27', 'Cone 5-6', 'Celadon', 'Yes', '#1f3a42', /(^| )storm( |$)/i, shop(KRUEGER + 'amaco-c27')),
  glaze('mint', 'Satin Matte Mint', AMACO, 'SM-42', 'Cone 5-6', 'Satin', 'Yes', '#b9cc67', /mint/i, shop(KRUEGER + 'amaco-sm42')),
  glaze('berry-pop', 'Studio Plus Berry Pop', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#dd7f92', /ber+y pop/i, { photo: STUDIO + 'berry-pop' }),
  glaze('caribbean', 'Studio Plus Caribbean', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#88d0cd', /caribbean/i, { photo: STUDIO + 'caribbean' }),
  glaze('morning-fog', 'Studio Plus Morning Fog', 'Speedball', '', 'Cone 06-05', 'Gloss', 'Yes', '#a3ab9d', /morning fog/i, { photo: STUDIO + 'morning-fog' }),
  { cat: 'glaze', kind: 'Underglaze', id: 'add-underglaze-black', name: 'Black underglaze', brand: 'Speedball', colorName: 'Black', cone: 'Cone 05-6', hex: '#1b1b1b', notes: 'For greenware or bisque.', has: /speedball.*black|black.*speedball/i, key: '' },
  glaze('tuxedo', 'Stroke & Coat Tuxedo', 'Mayco', 'SC-15', 'Cone 06-6', 'Gloss', 'Yes', '#0b0b0b', /tuxedo/i),
  glaze('cotton-tail', 'Stroke & Coat Cotton Tail', 'Mayco', 'SC-16', 'Cone 06-6', 'Gloss', 'Yes', '#dadbd5', /cotton ?tail/i),
  glaze('thin-white', '3D Thin Trailing Glaze', 'Chrysanthos', 'White', 'Cone 4-8', '', 'Check label', '#f4f2ec', /3d.*trail/i, { key: 'white', notes: 'High fire. Use with a clear glaze.' }),
  glaze('thin-green', '3D Thin Trailing Glaze', 'Chrysanthos', 'Green', 'Cone 4-8', '', 'Check label', '#5d6851', /3d.*trail/i, { key: 'green', notes: 'High fire. Use with a clear glaze.' }),
  glaze('copper-adventurine', 'Elements Copper Adventurine', 'Mayco', 'EL-121', 'Cone 06-6', 'Gloss', 'Yes', '#4e2b15', /copper a[dv]/i),
  glaze('black-ice', 'Elements Black Ice', 'Mayco', 'EL-120', 'Cone 06-6', 'Gloss', 'No', '#181817', /black ice/i, { notes: 'Not dinnerware safe.' }),
  glaze('lustre-green', 'Elements Lustre Green', 'Mayco', 'FN-219', 'Cone 06-6', 'Gloss', 'No', '#1c4013', /lust(re|er) green/i, { notes: 'Not dinnerware safe. Moves a lot, so go thin near the bottom.' }),
  glaze('dark-flux', 'Dark Flux', 'Mayco', 'SW-402', 'Cone 5-6', 'Gloss', 'Yes', '#3f1e20', /dark flux/i, { notes: 'Makes other glazes flow. Health caution label.' }),
  glaze('clear-flux', 'Clear Flux', 'Mayco', 'SW-407', 'Cone 5-6', 'Gloss', 'Yes', '#dfe5e2', /clear flux/i, { notes: 'Makes other glazes flow.' }),
  under('pansy-purple', 'Fundamentals Pansy Purple', 'Mayco', 'UG-94', 'Cone 06-10', '#685283', /pansy purple/i),
  under('bright-yellow', 'Fundamentals Bright Yellow', 'Mayco', 'UG-46', 'Cone 06-10', '#c6ab03', /bright yellow/i),
  under('electra-blue', 'Fundamentals Electra Blue', 'Mayco', 'UG-19', 'Cone 06-10', '#5d8ba8', /electra blue/i),
  under('fire-engine-red', 'Fundamentals Fire Engine Red', 'Mayco', 'UG-206', 'Cone 06-10', '#ba2c0a', /fire engine red/i),
  under('bright-blue', 'Fundamentals Bright Blue', 'Mayco', 'UG-97', 'Cone 06-10', '#5773a8', /bright blue/i),
  under('leaf-green', 'Fundamentals Leaf Green', 'Mayco', 'UG-21', 'Cone 06-10', '#414d20', /leaf green/i),
  under('medium-blue', 'Velvet Medium Blue', 'Amaco', 'V-326', 'Cone 05-10', '#2c5fb0', /medium blue/i)
],
'additions-2027-01-sinfonia': [
  { cat: 'yarn', id: 'add-sinfonia-bosque', qty: 4, name: 'Sinfonia Matizado', brand: 'Omega', colorName: 'Bosque', colorStyle: 'Variegated', material: 'Cotton', weight: '2 Sport', yardage: '218', grams: '100', notes: '100% mercerized cotton. Color 846.', has: /sinfonia/i },
  { cat: 'tools', id: 'add-hot-fix', name: 'Hot fix rhinestoner', crafts: ['Sewing'], group: 'Rhinestone tools', has: /hot[ -]?fix|rhinestoner/i, key: '' }
],
'additions-2027-01-cotton': [
  { ...COTTON, id: 'add-cotton-black', colorName: 'Black', hex: '#1a1a1a' },
  { ...COTTON, id: 'add-cotton-true-red', colorName: 'True Red', hex: '#c01f2e' },
  { ...COTTON, id: 'add-cotton-forest-green', colorName: 'Forest Green', hex: '#1f4a33', key: 'forest green', qty: 2 },
  { ...COTTON, id: 'add-cotton-sage', colorName: 'Sage', hex: '#9caf88' },
  { ...COTTON, id: 'add-cotton-harvest', name: 'I Love This Cotton! Prints', colorName: 'Harvest', colorStyle: 'Variegated', hex: '#d9742b', hexes: ['#d9742b', '#b3282d', '#e5b93c', '#6b3f73'], yardage: '', grams: '', notes: 'Partial skein, needs weighing. Yards left = grams x 1.8. A full skein is 85 g and 153 yards.' }
],
'additions-2027-01-needles': [
  sockNeedle('1', '2.25'),
  sockNeedle('1.5', '2.5'),
  sockNeedle('2', '2.75'),
  sockNeedle('2.5', '3'),
  sockNeedle('3', '3.25')
],
'additions-2027-01-yarn': [
  { cat: 'yarn', id: 'add-sweet-cotton-7', name: 'World Festa Sweet Cotton', brand: 'Yuzawaya', colorName: '7', hex: '#f1e9e2', hexes: ['#f1e9e2', '#dd5670', '#7cc4b4', '#eba06c'], colorStyle: 'Self-striping', material: 'Cotton blend', weight: '3 DK', yardage: '525', grams: '200', notes: '74% cotton, 26% acrylic. Made for Yuzawaya in Japan.', has: /sweet cotton|world fi?esta/i, link: 'https://world.yuzawaya.shop/products/310-02-014-005', pic: YUZAWAYA + '310-02-014-005_1.jpg' },
  { cat: 'yarn', id: 'add-world-festa-2', name: 'World Festa', brand: 'Yuzawaya', colorName: '2', notes: 'World Festa is a whole range of yarns, so copy the yarn name, weight and length from the label.', has: /sweet cotton|world fi?esta/i },
  { cat: 'yarn', id: 'add-superwash-sage', name: 'LB Collection Superwash Merino', brand: 'Lion Brand', colorName: 'Sage', hex: '#4b7067', colorStyle: 'Solid', material: 'Merino', weight: '3 DK', yardage: '306', grams: '100', notes: '100% superwash merino wool. Lion Brand also calls it sport weight.', has: /superwash|lb collection/i, link: LION + 'lb-collection-superwash-merino-yarn?variant=32420946542685', pic: LION_PIC + 'products/SK-486-173-min.jpg' },
  { cat: 'yarn', id: 'add-fluffily-001', name: 'Creative Fluffily DK', brand: 'Rico Design', colorName: '001 Cream', hex: '#f3ecdc', colorStyle: 'Solid', material: 'Cotton blend', weight: '3 DK', yardage: '459', grams: '150', notes: '40% cotton, 30% polyester, 20% acrylic, 10% wool.', has: /fluff/i, key: '(001|cream)' },
  { cat: 'yarn', id: 'add-sugar-white', qty: 2, name: "Sugar'n Cream", brand: 'Lily', colorName: 'White', hex: '#f6f5f1', colorStyle: 'Solid', material: 'Cotton', weight: '4 Worsted', yardage: '120', grams: '71', notes: '100% cotton.', has: /sugar/i, link: 'https://www.yarnspirations.com/products/lily-sugarn-cream-the-original-yarn?variant=47070195712315', pic: 'https://cdn.shopify.com/s/files/1/0711/5132/1403/products/10200100001.jpg' },
  { ...WOOL_FREE, id: 'add-wool-free-12', colorName: '12 Timeless', key: '12' },
  { ...WOOL_FREE, id: 'add-wool-free-rainforest', colorName: 'Rainforest', key: 'rain ?forest' },
  { cat: 'yarn', id: 'add-mandala-string-harmony', name: 'Mandala String', brand: 'Lion Brand', colorName: 'Harmony', hex: '#b48cc4', hexes: ['#b48cc4', '#5fd0cd', '#7f9cc0'], colorStyle: 'Self-striping', material: 'Acrylic', weight: '1 Fingering', yardage: '350', grams: '100', notes: '100% acrylic.', has: /mandala/i, link: LION + 'mandala-string-yarn?variant=41081393840221', pic: LION_PIC + 'files/Sk-557-207.jpg' },
  { cat: 'yarn', id: 'add-real-denim-12', name: 'Real Denim', brand: 'Yuzawaya', colorName: '12 Indigo', hex: '#1f5478', colorStyle: 'Solid', material: 'Cotton', weight: '2 Sport', yardage: '454', grams: '100', notes: '100% cotton. Made for Yuzawaya in Japan.', has: /real denim/i, key: '(12|indigo)', link: 'https://world.yuzawaya.shop/en/products/spring-summeryarn-real-denim-12th-color-indigo', pic: YUZAWAYA + '1_000000137573.jpg' },
  { cat: 'yarn', id: 'add-mignon-silver', qty: 4, name: 'Mignon', brand: 'Panami', colorName: '605 Silver', hex: '#aaa8a4', colorStyle: 'Solid', material: 'Nylon', weight: '3 DK', yardage: '55', grams: '19', notes: '100% nylon metallic tape yarn. Hook 3 to 4 mm.', has: /mignon/i, link: 'https://world.yuzawaya.shop/en/products/spring-summeryarn-mignon-silver-605-panami-panami-takagi-textile', pic: YUZAWAYA + '311-41-003-006_1.jpg' },
  { cat: 'yarn', id: 'add-shine-iris', name: 'Shine Sport', brand: 'Knit Picks', colorName: 'Iris', hex: '#6d5fae', colorStyle: 'Solid', material: 'Cotton blend', weight: '2 Sport', yardage: '110', grams: '50', notes: '60% Pima cotton, 40% Modal.', has: /shine/i }
]
};
// The makers' own swatches, for glazes from the lists above. pic: the maker's photo. was: what the app first put there, replaced only if nobody has changed it.
const THIN = 'Comes in low fire and high fire (H) versions, so copy the cone from the bottle. Use with a clear glaze.';
const SWATCHES = {
  'add-glaze-oil-spot': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/2100/3278/PC_CosmicOilspot_6x6Labeltile_WEB__76300.1663170137.jpg', was: { hex: '#2f332f' } },
  'add-glaze-tea-dust': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/2097/3275/PC-63_Cosmic_Tea_Dust__35816.1663169398.jpg', was: { hex: '#6b4a1f' } },
  'add-glaze-merlot': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/488/2622/PC-57_6x6_Label_Tile_Chip-hires__19436.1659464243.jpg', was: { hex: '#5f4652' } },
  'add-glaze-palladium': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/476/2646/PC-4_6x6_Label_Tile_Chip-hires__03947.1659465701.jpg', was: { hex: '#8b8378' } },
  'add-glaze-storm': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/401/2760/C-27_Storm__17300.1659539695.jpg', was: { hex: '#1d3a4a' } },
  'add-glaze-mint': { pic: 'https://cdn11.bigcommerce.com/s-a0h9fhqogk/images/stencil/1280x1280/products/660/3849/ProductImages_SM-42__20166.1722961793.jpg', was: { hex: '#b5cf62' } },
  'add-glaze-caribbean': { pic: 'https://cdn11.bigcommerce.com/s-glqkoqulcz/images/stencil/1280x1280/products/558/1954/Caribbean_Cone-05-rollover__10646.1779476891.jpg', was: { hex: '#6cb9c2' } },
  'add-glaze-obsidian': { was: { hex: '#15171c' } },
  'add-glaze-orion': { was: { hex: '#3d5a80' } },
  'add-glaze-jasper': { was: { hex: '#3f7286' } },
  'add-glaze-copper-adventurine': { was: { hex: '#4a2f22' } },
  'add-glaze-black-ice': { was: { hex: '#23262b' } },
  'add-glaze-lustre-green': { was: { hex: '#3d4a2c' } },
  'add-glaze-dark-flux': { was: { hex: '#5a4030' } },
  'add-glaze-tuxedo': { was: { hex: '#1c1c1e' } },
  'add-glaze-cotton-tail': { was: { hex: '#f7f5ef' } },
  'add-glaze-thin-green': { was: { hex: '#3f8f4f', cone: '', notes: THIN } },
  'add-underglaze-pansy-purple': { was: { hex: '#5b3a86' } },
  'add-underglaze-bright-yellow': { was: { hex: '#f6cf1f' } },
  'add-underglaze-electra-blue': { was: { hex: '#1f4fa8' } },
  'add-underglaze-fire-engine-red': { was: { hex: '#c8202b' } },
  'add-underglaze-bright-blue': { was: { hex: '#2468c4' } },
  'add-underglaze-leaf-green': { was: { hex: '#3f7d3a' } },
  'add-glaze-thin-white': { was: { cone: '', notes: THIN } }
};

// The color is checked by its last word or number, so "Strawberry" and "2052-12 Strawberry" count as the same.
function alreadyHave(a) {
  const key = a.key ?? (a.colorName ? a.colorName.match(/(?:purple onion|cotton candy|\d+|[a-z]+)$/i)[0].toLowerCase() : '');
  return data.items.some(i => i.id === a.id || (a.variant && (i.link || '').includes(a.variant)) || (i.cat === a.cat && a.has.test([i.name, i.brand, i.link].join(' ')) && (!key || [i.name, i.colorName].join(' ').toLowerCase().split(/[^a-z0-9]+/).join(' ').match(new RegExp(`(^| |[a-z])${key}( |$)`)))));
}
const readMakerPhoto = src => readShopPhoto({ images: [{ src }] });
async function readAdditionPhoto(a, shops = {}) {
  const p = await (shops[a.page || a.photo] ||= readShop(a.photo || a.link)), v = p && (a.variant ? p.variants.find(x => x.id === a.variant) : p.variants[0]);
  return v ? readShopPhoto(p, v) : null;
}
// Puts the makers' swatches on glazes an earlier update added. A photo or detail the person has changed is left alone.
async function addSwatches() {
  const KEY = 'swatches-2027-01', tries = Number(meta.get(KEY)) || 0; // gives up after three tries
  if (tries >= 3 || !data.items.length || navigator.onLine === false) return;
  const list = Object.values(ADDITIONS).flat().filter(a => SWATCHES[a.id] && data.items.some(i => i.id === a.id)), photos = {};
  let missed = false;
  await Promise.all(list.filter(a => SWATCHES[a.id].pic).map(async a => {
    const mine = data.items.find(i => i.id === a.id).thumb && await getPhoto(a.id), maker = await readMakerPhoto(SWATCHES[a.id].pic);
    if (!maker) { missed = true; return; }
    if (mine === maker.full) return;
    if (mine) {
      const shop = await readAdditionPhoto(a); // only the shop photo the app itself saved may be replaced
      if (!shop) missed = true;
      if (shop?.full !== mine) return;
    }
    photos[a.id] = { ...maker, mine };
  }));
  const changed = [];
  for (const a of list) {
    const i = data.items.find(x => x.id === a.id), next = { ...i }, pic = photos[a.id];
    if (!i) continue;
    for (const [k, was] of Object.entries(SWATCHES[a.id].was)) if ((i[k] || '') === was && !(k === 'hex' && i.hexes)) next[k] = a[k];
    const same = pic && (pic.mine ? i.thumb && await getPhoto(a.id) === pic.mine : !i.thumb);
    if (same) next.thumb = pic.thumb;
    if (same || Object.keys(next).some(k => next[k] !== i[k])) changed.push([next, same && pic.full]);
  }
  if (changed.length && !await commit(s => changed.forEach(([i, full]) => { s('items').put(i); if (full) s('photos').put({ id: i.id, data: full }); }))) return;
  meta.set(KEY, String(missed ? tries + 1 : 3));
  if (!changed.length) return;
  if (idle()) render();
  toast(`Swatches updated on ${changed.length} ${changed.length === 1 ? 'glaze' : 'glazes'}`);
}
// Details learned after a supply was added. Each is filled in once, and only where nobody has changed it.
const CORRECTIONS = {
  'metal-needles-2027-01': ADDITIONS['additions-2027-01-needles'].map(a => ({ id: a.id, was: { material: '', name: needleName({ ...a, material: '' }) }, now: { material: a.material, name: a.name } })),
  'viola-color-2027-01': [{ id: 'add-viola', was: { colorName: 'Maybe K1039' }, now: { colorName: 'F1039' } }]
};
async function addCorrections() {
  const lists = Object.keys(CORRECTIONS).filter(k => !meta.get(k)), changed = [];
  for (const c of lists.flatMap(k => CORRECTIONS[k])) {
    const i = item(c.id), next = { ...i };
    if (!i) continue;
    for (const k of Object.keys(c.was)) { // stops at the first detail that says something else, as the rest may depend on it
      if (i[k] === c.now[k]) continue;
      if ((i[k] || '') !== c.was[k]) break;
      next[k] = c.now[k];
    }
    if (Object.keys(c.was).some(k => next[k] !== i[k])) changed.push(next);
  }
  if (changed.length && !await commit(s => changed.forEach(i => s('items').put(i)))) return;
  lists.forEach(k => meta.set(k, '1'));
  if (changed.length && idle()) render();
}
async function addAdditions() {
  // Only for a stash already in use, so a brand new copy of the app starts empty.
  const lists = Object.keys(ADDITIONS).filter(k => !meta.get(k)), wanted = lists.flatMap(k => ADDITIONS[k]);
  if (!wanted.length || !data.items.length || navigator.onLine === false) return;
  const todo = wanted.filter(a => !alreadyHave(a));
  const shops = {}, photos = {};
  await Promise.all(todo.filter(a => a.pic || a.variant || a.photo).map(async a => {
    const maker = a.pic || SWATCHES[a.id]?.pic, photo = (maker && await readMakerPhoto(maker)) || ((a.variant || a.photo) && await readAdditionPhoto(a, shops));
    if (photo) photos[a.id] = photo;
  }));
  const fresh = todo.filter(a => !alreadyHave(a)), now = Date.now(); // look again: something may have been saved meanwhile
  if (fresh.length && !await commit(s => fresh.forEach(({ has, key, page, variant, photo, pic, ...a }, n) => {
    s('items').put({ qty: 1, low: false, link: '', brand: '', colorName: '', hex: '', location: '', notes: '', ...a, added: now + n, thumb: photos[a.id]?.thumb });
    if (photos[a.id]) s('photos').put({ id: a.id, data: photos[a.id].full });
  }))) return;
  lists.forEach(k => meta.set(k, '1'));
  if (!fresh.length) return;
  if (idle()) render();
  toast(`${fresh.length} ${fresh.length === 1 ? 'supply' : 'supplies'} added to your stash`);
}
