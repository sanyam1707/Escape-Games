/* temper: Blade Tempering. The blade heats and cools through a ladder of glow colours. Strike with the hammer when the glow is the colour wanted for this fold. Wrong colour = a spoiled strike (wrong answer, the fold stays).
   game.json: puzzles.<key> = { help, colors:[{name,css},...] (cold to hot, evenly spaced on the heat bar), folds:[colorIndex,...] (target per fold; the Book names them), speed?:0.45 (heat sweeps per second), tol?:0.07 (hit window, fraction of the bar), hammer?:"Hammer", foldLabel?, wrongText?, okText? }
   check(): targets exist and neighbouring colours are further apart than twice the hit window. */
G360.panel('temper', (b, h, m, P, a) => {
  const { E, S } = a, C = P.colors, n = C.length, TOL = P.tol || 0.07, SP = P.speed || 0.45, st = (S.ps[h.id] = S.ps[h.id] || { f: 0 }); let done = false;
  const pos = (i) => i / (n - 1);
  if (P.help) b.append(E('p', 'help', P.help));
  const info = E('div', 'msg'), blade = E('div', ''), bar = E('div', ''), mark = E('u', ''), msg = E('div', 'msg'), go = a.mkConfirm(P.hammer || 'Hammer'), row = E('div', 'row'), labs = E('div', '');
  blade.style.cssText = 'height:34px;border-radius:4px 40px 40px 4px;margin:12px auto 4px;width:88%;border:2px solid var(--edge2);box-shadow:0 0 16px rgba(255,120,40,.35)';
  bar.style.cssText = 'position:relative;height:26px;border:3px solid var(--edge2);border-radius:10px;margin:10px 0 4px;background:linear-gradient(90deg,' + C.map((c, i) => c.css + ' ' + Math.round(pos(i) * 100) + '%').join(',') + ')';
  mark.style.cssText = 'position:absolute;top:-5px;bottom:-5px;width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 8px #000';
  labs.style.cssText = 'position:relative;height:36px;font-size:11px;opacity:.9'; C.forEach((c, i) => { const s = E('span', '', c.name); s.style.cssText = 'position:absolute;top:0;transform:translateX(-50%);text-align:center;width:' + 100 / n + '%;line-height:1.1;left:' + (4 + pos(i) * 92) + '%'; labs.append(s); });
  bar.append(mark); go.style.cssText += ';min-height:64px;width:100%';
  const t0 = performance.now(); let heat = 0;
  const lerp = (x) => { const f = Math.min(Math.max(x, 0), 1) * (n - 1), i = Math.min(Math.floor(f), n - 2), t = f - i; return 'color-mix(in srgb,' + C[i + 1].css + ' ' + Math.round(t * 100) + '%,' + C[i].css + ')'; };
  const lay = () => { info.innerHTML = (P.foldLabel || 'Fold') + ' ' + Math.min(st.f + 1, P.folds.length) + ' / ' + P.folds.length + '  |  ' + P.folds.map((_, i) => i < st.f ? '&#9670;' : '&#9671;').join(' '); };
  const tick = (t) => { if (!bar.isConnected || done) return; heat = 0.5 - 0.5 * Math.cos((t - t0) / 1000 * Math.PI * 2 * SP); mark.style.left = (heat * 100) + '%'; blade.style.background = 'linear-gradient(90deg,#555,' + lerp(heat) + ')'; blade.style.boxShadow = '0 0 ' + (10 + heat * 26) + 'px ' + lerp(heat); requestAnimationFrame(tick); };
  go.onpointerdown = (e) => {
    e.preventDefault(); if (done || go.disabled) return;
    if (Math.abs(heat - pos(P.folds[st.f])) <= TOL) { st.f++; msg.textContent = P.hitText || 'Clean strike. The steel folds.'; lay(); if (st.f >= P.folds.length) { done = true; msg.textContent = P.okText || msg.textContent; return setTimeout(() => a.solve(h, m), 500); } return; }
    a.wrong([go], msg, P.wrongText || 'Wrong glow. The strike is spoiled.'); a.applyLock(go, go.dataset.label);
  };
  go.onclick = (e) => e.preventDefault(); row.append(go); b.append(info, blade, bar, labs, msg, row); lay(); requestAnimationFrame(tick); a.applyLock(go, go.dataset.label);
}, (P) => {
  const e = [], n = (P.colors || []).length, tol = P.tol || 0.07; if (n < 3) return ['needs 3+ colours']; if (!(P.folds || []).length) e.push('needs folds'); (P.folds || []).forEach((i) => { if (!(i >= 0 && i < n)) e.push('fold target ' + i + ' is not a colour'); });
  if (1 / (n - 1) <= tol * 2) e.push('colours too close for the hit window'); return e;
});
