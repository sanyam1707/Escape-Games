/* tower: move the whole stack to another peg, one disc at a time, never a bigger disc on a smaller one (Hanoi, re-skinned: crystal stack, relic tiers, power cores). Tap a peg to lift its top disc, tap another to drop it. Solves itself.
   game.json: puzzles.<key> = { help, discs?:4, pegs?:["Left","Middle","Right"], names?:["smallest",...] (text on discs), goal?:2 (target peg index, default last), maxMoves?:n (a wrong result if exceeded: reset), movesLabel?, noPenalty? } */
G360.panel('tower', (b, h, m, P, a) => {
  const { E, S } = a, N = P.discs || 4, pegs = P.pegs || ['A', 'B', 'C'], goal = P.goal == null ? 2 : P.goal, st = (S.ps[h.id] = S.ps[h.id] || { p: [Array.from({ length: N }, (_, i) => N - i), [], []], n: 0 }); let sel = null;
  if (P.help) b.append(E('p', 'help', P.help));
  const board = E('div', ''), info = E('div', 'msg'), msg = E('div', 'msg'), rs = E('button', 'btn ghost', a.T('restartPanel')), row = E('div', 'row'); board.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px';
  function draw() {
    board.innerHTML = ''; st.p.forEach((pg, i) => {
      const c = E('button', 'opt' + (sel === i ? ' sel' : '')); c.style.cssText = 'display:flex;flex-direction:column-reverse;align-items:center;gap:3px;min-height:' + (N * 26 + 50) + 'px;padding:6px 2px;position:relative'; c.innerHTML = '<span style="font-size:12px;opacity:.8">' + pegs[i] + (i === goal ? ' *' : '') + '</span>';
      const rod = E('i', ''); rod.style.cssText = 'position:absolute;left:50%;top:8px;bottom:26px;width:4px;margin-left:-2px;background:var(--edge2);opacity:.5;pointer-events:none'; c.append(rod);
      pg.forEach((d, k) => { const e = E('i', '', P.names ? P.names[d - 1] : ''); e.style.cssText = 'display:block;height:22px;width:' + (24 + d * 62 / N) + '%;border-radius:6px;background:linear-gradient(var(--gold),var(--edge2));border:1px solid rgba(0,0,0,.5);font-size:10px;font-style:normal;text-align:center;line-height:22px;color:var(--bg);position:relative;z-index:1;' + (sel === i && k === pg.length - 1 ? 'transform:translateY(-12px)' : ''); c.append(e); });
      c.onclick = () => click(i); board.append(c);
    });
    info.textContent = (P.movesLabel || 'Moves') + ': ' + st.n + (P.maxMoves ? ' / ' + P.maxMoves : '');
  }
  function click(i) {
    if (sel == null) { if (st.p[i].length) sel = i; msg.textContent = ''; return draw(); } if (sel === i) { sel = null; return draw(); }
    const d = st.p[sel][st.p[sel].length - 1], top = st.p[i][st.p[i].length - 1]; if (top && top < d) { msg.textContent = P.bigText || 'A bigger piece cannot sit on a smaller one.'; sel = null; return draw(); }
    st.p[i].push(st.p[sel].pop()); sel = null; st.n++; msg.textContent = ''; draw();
    if (st.p[goal].length === N) return setTimeout(() => a.solve(h, m), 500);
    if (P.maxMoves && st.n >= P.maxMoves) { st.p = [Array.from({ length: N }, (_, k) => N - k), [], []]; st.n = 0; draw(); a.wrong([], msg, P.wrongText || 'Out of moves. The stack resets.', { free: P.noPenalty }); }
  }
  rs.onclick = () => { st.p = [Array.from({ length: N }, (_, k) => N - k), [], []]; st.n = 0; sel = null; msg.textContent = ''; draw(); };
  row.append(rs); b.append(board, info, msg, row); draw();
}, (P) => { const N = P.discs || 4, e = []; if (N < 3 || N > 6) e.push('discs must be 3..6'); if (P.maxMoves && P.maxMoves < Math.pow(2, N) - 1) e.push('maxMoves below the minimum ' + (Math.pow(2, N) - 1)); return e; });
