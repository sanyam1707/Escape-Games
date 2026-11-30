/* ladder: word ladder on a tablet. Change one letter at a time; every step must be a real word from the allowed list; reach the target within `maxSteps`.
   game.json: puzzles.<key> = { help, start:"DARK", target:"CURE", words:[allowed words, same length], maxSteps:6, labels?:{steps:"Steps",undo:"Undo",notWord:"{w} is not a word the tablet knows.",tooLong:"Too many steps. The tablet clears."} }
   Any chain that follows the rules within maxSteps is accepted (not one fixed answer). Tap a letter of the last word, then a letter on the keypad. An unknown or repeated word costs nothing. */
G360.panel('ladder', (b, h, m, P, a) => {
  const { E, S } = a, W = new Set(P.words.map((w) => w.toUpperCase())), MAX = P.maxSteps || 6, L = Object.assign({ steps: 'Steps', undo: 'Undo', notWord: '{w} is not a word the tablet knows.', tooLong: 'Too many steps. The tablet clears.' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || { chain: [P.start.toUpperCase()], pos: -1 }), T = P.target.toUpperCase();
  if (P.help) b.append(E('p', 'help', P.help));
  const tab = E('div', 'ldtab'), cur = E('div', 'ldcur'), pad = E('div', 'ldpad'), msg = E('div', 'msg'), info = E('div', 'ldinfo'), undo = E('button', 'btn ghost', L.undo);
  const last = () => st.chain[st.chain.length - 1];
  const tiles = (w, cls) => '<span class="ldw ' + (cls || '') + '">' + [...w].map((c) => '<i>' + c + '</i>').join('') + '</span>';
  const draw = () => {
    tab.innerHTML = st.chain.map((w, i) => tiles(w, i === 0 ? 'first' : w === T ? 'goal' : '')).join('<s>&#8595;</s>') + (last() !== T ? '<s>&#8595;</s>' + tiles(T.replace(/./g, '?'), 'ghost') : '');
    tab.scrollTop = tab.scrollHeight;
    info.textContent = L.steps + ': ' + (st.chain.length - 1) + ' / ' + MAX;
    cur.replaceChildren(...[...last()].map((c, i) => { const x = E('button', 'ldslot' + (st.pos === i ? ' on' : ''), c); x.onclick = () => { st.pos = st.pos === i ? -1 : i; msg.textContent = ''; draw(); }; return x; }));
    pad.querySelectorAll('button').forEach((k) => { k.disabled = st.pos < 0; }); undo.disabled = st.chain.length < 2;
  };
  const step = (ch) => {
    if (st.pos < 0) return; const w = last().slice(0, st.pos) + ch + last().slice(st.pos + 1); st.pos = -1;
    if (w === last()) { draw(); return; }
    if (!W.has(w) || st.chain.includes(w)) { msg.className = 'msg'; msg.textContent = L.notWord.replace('{w}', w); draw(); return; }
    st.chain.push(w); msg.textContent = '';
    if (w === T) { draw(); return setTimeout(() => a.solve(h, m), 700); }
    if (st.chain.length - 1 >= MAX) { st.chain = [P.start.toUpperCase()]; msg.textContent = L.tooLong; draw(); return; }
    draw();
  };
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((c) => { const k = E('button', 'ldkey', c); k.onclick = () => step(c); pad.append(k); });
  undo.onclick = () => { if (st.chain.length > 1) { st.chain.pop(); st.pos = -1; msg.textContent = ''; draw(); } };
  const row = E('div', 'row'); row.append(undo); b.append(tab, info, cur, pad, msg, row); draw();
}, (P) => {
  const e = [], ws = (P.words || []).map((w) => w.toUpperCase()), s = (P.start || '').toUpperCase(), t = (P.target || '').toUpperCase(), MAX = P.maxSteps || 6;
  if (!s || s.length !== t.length) return ['start and target need the same length']; if (ws.some((w) => w.length !== s.length)) e.push('every word needs the start length');
  const d1 = (x, y) => [...x].filter((c, i) => c !== y[i]).length === 1, seen = { [s]: 0 }, q = [s];   // BFS proves the target is reachable within maxSteps
  for (let i = 0; i < q.length; i++) ws.concat([t]).forEach((w) => { if (!(w in seen) && d1(q[i], w)) { seen[w] = seen[q[i]] + 1; q.push(w); } });
  if (!(t in seen) || seen[t] > MAX) e.push('target not reachable within maxSteps'); return e;
});
