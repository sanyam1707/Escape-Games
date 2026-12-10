/* wild: shared creature art for the creature-catching puzzles (catch, moves, squad). No panel of its own: list "wild" FIRST in game.json -> modules (it ships wild.css).
   G360.TYPES = {flame,tide,leaf,volt} colours; G360.wild(type, {form, w, mood}) returns inline SVG (forms: fox, fish, bud, bolt, pup, owl); G360.chip(type, names?) a small type chip.
   Chart rule used by catch/moves/squad: puzzles.<key>.chart = {tide:"flame", flame:"leaf", leaf:"volt", volt:"tide"} means the KEY type beats the VALUE type. */
(function () {
  const T = { flame: { c: '#ff8a4a', d: '#b8431b', l: '#ffd2a8', n: 'Flame' }, tide: { c: '#47b4ff', d: '#1f6ea8', l: '#bfe6ff', n: 'Tide' }, leaf: { c: '#6fd26f', d: '#2f8a3c', l: '#d2f6c0', n: 'Leaf' }, volt: { c: '#ffd93d', d: '#b08a00', l: '#fff3b0', n: 'Volt' }, shadow: { c: '#9a7be0', d: '#4a3a86', l: '#ddd0ff', n: 'Gloam' } };
  G360.TYPES = T; let uid = 0;
  const deco = (f, c, d) => ({
    fox: '<path d="M22 40 L18 12 L42 30Z M78 40 L82 12 L58 30Z" fill="' + c + '" stroke="' + d + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M82 70 Q100 62 96 40 Q90 58 78 60Z" fill="' + d + '"/>',
    fish: '<path d="M50 30 Q42 10 58 6 Q60 20 62 32Z" fill="' + d + '"/><path d="M80 62 L100 48 L98 78Z" fill="' + c + '" stroke="' + d + '" stroke-width="2.5" stroke-linejoin="round"/>',
    bud: '<path d="M50 34 Q44 14 28 14 Q30 30 50 34Z M50 34 Q56 12 74 14 Q70 32 50 34Z" fill="#7fe07f" stroke="' + d + '" stroke-width="2.5" stroke-linejoin="round"/>',
    bolt: '<path d="M28 36 L16 14 L36 26 L34 4 L50 28 L66 6 L64 28 L84 14 L72 36Z" fill="' + c + '" stroke="' + d + '" stroke-width="2.5" stroke-linejoin="round"/>',
    pup: '<circle cx="26" cy="36" r="13" fill="' + d + '"/><circle cx="74" cy="36" r="13" fill="' + d + '"/>',
    owl: '<path d="M24 38 L20 14 L44 30Z M76 38 L80 14 L56 30Z" fill="' + d + '"/>'
  }[f] || '');
  G360.wild = (type, o) => {
    o = o || {}; const t = T[type] || T.leaf, id = 'wg' + (uid++), f = o.form || 'pup', w = o.w || 84, ey = o.mood === 'wary' ? '<path d="M34 50 L46 55 M66 50 L54 55" stroke="#2a1a14" stroke-width="3.5" stroke-linecap="round"/>' : '';
    return '<svg viewBox="0 0 100 100" width="' + w + '" height="' + w + '" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="' + t.l + '"/><stop offset=".55" stop-color="' + t.c + '"/><stop offset="1" stop-color="' + t.d + '"/></radialGradient></defs>' + deco(f, t.c, t.d) +
      '<ellipse cx="50" cy="62" rx="31" ry="27" fill="url(#' + id + ')" stroke="' + t.d + '" stroke-width="2.5"/><ellipse cx="50" cy="72" rx="17" ry="12" fill="' + t.l + '" opacity=".75"/>' +
      '<ellipse cx="38" cy="56" rx="5.2" ry="6.4" fill="#fff"/><ellipse cx="62" cy="56" rx="5.2" ry="6.4" fill="#fff"/><circle cx="39" cy="57" r="3.2" fill="#241812"/><circle cx="63" cy="57" r="3.2" fill="#241812"/><circle cx="40" cy="55.5" r="1.1" fill="#fff"/><circle cx="64" cy="55.5" r="1.1" fill="#fff"/>' + ey +
      '<path d="M44 70 Q50 75 56 70" fill="none" stroke="' + t.d + '" stroke-width="2.6" stroke-linecap="round"/></svg>';
  };
  G360.chip = (type, names) => { const t = T[type] || T.leaf; return '<b class="wkchip" style="background:' + t.c + ';border-color:' + t.d + '">' + ((names && names[type]) || t.n) + '</b>'; };
  G360.chartCheck = (P) => { const e = [], k = Object.keys(P.chart || {}); if (k.length < 3) e.push('chart needs 3+ types'); k.forEach((x) => { if (!T[x] || !T[P.chart[x]]) e.push('chart uses unknown type ' + x); }); return e; };
})();
