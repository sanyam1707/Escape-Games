/* freeze: Freeze Run. Hold the button to run toward the finish line while the watcher faces away; let go the moment she turns.
   The rhythm is a fixed repeating pattern the player can learn: sing (go) > last note (warning) > watching (stop). Moving while she watches (after a short grace) sends you back to the start (wrong answer).
   game.json: puzzles.<key> = { help, length?:100, speed?:units per second (default 22), pattern:[{go:ms,stop:ms},...] (repeats), warn?:ms of warning before the turn (default 800), grace?:ms (default 220),
     labels?:{go,warn,stop,caught,hold,ok}, wrongText?, noPenalty?, runner?:"217" (number on the runner's tracksuit) }
   check(): every go window must leave time to react (go > warn + 400) and the run must finish within 3 cycles of the pattern. */
G360.panel('freeze', (b, h, m, P, a) => {
  const { E, S } = a, NS = 'http://www.w3.org/2000/svg', LEN = P.length || 100, SP = P.speed || 22, WARN = P.warn || 800, GR = P.grace || 220, pat = P.pattern;
  const L = Object.assign({ go: 'She sings. Run!', warn: 'The song is ending...', stop: 'FREEZE! She is watching.', caught: 'She saw you move. Back to the start line.', hold: 'Hold to run', ok: 'You crossed the line!' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || { x: 0 }), cyc = pat.reduce((s, p) => s + p.go + p.stop, 0);
  if (P.help) b.append(E('p', 'help', P.help));
  const scene = E('div', 'frzscene'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 66'); svg.setAttribute('class', 'frzsvg');
  svg.innerHTML = '<rect class="frzsand" width="100" height="66"/><rect class="frzwall" width="100" height="20"/>' +
    '<g class="frzdoll"><path class="frzdress" d="M42 25 L58 25 L62 14 L38 14Z"/><circle class="frzhead" cx="50" cy="9.5" r="5.2"/><path class="frzhair back" d="M44.6 8.5 Q50 2.4 55.4 8.5 L55.4 13 Q50 14.2 44.6 13Z"/>' +
    '<g class="frzface"><circle cx="48" cy="9.8" r=".8"/><circle cx="52" cy="9.8" r=".8"/><path d="M48.6 12.2 Q50 13 51.4 12.2" fill="none"/><path class="frzbang" d="M44.8 7.6 Q50 4.6 55.2 7.6"/></g><circle class="frzbun l" cx="43.4" cy="9" r="1.9"/><circle class="frzbun r" cx="56.6" cy="9" r="1.9"/></g>' +
    '<line class="frzline fin" x1="6" y1="32" x2="94" y2="32"/><line class="frzline" x1="6" y1="60" x2="94" y2="60"/><text class="frzlab" x="50" y="30.6" text-anchor="middle">FINISH</text>' +
    '<g class="frzrun"><circle r="3.4" class="frzbody"/><text class="frznum" y="1.3" text-anchor="middle">' + (P.runner || '') + '</text></g>';
  if (P.skin === 'wolf') { svg.querySelector('.frzdoll').innerHTML = '<path class="wfbody" d="M35 26 L40 12 L60 12 L65 26Z"/><path class="wfhead" d="M40 12 L37.5 1.5 L45 6 L55 6 L62.5 1.5 L60 12 Q50 19 40 12Z"/><path class="wfsnout" d="M46 12.5 L54 12.5 L50 17.5Z"/><g class="frzface wfeyes"><ellipse cx="45" cy="9.6" rx="1.9" ry=".95"/><ellipse cx="55" cy="9.6" rx="1.9" ry=".95"/></g>'; scene.classList.add('wolf'); }   /* skin 'wolf': a sentry wolf instead of the doll; the eyes open when it listens */
  if (P.skin === 'stillwalker') { svg.querySelector('.frzdoll').innerHTML = '<path class="swbody" d="M36 26 L40 13 L60 13 L64 26Z"/><circle class="swhead" cx="50" cy="8.5" r="5.4"/><circle class="swdial" cx="50" cy="19" r="3.4"/><path class="swhand" d="M50 19 L50 16.6 M50 19 L52 19.6"/><g class="frzface sweyes"><ellipse cx="47.6" cy="8.2" rx="1.2" ry=".8"/><ellipse cx="52.4" cy="8.2" rx="1.2" ry=".8"/></g>'; scene.classList.add('stillwalker'); }   /* skin 'stillwalker': a clockwork statue that turns its head and lights its eyes when it watches */
  if (P.skin === 'sense') { svg.querySelector('.frzdoll').innerHTML = '<path class="snmass" d="M30 26 Q28 14 36 12 Q40 3 50 5 Q60 3 64 12 Q72 14 70 26Z"/><path class="sntend" d="M36 24 Q30 18 24 22 M44 24 Q40 12 32 8 M56 24 Q60 12 68 8 M64 24 Q70 18 76 22" fill="none"/><g class="frzface sneyes"><ellipse cx="45" cy="13" rx="2.4" ry="1.1"/><ellipse cx="55" cy="13" rx="2.4" ry="1.1"/></g>'; scene.classList.add('sense'); svg.querySelector('.frzline.fin').insertAdjacentHTML('beforebegin', '<g class="snrails">' + [...Array(11)].map((_, i) => '<line x1="27" y1="' + (36 + i * 2.6) + '" x2="73" y2="' + (36 + i * 2.6) + '"/>').join('') + '<line x1="32" y1="34" x2="32" y2="64"/><line x1="68" y1="34" x2="68" y2="64"/></g>'); }   /* skin 'sense': a tendril-mass of the Umbra on the tunnel wall; its eyes open when it senses you (spider-sense dash) */
  const run = svg.querySelector('.frzrun'), doll = svg.querySelector('.frzdoll'), pos = () => run.setAttribute('transform', 'translate(50,' + (57 - 22 * (st.x / LEN)).toFixed(2) + ')'); pos();
  const state = E('div', 'frzstate', ''), bar = E('div', 'frzbar', '<u></u>'), msg = E('div', 'msg'), bt = a.mkConfirm(L.hold); bt.classList.add('frzhold'); bt.dataset.label = L.hold;
  scene.append(svg); b.append(scene, state, bar, msg); const row = E('div', 'row'); row.append(bt); b.append(row);
  const t0 = performance.now(); let held = false, last = t0, done = false;
  const phase = (t) => { let e = (t - t0) % cyc; for (const p of pat) { if (e < p.go) return { k: e > p.go - WARN ? 'warn' : 'go', at: e, len: p.go }; e -= p.go; if (e < p.stop) return { k: 'stop', at: e, len: p.stop }; e -= p.stop; } return { k: 'go', at: 0, len: 1 }; };
  const down = (e) => { if (bt.disabled || done) return; if (e && e.preventDefault) e.preventDefault(); held = true; bt.classList.add('on'); }, up = () => { held = false; bt.classList.remove('on'); };
  bt.addEventListener('pointerdown', down); ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => bt.addEventListener(n, up));
  bt.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(); } }); bt.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });
  const tick = (t) => {
    if (!svg.isConnected || done) return; const dt = Math.min(0.05, (t - last) / 1000), p = phase(t); last = t;
    scene.dataset.phase = p.k; doll.setAttribute('class', 'frzdoll ' + (p.k === 'stop' ? 'look' : p.k)); state.textContent = L[p.k]; state.className = 'frzstate ' + p.k; bar.firstChild.style.width = Math.round(100 * (1 - p.at / p.len)) + '%';
    if (held && !bt.disabled) {
      if (p.k === 'stop' && p.at > GR) {
        held = false; bt.classList.remove('on'); st.x = 0; pos(); a.fx.puff(innerWidth / 2, innerHeight * 0.6); a.wrong([bt], msg, P.wrongText || L.caught, { free: P.noPenalty }); a.applyLock(bt, L.hold);
      } else if (p.k !== 'stop') { st.x = Math.min(LEN, st.x + SP * dt); pos(); if (st.x >= LEN) { done = true; held = false; msg.textContent = L.ok; return a.solve(h, m); } }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, (P) => {
  const e = [], pat = P.pattern || [], LEN = P.length || 100, SP = P.speed || 22, WARN = P.warn || 800; if (!pat.length) return ['needs a pattern'];
  pat.forEach((p, i) => { if (!(p.go > WARN + 400)) e.push('pattern ' + (i + 1) + ': go must be longer than warn + 400 ms'); if (!(p.stop > 300)) e.push('pattern ' + (i + 1) + ': stop must be over 300 ms'); });
  const go = pat.reduce((s, p) => s + p.go, 0) / 1000; if (go * SP * 3 < LEN) e.push('cannot finish within 3 cycles'); return e;
});
