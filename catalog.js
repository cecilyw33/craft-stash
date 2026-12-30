'use strict';
/* What each kind of supply keeps track of. To change the app's fields, edit this file.
   type: text | number | select | suggest (type anything, with suggestions) | crafts (pick several)
   when: only show this field if another field has the given value (or one of the given values)
   words: only show this field if the supply's name or type contains one of these words
   facet: the field offered as a second filter in the Supplies list. facet2: a further filter once that one is used */

const num = v => Number(v) || 0;
const tidy = n => String(Math.round(n * 100) / 100);
const join = (...parts) => parts.filter(Boolean).join(' · ');

// The big categories. cats: the kinds of supply offered when adding inside that craft.
const CRAFTS = {
  'Ceramics': { icon: 'glaze', color: '#1b4838', ink: 'var(--on-tile)', cats: ['glaze', 'clay', 'tools', 'stamps', 'cutters', 'glue', 'kits'], like: /ceramic|pottery/i },
  'Fiber arts': { icon: 'yarn', color: '#e34a6f', ink: 'var(--on-tile)', cats: ['yarn', 'patterns', 'tools', 'glue', 'kits'], like: /fiber|yarn|knit|crochet|weav|loom|punch/i },
  'Sewing': { icon: 'fabric', color: '#f7b2bd', ink: 'var(--on-pale)', cats: ['fabric', 'patterns', 'tools', 'glue', 'kits'], like: /sew|quilt|stitch|embroider/i },
  'Painting': { icon: 'paint', color: '#119822', ink: 'var(--on-tile)', cats: ['paint', 'tools', 'glue', 'kits'], like: /paint/i },
  'Polymer clay': { icon: 'clay', color: '#7ac74f', ink: 'var(--on-pale)', cats: ['clay', 'tools', 'stamps', 'cutters', 'glue', 'kits'], like: /polymer/i },
  'Beading': { icon: 'beads', color: '#1b4838', ink: 'var(--on-tile)', cats: ['beads', 'tools', 'glue', 'kits'], like: /bead/i },
  'Stained glass': { icon: 'glass', color: '#e34a6f', ink: 'var(--on-tile)', cats: ['glass', 'tools', 'glue', 'kits'], like: /glass/i },
  'Paper crafts': { icon: 'stamps', color: '#f7b2bd', ink: 'var(--on-pale)', cats: ['stamps', 'cutters', 'tools', 'glue', 'kits'], like: /stamp|card|paper|scrapbook/i },
  'Vinyl': { icon: 'vinyl', color: '#119822', ink: 'var(--on-tile)', cats: ['vinyl', 'tools', 'glue', 'kits'], like: /vinyl|cricut|silhouette|iron.?on/i },
  // holds: every supply of this kind is here, whatever crafts it is also tagged with.
  'Patterns': { icon: 'patterns', color: '#7ac74f', ink: 'var(--on-pale)', cats: ['patterns'], holds: 'patterns' },
  'Tools': { icon: 'tools', color: '#1b4838', ink: 'var(--on-tile)', cats: ['tools'], holds: 'tools' },
  'Glue and tape': { icon: 'glue', color: '#e34a6f', ink: 'var(--on-tile)', cats: ['glue'], holds: 'glue' },
  'Project kits': { icon: 'kits', color: '#f7b2bd', ink: 'var(--on-pale)', cats: ['kits'], holds: 'kits' },
  'Everything else': { icon: 'other', color: '#119822', ink: 'var(--on-tile)', cats: ['other', 'stamps', 'cutters'] }
};
const CAT_CRAFT = { yarn: 'Fiber arts', paint: 'Painting', glaze: 'Ceramics', beads: 'Beading', glass: 'Stained glass', fabric: 'Sewing', stamps: 'Paper crafts', vinyl: 'Vinyl' };
// Crafts a supply can be tagged with. The ones with holds, and Everything else, are not crafts.
const REST = 'Everything else';
const CRAFT_TAGS = Object.keys(CRAFTS).filter(k => k !== REST && !CRAFTS[k].holds);
function craftOf(i) {
  if (CAT_CRAFT[i.cat]) return CAT_CRAFT[i.cat];
  if (i.cat === 'clay') return i.kind === 'Ceramic' ? 'Ceramics' : 'Polymer clay';
  if (i.cat === 'patterns') return /knit|crochet/i.test(i.kind) ? 'Fiber arts' : i.kind === 'Other' ? '' : 'Sewing';
  const words = i.craft || i.group || '';
  return CRAFT_TAGS.find(k => k === words) || CRAFT_TAGS.find(k => CRAFTS[k].like.test(words)) || '';
}
// The crafts a supply is tagged with. Can be none, or several.
function craftsOf(i) {
  if (Array.isArray(i.crafts)) return i.crafts.filter(c => CRAFT_TAGS.includes(c));
  const one = craftOf(i);
  return one ? [one] : [];
}
// Every big category a supply shows up in: its crafts, plus Patterns, Tools, Glue and tape, or Project kits if it is one.
function placesOf(i) {
  const own = Object.keys(CRAFTS).find(k => CRAFTS[k].holds === i.cat), all = craftsOf(i);
  if (own) all.push(own);
  return all.length ? all : [REST];
}

