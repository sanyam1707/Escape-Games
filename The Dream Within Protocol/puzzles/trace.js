/* trace: draw a shape by dragging through numbered dots in order (constellation, rune, floor plan, key outline). Let go early and the line is erased. Solves when the last dot is reached.
   game.json: puzzles.<key> = { help, points:[[x,y],...] (0-100 box, in drawing order), closed?:true (finish by returning to dot 1), numbers?:true, labels?:["K","C",...] (dot captions instead of 1,2,3; the clue gives the order), guide?:false (faint outline), reveal?:"a" (the shape is not shown: only the clue card tells the order, numbers off), wrongText? } */
G360.panel('trace', (b, h, m, P, a) => {
  const { E } = a, NS = 'http://www.w3.org/2000/svg', pts = P.closed ? P.points.concat([P.points[0]]) : P.points, R = 7.5;
  if (P.help) b.append(E('p', 'help', P.help));
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.style.cssText = 'width:min(100%,50vh);aspect-ratio:1;display:block;margin:0 auto;touch-action:none;border:2px solid var(--edge);border-radius:12px;background:rgba(0,0,0,.3)';
  const mk = (t, at, txt) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; svg.append(e); return e; };
  if (P.guide) mk('polyline', { points: pts.map((p) => p.join()).join(' '), fill: 'none', stroke: 'var(--edge2)', 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.5 });
  const line = mk('polyline', { fill: 'none', stroke: 'var(--gold)', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const dots = P.points.map((p, i) => { const g = mk('circle', { cx: p[0], cy: p[1], r: 4, fill: 'var(--bg)', stroke: 'var(--edge2)', 'stroke-width': 1.2 }); if (P.numbers !== false) mk('text', { x: p[0], y: p[1] + 1.6, 'text-anchor': 'middle', 'font-size': 4.6, fill: 'var(--gold)', 'pointer-events': 'none' }, P.labels ? P.labels[i] : i + 1); return g; });
  const msg = E('div', 'msg'); let next = 0, path = [], down = false, done = false;
  const pt = (e) => { const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const r = q.matrixTransform(svg.getScreenCTM().inverse()); return [r.x, r.y]; };
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < R;
  const reset = (t) => { next = 0; path = []; down = false; line.setAttribute('points', ''); dots.forEach((d) => d.setAttribute('fill', 'var(--bg)')); if (t) msg.textContent = t; };
  svg.onpointerdown = (e) => { if (done) return; const p = pt(e); if (!near(p, pts[0])) return; svg.setPointerCapture(e.pointerId); reset(''); down = true; path = [pts[0]]; next = 1; dots[0].setAttribute('fill', 'var(--gold)'); draw(p); };
  svg.onpointermove = (e) => {
    if (!down || done) return; const p = pt(e);
    pts.forEach((q, i) => { if (i > next && i < P.points.length && near(p, q) && !(P.closed && i === P.points.length)) { reset(P.wrongText || 'Wrong dot. Start again from 1.'); } });
    if (!down) return; if (near(p, pts[next])) { path.push(pts[next]); if (next < P.points.length) dots[next].setAttribute('fill', 'var(--gold)'); next++; if (next >= pts.length) { done = true; down = false; draw(pts[pts.length - 1]); return setTimeout(() => a.solve(h, m), 450); } }
    draw(p);
  };
  svg.onpointerup = svg.onpointercancel = () => { if (down && !done) reset(P.lostText || 'The line broke. Start again from 1.'); };
  function draw(p) { line.setAttribute('points', path.concat([p]).map((q) => q.join()).join(' ')); }
  b.append(svg, msg);
}, (P) => {
  const p = P.points || [], e = []; if (p.length < 3) e.push('needs 3+ points'); for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 14) e.push('points ' + (i + 1) + ' and ' + (j + 1) + ' are too close'); return e;
});
