/* match: flip cards and pair each A card with its B card (symbol and name, cause and effect, word and picture). Solves when every pair is matched.
   game.json: puzzles.<key> = { help, pairs:[{a:"Sun",b:"Day",glyphA?,glyphB?}], seed?:7 (fixed shuffle), cols?:4, movesLabel?:"Flips", back?:"?" } */
G360.panel('match', (b, h, m, P, a) => {
  const { E, S } = a, n = P.pairs.length, st = (S.ps[h.id] = S.ps[h.id] || { open: [], done: [], n: 0 });
  if (P.help) b.append(E('p', 'help', P.help));
  let s = (P.seed || 7) * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const cards = P.pairs.flatMap((p, i) => [{ i, t: p.a, g: p.glyphA }, { i, t: p.b, g: p.glyphB }]); for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const grid = E('div', 'pgrid'), info = E('div', 'msg'); grid.style.gridTemplateColumns = 'repeat(' + (P.cols || (cards.length > 8 ? 4 : 3)) + ',1fr)'; let busy = false;
  function draw() {
    grid.innerHTML = ''; cards.forEach((c, k) => { const up = st.open.includes(k) || st.done.includes(c.i), e = E('button', 'opt' + (st.done.includes(c.i) ? ' sel' : ''), up ? (c.g ? a.glyph(c.g) : '') + '<span>' + c.t + '</span>' : '<span style="opacity:.5">' + (P.back || '?') + '</span>'); e.style.minHeight = '58px'; e.onclick = () => flip(k); grid.append(e); });
    info.textContent = (P.movesLabel || 'Flips') + ': ' + st.n + '  |  ' + st.done.length + ' / ' + n;
  }
  function flip(k) {
    if (busy || st.open.includes(k) || st.done.includes(cards[k].i)) return; st.open.push(k); draw(); if (st.open.length < 2) return; st.n++;
    const [x, y] = st.open; if (cards[x].i === cards[y].i) { st.done.push(cards[x].i); st.open = []; draw(); if (st.done.length === n) setTimeout(() => a.solve(h, m), 500); return; }
    busy = true; setTimeout(() => { st.open = []; busy = false; if (grid.isConnected) draw(); }, 800);
  }
  b.append(grid, info); draw();
}, (P) => (P.pairs || []).length < 2 ? ['needs 2+ pairs'] : []);
