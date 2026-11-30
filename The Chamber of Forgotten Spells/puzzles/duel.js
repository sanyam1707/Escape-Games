/* duel: take-away duel against a ghostly opponent. N sparks lie on a circle; each turn the player casts 1..max sparks, then the opponent does; whoever casts the LAST spark wins.
   game.json: puzzles.<key> = { help, total:13, max:3, opponent:"Name", labels?:{left:"Sparks left",cast:"Cast {n}",yours:"You cast {n}.",theirs:"{who} casts {n}.",lose:"..."}, wrongText? }
   The player goes first. The opponent plays perfectly (leaves a multiple of max+1) whenever it can, otherwise it casts 1. With total % (max+1) !== 0 the player can force a win
   (cast total % (max+1) first, then always complete the opponent's cast to max+1). Losing resets the circle with the normal wrong-answer lockout. */
G360.panel('duel', (b, h, m, P, a) => {
  const { E, S } = a, N = P.total || 13, K = P.max || 3, L = Object.assign({ left: 'Sparks left', cast: 'Cast {n}', yours: 'You cast {n}.', theirs: '{who} casts {n}.', lose: 'The last spark is theirs. The circle resets.' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || { left: N, busy: false }), who = P.opponent || 'The duelmaster';
  if (P.help) b.append(E('p', 'help', P.help));
  const ring = E('div', 'during'), cnt = E('div', 'ducount'), log = E('div', 'dulog'), msg = E('div', 'msg'), row = E('div', 'row duopts'), sparks = [];
  for (let i = 0; i < N; i++) { const s = E('i', 'duspark'), ang = (-90 + (360 / N) * i) * Math.PI / 180; s.style.left = 50 + 40 * Math.cos(ang) + '%'; s.style.top = 50 + 40 * Math.sin(ang) + '%'; ring.append(s); sparks.push(s); }
  ring.append(cnt);
  const fmt = (t, n) => t.replace('{n}', n).replace('{who}', who);
  const draw = () => { sparks.forEach((s, i) => s.classList.toggle('out', i >= st.left)); cnt.innerHTML = '<b>' + st.left + '</b><small>' + L.left + '</small>'; row.querySelectorAll('button').forEach((x, i) => { x.disabled = st.busy || i + 1 > st.left || Date.now() < S.lockUntil; }); };
  const reset = (text) => { st.left = N; st.busy = false; log.textContent = ''; draw(); a.wrong([...row.querySelectorAll('button')], msg, text); };
  const opp = () => (st.left % (K + 1)) || 1;
  const cast = (n) => {
    st.busy = true; st.left -= n; log.textContent = fmt(L.yours, n); msg.textContent = ''; draw();
    if (st.left === 0) return a.solve(h, m);
    setTimeout(() => {
      if (!ring.isConnected) return; const o = opp(); st.left -= o; log.textContent = fmt(L.yours, n) + ' ' + fmt(L.theirs, o); draw();
      if (st.left === 0) { setTimeout(() => { if (ring.isConnected) reset(P.wrongText || L.lose); }, 700); return; }
      st.busy = false; draw();
    }, 800);
  };
  for (let n = 1; n <= K; n++) { const x = E('button', 'btn duopt', fmt(L.cast, n)); x.dataset.label = x.textContent; x.onclick = () => cast(n); row.append(x); }
  b.append(ring, log, msg, row); draw(); if (Date.now() < S.lockUntil) row.querySelectorAll('button').forEach((x) => a.applyLock(x, x.dataset.label));
}, (P) => {
  const N = P.total || 13, K = P.max || 3, e = []; if (N % (K + 1) === 0) e.push('total must not be a multiple of max+1 (the player could not win)'); if (N > 24) e.push('total too big for the ring'); return e;
});
