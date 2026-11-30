/* tumbler: Safe Crack. Drag around the combination dial; a stethoscope meter warms as the dial nears the hidden click of the current tumbler. Press "Set" on the click. Do all tumblers in order.
   game.json: puzzles.<key> = { help, title?, size?:40 (numbers on the dial), clicks:[n,n,n] (hidden numbers), tolerance?:1, labels?:["Tumbler 1",...], meterLabel?, set?:"Set tumbler", confirm?, wrongText?, okText?, noPenalty? }
   check() proves every click is on the dial and two neighbours are not closer than 2*tolerance+1. */
G360.panel('tumbler', (b, h, m, P, a) => {
  const { E, S } = a, N = P.size || 40, tol = P.tolerance == null ? 1 : P.tolerance, st = (S.ps[h.id] = S.ps[h.id] || { n: 0, at: 0 });
  const dist = (x, y) => { const d = Math.abs(x - y) % N; return Math.min(d, N - d); };
  if (P.help) b.append(E('p', 'help', P.help));
  const box = E('div', 'tmbox'), msg = E('div', 'msg'), set = a.mkConfirm(P.set || 'Set');
  let ticks = '';
  for (let i = 0; i < N; i++) { const major = i % 5 === 0, ang = (i * 360) / N; ticks += '<line x1="0" y1="-' + (major ? 76 : 82) + '" x2="0" y2="-90" transform="rotate(' + ang + ')" class="tk' + (major ? ' mj' : '') + '"/>' + (major ? '<text x="0" y="-62" transform="rotate(' + ang + ')" class="tn">' + i + '</text>' : ''); }
  box.innerHTML = '<svg viewBox="-100 -100 200 200" class="tmsvg"><circle r="97" class="tmo"/><g class="tmdial"><circle r="92" class="tmd"/>' + ticks + '</g><path d="M0-98 L7-110 L-7-110Z" class="tmptr"/><circle r="30" class="tmhub"/><text class="tmnum" y="9" text-anchor="middle">0</text></svg>';
  const dial = box.querySelector('.tmdial'), num = box.querySelector('.tmnum'), svg = box.querySelector('svg');
  const meter = E('div', 'tmmeter', '<span>' + (P.meterLabel || 'Listen') + '</span><div class="tmbar"><i></i></div>'), fill = meter.querySelector('i');
  const dots = E('div', 'tmdots'), cur = () => P.clicks[st.n];
  const val = () => ((Math.round(st.at) % N) + N) % N;
  const paint = () => {
    dial.style.transform = 'rotate(' + (-st.at * 360 / N) + 'deg)'; num.textContent = val();
    const d = dist(val(), cur()), heat = Math.max(0, 1 - d / (N * 0.28)); fill.style.width = Math.round(heat * heat * 100) + '%'; fill.style.background = d <= tol ? 'var(--good2)' : '';
    dots.replaceChildren(...P.clicks.map((_, i) => E('span', 'tmdot' + (i < st.n ? ' on' : i === st.n ? ' now' : ''), (P.labels && P.labels[i]) || String(i + 1))));
    set.disabled = Date.now() < S.lockUntil;
  };
  const angleOf = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
  let last = null;
  svg.onpointerdown = (e) => { svg.setPointerCapture(e.pointerId); last = angleOf(e); };
  svg.onpointermove = (e) => { if (last == null) return; const A = angleOf(e); let d = A - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = A; st.at -= (d * N) / (2 * Math.PI); msg.textContent = ''; paint(); };
  svg.onpointerup = svg.onpointercancel = () => { last = null; };
  const step = (k) => { st.at += k; msg.textContent = ''; paint(); };
  const nudge = E('div', 'row'), L = E('button', 'btn ghost', '◀'), R = E('button', 'btn ghost', '▶'); L.onclick = () => step(-1); R.onclick = () => step(1); L.setAttribute('aria-label', 'Turn left'); R.setAttribute('aria-label', 'Turn right'); nudge.append(L, R);
  set.onclick = () => {
    if (dist(val(), cur()) <= tol) { st.n++; msg.textContent = ''; if (st.n >= P.clicks.length) { paint(); return a.solve(h, m); } try { a.Snd.fx('chime'); } catch (e) { } return paint(); }
    a.fx.puff(innerWidth / 2, innerHeight * 0.6); a.wrong([set], msg, P.wrongText || '', { free: P.noPenalty });
  };
  const row = E('div', 'row'); row.append(set); b.append(dots, box, meter, nudge, msg, row); paint(); a.applyLock(set, set.dataset.label);
}, (P) => {
  const e = [], N = P.size || 40, tol = P.tolerance == null ? 1 : P.tolerance, c = P.clicks || [];
  if (c.length < 2) return ['needs 2+ clicks'];
  c.forEach((x, i) => { if (!Number.isInteger(x) || x < 0 || x >= N) e.push('click ' + (i + 1) + ' is not on the dial'); if (i && Math.min(Math.abs(x - c[i - 1]), N - Math.abs(x - c[i - 1])) < 2 * tol + 1) e.push('clicks ' + i + ' and ' + (i + 1) + ' are too close'); });
  return e;
});
