/* diff: spot the differences between two pictures (a scene before and after: what was tampered with). Tap a difference in either picture. Solves when all are found.
   game.json: puzzles.<key> = { help, shapes:[{t:"c",x,y,r,c},{t:"r",x,y,w,h,c},{t:"p",x,y,pts:"x,y x,y x,y",c}] (0-100 box, c = colour), diffs:[{i:shapeIndex, c?:"newColour", hide?:true, dx?:n, dy?:n}], radius?:11, titles?:["Before","After"] } */
G360.panel('diff', (b, h, m, P, a) => {
  const { E, S } = a, NS = 'http://www.w3.org/2000/svg', R = P.radius || 11, st = (S.ps[h.id] = S.ps[h.id] || { found: [] }), tt = P.titles || ['Before', 'After'];
  if (P.help) b.append(E('p', 'help', P.help));
  const info = E('div', 'msg'), msg = E('div', 'msg'), wrap = E('div', 'pgrid'); wrap.style.gridTemplateColumns = window.innerWidth > 600 ? '1fr 1fr' : '1fr';
  const shape = (s, d) => { const e = document.createElementNS(NS, s.t === 'c' ? 'circle' : s.t === 'r' ? 'rect' : 'polygon'), c = (d && d.c) || s.c, dx = (d && d.dx) || 0, dy = (d && d.dy) || 0; e.setAttribute('fill', c); e.setAttribute('stroke', 'rgba(0,0,0,.45)'); e.setAttribute('stroke-width', 0.6);
    if (s.t === 'c') { e.setAttribute('cx', s.x + dx); e.setAttribute('cy', s.y + dy); e.setAttribute('r', s.r); } else if (s.t === 'r') { e.setAttribute('x', s.x - s.w / 2 + dx); e.setAttribute('y', s.y - s.h / 2 + dy); e.setAttribute('width', s.w); e.setAttribute('height', s.h); e.setAttribute('rx', 1); } else { e.setAttribute('points', s.pts); if (dx || dy) e.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')'); } return e; };
  const marks = [];
  [0, 1].forEach((side) => {
    const box = E('div', ''), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.style.cssText = 'width:100%;max-height:34vh;border:2px solid var(--edge);border-radius:10px;background:rgba(0,0,0,.35);touch-action:manipulation'; box.append(E('small', '', tt[side]), svg);
    P.shapes.forEach((s, i) => { const d = side ? P.diffs.find((x) => x.i === i) : null; if (d && d.hide) return; svg.append(shape(s, d)); });
    svg.onpointerdown = (e) => { const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const p = q.matrixTransform(svg.getScreenCTM().inverse()), k = P.diffs.findIndex((d, n) => !st.found.includes(n) && Math.hypot(p.x - P.shapes[d.i].x, p.y - P.shapes[d.i].y) <= R);
      if (k < 0) { msg.textContent = P.missText || 'Nothing odd there.'; return; } st.found.push(k); msg.textContent = ''; ring(); if (st.found.length === P.diffs.length) setTimeout(() => a.solve(h, m), 500); };
    marks.push(svg); wrap.append(box);
  });
  function ring() { marks.forEach((svg) => { svg.querySelectorAll('.dfm').forEach((x) => x.remove()); st.found.forEach((n) => { const s = P.shapes[P.diffs[n].i], c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'dfm'); c.setAttribute('cx', s.x); c.setAttribute('cy', s.y); c.setAttribute('r', 9); c.setAttribute('fill', 'none'); c.setAttribute('stroke', 'var(--good2)'); c.setAttribute('stroke-width', 1.6); c.setAttribute('pointer-events', 'none'); svg.append(c); }); }); info.textContent = (P.foundLabel || 'Found') + ': ' + st.found.length + ' / ' + P.diffs.length; }
  b.append(wrap, info, msg); ring();
}, (P) => { const e = [], n = (P.shapes || []).length; if (!(P.diffs || []).length) return ['needs diffs']; P.diffs.forEach((d) => { if (!(d.i >= 0 && d.i < n)) e.push('diff uses an unknown shape'); }); P.diffs.forEach((d, i) => P.diffs.forEach((o, j) => { if (j > i && d.i < n && o.i < n && Math.hypot(P.shapes[d.i].x - P.shapes[o.i].x, P.shapes[d.i].y - P.shapes[o.i].y) < 18) e.push('diffs ' + (i + 1) + ' and ' + (j + 1) + ' are too close to tell apart'); })); return e; });
