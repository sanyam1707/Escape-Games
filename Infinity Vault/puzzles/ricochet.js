/* ricochet: Shield Throw. Set an angle and a power, throw a shield across a top-down hall; it bounces off the walls and mirror bars and must hit the discs in order, coming to rest on the last one.
   game.json: puzzles.<key> = { help, w, h, start:[x,y], mirrors:[[x1,y1,x2,y2],...], targets:[{id,x,y,label,color}], order:[id,...], lengths:[...path lengths, one per power step], r, step, throw?, angle?, power?, wrongText?, hitText?, missText?, noPenalty? (default true: a missed throw is free) }
   Angle 0 = east, counter-clockwise, in `step` degrees. check() brute-forces every angle x power and fails unless EXACTLY ONE pair solves it. */
(function () {
  function sim(P, ang, len) {
    const W = P.w, H = P.h, walls = [[0, 0, W, 0], [W, 0, W, H], [W, H, 0, H], [0, H, 0, 0]].concat(P.mirrors || []), a = ang * Math.PI / 180;
    let d = [Math.cos(a), -Math.sin(a)], p = P.start.slice(), left = len; const hits = [], pts = [p.slice()];
    for (let k = 0; k < 14 && left > 1e-9; k++) {
      let best = null;
      for (const s of walls) { const ex = s[2] - s[0], ey = s[3] - s[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) continue; const t = ((s[0] - p[0]) * ey - (s[1] - p[1]) * ex) / den, u = ((s[0] - p[0]) * d[1] - (s[1] - p[1]) * d[0]) / den; if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, s }; }
      if (!best) break; const seg = Math.min(best.t, left), q = [p[0] + d[0] * seg, p[1] + d[1] * seg];
      P.targets.forEach((t) => { const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy || 1e-9, u = Math.max(0, Math.min(1, ((t.x - p[0]) * vx + (t.y - p[1]) * vy) / l2)); if (Math.hypot(p[0] + u * vx - t.x, p[1] + u * vy - t.y) < P.r && !hits.includes(t.id)) hits.push(t.id); });
      left -= seg; p = q; pts.push(p.slice()); if (left <= 1e-9) break;
      const s = best.s, ex = s[2] - s[0], ey = s[3] - s[1], nl = Math.hypot(ex, ey), n = [-ey / nl, ex / nl], dot = d[0] * n[0] + d[1] * n[1]; d = [d[0] - 2 * dot * n[0], d[1] - 2 * dot * n[1]];
    }
    return { hits, pts, end: p };
  }
  const ok = (P, r) => { const last = P.targets.find((t) => t.id === P.order[P.order.length - 1]); return r.hits.join() === P.order.join() && Math.hypot(r.end[0] - last.x, r.end[1] - last.y) < P.r; };
  const solutions = (P) => { const out = []; for (let ang = 0; ang < 360; ang += P.step) P.lengths.forEach((L, i) => { if (ok(P, sim(P, ang, L))) out.push([ang, i + 1]); }); return out; };
  const RC = { sim, ok, solutions }; if (typeof window !== 'undefined') window.RICOCHET = RC;
  G360.panel('ricochet', (b, h, m, P, a) => {
    const { E, S } = a, st = (S.ps[h.id] = S.ps[h.id] || { ang: P.startAngle || 90, pw: 3 }), NS = 'http://www.w3.org/2000/svg', pid = 'rcg' + h.id.replace(/\W/g, '');
    const sv = (t, at, par) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (par) par.append(e); return e; };
    if (P.help) b.append(E('p', 'help', P.help));
    const board = E('div', 'rcboard'), svg = sv('svg', { viewBox: `-3 -3 ${P.w + 6} ${P.h + 6}`, class: 'rcsvg' }); board.append(svg);
    const defs = sv('defs', {}, svg), gr = sv('pattern', { id: pid, width: 5, height: 5, patternUnits: 'userSpaceOnUse' }, defs); sv('path', { d: 'M5 0H0V5', fill: 'none', stroke: 'currentColor', 'stroke-width': .15, class: 'rcgrid' }, gr);
    sv('rect', { x: 0, y: 0, width: P.w, height: P.h, class: 'rcfloor' }, svg); sv('rect', { x: 0, y: 0, width: P.w, height: P.h, fill: `url(#${pid})`, class: 'rcgridfill' }, svg); sv('rect', { x: 0, y: 0, width: P.w, height: P.h, class: 'rcwall' }, svg);
    (P.mirrors || []).forEach((s) => { sv('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3], class: 'rcmir0' }, svg); sv('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3], class: 'rcmir' }, svg); });
    const trail = sv('polyline', { points: '', class: 'rctrail' }, svg), aim = sv('line', { class: 'rcaim' }, svg), seq = [];
    P.targets.forEach((t) => { const g = sv('g', { class: 'rcdisc', transform: `translate(${t.x} ${t.y})` }, svg); g.style.setProperty('--dc', t.color); sv('circle', { r: P.r, class: 'rcd1' }, g); sv('circle', { r: P.r * .55, class: 'rcd2' }, g); const tx = sv('text', { class: 'rcdl', y: 1.4 }, g); tx.textContent = t.label[0]; seq.push(g); });
    const hale = sv('g', { class: 'rchale', transform: `translate(${P.start[0]} ${P.start[1]})` }, svg); sv('circle', { r: 3, class: 'rcsh1' }, hale); sv('circle', { r: 1.9, class: 'rcsh2' }, hale); sv('circle', { r: .8, class: 'rcsh3' }, hale);
    const shield = sv('g', { class: 'rcshield', opacity: 0 }, svg); sv('circle', { r: 2.3, class: 'rcsh1' }, shield); sv('circle', { r: 1.4, class: 'rcsh2' }, shield); sv('circle', { r: .6, class: 'rcsh3' }, shield);
    const angL = E('b', '', ''), angIn = E('input', ''); angIn.type = 'range'; angIn.min = 0; angIn.max = 360 - P.step; angIn.step = P.step; angIn.value = st.ang; angIn.className = 'rcrange'; angIn.setAttribute('aria-label', P.angle || 'Angle');
    const paintAim = () => { const r = st.ang * Math.PI / 180, L = 14; aim.setAttribute('x1', P.start[0]); aim.setAttribute('y1', P.start[1]); aim.setAttribute('x2', P.start[0] + Math.cos(r) * L); aim.setAttribute('y2', P.start[1] - Math.sin(r) * L); };
    const upd = () => { angL.textContent = st.ang + '°'; paintAim(); }; angIn.oninput = () => { st.ang = +angIn.value; upd(); };
    const dlt = (v) => { st.ang = (((st.ang + v) % 360) + 360) % 360; angIn.value = st.ang; upd(); };
    const aRow = E('div', 'rcctl'), minus = E('button', 'btn ghost rcstep', '−'), plus = E('button', 'btn ghost rcstep', '+'); minus.onclick = () => dlt(-P.step); plus.onclick = () => dlt(P.step);
    aRow.append(E('span', 'rclab', P.angle || 'Angle'), minus, angIn, plus, angL);
    const pRow = E('div', 'rcctl'), pips = []; pRow.append(E('span', 'rclab', P.power || 'Power'));
    const pw = E('div', 'rcpow'); P.lengths.forEach((_, i) => { const p = E('button', 'rcpip', i + 1); p.setAttribute('aria-label', (P.power || 'Power') + ' ' + (i + 1)); p.onclick = () => { st.pw = i + 1; paintPow(); }; pips.push(p); pw.append(p); }); pRow.append(pw);
    const paintPow = () => pips.forEach((p, i) => p.classList.toggle('on', i < st.pw)); paintPow();
    const msg = E('div', 'msg'), go = a.mkConfirm(P.throw || 'Throw'), rs = E('button', 'btn ghost', a.T('restartPanel')); let busy = false, raf = 0;
    const clearT = () => { trail.setAttribute('points', ''); shield.setAttribute('opacity', 0); seq.forEach((g) => g.classList.remove('hit')); };
    go.onclick = () => {
      if (busy) return; busy = true; clearT(); msg.textContent = ''; const r = RC.sim(P, st.ang, P.lengths[st.pw - 1]), segs = []; let tot = 0;
      for (let i = 1; i < r.pts.length; i++) { const l = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); segs.push(l); tot += l; }
      const t0 = performance.now(), dur = Math.min(2600, 700 + tot * 12); shield.setAttribute('opacity', 1);
      const hitAt = P.targets.map((t) => { const pts = r.pts; let acc = 0; for (let i = 1; i < pts.length; i++) { const vx = pts[i][0] - pts[i - 1][0], vy = pts[i][1] - pts[i - 1][1], l2 = vx * vx + vy * vy || 1e-9, u = Math.max(0, Math.min(1, ((t.x - pts[i - 1][0]) * vx + (t.y - pts[i - 1][1]) * vy) / l2)); if (Math.hypot(pts[i - 1][0] + u * vx - t.x, pts[i - 1][1] + u * vy - t.y) < P.r) return acc + u * segs[i - 1]; acc += segs[i - 1]; } return Infinity; });
      const step = (now) => {
        const f = Math.min(1, (now - t0) / dur), dist = f * tot; let acc = 0, pos = r.pts[0]; const pl = [r.pts[0]];
        for (let i = 0; i < segs.length; i++) { if (dist >= acc + segs[i]) { acc += segs[i]; pl.push(r.pts[i + 1]); pos = r.pts[i + 1]; } else { const u = (dist - acc) / (segs[i] || 1); pos = [r.pts[i][0] + (r.pts[i + 1][0] - r.pts[i][0]) * u, r.pts[i][1] + (r.pts[i + 1][1] - r.pts[i][1]) * u]; pl.push(pos); break; } }
        trail.setAttribute('points', pl.map((p) => p.join(',')).join(' ')); shield.setAttribute('transform', `translate(${pos[0]} ${pos[1]})`); P.targets.forEach((t, i) => { if (dist >= hitAt[i]) seq[i].classList.add('hit'); });
        if (f < 1) raf = requestAnimationFrame(step);
        else { busy = false; if (RC.ok(P, r)) a.solve(h, m); else { const n = r.hits.length; a.wrong([go], msg, (n ? (P.hitText || 'Discs hit: {n}. Not in the right order, or the shield did not stop on the last one.') : (P.missText || 'The shield hit no disc.')).replace('{n}', n), { free: P.noPenalty !== false }); } }
      }; raf = requestAnimationFrame(step);
    };
    rs.onclick = () => { cancelAnimationFrame(raf); busy = false; clearT(); msg.textContent = ''; };
    const old = m.close; m.close = function () { cancelAnimationFrame(raf); return old.apply(this, arguments); };
    const row = E('div', 'row'); row.append(rs, go); b.append(board, aRow, pRow, msg, row); upd();
  }, (P) => {
    const e = []; if (!P.targets || P.targets.length < 2 || !P.mirrors || !P.lengths || !P.order || !P.start || !P.r || !P.step) return ['needs w,h,start,mirrors,targets,order,lengths,r,step'];
    const n = RC.solutions(P).length; if (n !== 1) e.push('ricochet must have EXACTLY ONE solution (angle x power), found ' + n); return e;
  });
})();
