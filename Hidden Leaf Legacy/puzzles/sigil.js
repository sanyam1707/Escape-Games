/* sigil: SHOW, then DRAW FROM MEMORY. The panel animates a move (a hand-seal path, a rune, a form) so the player can learn it, then hides it and the player draws it freehand on the pad. Two or three moves in a row. Drawing is checked loosely (size, position and start point do not matter; the shape does).
   game.json: puzzles.<key> = { help, shapes:[{ name, points:[[x,y],...] (0-100 box, drawing order), closed?:true (start anywhere), mirror?:true (either turning direction is fine), say?:"line under the board" }], rounds?:3 (use the first N shapes), tolerance?:0.2 (0.1 strict .. 0.3 loose), watchMs?:2400, ready?:"I am ready", again?:"Show again", okText?, wrongText? }
   Tip: keep the shapes simple and different from each other (spiral, bolt, star, zigzag, wave, triangle). check() proves every shape matches itself and no other shape. */
(() => {
  const N = 48, dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function resample(pts, n) {
    let L = 0; for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]); if (!L) return Array.from({ length: n }, () => pts[0].slice());
    const step = L / (n - 1), out = [pts[0].slice()]; let acc = 0, prev = pts[0].slice();
    for (let i = 1; i < pts.length;) {
      const d = dist(prev, pts[i]);
      if (acc + d >= step) { const t = (step - acc) / d, q = [prev[0] + t * (pts[i][0] - prev[0]), prev[1] + t * (pts[i][1] - prev[1])]; out.push(q); prev = q; acc = 0; } else { acc += d; prev = pts[i].slice(); i++; }
    }
    while (out.length < n) out.push(pts[pts.length - 1].slice()); return out.slice(0, n);
  }
  function norm(pts) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const s = Math.max(x1 - x0, y1 - y0) || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return pts.map((p) => [(p[0] - cx) / s, (p[1] - cy) / s]);
  }
  const mean = (u, t) => { let s = 0; for (let i = 0; i < u.length; i++) s += dist(u[i], t[i]); return s / u.length; };
  /* drop jitter: skip points closer than 2.5 units to the last kept one, then average each point with its neighbours */
  function clean(p) { const k = [p[0]]; for (let i = 1; i < p.length; i++) if (dist(p[i], k[k.length - 1]) >= 2.5) k.push(p[i]); if (k.length < 4) return p; return k.map((q, i) => { const a = k[Math.max(0, i - 1)], c = k[Math.min(k.length - 1, i + 1)]; return [(a[0] + q[0] * 2 + c[0]) / 4, (a[1] + q[1] * 2 + c[1]) / 4]; }); }
  /* lower = better. user = [[x,y],...] (any scale) */
  function score(user, shape) {
    user = clean(user); if (user.length < 6) return 9; const u = norm(resample(user, N)), base = shape.points.slice(); if (shape.closed) base.push(base[0]);
    let t = norm(resample(base, N)); const vars = [t]; if (shape.mirror) vars.push(t.map((p) => [-p[0], p[1]]));
    let all = []; vars.forEach((v) => {
      if (shape.closed) { const core = v.slice(0, N - 1); for (let k = 0; k < N - 1; k += 1) { const sh = core.slice(k).concat(core.slice(0, k)); sh.push(sh[0]); all.push(sh); all.push(sh.slice().reverse()); } } else { all.push(v); all.push(v.slice().reverse()); }
    });
    let best = 9; all.forEach((v) => { best = Math.min(best, mean(u, v)); }); return best;
  }
  G360.sigilScore = score; let css = false;
  G360.panel('sigil', (b, h, m, P, a) => {
    const { E, S } = a, shapes = P.shapes.slice(0, P.rounds || P.shapes.length), TOL = P.tolerance || 0.2, st = (S.ps[h.id] = S.ps[h.id] || { i: 0 });
    if (!css) { css = true; const s = document.createElement('style'); s.textContent = '@keyframes sgDraw{0%{stroke-dashoffset:100}65%{stroke-dashoffset:0}100%{stroke-dashoffset:0}}'; document.head.append(s); }
    if (P.help) b.append(E('p', 'help', P.help));
    const NS = 'http://www.w3.org/2000/svg', head = E('div', 'msg'), msg = E('div', 'msg'), row = E('div', 'row');
    head.style.cssText = 'font-weight:700;letter-spacing:.06em;margin:4px 0'; msg.style.minHeight = '22px';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.style.cssText = 'width:min(100%,46vh);aspect-ratio:1;display:block;margin:0 auto;touch-action:none;border:2px solid var(--edge);border-radius:12px;background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.06),rgba(0,0,0,.35))';
    const mk = (t, at) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); return e; };
    const go = a.mkConfirm(P.ready || 'I am ready'), again = E('button', 'btn ghost', P.again || 'Show again'); again.style.display = 'none';
    row.append(go, again); b.append(head, svg, msg, row);
    let phase = 'watch', down = false, path = [], busy = false;
    const shape = () => shapes[st.i];
    function watch() {
      phase = 'watch'; busy = false; svg.replaceChildren(); const s = shape(), pts = s.points.concat(s.closed ? [s.points[0]] : []);
      head.textContent = (P.moveLabel || 'Move') + ' ' + (st.i + 1) + ' / ' + shapes.length + ': ' + s.name;
      mk('polyline', { points: pts.map((p) => p.join()).join(' '), fill: 'none', stroke: 'var(--edge2)', 'stroke-width': 1.2, 'stroke-dasharray': '1.5 3', opacity: 0.45, 'stroke-linecap': 'round' });
      const ln = mk('polyline', { points: pts.map((p) => p.join()).join(' '), fill: 'none', stroke: 'var(--gold)', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 100, 'stroke-dasharray': 100 });
      ln.style.animation = 'sgDraw ' + (P.watchMs || 2400) * 1.3 + 'ms ease-in-out infinite';
      mk('circle', { cx: s.points[0][0], cy: s.points[0][1], r: 3.4, fill: 'var(--good2)', stroke: 'var(--bg)', 'stroke-width': 1 });
      msg.textContent = s.say || (P.watchText || 'Watch the move. Start at the green dot.'); go.style.display = ''; go.textContent = P.ready || 'I am ready'; again.style.display = 'none';
    }
    function draw() {
      phase = 'draw'; svg.replaceChildren(); head.textContent = (P.moveLabel || 'Move') + ' ' + (st.i + 1) + ' / ' + shapes.length + ': ' + shape().name;
      msg.textContent = P.drawText || 'Now draw it from memory with one stroke.'; go.style.display = 'none'; again.style.display = '';
      mk('rect', { x: 0, y: 0, width: 100, height: 100, fill: 'transparent' });
    }
    const line = () => svg.querySelector('polyline.u') || mk('polyline', { class: 'u', fill: 'none', stroke: 'var(--gold)', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const pt = (e) => { const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const r = q.matrixTransform(svg.getScreenCTM().inverse()); return [r.x, r.y]; };
    svg.onpointerdown = (e) => { if (phase !== 'draw' || busy) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); down = true; svg.querySelectorAll('polyline.u').forEach((x) => x.remove()); path = [pt(e)]; msg.textContent = ''; line().setAttribute('points', path.join(' ')); };
    svg.onpointermove = (e) => { if (!down) return; path.push(pt(e)); line().setAttribute('points', path.map((p) => p.join()).join(' ')); };
    const end = () => {
      if (!down) return; down = false; busy = true; let len = 0; for (let i = 1; i < path.length; i++) len += dist(path[i - 1], path[i]);
      const sc = len < 25 ? 9 : score(path, shape()), ok = sc <= TOL, ln = line();
      if (ok) {
        ln.setAttribute('stroke', 'var(--good2)'); msg.textContent = P.okText || 'Well drawn!';
        setTimeout(() => { if (!b.isConnected) return; st.i++; if (st.i >= shapes.length) { st.i = 0; a.solve(h, m); } else watch(); }, 800);
      } else {
        ln.setAttribute('stroke', 'var(--bad2)'); msg.textContent = (P.wrongText || 'Not quite. Watch the move again.');
        setTimeout(() => { if (b.isConnected) watch(); }, 1100);
      }
    };
    svg.onpointerup = svg.onpointercancel = end;
    go.onclick = (e) => { e.preventDefault(); draw(); }; again.onclick = (e) => { e.preventDefault(); watch(); };
    watch();
  }, (P) => {
    const e = [], S = P.shapes || [], tol = P.tolerance || 0.2; if (S.length < 2) e.push('needs 2+ shapes');
    S.forEach((s, i) => {
      if (!s.points || s.points.length < 3) return e.push('shape ' + (i + 1) + ' needs 3+ points');
      const own = score(resample(s.points.concat(s.closed ? [s.points[0]] : []), 90), s); if (own > 0.03) e.push('shape ' + (i + 1) + ' does not match itself (' + own.toFixed(3) + ')');
      S.forEach((o, j) => { if (i !== j && o.points) { const x = score(resample(o.points.concat(o.closed ? [o.points[0]] : []), 90), s); if (x < tol * 1.25) e.push('shapes ' + (i + 1) + ' and ' + (j + 1) + ' look too alike (' + x.toFixed(2) + ')'); } });
    });
    return e;
  });
})();
