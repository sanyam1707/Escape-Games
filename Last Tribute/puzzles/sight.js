/* sight: Sightline Alignment. Turn the view (slider) until the statue's finger, the sundial notch and the far chimney line up; the chimney's painted number then shows and a 3-digit lock opens.
   game.json: puzzles.<key> = { help, start, min, max, finger:{x,depth}, notch:{x,depth}, chimney:{x,depth}, tol, number:"618", turn, lined, notYet, confirm?, wrongText?, noPenalty? }
   A layer at depth d sits at x - view*d on screen, so exactly one view value lines the three points up (check() proves it). */
G360.panel('sight', (b, h, m, P, a) => {
  const { E, S } = a, st = (S.ps[h.id] = S.ps[h.id] || { v: P.start, found: false, d: [0, 0, 0] });
  const [F, N, C] = [P.finger, P.notch, P.chimney], X = (o, v) => o.x - v * o.depth, err = (v) => Math.max(X(F, v), X(N, v), X(C, v)) - Math.min(X(F, v), X(N, v), X(C, v));
  if (P.help) b.append(E('p', 'help', P.help));
  const wrap = E('div', 'sightwrap'), digits = (P.number + '').split('');
  const trench = P.skin === 'trench';   // skin "trench": a trench run. near = targeting ring, mid = trench markers, far = the reactor vent; a FIRE button replaces the 3-digit lock
  const stars = [[14, 12], [60, 20], [98, 8], [150, 16], [200, 10], [226, 28], [32, 34], [180, 36]].map(([x, y]) => `<circle class="star" cx="${x}" cy="${y}" r="1"/>`).join('');
  if (trench) wrap.innerHTML = `<svg class="sightsvg" viewBox="0 0 240 150" role="img" aria-label="${P.turn}">
   <rect class="sk" width="240" height="150"/>${stars}
   <path class="wallL" d="M0 30 L96 74 L96 104 L0 150Z"/><path class="wallR" d="M240 30 L144 74 L144 104 L240 150Z"/><path class="floor" d="M0 150 L96 104 H144 L240 150Z"/>
   <path class="rib" d="M20 150 L104 104 M60 150 L112 104 M100 150 L120 104 M140 150 L128 104 M180 150 L136 104 M220 150 L144 104"/>
   <g class="ly"><g transform="translate(${C.x} 0)"><circle class="ventglow" cy="86" r="12"/><ellipse class="vent" cy="88" rx="6" ry="3.2"/><rect class="ventline" x="-0.8" y="60" width="1.6" height="26"/></g></g>
   <g class="ly"><g transform="translate(${N.x} 0)"><rect class="pylon" x="-34" y="66" width="6" height="40"/><rect class="pylon" x="28" y="66" width="6" height="40"/><rect class="plight" x="-33" y="70" width="4" height="5"/><rect class="plight" x="29" y="70" width="4" height="5"/><path class="gate" d="M-28 70 H28" /></g></g>
   <g class="ly"><g transform="translate(${F.x} 0)"><circle class="ring r1" cy="82" r="30"/><circle class="ring r2" cy="82" r="18"/><circle class="ring r3" cy="82" r="6"/><path class="ringx" d="M-38 82 H-24 M24 82 H38 M0 44 V58 M0 106 V120"/></g></g>
   <line class="guide" x1="0" x2="0" y1="30" y2="130"/>
  </svg>`; else
  wrap.innerHTML = `<svg class="sightsvg" viewBox="0 0 240 150" role="img" aria-label="${P.turn}">
   <rect class="sk" width="240" height="150"/><path class="hill" d="M0 96 Q60 80 120 92 T240 88 V150 H0Z"/>
   <rect class="lawn" y="100" width="240" height="50"/>
   <g class="ly"><g transform="translate(${C.x} 0)"><path class="roof" d="M-46 92 L-30 66 H34 L50 92Z"/><rect class="wall" x="-40" y="90" width="82" height="14"/><rect class="chim" x="-10" y="40" width="20" height="52"/><rect class="chim2" x="-12" y="35" width="24" height="6"/><text class="paint" x="0" y="62" text-anchor="middle">${P.number}</text><rect class="ivy" x="-10" y="46" width="20" height="22" rx="4"/></g></g>
   <g class="ly"><g transform="translate(${N.x} 0)"><rect class="stone" x="-9" y="104" width="18" height="22"/><ellipse class="stone2" cx="0" cy="104" rx="22" ry="6"/><path class="metal" d="M-14 103 L0 84 L14 103 L4 103 L0 96 L-4 103Z"/></g></g>
   <g class="ly"><g transform="translate(${F.x} 0)"><rect class="stone" x="-52" y="112" width="34" height="30"/><path class="stone2" d="M-46 112 L-48 80 Q-35 70 -22 80 L-24 112Z"/><circle class="stone2" cx="-35" cy="68" r="7"/><path class="stone" d="M-44 62 H-26 L-30 58 H-40Z"/><path class="arm" d="M-26 80 L-3 56"/><path class="arm fin" d="M-3 56 L0 52"/></g></g>
   <line class="guide" x1="0" x2="0" y1="30" y2="130"/>
  </svg>`;
  if (!trench) wrap.append(E('div', 'sightzoom', P.number));   // the painted number, read up close once the marks line up
  const svg = wrap.firstChild, lys = [...svg.querySelectorAll('.ly')], gd = svg.querySelector('.guide'), D = [C.depth, N.depth, F.depth];
  const slide = E('input'); slide.type = 'range'; slide.min = P.min; slide.max = P.max; slide.step = 1; slide.value = st.v; slide.setAttribute('aria-label', P.turn);
  const L = E('button', 'btn ghost', '&#9664;'), R = E('button', 'btn ghost', '&#9654;'), ctl = E('div', 'row sightctl'), msg = E('div', 'msg'), cap = E('div', 'sightcap'), lock = E('div', 'row sightlock'), ok = a.mkConfirm(P.confirm), dig = [];
  L.setAttribute('aria-label', 'left'); R.setAttribute('aria-label', 'right'); ctl.append(L, slide, R);
  function paint() {
    const v = st.v; lys.forEach((g, i) => g.setAttribute('transform', `translate(${-v * D[i]} 0)`));
    const e = err(v), al = e <= P.tol; st.found = st.found || al; gd.setAttribute('x1', X(F, v)); gd.setAttribute('x2', X(F, v)); svg.classList.toggle('lined', al); svg.style.setProperty('--glow', Math.max(0, 1 - e / (P.tol * 14)).toFixed(2));
    cap.textContent = st.found ? P.lined : P.turn; wrap.classList.toggle('found', st.found); lock.classList.toggle('shut', !st.found); dig.forEach((d) => (d.disabled = !st.found)); ok.disabled = !st.found || Date.now() < S.lockUntil;
    if (!st.found) msg.textContent = P.notYet; else if (msg.textContent === P.notYet) msg.textContent = '';
  }
  const set = (v) => { st.v = a.clamp(+v, P.min, P.max); slide.value = st.v; paint(); };
  slide.oninput = () => set(slide.value); L.onclick = () => set(st.v - 3); R.onclick = () => set(st.v + 3);
  (trench ? [] : digits).forEach((_, i) => { const d = E('button', 'opt'); d.style.cssText = 'min-width:64px;min-height:84px;font-size:30px'; const draw = () => (d.textContent = st.d[i]); d.onclick = () => { st.d[i] = (st.d[i] + 1) % 10; draw(); msg.textContent = ''; }; draw(); dig.push(d); lock.append(d); });
  ok.onclick = () => {
    if (trench ? st.found : st.d.join('') === P.number) return a.solve(h, m);
    a.fx.puff(innerWidth / 2, innerHeight * 0.6); a.wrong([ok], msg, P.wrongText || '', { free: P.noPenalty });
  };
  const r2 = E('div', 'row'); r2.append(ok); b.append(wrap, ctl, cap, ...(trench ? [] : [lock]), msg, r2); paint(); a.applyLock(ok, ok.dataset.label);
}, (P) => {
  const e = [], [F, N, C] = [P.finger, P.notch, P.chimney]; if (!F || !N || !C) return ['needs finger, notch, chimney {x,depth}']; if (P.skin !== 'trench' && !/^\d{3}$/.test(P.number || '')) e.push('number must be 3 digits');
  const v1 = (F.x - N.x) / (F.depth - N.depth), v2 = (N.x - C.x) / (N.depth - C.depth);
  if (Math.abs(v1 - v2) > 0.5) e.push('the three marks never line up (' + v1.toFixed(1) + ' vs ' + v2.toFixed(1) + ')'); else if (v1 < P.min + 2 || v1 > P.max - 2) e.push('the lined-up view ' + v1.toFixed(1) + ' is outside the slider');
  const err = (v) => Math.max(...[F, N, C].map((o) => o.x - v * o.depth)) - Math.min(...[F, N, C].map((o) => o.x - v * o.depth)); if (err(P.start) <= P.tol) e.push('start view is already lined up'); return e;
});