// Needles and hooks. Sizes are listed in order, smallest first.
const NEEDLES = /\b(needles?|hooks?|circulars?|double[ -]?point(ed|s)?|dpns?)\b/i;
const NEEDLE_GROUP = 'Needles and hooks';
const HOOK_SIZES = ['B-1 (2.25 mm)', 'C-2 (2.75 mm)', 'D-3 (3.25 mm)', 'E-4 (3.5 mm)', 'F-5 (3.75 mm)', 'G-6 (4 mm)', '7 (4.5 mm)', 'H-8 (5 mm)', 'I-9 (5.5 mm)', 'J-10 (6 mm)', 'K-10.5 (6.5 mm)', 'L-11 (8 mm)', 'M/N-13 (9 mm)', 'N/P-15 (10 mm)'];
const NEEDLE_SIZES = ['US 0 (2 mm)', 'US 1 (2.25 mm)', 'US 1.5 (2.5 mm)', 'US 2 (2.75 mm)', 'US 2.5 (3 mm)', 'US 3 (3.25 mm)', 'US 4 (3.5 mm)', 'US 5 (3.75 mm)', 'US 6 (4 mm)', 'US 7 (4.5 mm)', 'US 8 (5 mm)', 'US 9 (5.5 mm)', 'US 10 (6 mm)', 'US 10.5 (6.5 mm)', 'US 11 (8 mm)', 'US 13 (9 mm)', 'US 15 (10 mm)', 'US 17 (12.75 mm)', 'US 19 (15 mm)', 'US 35 (19 mm)', 'US 50 (25 mm)'];
const needleSizes = type => /hook/i.test(type) ? HOOK_SIZES : /sewing/i.test(type) ? [] : NEEDLE_SIZES;
// "us8", "5mm" and "H" all become the full size from the list, so filtering by size finds them.
// A bare number is left alone, because it could be a US size or millimeters.
function fullSize(type, text) {
  const t = text.trim().toLowerCase(), mm = /^(\d{1,2}(?:\.\d+)?)\s?mm$/.exec(t), key = s => s.toLowerCase().replace(/[\s/-]/g, '');
  if (!t || /^[\d.]+$/.test(t)) return text;
  return needleSizes(type).find(s => mm ? s.includes(`(${Number(mm[1])} mm)`) : key(s.split(' (')[0]) === key(t) || (/^[a-z]$/.test(t) && s.toLowerCase().startsWith(t + '-'))) || text;
}
// "US 8 (5 mm) circular needles, 32 in, bamboo"
function needleName(i) {
  if (!i.needleType || !i.size) return '';
  const type = i.needleType.toLowerCase() + (/^(circular|double pointed|straight)$/i.test(i.needleType) ? ' needles' : '');
  return [`${i.size} ${type}`, i.needleLength, (i.material || '').toLowerCase()].filter(Boolean).join(', ');
}

