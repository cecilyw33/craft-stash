// Reads a pattern's pasted rounds, so the counter can show the right one.
// readRounds(text) gives { word, length, endless, after, warnings, get(n) }, where get(n) is { text, src, note } or null.
const ROUND = '(?:rounds?|rnds?|rows?)\\.?';
const NUMS = '\\d+(?:\\s*(?:-|–|—|to|through|thru|and|&|,)\\s*\\d+)*';
const MAX_ROUNDS = 3000;
const COUNT_WORDS = { once: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

// "3-6" gives 3, 4, 5, 6 and "2 and 4" gives 2, 4.
function roundNums(s) {
  const out = []; let last = 0;
  for (const m of s.matchAll(/(-|–|—|to|through|thru|and|&|,)?\s*(\d+)/gi)) {
    const n = Number(m[2]);
    if (out.length && /^(-|–|—|t)/i.test(m[1] || '')) for (let k = last + 1; k < n && out.length < MAX_ROUNDS; k++) out.push(k);
    out.push(n); last = n;
  }
  return out;
}
function readRepeat(line) {
  let m = line.match(new RegExp(`^(?:then\\s+)?(?:repeat|rep)\\.?\\s+(?:the\\s+)?(?:last|previous)\\s+(\\d+|\\w+)?\\s*${ROUND}(.*)$`, 'is'));
  const out = m ? { last: Number(m[1]) || COUNT_WORDS[(m[1] || '').toLowerCase()] || 1 } : null;
  if (!m) m = line.match(new RegExp(`^(?:then\\s+)?(?:repeat|rep)\\.?\\s+${ROUND}\\s*(${NUMS})(.*)$`, 'is'));
  if (!m) return null;
  const tail = m[2].trim(), r = out || { nums: roundNums(m[1]) };
  const times = tail.match(/(\d+|once|twice|two|three|four|five|six|seven|eight|nine|ten)\s*(?:more\s+)?(?:times?|x)\b/i) || tail.match(/\b(once|twice)\b/i) || tail.match(/\bx\s*(\d+)/i);
  const until = tail.match(new RegExp(`(?:until|through|to|till|for)\\s+(?:the\\s+end\\s+of\\s+)?${ROUND}\\s*(?:\\d+\\s*(?:-|–|—|to)\\s*)?(\\d+)`, 'i')) || tail.match(new RegExp(`until[^.]*?(\\d+)\\s*${ROUND}`, 'i'));
  const found = until || times;
  if (found) r.after = tail.slice(found.index + found[0].length).replace(/^[^.]*\.?\s*/, '');
  if (until) r.until = Number(until[1]);
  else if (times) r.times = Math.max(0, (Number(times[1]) || COUNT_WORDS[times[1].toLowerCase()]) - (/\btotal\b/i.test(tail) ? 1 : 0));
  else r.note = tail.replace(/^[\s,.;:)]+|[\s.]+$/g, '');
  return r;
}
function readRounds(text) {
  const label = new RegExp(`^(?:(${ROUND}\\s*#?|r)(${NUMS})(?!\\d)|(\\d+)(?=[:.)]\\s))(.*)$`, 'i');
  const raw = String(text || '').replace(/\r/g, '')
    .replace(new RegExp(`([.;])[ \\t]+(?=${ROUND}\\s*\\d+[^.:\\n]{0,40}:|(?:repeat|rep)\\.?\\s+(?:the\\s+last\\s+|last\\s+)?(?:\\d+\\s+)?${ROUND})`, 'gi'), '$1\n')
    .split('\n').map(l => l.trim());
  const labelled = raw.some(l => label.test(l));
  // With numbered rounds, a wrapped line belongs to the line above it.
  const lines = []; let joined = false;
  for (const l of raw) {
    const above = readRepeat(lines[lines.length - 1] || ''), whole = above && (above.until || above.times !== undefined || /\.$/.test(lines[lines.length - 1]));
    const cut = /\b(until|till|to|through|from|as|and|or|of|rep|repeat|last|previous)$/i.test(lines[lines.length - 1] || ''); // "until" then "row 6" on the next line
    if (labelled && l && joined && (cut || (!whole && !label.test(l) && !readRepeat(l)))) lines[lines.length - 1] += ' ' + l; else if (l) lines.push(l);
    joined = !!l;
  }
  const word = /\b(rounds?|rnds?)\b/i.test(text) || !/\brows?\b/i.test(text) ? 'Round' : 'Row', w = word.toLowerCase();
  const at = [], rules = [], where = new Map(), warnings = [];
  let next = 1, offset = 0, loop = null, lost = false, before = [];

  const get = (n, deep = 0) => {
    if (n < 1 || deep > 60) return null;
    if (loop && n >= loop.start) { const g = get(loop.seq[(n - loop.start) % loop.seq.length], deep + 1); return g && { ...g, note: loop.note }; }
    if (at[n]) return at[n];
    const r = rules.find(x => n >= x.from && n <= x.to && (!x.other || (n - x.from) % 2 === 0));
    return r ? { text: r.text, src: n - r.offset } : null;
  };
  const put = (n, entry) => { if (n <= MAX_ROUNDS) at[n] = entry; next = Math.max(next, Math.min(n, MAX_ROUNDS) + 1); };
  const positions = r => {
    if (r.last) { const k = Math.min(r.last, next - 1); return Array.from({ length: k }, (_, x) => next - k + x); }
    const out = r.nums.map(n => where.get(n) || (get(n + offset) ? n + offset : 0));
    r.nums.forEach((n, k) => { if (!out[k]) warnings.push(`A repeat mentions ${w} ${n}, which is not in the list.`); });
    return out.filter(Boolean);
  };
  function repeat(r) {
    const seq = positions(r);
    if (!seq.length) return;
    next = Math.max(next, ...seq.map(n => n + 1));
    if (r.until || r.times !== undefined) {
      const start = next, end = r.until ? r.until + offset : start - 1 + seq.length * r.times;
      for (let n = start; n <= end && n <= MAX_ROUNDS; n++) put(n, get(seq[(n - start) % seq.length]));
      if (r.after) before.push(r.after);
    } else loop = { start: next, seq, note: r.note };
  }

  for (const line of lines) {
    const m = labelled && line.match(label), rep = !m && readRepeat(line);
    if (loop && (m || rep || !labelled)) { lost = true; continue; }
    if (rep) { repeat(rep); continue; }
    if (!labelled) { where.set(next, next); put(next, { text: line, src: next }); continue; }
    if (!m) { before.push(line); continue; } // a paragraph on its own goes with the round after it
    let nums = roundNums(m[2] || m[3]), rest = m[4];
    // "Round 5 - 12 sc" is round 5, but "Rounds 5 - 12: sc" is a range.
    if (m[1] && !/s\.?\s*#?$/i.test(m[1]) && /^\d+\s+[-–—]\s+\d/.test(m[2]) && !/^\s*[:.)(]/.test(rest)) { rest = m[2].replace(/^\d+\s+[-–—]\s+/, '') + rest; nums = nums.slice(0, 1); }
    const every = rest.match(/^[\s,(]*(?:and|&)\s+(?:all|every)\b([^:]*?)\)?\s*:\s*(.*)$/i);
    if (every) rest = every[2];
    else { const p = rest.match(/^\s*(\([^)]*\)|\[[^\]]*\])?\s*[:.)\-–—]?\s*(.*)$/); rest = [p[1], p[2]].filter(Boolean).join(' '); }
    // Numbers that start again mean a new part of the pattern, so keep counting on from here.
    const first = nums[0];
    if (at[first + offset] || first + offset < 1) {
      if (first === 1) where.clear(); else if (where.has(first)) warnings.push(`${word} ${first} is in the list twice.`);
      rules.forEach(r => { r.to = Math.min(r.to, next - 1); }); offset = next - first;
    }
    const again = readRepeat(rest), seq = again && positions(again), words = [...before, rest].join('\n').trim();
    before = [];
    nums.forEach((n, k) => { where.set(n, n + offset); put(n + offset, seq?.length ? get(seq[k % seq.length]) : { text: words, src: n }); });
    if (every) rules.unshift({ from: first + offset, to: Infinity, offset, text: words, other: /even|odd|other|alt|\b[wr]s\b|wrong|right/i.test(every[1]) });
  }
  if (lost) warnings.push(`One repeat has no end, so nothing after it will show. Add where it stops, like "until ${w} 30".`);
  const length = next - 1, endless = !!loop || rules.some(r => !r.other && r.to === Infinity), missing = [];
  if (length >= MAX_ROUNDS) warnings.push(`Only the first ${MAX_ROUNDS} ${w}s are kept.`);
  for (let n = 1; n <= length; n++) if (!get(n)?.text) missing.push(n);
  if (missing.length) warnings.push(`Nothing found for ${w} ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ' and more' : ''}.`);
  // after: words left at the end, like "Bind off."
  return { word, length, endless, after: before.join('\n'), show: length + (loop ? loop.seq.length : endless ? 2 : 0), warnings: [...new Set(warnings)], get: n => (endless || n <= length) ? get(n) : null };
}
