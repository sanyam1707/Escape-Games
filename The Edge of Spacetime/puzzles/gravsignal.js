/* gravsignal: a message pushed through gravity, in two modes (use both as two stages of a `stages` panel).
   mode "locate" (Find the Night): drag the time dial through moments of one room seen through glowing windows; stop on the moment that matches the memory card (clock time, lamp, drawing on the shelf). Exactly one slice matches all three; the others miss by one detail.
     { panel:"gravsignal", mode:"locate", help, slices:[{clock:[3,10], lamp:true, art:"rocket"|"star"|"house", dust:0-3}], answer:2, card?:"Pip's drawing", dial?:"Time", lock?:"Lock this moment", wrongText? }
   mode "send" (Push the Signal): a watch hand is the only thing gravity can move. Press-and-hold the pulse button: short = dot, long = dash, a pause ends the letter. The strip on the far side records each mark. Send the word letter by letter; a scrambled letter costs a heart, no hearts = start over (wrong).
     { panel:"gravsignal", mode:"send", help, word:"COME", dashMs?:380, gapMs?:1000, hearts?:3, pulse?:"Gravity pulse", wrongText?, noPenalty?, strip?:"Pip's strip" } */
(() => {
  const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
  const NS = 'http://www.w3.org/2000/svg';
  const clock = (cx, cy, r, hm) => { const hA = ((hm[0] % 12) + hm[1] / 60) * 30, mA = hm[1] * 6, p = (A, L) => `${cx + Math.sin(A * Math.PI / 180) * L} ${cy - Math.cos(A * Math.PI / 180) * L}`; return `<circle class="gsclk" cx="${cx}" cy="${cy}" r="${r}"/>${[0, 3, 6, 9].map((k) => `<circle class="gstk" cx="${cx + Math.sin(k * 30 * Math.PI / 180) * (r - 2.2)}" cy="${cy - Math.cos(k * 30 * Math.PI / 180) * (r - 2.2)}" r=".7"/>`).join('')}<path class="gsh" d="M${cx} ${cy}L${p(hA, r * 0.5)}"/><path class="gsh m" d="M${cx} ${cy}L${p(mA, r * 0.78)}"/><circle class="gsb" cx="${cx}" cy="${cy}" r="1"/>`; };
  const art = (k, x, y) => k === 'rocket' ? `<g class="gsart" transform="translate(${x} ${y})"><path d="M0 -7 Q3 -2 2.4 4 H-2.4 Q-3 -2 0 -7Z"/><path d="M-2.4 2 L-5 6 L-2.4 4ZM2.4 2 L5 6 L2.4 4Z"/><circle class="gsw" cx="0" cy="-1" r="1.1"/></g>` : k === 'star' ? `<path class="gsart" transform="translate(${x} ${y})" d="M0 -6 L1.6 -1.9 L6 -1.7 L2.6 1.1 L3.7 5.4 L0 3 L-3.7 5.4 L-2.6 1.1 L-6 -1.7 L-1.6 -1.9Z"/>` : `<g class="gsart" transform="translate(${x} ${y})"><path d="M-5 0 L0 -5 L5 0 V5 H-5Z"/><rect class="gsw" x="-1.2" y="1" width="2.4" height="4"/></g>`;
  const scene = (s, small) => { let g = `<rect class="gswall" width="120" height="80"/>`; for (let i = 1; i < 12; i++) g += `<path class="gsplank" d="M${i * 10} 0V56"/>`;
    g += `<rect class="gsfloor" y="56" width="120" height="24"/>`; for (let i = 0; i < (s.dust == null ? 1 : s.dust) + 1; i++) g += `<path class="gsdust" d="M${6 + i * 5} ${62 + i * 4}H${50 + i * 14}"/>`;
    g += clock(30, 18, 11, s.clock);
    g += `<rect class="gsshelf" x="68" y="34" width="40" height="3"/>${art(s.art, 88, 28)}<rect class="gsdesk" x="6" y="44" width="46" height="4"/><rect class="gsleg" x="9" y="48" width="3" height="10"/><rect class="gsleg" x="46" y="48" width="3" height="10"/>`;
    g += `<path class="gslamp" d="M26 44 L32 34 L38 44Z"/>${s.lamp ? '<circle class="gsglow" cx="32" cy="38" r="14"/><circle class="gsglow2" cx="32" cy="38" r="6"/>' : ''}`; return g; };
  G360.panel('gravsignal', (b, h, m, P, a) => {
    const { E, S } = a; if (P.help) b.append(E('p', 'help', P.help));
    if (P.mode === 'locate') {
      const st = (S.ps[h.id] = S.ps[h.id] || { i: 0 }), n = P.slices.length, win = E('div', 'gswin'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gssvg'); svg.setAttribute('viewBox', '0 0 120 80'); svg.setAttribute('role', 'img'); win.append(svg);
      const card = E('div', 'gscard'), csvg = document.createElementNS(NS, 'svg'); csvg.setAttribute('viewBox', '0 0 60 40'); const tg = P.slices[P.answer]; csvg.innerHTML = `<rect class="gscbg" width="60" height="40" rx="2"/>${art(tg.art, 30, 18)}${tg.lamp ? '<circle class="gsglow" cx="12" cy="30" r="9"/><path class="gslamp" d="M8 36 L12 29 L16 36Z"/>' : '<path class="gslamp" d="M8 36 L12 29 L16 36Z"/>'}`; card.append(csvg, E('small', '', P.card || 'Pip’s drawing'));
      const top = E('div', 'gstop'); top.append(win, card);
      const slide = E('input', 'rcrange'); slide.type = 'range'; slide.min = 0; slide.max = n - 1; slide.step = 1; slide.value = st.i; slide.setAttribute('aria-label', P.dial || 'Time');
      const L = E('button', 'btn ghost rcstep', '&#9664;'), R = E('button', 'btn ghost rcstep', '&#9654;'), dial = E('div', 'row gsdial'), ticks = E('div', 'gsticks', Array.from({ length: n }, (_, i) => `<i></i>`).join('')), msg = E('div', 'msg'), go = a.mkConfirm(P.lock || 'Lock this moment'), row = E('div', 'row'); L.setAttribute('aria-label', 'earlier'); R.setAttribute('aria-label', 'later'); dial.append(L, slide, R);
      const draw = () => { svg.innerHTML = scene(P.slices[st.i]); svg.classList.add('flick'); setTimeout(() => svg.classList.remove('flick'), 160); [...ticks.children].forEach((t, i) => t.classList.toggle('on', i === st.i)); }; const set = (v) => { st.i = a.clamp(+v, 0, n - 1); slide.value = st.i; draw(); msg.textContent = ''; };
      slide.oninput = () => set(slide.value); L.onclick = () => set(st.i - 1); R.onclick = () => set(st.i + 1);
      go.onclick = () => { if (go.disabled) return; if (st.i === P.answer) { msg.textContent = P.okText || 'That is the night.'; go.disabled = true; return setTimeout(() => a.solve(h, m), 500); } a.wrong([go], msg, P.wrongText || 'The thread does not hold here. Wrong moment.', { free: P.noPenalty }); a.applyLock(go, go.dataset.label); };
      row.append(go); b.append(top, dial, ticks, msg, row); draw(); a.applyLock(go, go.dataset.label); return;
    }
    // ---- send ----
    const WORD = P.word.toUpperCase(), HE = P.hearts || 3, DASH = P.dashMs || 380, GAP = P.gapMs || 1000, st = (S.ps[h.id] = S.ps[h.id] || { k: 0, marks: '', he: HE });
    const face = E('div', 'gswatch'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gsw-svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Watch');
    let t = '<circle class="gsrim" cx="50" cy="50" r="46"/><circle class="gsface" cx="50" cy="50" r="41"/>'; for (let i = 0; i < 60; i++) { const A = i * 6 * Math.PI / 180, r1 = i % 5 ? 38 : 35; t += `<path class="${i % 5 ? 'gst' : 'gst b'}" d="M${50 + Math.sin(A) * r1} ${50 - Math.cos(A) * r1}L${50 + Math.sin(A) * 40} ${50 - Math.cos(A) * 40}"/>`; }
    t += '<g class="gshand"><path d="M50 58 V13"/><circle cx="50" cy="50" r="2.6"/></g><circle class="gscap" cx="50" cy="50" r="1.6"/>'; svg.innerHTML = t; face.append(svg);
    const hand = svg.querySelector('.gshand'), slots = E('div', 'gsslots'), strip = E('div', 'gsstrip'), info = E('div', 'msg'), msg = E('div', 'msg'), btn = E('button', 'gspulse', P.pulse || 'Gravity pulse'), reset = E('button', 'btn ghost', P.clear || 'Clear marks'); let ang = 0, kick = 0, down = 0, gapT = 0, last = performance.now();
    const render = () => { slots.innerHTML = [...WORD].map((c, i) => `<b class="${i < st.k ? 'ok' : i === st.k ? 'now' : ''}">${i < st.k ? c : '_'}</b>`).join(''); strip.innerHTML = '<small>' + (P.strip || 'Pip’s strip') + '</small>' + [...st.marks].map((c) => `<i class="${c === '-' ? 'dash' : 'dot'}"></i>`).join(''); info.innerHTML = '&#9829;'.repeat(st.he) + '<span style="opacity:.3">' + '&#9829;'.repeat(HE - st.he) + '</span>'; };
    const tick = (now) => { if (!svg.isConnected) return; const dt = (now - last) / 1000; last = now; ang = (ang + 6 * dt) % 360; kick *= Math.pow(0.02, dt); hand.setAttribute('transform', `rotate(${ang + kick} 50 50)`); requestAnimationFrame(tick); };
    function endLetter() {
      gapT = 0; const want = MORSE[WORD[st.k]], got = st.marks; if (!got) return;
      if (got === want) { st.k++; st.marks = ''; try { a.Snd.fx('chime'); } catch (e) { } render(); if (st.k >= WORD.length) { btn.disabled = true; msg.textContent = P.okText || 'The signal goes through.'; setTimeout(() => a.solve(h, m), 700); } return; }
      st.marks = ''; st.he--; msg.textContent = P.scrambleText || 'The letter scrambled. Clear and try again.'; render();
      if (st.he <= 0) { st.he = HE; st.k = 0; render(); a.wrong([btn], msg, P.wrongText || 'The signal collapsed. Start the word again.', { free: P.noPenalty }); a.applyLock(btn, btn.dataset.label); }
    }
    const press = (e) => { e.preventDefault(); if (btn.disabled) return; clearTimeout(gapT); down = performance.now(); btn.classList.add('held'); msg.textContent = ''; };
    const release = (e) => { e.preventDefault(); if (!down) return; const d = performance.now() - down; down = 0; btn.classList.remove('held'); const mk = d >= DASH ? '-' : '.'; st.marks += mk; kick += mk === '-' ? 24 : 7; render(); gapT = setTimeout(endLetter, GAP); };
    btn.onpointerdown = press; btn.onpointerup = release; btn.onpointercancel = release; btn.onpointerleave = (e) => { if (down) release(e); }; btn.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e); }; btn.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') release(e); }; btn.oncontextmenu = (e) => e.preventDefault(); btn.dataset.label = btn.textContent;
    reset.onclick = () => { clearTimeout(gapT); st.marks = ''; msg.textContent = ''; render(); };
    const row = E('div', 'row'); row.append(reset); const box = E('div', 'gssend'); box.append(face, slots, strip, msg, btn, info, row); b.append(box); render(); requestAnimationFrame(tick); a.applyLock(btn, btn.dataset.label);
  }, (P) => {
    const e = [];
    if (P.mode === 'locate') { const s = P.slices || [], t = s[P.answer]; if (!t) return ['answer is not a slice']; const same = (x, y) => x.clock[0] === y.clock[0] && x.clock[1] === y.clock[1] && !!x.lamp === !!y.lamp && x.art === y.art; s.forEach((x, i) => { if (i !== P.answer && same(x, t)) e.push('slice ' + i + ' also matches'); }); if (s.length < 5) e.push('needs 5+ slices'); }
    else if (P.mode === 'send') { if (!P.word || [...P.word.toUpperCase()].some((c) => !MORSE[c])) e.push('word must be letters A-Z'); } else e.push('mode must be locate or send');
    return e;
  });
  G360.morse = MORSE;
})();
