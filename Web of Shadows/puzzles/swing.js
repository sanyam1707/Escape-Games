/* swing: Web Swing. Swing like a pendulum on a web line and RELEASE at the right moment so the arc carries you to the next hook (the web snaps on by itself). Reach the far ledge.
   Falling onto the tracks sends you back to the first hook (free). After a few falls the Spider-sense lights up when a release would work.
   game.json: puzzles.<key> = { help, meImg?, start:{a:0 (anchor index), th:-0.7 (radians), L:20}, anchors:[{x,y},...] (world 100 x 60), goal:{x:88,y:40}, g?:70, catch?:9, floor?:50, assistAfter?:2, labels?:{release,fall,ok,sense} } */
(function () {
  const DT = 1 / 120;
  function sim(P) {
    const G = P.g || 70, R = P.catch || 9, FL = P.floor || 50, A = P.anchors, GL = P.goal;
    const swingTo = (s, dt) => { if (s.L < s.Lt) { const nl = Math.min(s.Lt, s.L + 36 * dt); s.w *= s.L / nl; s.L = nl; } s.w += -(G / s.L) * Math.sin(s.th) * dt; s.th += s.w * dt; };
    const pos = (s) => ({ x: A[s.a].x + s.L * Math.sin(s.th), y: A[s.a].y + s.L * Math.cos(s.th) });
    // release from a swing state: returns {res:'catch', s} | {res:'goal'} | {res:'fall'}
    function fly(s) {
      let p = pos(s), vx = s.L * s.w * Math.cos(s.th), vy = -s.L * s.w * Math.sin(s.th), x = p.x, y = p.y;
      for (let i = 0; i < 1200; i++) {
        vy += G * DT; x += vx * DT; y += vy * DT;
        for (let k = 0; k < A.length; k++) {
          if (k !== s.a + 1) continue; const d = Math.hypot(x - A[k].x, y - A[k].y);
          if (d <= R && y < A[k].y + R) { const th = Math.atan2(x - A[k].x, y - A[k].y); { const L0 = Math.max(d, 6); return { res: 'catch', s: { a: k, L: L0, Lt: P.start.L || 20, th, w: (vx * Math.cos(th) - vy * Math.sin(th)) / L0 } }; } }
        }
        if (s.a === A.length - 1 && x >= GL.x && y >= GL.y) return { res: 'goal' };
        if (y > FL || x > 104 || x < -4) return { res: 'fall' };
      }
      return { res: 'fall' };
    }
    return { swingTo, pos, fly, G, R, FL };
  }
  // is there a winning chain? (used by the self-check and by the Spider-sense hint)
  function solvable(P, s0, depth) {
    const S = sim(P); let s = Object.assign({}, s0), ok = false;
    for (let t = 0; t < 3.2 && !ok; t += 1 / 60) {
      for (let i = 0; i < 2; i++) S.swingTo(s, DT);
      const r = S.fly(s); if (r.res === 'goal') return true;
      if (r.res === 'catch' && depth < P.anchors.length) { if (solvable(P, r.s, depth + 1)) return true; }
    }
    return ok;
  }
  window.__swingSim = { sim, solvable };
  G360.panel('swing', (b, h, m, P, a) => {
    const { E, S: GS } = a, NS = 'http://www.w3.org/2000/svg', SIM = sim(P), A = P.anchors;
    const st = (GS.ps[h.id] = GS.ps[h.id] || { falls: 0 });
    const L = Object.assign({ release: 'RELEASE', fall: 'The tendrils snatch you! Back to the first hook.', ok: 'You land on the ledge!', sense: 'SPIDER-SENSE: now!', hop: 'Hook {n} of {t}' }, P.labels);
    if (P.help) b.append(E('p', 'help', P.help));
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 60'); svg.setAttribute('class', 'swgsvg');
    const gl = P.goal;
    svg.innerHTML = '<defs><linearGradient id="swgbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1119"/><stop offset="1" stop-color="#1a1d12"/></linearGradient><clipPath id="swgclip"><circle r="3.3"/></clipPath></defs><rect width="100" height="60" fill="url(#swgbg)"/>' +
      '<g class="swgtiles">' + [...Array(14)].map((_, i) => '<line x1="' + (i * 8 + 2) + '" y1="0" x2="' + (i * 8 + 2) + '" y2="50"/>').join('') + [...Array(6)].map((_, i) => '<line x1="0" y1="' + (i * 9 + 4) + '" x2="100" y2="' + (i * 9 + 4) + '"/>').join('') + '</g>' +
      '<rect class="swgbeam" x="0" y="0" width="100" height="3"/>' +
      '<g class="swgtrack"><rect x="0" y="52" width="100" height="8"/>' + [...Array(18)].map((_, i) => '<line x1="' + (i * 6) + '" y1="53" x2="' + (i * 6 - 3) + '" y2="60"/>').join('') + '</g>' +
      '<g class="swgtend">' + [8, 22, 36, 52, 66, 80].map((x, i) => '<path style="animation-delay:-' + i * 0.6 + 's" d="M' + x + ' 60 Q' + (x - 4) + ' 54 ' + x + ' 49 Q' + (x + 3) + ' 46 ' + (x + 1) + ' 43"/>').join('') + '<ellipse class="eye" cx="30" cy="55" rx="1.2" ry=".5"/><ellipse class="eye" cx="34" cy="55" rx="1.2" ry=".5"/><ellipse class="eye" cx="60" cy="56" rx="1.2" ry=".5"/><ellipse class="eye" cx="64" cy="56" rx="1.2" ry=".5"/></g>' +
      '<g class="swgledge"><rect x="' + gl.x + '" y="' + gl.y + '" width="' + (100 - gl.x) + '" height="' + (52 - gl.y) + '"/><text x="' + (gl.x + (100 - gl.x) / 2) + '" y="' + (gl.y + 5) + '" text-anchor="middle">' + (P.goalLabel || 'LIFT') + '</text></g>' +
      A.map((p, i) => '<g class="swghook" data-i="' + i + '" transform="translate(' + p.x + ' ' + p.y + ')"><circle class="ring" r="' + SIM.R + '"/><circle r="2.2"/><line x1="0" y1="-6" x2="0" y2="-2"/></g>').join('') +
      '<polyline class="swgtrail" points=""/><line class="swgweb" x1="0" y1="0" x2="0" y2="0"/><g class="swghero"><circle r="3.9" class="halo"/><circle r="3.4" class="bod"/>' + (P.meImg ? '<image href="' + P.meImg + '" x="-3.3" y="-3.5" width="6.6" height="6.6" preserveAspectRatio="xMidYMin slice" clip-path="url(#swgclip)"/>' : '') + '</g>';
    const web = svg.querySelector('.swgweb'), hero = svg.querySelector('.swghero'), trail = svg.querySelector('.swgtrail'), hooks = svg.querySelectorAll('.swghook');
    const msg = E('div', 'msg swgmsg'), bt = a.mkConfirm(L.release); bt.classList.add('swgbtn'); bt.dataset.label = L.release;
    const row = E('div', 'row'); row.append(bt); b.append(svg, msg, row);
    let s, mode, fl, pts, done = false, last = performance.now(), acc = 0, hopMax = 0, sense = false;
    const start = () => { s = { a: P.start.a | 0, L: P.start.L || 20, Lt: P.start.L || 20, th: P.start.th, w: 0 }; mode = 'swing'; pts = []; hopMax = 0; trail.setAttribute('points', ''); };
    start();
    const draw = (x, y, ax, ay) => { hero.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')'); if (ax != null) { web.setAttribute('x1', ax); web.setAttribute('y1', ay); web.setAttribute('x2', x); web.setAttribute('y2', y); web.style.opacity = 1; } else web.style.opacity = 0; };
    const release = () => { if (done || mode !== 'swing') return; const p = SIM.pos(s); mode = 'fly'; fl = { x: p.x, y: p.y, vx: s.L * s.w * Math.cos(s.th), vy: -s.L * s.w * Math.sin(s.th), from: s.a }; pts = []; try { a.Snd.fx('chime'); } catch (e) { } };
    const fall = () => { st.falls++; mode = 'wait'; msg.textContent = L.fall; msg.className = 'msg swgmsg bad'; hero.classList.add('fell'); setTimeout(() => { if (!svg.isConnected) return; hero.classList.remove('fell'); msg.textContent = ''; msg.className = 'msg swgmsg'; start(); }, 1100); };
    bt.addEventListener('pointerdown', (e) => { e.preventDefault(); release(); }); bt.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    svg.addEventListener('pointerdown', release);
    const tick = (t) => {
      if (!svg.isConnected || done) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; acc += dt;
      while (acc >= DT) {
        acc -= DT;
        if (mode === 'swing') SIM.swingTo(s, DT);
        else if (mode === 'fly') {
          fl.vy += SIM.G * DT; fl.x += fl.vx * DT; fl.y += fl.vy * DT; if (pts.length < 400 && Math.round(fl.x * 10 + fl.y * 10) % 3 === 0) pts.push(fl.x.toFixed(1) + ',' + fl.y.toFixed(1));
          let hit = false;
          for (let k = 0; k < A.length; k++) { if (k !== fl.from + 1) continue; const d = Math.hypot(fl.x - A[k].x, fl.y - A[k].y); if (d <= SIM.R && fl.y < A[k].y + SIM.R) { const th = Math.atan2(fl.x - A[k].x, fl.y - A[k].y), LL = Math.max(d, 6); s = { a: k, L: LL, Lt: P.start.L || 20, th, w: (fl.vx * Math.cos(th) - fl.vy * Math.sin(th)) / LL }; mode = 'swing'; hit = true; hopMax = Math.max(hopMax, k); a.fx.puff && 0; break; } }
          if (!hit) { if (fl.from === A.length - 1 && fl.x >= gl.x && fl.y >= gl.y) { done = true; mode = 'done'; msg.textContent = L.ok; msg.className = 'msg swgmsg ok'; setTimeout(() => a.solve(h, m), 700); break; } if (fl.y > SIM.FL || fl.x > 104 || fl.x < -4) { fall(); break; } }
        }
      }
      if (mode === 'swing') { const p = SIM.pos(s); draw(p.x, p.y, A[s.a].x, A[s.a].y); trail.setAttribute('points', pts.join(' ')); }
      else if (mode === 'fly') { draw(fl.x, fl.y); trail.setAttribute('points', pts.join(' ')); }
      else if (mode === 'done') draw(fl.x, Math.min(fl.y, gl.y));
      // spider-sense hint after a few falls
      const want = mode === 'swing' && st.falls >= (P.assistAfter == null ? 2 : P.assistAfter) && SIM.fly(s).res !== 'fall' && (SIM.fly(s).res === 'goal' || true) && (function () { const r = SIM.fly(s); return r.res === 'goal' || (r.res === 'catch' && window.__swingSim.solvable(P, r.s, 1)); })();
      if (want !== sense) { sense = want; svg.classList.toggle('sense', sense); if (sense) { msg.textContent = L.sense; msg.className = 'msg swgmsg ok'; } else if (mode === 'swing') { msg.textContent = ''; msg.className = 'msg swgmsg'; } }
      hooks.forEach((g, i) => g.classList.toggle('now', i === s.a && mode === 'swing')); bt.disabled = mode !== 'swing' && mode !== 'fly';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, (P) => {
    const e = []; if (!P.anchors || P.anchors.length < 2) return ['needs 2+ anchors']; if (!P.goal || !P.start) return ['needs start and goal'];
    if (!window.__swingSim.solvable(P, { a: P.start.a | 0, L: P.start.L || 20, Lt: P.start.L || 20, th: P.start.th, w: 0 }, 0)) e.push('no winning release sequence exists'); return e;
  });
})();
