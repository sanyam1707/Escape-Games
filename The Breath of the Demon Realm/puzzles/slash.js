/* slash: Moonlit Slash. A demon of mist shows its weak point as a crimson knot with a closing ring. Swipe ONE clean line through the knot before the ring closes, and do not touch the pale decoy knots. Each round is faster / has more decoys.
   game.json: puzzles.<key> = { help, rounds:[{ node:[x,y], decoys:[[x,y],...], ms }] (coords 0-100), roundLabel?, wrongText?, missText?, decoyText?, slowText?, hitText?, okText? }
   check(): knot and decoys keep apart (>= 16), ring time >= 1500 ms, everything inside 10..90. */
G360.panel('slash', (b, h, m, P, a) => {
  const { E, S } = a, NS = 'http://www.w3.org/2000/svg', RD = P.rounds, st = (S.ps[h.id] = S.ps[h.id] || { r: 0 }); let done = false, armAt = 0, t0 = 0, live = false, drag = null, gen = 0;
  if (P.help) b.append(E('p', 'help', P.help));
  const info = E('div', 'msg'), msg = E('div', 'msg'), svg = document.createElementNS(NS, 'svg'), wrap = E('div', 'slashwrap');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.classList.add('slashsvg');
  const mk = (tag, at, par) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); (par || svg).append(e); return e; };
  svg.innerHTML = '<defs><radialGradient id="slmist"><stop offset="0" stop-color="#4a2a63" stop-opacity=".95"/><stop offset=".7" stop-color="#241335" stop-opacity=".8"/><stop offset="1" stop-color="#120a1c" stop-opacity="0"/></radialGradient><radialGradient id="slknot"><stop offset="0" stop-color="#fff2e0"/><stop offset=".35" stop-color="#ff5a4a"/><stop offset="1" stop-color="#7a0f1f" stop-opacity="0"/></radialGradient></defs>';
  mk('rect', { x: 0, y: 0, width: 100, height: 100, rx: 6, fill: '#0c0714' }); mk('ellipse', { cx: 50, cy: 52, rx: 42, ry: 40, fill: 'url(#slmist)', class: 'slmist' }); mk('ellipse', { cx: 36, cy: 40, rx: 18, ry: 14, fill: 'url(#slmist)', class: 'slmist b' }); mk('ellipse', { cx: 66, cy: 62, rx: 20, ry: 16, fill: 'url(#slmist)', class: 'slmist c' });
  const world = mk('g', {}), fxg = mk('g', {}), trail = mk('polyline', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'sltrail' });
  const lay = () => { info.innerHTML = (P.roundLabel || 'Cut') + ' ' + Math.min(st.r + 1, RD.length) + ' / ' + RD.length + '  |  ' + RD.map((_, i) => i < st.r ? '&#9670;' : '&#9671;').join(' '); };
  let ring, core;
  const setup = () => {
    world.innerHTML = ''; const R = RD[Math.min(st.r, RD.length - 1)];
    R.decoys.forEach((d) => { mk('circle', { cx: d[0], cy: d[1], r: 5, class: 'sldecoy' }, world); mk('circle', { cx: d[0], cy: d[1], r: 2, class: 'sldecoy in' }, world); });
    mk('circle', { cx: R.node[0], cy: R.node[1], r: 10, fill: 'url(#slknot)', class: 'slglow' }, world); core = mk('circle', { cx: R.node[0], cy: R.node[1], r: 3.2, class: 'slcore' }, world); ring = mk('circle', { cx: R.node[0], cy: R.node[1], r: 16, class: 'slring' }, world);
    live = false; armAt = Math.max(Date.now(), S.lockUntil) + 450; ring.setAttribute('opacity', 0); core.setAttribute('opacity', 0.25); lay();
  };
  const seg = (p, q, c) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / L)) : 0; return Math.hypot(p[0] + t * dx - c[0], p[1] + t * dy - c[1]); };
  const pt = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
  const petals = (c) => { for (let i = 0; i < 9; i++) { const p = mk('ellipse', { cx: c[0], cy: c[1], rx: 1.6, ry: .8, class: 'slpetal' }, fxg), an = Math.random() * 6.28, d = 10 + Math.random() * 16; p.style.setProperty('--dx', Math.cos(an) * d + 'px'); p.style.setProperty('--dy', Math.sin(an) * d + 'px'); p.style.setProperty('--rot', (Math.random() * 360) + 'deg'); setTimeout(() => p.remove(), 1300); } };
  const cutline = (p, q, ok) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L * 140, uy = dy / L * 140, mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const l = mk('line', { x1: mid[0] - ux, y1: mid[1] - uy, x2: mid[0] + ux, y2: mid[1] + uy, class: 'slcut' + (ok ? '' : ' bad') }, fxg); setTimeout(() => l.remove(), 900); };
  const bad = (text) => { live = false; core.setAttribute('opacity', 0.25); ring.setAttribute('opacity', 0); a.wrong([], msg, text || P.wrongText || 'The cut goes wide.'); armAt = Math.max(Date.now(), S.lockUntil) + 450; };
  const tick = () => {
    if (!svg.isConnected || done) return; const now = Date.now();
    if (!live && now >= armAt && !drag) { live = true; t0 = performance.now(); ring.setAttribute('opacity', 1); core.setAttribute('opacity', 1); }
    if (live) { const R = RD[st.r], f = (performance.now() - t0) / R.ms; if (f >= 1) { bad(P.slowText || 'Too slow. The knot closes.'); } else { ring.setAttribute('r', (16 - 11 * f).toFixed(2)); } }
    requestAnimationFrame(tick);
  };
  svg.addEventListener('pointerdown', (e) => { if (done) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) { } drag = { pts: [pt(e)] }; msg.textContent = ''; trail.setAttribute('class', 'sltrail on'); trail.setAttribute('points', drag.pts.map((q) => q.join(',')).join(' ')); });
  svg.addEventListener('pointermove', (e) => { if (!drag) return; drag.pts.push(pt(e)); if (drag.pts.length > 24) drag.pts.shift(); trail.setAttribute('points', drag.pts.map((q) => q.join(',')).join(' ')); });
  const end = () => {
    if (!drag) return; const p = drag.pts[0], q = drag.pts[drag.pts.length - 1]; drag = null; trail.setAttribute('class', 'sltrail'); const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!live || len < 16) { if (live && len >= 4) { msg.textContent = P.shortText || 'A swipe, not a tap. Cut through the knot.'; } return; }
    const R = RD[st.r], hit = seg(p, q, R.node) <= 7, dec = R.decoys.some((d) => seg(p, q, d) <= 6);
    if (dec) { cutline(p, q, false); bad(P.decoyText || 'That was a sleeper\'s shadow. Cut only the red knot.'); }
    else if (!hit) { cutline(p, q, false); bad(P.missText || 'The cut goes wide. Aim through the red knot.'); }
    else { live = false; cutline(p, q, true); petals(R.node); ring.setAttribute('opacity', 0); core.setAttribute('opacity', 0); st.r++; msg.textContent = P.hitText || 'A clean cut.'; lay(); if (st.r >= RD.length) { done = true; msg.textContent = P.okText || msg.textContent; setTimeout(() => a.solve(h, m), 800); } else { setTimeout(() => { if (svg.isConnected) setup(); }, 800); } }
  };
  ['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, end)); svg.oncontextmenu = (e) => e.preventDefault();
  wrap.append(svg); b.append(info, wrap, msg); setup(); requestAnimationFrame(tick);
}, (P) => { const e = [], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), ins = (p) => p[0] >= 10 && p[0] <= 90 && p[1] >= 10 && p[1] <= 90; if (!(P.rounds || []).length) e.push('needs rounds'); (P.rounds || []).forEach((R, i) => { if (!ins(R.node)) e.push('round ' + (i + 1) + ' knot near the edge'); if (R.ms < 1500) e.push('round ' + (i + 1) + ' ring faster than 1500 ms'); (R.decoys || []).forEach((q) => { if (!ins(q) || d(q, R.node) < 16) e.push('round ' + (i + 1) + ' decoy too close to the knot or the edge'); }); }); return e; });