// The picture for a supply with no photo or color: see icons.js. Every kind of supply has one with its own name.
const isNeedle = i => i.cat === 'tools' && !!(i.needleType || NEEDLES.test(`${i.group || ''} ${i.name}`));
const iconOf = i => isNeedle(i) ? 'needles' : i.cat;

const YARN_WEIGHTS = ['0 Lace', '1 Fingering', '2 Sport', '3 DK', '4 Worsted', '5 Bulky', '6 Super bulky', '7 Jumbo'];
// Patterns saved before they had a craft were made for sewing, unless their own words say otherwise.
const patternKind = i => { const t = [i.name, i.makes, i.notes].join(' '); return /crochet|amigurumi/i.test(t) ? 'Crochet' : /\bknit/i.test(t) ? 'Knitting' : /quilt/i.test(t) ? 'Quilting' : 'Sewing'; };

const CATALOG = {
  yarn: {
    label: 'Yarn', color: '#e34a6f', unit: ['skein', 'skeins'], facet: 'weight', facet2: 'colorStyle',
    fields: [
      { k: 'colorStyle', label: 'Color style', type: 'select', opts: ['Solid', 'Heathered', 'Variegated', 'Self-striping', 'Gradient or ombre', 'Speckled', 'Tweed', 'Marled'] },
      { k: 'material', label: 'Material', type: 'suggest', opts: ['Acrylic', 'Wool', 'Merino', 'Cotton', 'Alpaca', 'Mohair', 'Silk', 'Linen', 'Bamboo', 'Nylon', 'Polyester', 'Chenille', 'Wool blend', 'Cotton blend'] },
      { k: 'weight', label: 'Yarn weight', type: 'select', opts: YARN_WEIGHTS },
      { k: 'yardage', label: 'Yards per skein', type: 'number' },
      { k: 'grams', label: 'Grams per skein', type: 'number' },
      { k: 'dyeLot', label: 'Dye lot', type: 'text' },
      { k: 'needle', label: 'Hook or needle size', type: 'text' }
    ],
    line: i => join(i.colorStyle !== 'Solid' && i.colorStyle, i.material, i.weight, i.yardage && tidy(num(i.yardage) * num(i.qty)) + ' yd'),
    totals: i => [
      i.yardage && ['Total yardage', tidy(num(i.yardage) * num(i.qty)) + ' yd'],
      i.grams && ['Total weight', tidy(num(i.grams) * num(i.qty)) + ' g']
    ]
  },
  paint: {
    label: 'Paint', color: '#119822', unit: ['bottle', 'bottles'], facet: 'finish',
    fields: [
      { k: 'medium', label: 'Paint type', type: 'suggest', opts: ['Acrylic', 'Watercolor', 'Gouache', 'Oil', 'Fabric paint', 'Glass paint', 'Chalk paint', 'Enamel', 'Spray paint'] },
      { k: 'finish', label: 'Finish', type: 'select', opts: ['Matte', 'Satin', 'Gloss', 'Glitter', 'Metallic', 'Pearl', 'Neon', 'Glow in the dark'] },
      { k: 'size', label: 'Bottle size', type: 'suggest', opts: ['2 oz', '4 oz', '8 oz', '16 oz'] }
    ],
    line: i => join(i.medium, i.finish, i.size)
  },
  tools: {
    label: 'Tools', color: '#1b4838', unit: ['tool', 'tools'], facet: 'group', facet2: 'size',
    fields: [
      { k: 'crafts', label: 'Used for', type: 'crafts' },
      { k: 'group', label: 'Tool type', type: 'suggest', opts: ['Trimming tools', 'Loop and ribbon tools', 'Ribs and scrapers', 'Sculpting tools', 'Needles and hooks', 'Brushes', 'Cutting', 'Pliers', 'Measuring', 'Glue guns', 'Cutting machines', 'Weeding tools', 'Heat presses', 'Machines'] },
      { k: 'needleType', label: 'Needle or hook type', type: 'select', opts: ['Circular', 'Double pointed', 'Straight', 'Interchangeable tips', 'Cable needle', 'Crochet hook', 'Tunisian hook', 'Sewing or embroidery needle'], words: NEEDLES },
      { k: 'size', label: 'Size', type: 'suggest', opts: [] },
      { k: 'needleLength', label: 'Length', type: 'suggest', opts: [], words: NEEDLES },
      { k: 'material', label: 'Material', type: 'suggest', opts: ['Bamboo', 'Wood', 'Metal', 'Aluminum', 'Stainless steel', 'Nickel plated', 'Brass', 'Carbon fiber', 'Plastic', 'Acrylic', 'Silicone', 'Rubber'] },
      { k: 'uses', label: 'What it uses (refills, blades, batteries)', type: 'suggest', opts: ['Mini glue sticks (0.27 in)', 'Full size glue sticks (0.44 in)', 'Rotary blades, 28 mm', 'Rotary blades, 45 mm', 'Rotary blades, 60 mm', 'Craft knife blades, #11', 'Cutting machine blades', 'Cutting machine mats', 'AA batteries', 'AAA batteries'] }
    ],
    // Leaves out whatever the name already says.
    line: i => join(craftsOf(i).join(', '), ...[i.needleType || i.group, i.size, i.needleLength, i.material].filter(v => v && !i.name.toLowerCase().includes(v.toLowerCase())), i.uses && 'Uses ' + i.uses)
  },
  glaze: {
    label: 'Glazes', color: '#119822', unit: ['jar', 'jars'], facet: 'kind',
    fields: [
      { k: 'kind', label: 'Kind', type: 'select', opts: ['Glaze', 'Underglaze'], def: 'Glaze' },
      { k: 'cone', label: 'Firing cone', type: 'suggest', opts: ['Cone 06', 'Cone 05', 'Cone 04', 'Cone 5', 'Cone 6', 'Cone 10'] },
      { k: 'finish', label: 'Finish', type: 'select', opts: ['Gloss', 'Satin', 'Matte', 'Celadon', 'Crackle', 'Speckled'], when: ['kind', 'Glaze'] },
      { k: 'foodSafe', label: 'Dinnerware safe', type: 'select', opts: ['Yes', 'No', 'Check label'], when: ['kind', 'Glaze'] },
      { k: 'size', label: 'Jar size', type: 'suggest', opts: ['2 oz', '4 oz', '8 oz', '16 oz', 'Pint'] }
    ],
    line: i => join(i.kind, i.cone, i.finish)
  },
  clay: {
    label: 'Clay', color: '#7ac74f', unit: ['package', 'packages'], facet: 'kind',
    fields: [
      { k: 'kind', label: 'Kind', type: 'select', opts: ['Polymer', 'Ceramic'], def: 'Polymer' },
      { k: 'size', label: 'Package size', type: 'suggest', opts: ['2 oz', '8 oz', '1 lb', '25 lb', '50 lb'] },
      { k: 'effect', label: 'Effect', type: 'suggest', opts: ['Solid', 'Translucent', 'Metallic', 'Pearl', 'Glitter', 'Glow in the dark', 'Granite', 'Liquid'], when: ['kind', 'Polymer'] },
      { k: 'bakeTemp', label: 'Oven temperature', type: 'text', when: ['kind', 'Polymer'] },
      { k: 'bakeTime', label: 'Baking time', type: 'text', when: ['kind', 'Polymer'] },
      { k: 'body', label: 'Clay body', type: 'suggest', opts: ['Porcelain', 'White stoneware', 'Speckled stoneware', 'Red stoneware', 'Earthenware', 'Raku', 'Air dry'], when: ['kind', 'Ceramic'] },
      { k: 'cone', label: 'Firing cone', type: 'suggest', opts: ['Cone 06', 'Cone 04', 'Cone 5', 'Cone 6', 'Cone 10'], when: ['kind', 'Ceramic'] }
    ],
    line: i => join(i.kind, i.effect, i.body, i.cone, i.size)
  },
  beads: {
    label: 'Seed beads', color: '#e34a6f', unit: ['tube', 'tubes'], facet: 'size',
    fields: [
      { k: 'size', label: 'Bead size', type: 'select', opts: ['15/0', '13/0', '11/0', '10/0', '8/0', '6/0', 'Other'] },
      { k: 'shape', label: 'Shape', type: 'select', opts: ['Round', 'Cylinder (Delica)', 'Bugle', 'Hex', 'Triangle', 'Cube', 'Drop'] },
      { k: 'finish', label: 'Finish', type: 'suggest', opts: ['Opaque', 'Transparent', 'Matte', 'Silver lined', 'Color lined', 'Metallic', 'AB / rainbow', 'Luster', 'Galvanized'] },
      { k: 'code', label: 'Color number', type: 'text' },
      { k: 'grams', label: 'Grams per tube', type: 'number' }
    ],
    line: i => join(i.size, i.shape, i.finish, i.code && '#' + String(i.code).replace(/^#/, '')),
    totals: i => [i.grams && ['Total weight', tidy(num(i.grams) * num(i.qty)) + ' g']]
  },
  glass: {
    label: 'Stained glass', color: '#e34a6f', unit: ['panel', 'panels'], facet: 'glassType',
    fields: [
      { k: 'glassType', label: 'Glass type', type: 'suggest', opts: ['Cathedral', 'Opalescent', 'Wispy', 'Streaky', 'Iridescent', 'Clear textured', 'Mirror', 'Scrap'] },
      { k: 'texture', label: 'Texture', type: 'suggest', opts: ['Smooth', 'Hammered', 'Ripple', 'Seedy', 'Waterglass', 'Granite'] },
      { k: 'width', label: 'Width (inches)', type: 'number' },
      { k: 'height', label: 'Height (inches)', type: 'number' },
      { k: 'coe', label: 'COE (for fusing)', type: 'suggest', opts: ['90', '96', '104'] }
    ],
    line: i => join(i.glassType, i.texture, i.width && i.height && `${i.width} × ${i.height} in`),
    totals: i => [i.width && i.height && ['Total area', tidy(num(i.width) * num(i.height) * num(i.qty) / 144) + ' sq ft']]
  },
  fabric: {
    label: 'Fabric', color: '#e34a6f', unit: ['yard', 'yards'], step: 0.25, facet: 'kind',
    fields: [
      { k: 'kind', label: 'Kind', type: 'select', opts: ['Fabric', 'Interfacing'], def: 'Fabric' },
      { k: 'material', label: 'Material', type: 'suggest', opts: ['Quilting cotton', 'Cotton', 'Linen', 'Flannel', 'Fleece', 'Felt', 'Denim', 'Canvas', 'Jersey knit', 'Satin', 'Tulle', 'Minky', 'Vinyl'], when: ['kind', 'Fabric'] },
      { k: 'pattern', label: 'Pattern or print', type: 'text', when: ['kind', 'Fabric'] },
      { k: 'attach', label: 'How it attaches', type: 'select', opts: ['Fusible', 'Sew-in'], when: ['kind', 'Interfacing'] },
      { k: 'heft', label: 'Interfacing weight', type: 'select', opts: ['Light', 'Medium', 'Heavy', 'Fleece / foam'], when: ['kind', 'Interfacing'] },
      { k: 'width', label: 'Width (inches)', type: 'number' }
    ],
    line: i => join(i.kind === 'Interfacing' ? 'Interfacing' : i.material, i.pattern, i.attach, i.heft, i.width && i.width + ' in wide')
  },
  patterns: {
    label: 'Patterns', color: '#7ac74f', unit: ['pattern', 'patterns'], facet: 'kind', facet2: 'makes',
    fields: [
      { k: 'kind', label: 'Pattern for', type: 'select', opts: ['Sewing', 'Knitting', 'Crochet', 'Quilting', 'Embroidery or cross stitch', 'Other'], def: 'Sewing' },
      { k: 'makes', label: 'What it makes', type: 'suggest', opts: ['Dress', 'Top', 'Pants', 'Skirt', 'Outerwear', 'Sweater or cardigan', 'Hat', 'Scarf or shawl', 'Socks', 'Mittens or gloves', 'Blanket', 'Amigurumi', 'Baby', 'Kids', 'Costume', 'Bag', 'Quilt', 'Home', 'Toy', 'Accessory'] },
      { k: 'number', label: 'Pattern number', type: 'text', when: ['kind', 'Sewing', 'Quilting'] },
      { k: 'sizes', label: 'Sizes', type: 'text' },
      { k: 'difficulty', label: 'Difficulty', type: 'select', opts: ['Beginner', 'Easy', 'Intermediate', 'Advanced'] },
      { k: 'yarnWeight', label: 'Yarn weight', type: 'select', opts: YARN_WEIGHTS, when: ['kind', 'Knitting', 'Crochet'] },
      { k: 'yarnNeeded', label: 'Yarn needed', type: 'text', when: ['kind', 'Knitting', 'Crochet'] },
      { k: 'needle', label: 'Hook or needle size', type: 'text', when: ['kind', 'Knitting', 'Crochet'] },
      { k: 'gauge', label: 'Gauge', type: 'text', when: ['kind', 'Knitting', 'Crochet'] },
      { k: 'format', label: 'Format', type: 'select', opts: ['Paper', 'PDF', 'Website', 'Book or magazine'] },
      { k: 'cut', label: 'Cut or uncut', type: 'select', opts: ['Uncut', 'Cut'], when: ['kind', 'Sewing', 'Quilting'] },
      { k: 'needs', label: 'Fabric needed', type: 'text', when: ['kind', 'Sewing', 'Quilting'] }
    ],
    line: i => join(i.kind, i.makes, i.number && '#' + String(i.number).replace(/^#/, ''), i.sizes && 'Sizes ' + i.sizes, i.yarnWeight, i.format, i.cut)
  },
  vinyl: {
    label: 'Vinyl', color: '#119822', unit: ['piece', 'pieces'], facet: 'vinylType',
    fields: [
      { k: 'vinylType', label: 'Vinyl type', type: 'select', opts: ['Permanent adhesive', 'Removable adhesive', 'Heat transfer (HTV, iron-on)', 'Printable', 'Stencil', 'Window cling'] },
      { k: 'finish', label: 'Finish', type: 'suggest', opts: ['Matte', 'Glossy', 'Glitter', 'Metallic', 'Holographic', 'Patterned', 'Glow in the dark', 'Color changing', 'Puff', 'Flocked'] },
      { k: 'form', label: 'Roll or sheet', type: 'select', opts: ['Roll', 'Sheet'] },
      { k: 'width', label: 'Width (inches)', type: 'number' },
      { k: 'rollLength', label: 'Length left', type: 'text' },
      { k: 'pressTemp', label: 'Press temperature', type: 'text', when: ['vinylType', 'Heat transfer (HTV, iron-on)'] },
      { k: 'pressTime', label: 'Press time', type: 'text', when: ['vinylType', 'Heat transfer (HTV, iron-on)'] }
    ],
    line: i => join(i.vinylType, i.finish, i.form, i.width && i.width + ' in wide', i.rollLength)
  },
  stamps: {
    label: 'Stamps', color: '#e34a6f', unit: ['set', 'sets'], facet: 'theme',
    fields: [
      { k: 'crafts', label: 'Used for', type: 'crafts', def: ['Paper crafts'] },
      { k: 'stampType', label: 'Stamp type', type: 'suggest', opts: ['Clear', 'Cling rubber', 'Wood mounted', 'Foam', 'Self-inking', 'Wax seal'] },
      { k: 'theme', label: 'Theme', type: 'suggest', opts: ['Sentiments', 'Floral', 'Animals', 'Holiday', 'Birthday', 'Alphabet and numbers', 'Backgrounds', 'Borders'] },
      { k: 'pieces', label: 'Stamps in the set', type: 'number' },
      { k: 'size', label: 'Size', type: 'text' },
      { k: 'dies', label: 'Matching dies', type: 'select', opts: ['Yes', 'No'] }
    ],
    line: i => join(i.stampType, i.theme, i.pieces && `${i.pieces} in set`, i.dies === 'Yes' && 'Has dies')
  },
  cutters: {
    label: 'Cookie cutters', color: '#f7b2bd', unit: ['cutter', 'cutters'], facet: 'theme',
    fields: [
      { k: 'crafts', label: 'Used for', type: 'crafts' },
      { k: 'shape', label: 'Shape', type: 'text' },
      { k: 'theme', label: 'Theme', type: 'suggest', opts: ['Basic shapes', 'Floral', 'Animals', 'Holiday', 'Earrings', 'Letters and numbers'] },
      { k: 'size', label: 'Size', type: 'text' },
      { k: 'material', label: 'Made of', type: 'suggest', opts: ['Metal', 'Plastic', '3D printed'] }
    ],
    line: i => join(i.shape, i.theme, i.size, i.material)
  },
  glue: {
    label: 'Glue and tape', color: '#7ac74f', unit: ['pack', 'packs'], facet: 'kind',
    fields: [
      { k: 'crafts', label: 'Used for', type: 'crafts' },
      { k: 'kind', label: 'Kind', type: 'select', opts: ['Glue', 'Tape'], def: 'Glue' },
      { k: 'glueType', label: 'Glue type', type: 'suggest', opts: ['Hot glue sticks', 'White craft glue', 'Tacky glue', 'Fabric glue', 'Super glue', 'Jewelry glue', 'Wood glue', 'Glue stick', 'Spray adhesive', 'Epoxy', 'Decoupage glue'], when: ['kind', 'Glue'] },
      { k: 'glueSize', label: 'Glue size', type: 'suggest', opts: ['Mini glue sticks (0.27 in)', 'Full size glue sticks (0.44 in)', '2 oz', '4 oz', '8 oz'], when: ['kind', 'Glue'] },
      { k: 'tapeType', label: 'Tape type', type: 'suggest', opts: ['Washi', 'Double-sided', 'Foam', 'Masking', "Painter's", 'Clear', 'Packing', 'Copper foil', 'Vinyl transfer tape', 'Hem tape', 'Floral', 'Duct'], when: ['kind', 'Tape'] },
      { k: 'tapeWidth', label: 'Tape width', type: 'text', when: ['kind', 'Tape'] },
      { k: 'worksOn', label: 'Works on', type: 'text' }
    ],
    line: i => join(i.glueType || i.tapeType || i.kind, i.glueSize || i.tapeWidth, i.worksOn && 'For ' + i.worksOn)
  },
  kits: {
    label: 'Project kits', color: '#f7b2bd', unit: ['kit', 'kits'], facet: 'status',
    fields: [
      { k: 'craft', label: 'Craft', type: 'suggest', opts: ['Knitting', 'Crochet', 'Cross stitch', 'Embroidery', 'Diamond painting', 'Beading', 'Sewing', 'Painting', 'Stained glass', 'Punch needle', 'Vinyl'] },
      { k: 'status', label: 'Status', type: 'select', opts: ['Unopened', 'Started', 'Finished'], def: 'Unopened' },
      { k: 'missing', label: 'Missing pieces', type: 'text' }
    ],
    line: i => join(i.craft, i.status, i.missing && 'Missing: ' + i.missing)
  },
  other: {
    label: 'Other', color: '#f7b2bd', unit: ['item', 'items'], facet: 'group',
    fields: [
      { k: 'crafts', label: 'Used for', type: 'crafts' },
      { k: 'group', label: 'Type of supply', type: 'text' },
      { k: 'size', label: 'Size', type: 'text' }
    ],
    line: i => join(i.group, i.size)
  }
};

const TEST_RESULTS = ['Love it', 'It\'s okay', 'Would not repeat'];
const PROJECT_STATUS = ['In progress', 'Planning', 'Paused', 'Finished'];
