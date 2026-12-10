/* ward: Wisteria Ward, a logic grid (minesweeper style). Each number counts the hidden snares touching that tile (sides and corners). Clear every SAFE tile; marking a tile with a ward-seal is a note only. Clearing a snare is a wrong answer (the tile shows its snare, the board stays).
   game.json: puzzles.<key> = { help, size?:5, snares:[[r,c],...], open:[[r,c],...] (safe tiles shown at the start), clearLabel?, sealLabel?, wrongText?, okText? }
   check(): proves the board can be solved by pure logic from the opening tiles (no guessing), and that no opening tile is a snare. */
(function () {
  const nbs = (N, r, c) => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && r + a >= 0 && r + a < N && c + b >= 0 && c + b < N) o.push([r + a, c + b]); return o; };
  G360.panel('ward', (b, h, m, P, a) => {
    const { E, S } = a, N = P.size || 5, K = (r, c) => r + ',' + c, sn = new Set(P.snares.map((p) => K(p[0], p[1])));
    const st = (S.ps[h.id] = S.ps[h.id] || { cl: (P.open || []).map((p) => K(p[0], p[1])), seal: [], boom: [] }); let mode = 'clear', done = false;
    if (P.help) b.append(E('p', 'help', P.help));
    const info = E('div', 'msg'), board = E('div', 'wardboard'), msg = E('div', 'msg'), row = E('div', 'row'), bc = E('button', 'btn', P.clearLabel || 'Clear'), bs = E('button', 'btn ghost', P.sealLabel || 'Ward seal');
    board.style.cssText = 'display:grid;grid-template-columns:repeat(' + N + ',1fr);gap:5px;max-width:340px;margin:10px auto;touch-action:manipulation';
    const num = (r, c) => nbs(N, r, c).filter((p) => sn.has(K(p[0], p[1]))).length, safeLeft = () => N * N - sn.size - st.cl.length;
    const draw = () => {
      board.replaceChildren(); info.textContent = (P.countLabel || 'Snares hidden') + ': ' + sn.size + '   |   ' + (P.leftLabel || 'Safe tiles left') + ': ' + safeLeft();
      bc.classList.toggle('ghost', mode !== 'clear'); bs.classList.toggle('ghost', mode !== 'seal');
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const k = K(r, c), t = E('button', 'wardtile'), open = st.cl.includes(k), boom = st.boom.includes(k), seal = st.seal.includes(k);
        t.style.cssText = 'aspect-ratio:1;border-radius:10px;font:700 22px var(--head,serif);display:flex;align-items:center;justify-content:center;border:2px solid var(--edge2);color:var(--ink,#eee);cursor:pointer;background:' + (open ? 'rgba(0,0,0,.45)' : boom ? 'var(--bad,#a33)' : 'linear-gradient(145deg,var(--edge),var(--bg2,#223))');
        t.setAttribute('aria-label', 'Tile ' + (r + 1) + ',' + (c + 1));
        if (open) { const n = num(r, c); t.textContent = n || ''; t.style.color = n ? 'var(--gold)' : 'var(--ink)'; } else if (boom) t.innerHTML = '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M10 2 L12 8 L18 10 L12 12 L10 18 L8 12 L2 10 L8 8Z" fill="#fff" opacity=".9"/></svg>'; else if (seal) t.innerHTML = '<svg viewBox="0 0 20 24" width="20" height="24"><path d="M4 1h12v22l-6-5-6 5Z" fill="var(--gold)" stroke="var(--edge2)"/><path d="M7 7h6M7 11h6" stroke="#222" stroke-width="1.6"/></svg>';
        t.onclick = () => {
          if (done || open || boom) return; msg.textContent = '';
          if (mode === 'seal') { st.seal = seal ? st.seal.filter((x) => x !== k) : st.seal.concat(k); return draw(); }
          if (Date.now() < S.lockUntil) return; if (seal) { msg.textContent = P.sealedText || 'Take the ward seal off first.'; return; }
          if (sn.has(k)) { st.boom.push(k); draw(); return a.wrong([bc], msg, P.wrongText || 'A snare! The ward stone flares and the tile locks.'); }
          st.cl.push(k); if (!num(r, c)) nbs(N, r, c).forEach(([rr, cc]) => { const kk = K(rr, cc); if (!st.cl.includes(kk) && !sn.has(kk)) st.cl.push(kk); });
          draw(); if (safeLeft() <= 0) { done = true; msg.textContent = P.okText || ''; setTimeout(() => a.solve(h, m), 500); }
        };
        board.append(t);
      }
    };
    bc.onclick = () => { mode = 'clear'; draw(); }; bs.onclick = () => { mode = 'seal'; draw(); };
    [bc, bs].forEach((x) => { x.dataset.label = x.textContent; x.style.minHeight = '48px'; }); row.append(bc, bs); b.append(info, board, msg, row); draw();
  }, (P) => {
    const N = P.size || 5, K = (r, c) => r + ',' + c, sn = new Set((P.snares || []).map((p) => K(p[0], p[1]))), e = []; if (!sn.size) return ['needs snares']; if (!(P.open || []).length) return ['needs open tiles'];
    (P.open || []).forEach((p) => { if (sn.has(K(p[0], p[1]))) e.push('open tile ' + p + ' is a snare'); });
    const known = {}, rev = new Set((P.open || []).map((p) => K(p[0], p[1]))); rev.forEach((k) => known[k] = 'o'); let ch = true;
    while (ch) { ch = false; [...rev].forEach((k) => { const [r, c] = k.split(',').map(Number), ns = nbs(N, r, c).map((p) => K(p[0], p[1])), n = ns.filter((x) => sn.has(x)).length, fl = ns.filter((x) => known[x] === 's').length, un = ns.filter((x) => !known[x]);
      if (un.length && n === fl) un.forEach((x) => { known[x] = 'o'; rev.add(x); ch = true; }); else if (un.length && n - fl === un.length) un.forEach((x) => { known[x] = 's'; ch = true; }); }); }
    if (rev.size !== N * N - sn.size) e.push('board needs guessing: logic clears only ' + rev.size + ' of ' + (N * N - sn.size) + ' safe tiles'); return e;
  });
})();
