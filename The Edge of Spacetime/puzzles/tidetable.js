/* tidetable: plan-and-simulate. A flooded cabin, giant waves on a schedule and ONE pump generator that can run one pump at a time. Drag the pump blocks along the hour timeline (each block has a power and a run length); the water level is forecast live as inflow from waves minus pumping. Press RUN: the level draws hour by hour. Stay under the red line the whole time to solve (flooding = wrong answer).
   game.json: puzzles.<key> = { help, hours:12, start:1, limit:6, leak:0.2, waves:[{at:2,peak:5,width:2,label?}] (triangle inflow, centred on hour "at"), pumps:[{name,power,len,at?}] (at = start hour in the tray layout), run?:"Run", floodText?, okText?, hourLabel?:"h", noPenalty?, unit?:"Water level" }
   Sim (shared with check(), which tries EVERY placement of the pumps, proves at least one dry plan exists and that few do): dt = 0.25 h; L += (leak + waveInflow - pumping) dt, floor at 0. A pump runs on whole hours only and blocks may not overlap. */
(() => {
  const DT = 0.25, wave = (w, t) => Math.max(0, w.peak * (1 - Math.abs(t - w.at) / (w.width / 2 + 1e-9)));
  const run = (P, starts) => {   // starts[i] = start hour of pump i (or -1 = not placed); returns {pts:[{t,L}], ok, floodAt}
    let L = P.start, pts = [{ t: 0, L }], floodAt = -1;
    for (let k = 0; k < P.hours / DT; k++) {
      const t = k * DT + DT / 2; let inflow = P.leak; P.waves.forEach((w) => (inflow += wave(w, t))); P.pumps.forEach((p, i) => { if (starts[i] >= 0 && t >= starts[i] && t < starts[i] + p.len) inflow -= p.power; });
      L = Math.max(0, L + inflow * DT); pts.push({ t: (k + 1) * DT, L }); if (L > P.limit && floodAt < 0) floodAt = (k + 1) * DT;
    }
    return { pts, ok: floodAt < 0, floodAt };
  };
  const overlap = (P, s, i) => P.pumps.some((p, j) => j !== i && s[j] >= 0 && s[i] < s[j] + p.len && s[j] < s[i] + P.pumps[i].len);
  G360.panel('tidetable', (b, h, m, P, a) => {
    const { E, S } = a, NS = 'http://www.w3.org/2000/svg', H = P.hours, st = (S.ps[h.id] = S.ps[h.id] || { s: P.pumps.map((p) => (p.at == null ? 0 : p.at)), sel: 0, ran: false });
    if (P.help) b.append(E('p', 'help', P.help));
    const W = 240, X0 = 18, X1 = 232, hw = (X1 - X0) / H, GY0 = 6, GY1 = 78, LY = 92, Lmax = P.limit * 1.5, yOf = (v) => GY1 - (GY1 - GY0) * Math.min(1, v / Lmax), xOf = (t) => X0 + t * hw;
    const wrap = E('div', 'ttwrap'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ttsvg'); svg.setAttribute('viewBox', `0 0 ${W} ${LY + 28}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', P.unit || 'Water level');
    let g = `<rect class="ttbg" width="${W}" height="${LY + 28}" rx="3"/><rect class="ttlane" x="${X0}" y="${LY}" width="${X1 - X0}" height="24"/>`;
    for (let i = 0; i <= H; i++) g += `<path class="ttgrid" d="M${xOf(i)} ${GY0}V${LY + 24}"/><text class="tttick" x="${xOf(i)}" y="${LY + 33 - 4}" text-anchor="middle">${i}</text>`;
    P.waves.forEach((w) => { g += `<path class="ttwave" d="M${xOf(Math.max(0, w.at - w.width / 2))} ${GY1}L${xOf(w.at)} ${GY1 - 16 - w.peak * 4}L${xOf(Math.min(H, w.at + w.width / 2))} ${GY1}Z"/><text class="ttwl" x="${xOf(w.at)}" y="${GY1 - 19 - w.peak * 4}" text-anchor="middle">${w.label || 'Wave ' + w.peak}</text>`; });
    g += `<path class="ttwater" /><path class="ttline"/><path class="ttlimit" d="M${X0} ${yOf(P.limit)}H${X1}"/><text class="ttlt" x="${X0 + 2}" y="${yOf(P.limit) - 2}">${P.limitLabel || 'FLOOD LINE'}</text><path class="ttcur" d="M0 0V0"/><g class="ttblocks"></g>`;
    svg.innerHTML = g; wrap.append(svg);
    const water = svg.querySelector('.ttwater'), line = svg.querySelector('.ttline'), cur = svg.querySelector('.ttcur'), blocks = svg.querySelector('.ttblocks'), msg = E('div', 'msg'), info = E('div', 'ttinfo'), go = a.mkConfirm(P.run || 'Run'); let busy = false;
    const curve = (pts, n) => pts.slice(0, n).map((q, i) => (i ? 'L' : 'M') + xOf(q.t).toFixed(1) + ' ' + yOf(q.L).toFixed(1)).join('');
    function paintCurve(res, n) { const pts = res.pts, k = n == null ? pts.length : n; const d = curve(pts, k); line.setAttribute('d', d); water.setAttribute('d', d + `L${xOf(pts[k - 1].t).toFixed(1)} ${GY1}L${X0} ${GY1}Z`); cur.setAttribute('d', `M${xOf(pts[k - 1].t)} ${GY0}V${LY + 24}`); svg.classList.toggle('flood', pts.slice(0, k).some((q) => q.L > P.limit)); }
    function layout() {
      blocks.replaceChildren(); P.pumps.forEach((p, i) => {
        const bad = overlap(P, st.s, i), gE = document.createElementNS(NS, 'g'); gE.setAttribute('class', 'ttblk' + (st.sel === i ? ' sel' : '') + (bad ? ' bad' : '')); gE.style.cursor = 'grab';
        gE.innerHTML = `<rect x="${xOf(st.s[i]) + 0.6}" y="${LY + 2}" width="${p.len * hw - 1.2}" height="20" rx="2.5"/><text x="${xOf(st.s[i]) + (p.len * hw) / 2}" y="${LY + 11}" text-anchor="middle">${p.name}</text><text class="ttp" x="${xOf(st.s[i]) + (p.len * hw) / 2}" y="${LY + 19}" text-anchor="middle">-${p.power}/h · ${p.len}${P.hourLabel || 'h'}</text>`;
        gE.onpointerdown = (e) => { e.preventDefault(); st.sel = i; const sx = e.clientX, s0 = st.s[i], k = svg.getBoundingClientRect().width / W;
          const move = (ev) => { st.s[i] = Math.max(0, Math.min(H - p.len, Math.round(s0 + (ev.clientX - sx) / (hw * k)))); forecast(); layoutPos(i); };
          const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); msg.textContent = overlap(P, st.s, i) ? (P.overlapText || 'Two pumps overlap (red). One pump at a time: move one of them.') : ''; forecast(); layout(); };
          addEventListener('pointermove', move); addEventListener('pointerup', up); layout(); };
        blocks.append(gE);
      });
    }
    function layoutPos(i) { const gE = blocks.children[i], p = P.pumps[i]; if (!gE) return; gE.querySelector('rect').setAttribute('x', xOf(st.s[i]) + 0.6); gE.querySelectorAll('text').forEach((t) => t.setAttribute('x', xOf(st.s[i]) + (p.len * hw) / 2)); gE.classList.toggle('bad', overlap(P, st.s, i)); }
    function forecast() { if (busy) return; const r = run(P, st.s), peak = Math.max(...r.pts.map((q) => q.L)); paintCurve(r); info.textContent = (P.peakLabel || 'Peak level') + ': ' + peak.toFixed(1) + ' / ' + P.limit; info.classList.toggle('over', peak > P.limit); }
    const nudge = (d) => { const i = st.sel, p = P.pumps[i]; st.s[i] = Math.max(0, Math.min(H - p.len, st.s[i] + d)); msg.textContent = overlap(P, st.s, i) ? (P.overlapText || 'Two pumps overlap (red). One pump at a time: move one of them.') : ''; forecast(); layout(); };
    const tray = E('div', 'row ttctl'), L = E('button', 'btn ghost rcstep', '&#9664;'), R = E('button', 'btn ghost rcstep', '&#9654;'); L.setAttribute('aria-label', 'earlier'); R.setAttribute('aria-label', 'later'); L.onclick = () => nudge(-1); R.onclick = () => nudge(1);
    const sel = E('div', 'ttsel'); P.pumps.forEach((p, i) => { const c = E('button', 'btn ghost ttpick', p.name); c.onclick = () => { st.sel = i; layout(); }; sel.append(c); }); tray.append(L, sel, R);
    go.onclick = () => {
      if (busy || go.disabled) return; if (P.pumps.some((p, i) => overlap(P, st.s, i))) { msg.textContent = P.overlapText || 'One pump at a time.'; return; }
      busy = true; go.disabled = true; msg.textContent = ''; const r = run(P, st.s); let k = 1; const step = () => { if (!svg.isConnected) return; k = Math.min(r.pts.length, k + 1); paintCurve(r, k);
        if (k < r.pts.length) return setTimeout(step, 55);
        busy = false; go.disabled = false;
        if (r.ok) { msg.textContent = P.okText || 'The cabin stays dry.'; return setTimeout(() => a.solve(h, m), 600); }
        a.fx.puff(innerWidth / 2, innerHeight * 0.6); a.wrong([go], msg, (P.floodText || 'Flooded at hour {t}.').replace('{t}', r.floodAt.toFixed(1)), { free: P.noPenalty }); a.applyLock(go, go.dataset.label); }; step(); };
    const row = E('div', 'row'); row.append(go); b.append(wrap, info, tray, msg, row); forecast(); layout(); a.applyLock(go, go.dataset.label);
  }, (P) => {
    const e = [], n = (P.pumps || []).length; if (!n || !(P.waves || []).length) return ['needs pumps and waves']; let ok = 0; const s = P.pumps.map(() => 0);
    (function rec(i) { if (i === n) { if (!P.pumps.some((p, k) => overlap(P, s, k)) && run(P, s).ok) ok++; return; } for (let t = 0; t <= P.hours - P.pumps[i].len; t++) { s[i] = t; rec(i + 1); } })(0);
    if (!ok) e.push('no dry plan exists'); else if (ok > 4) e.push('too easy: ' + ok + ' dry plans'); const s0 = P.pumps.map((p) => (p.at == null ? 0 : p.at)); if (!P.pumps.some((p, k) => overlap(P, s0, k)) && run(P, s0).ok) e.push('the starting layout is already dry'); return e;
  });
  G360.tideRun = run; G360.tideOverlap = overlap;
})();
