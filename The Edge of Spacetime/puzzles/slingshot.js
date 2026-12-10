/* slingshot: gravity assist on a holographic star table. Set the burn ANGLE and POWER, press Burn: the lander flies through the gravity of the heavy bodies (simulated live, inverse-square pull) and must pass through the beacon ring without touching a body. Limited burns, then the table resets (wrong = points lost).
   game.json: puzzles.<key> = { help, title?, bodies:[{x,y,r,m,name?,c?}] (field 160 x 100), start:{x,y}, target:{x,y,r}, angle:{min,max,start}, power:{min,max,start}, burns?:6, tick?:0.1, steps?:900, burn?:"Burn", angleLabel?, powerLabel?, left?:"Burns left: {n}", hitText, crashText, missText, wrongText, noPenalty? }
   Physics (also used by check(), which proves a solution exists and the aim window is narrow): a = sum m (c-p)/|c-p|^3, v += a dt, p += v dt; velocity starts at power*(cos angle, -sin angle). */
(() => {
  const sim = (P, ang, pow) => {
    const dt = P.tick || 0.1, N = P.steps || 900, r = ang * Math.PI / 180; let x = P.start.x, y = P.start.y, vx = pow * Math.cos(r), vy = -pow * Math.sin(r); const pts = [[x, y]];
    for (let i = 0; i < N; i++) {
      let ax = 0, ay = 0; for (const b of P.bodies) { const dx = b.x - x, dy = b.y - y, d2 = dx * dx + dy * dy + 4, d = Math.sqrt(d2); ax += b.m * dx / (d2 * d); ay += b.m * dy / (d2 * d); }
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt; pts.push([x, y]);
      if (Math.hypot(x - P.target.x, y - P.target.y) <= P.target.r) return { res: 'hit', pts };
      for (const b of P.bodies) if (Math.hypot(x - b.x, y - b.y) <= b.r) return { res: 'crash', pts, body: b };
      if (x < -30 || x > 190 || y < -30 || y > 130) return { res: 'miss', pts };
    }
    return { res: 'miss', pts };
  };
  G360.panel('slingshot', (b, h, m, P, a) => {
    const { E, S } = a, NS = 'http://www.w3.org/2000/svg', st = (S.ps[h.id] = S.ps[h.id] || { ang: P.angle.start, pow: P.power.start, left: P.burns || 6, trails: [] });
    if (P.help) b.append(E('p', 'help', P.help));
    const wrap = E('div', 'slwrap'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'slsvg'); svg.setAttribute('viewBox', '0 0 160 100'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', P.title || 'Star table');
    let g = '<defs><radialGradient id="slg"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".9"/><stop offset=".45" stop-color="#e3a54a" stop-opacity=".45"/><stop offset="1" stop-color="#e3a54a" stop-opacity="0"/></radialGradient></defs><rect class="slbg" width="160" height="100"/>';
    for (let i = 1; i < 16; i++) g += `<path class="slgrid" d="M${i * 10} 0V100"/>`; for (let i = 1; i < 10; i++) g += `<path class="slgrid" d="M0 ${i * 10}H160"/>`;
    P.bodies.forEach((o) => { g += `<circle class="slring" cx="${o.x}" cy="${o.y}" r="${o.r * 2.6}"/><circle class="slring" cx="${o.x}" cy="${o.y}" r="${o.r * 1.7}"/><circle cx="${o.x}" cy="${o.y}" r="${o.r * 2.2}" fill="url(#slg)" opacity=".35"/><circle class="slbody" cx="${o.x}" cy="${o.y}" r="${o.r}" style="${o.c ? '--bc:' + o.c : ''}"/>${o.name ? `<text class="sltxt" x="${o.x}" y="${o.y + o.r + 5}" text-anchor="middle">${o.name}</text>` : ''}`; });
    g += `<circle class="sltg" cx="${P.target.x}" cy="${P.target.y}" r="${P.target.r}"/><circle class="sltg2" cx="${P.target.x}" cy="${P.target.y}" r="${P.target.r * 0.45}"/>`;
    g += `<g class="sltrails"></g><path class="slaim"/><g class="sllander"><path d="M-2.6 -1.6 L3.2 0 L-2.6 1.6 L-1.4 0Z"/></g><circle class="slstart" cx="${P.start.x}" cy="${P.start.y}" r="1.6"/>`;
    svg.innerHTML = g; wrap.append(svg);
    const trails = svg.querySelector('.sltrails'), lander = svg.querySelector('.sllander'), aim = svg.querySelector('.slaim'), msg = E('div', 'msg'), left = E('div', 'slleft'), go = a.mkConfirm(P.burn || 'Burn'); let busy = false;
    const ctl = (label, key, min, max, unit) => { const row = E('div', 'rcctl'), sl = E('input', 'rcrange'), v = E('span', 'slval'), lb = E('span', 'rclab', label), mi = E('button', 'btn ghost rcstep', '&minus;'), pl = E('button', 'btn ghost rcstep', '+'); sl.type = 'range'; sl.min = min; sl.max = max; sl.step = 1; sl.value = st[key]; sl.setAttribute('aria-label', label);
      const set = (n) => { st[key] = a.clamp(Math.round(n), min, max); sl.value = st[key]; v.textContent = st[key] + unit; preview(); }; sl.oninput = () => set(sl.value); mi.onclick = () => set(st[key] - 1); pl.onclick = () => set(st[key] + 1); v.textContent = st[key] + unit; row.append(lb, mi, sl, pl, v); return row; };
    const preview = () => { const r = st.ang * Math.PI / 180, L = 5 + st.pow * 0.35; aim.setAttribute('d', `M${P.start.x} ${P.start.y} l${(Math.cos(r) * L).toFixed(2)} ${(-Math.sin(r) * L).toFixed(2)}`); lander.setAttribute('transform', `translate(${P.start.x} ${P.start.y}) rotate(${-st.ang})`); };
    const lab = () => (left.textContent = (P.left || 'Burns left: {n}').replace('{n}', st.left));
    function draw(pts, ok, done) { const old = trails.querySelectorAll('path'); old.forEach((p) => p.classList.add('old')); if (old.length > 2) old[0].remove(); const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'sltrail' + (ok ? ' ok' : '')); trails.append(p); let i = 0; const step = Math.max(1, Math.round(pts.length / 70));
      const tick = () => { if (!svg.isConnected) return; i = Math.min(pts.length - 1, i + step); p.setAttribute('d', 'M' + pts.slice(0, i + 1).map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')); const q = pts[i], q0 = pts[Math.max(0, i - 2)]; lander.setAttribute('transform', `translate(${q[0]} ${q[1]}) rotate(${Math.atan2(q[1] - q0[1], q[0] - q0[0]) * 180 / Math.PI})`); if (i < pts.length - 1) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); }
    go.onclick = () => {
      if (busy || go.disabled) return; busy = true; go.disabled = true; st.left--; lab(); const r = sim(P, st.ang, st.pow);
      draw(r.pts, r.res === 'hit', () => {
        if (r.res === 'hit') { msg.textContent = P.hitText || 'Locked on!'; return setTimeout(() => a.solve(h, m), 500); }
        msg.textContent = r.res === 'crash' ? (P.crashText || 'The lander hit a body.') : (P.missText || 'The beacon slid past.'); busy = false;
        if (st.left <= 0) { st.left = P.burns || 6; lab(); a.wrong([go], msg, P.wrongText || 'Out of burns. The table resets.', { free: P.noPenalty }); } go.disabled = false; a.applyLock(go, go.dataset.label); preview();
      });
    };
    const row = E('div', 'row'); row.append(go); b.append(wrap, ctl(P.angleLabel || 'Angle', 'ang', P.angle.min, P.angle.max, '°'), ctl(P.powerLabel || 'Power', 'pow', P.power.min, P.power.max, ''), left, msg, row); preview(); lab(); a.applyLock(go, go.dataset.label);
  }, (P) => {
    const e = []; if (!P.bodies || !P.start || !P.target || !P.angle || !P.power) return ['needs bodies, start, target, angle, power']; let ok = 0, tot = 0;
    for (let ang = P.angle.min; ang <= P.angle.max; ang++) for (let pw = P.power.min; pw <= P.power.max; pw++) { tot++; if (sim(P, ang, pw).res === 'hit') ok++; }
    if (!ok) e.push('no angle/power hits the beacon'); else if (ok / tot > 0.08) e.push('too easy: ' + ok + ' of ' + tot + ' aims hit'); if (sim(P, P.angle.start, P.power.start).res === 'hit') e.push('the start aim already hits'); return e;
  });
  G360.slingSim = sim;
})();
