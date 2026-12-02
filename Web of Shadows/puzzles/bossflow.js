/* bossflow: the final-room flow in ONE panel hotspot.
   Tap the panel: only the first puzzle shows. When it is solved the box closes by itself, a short dramatic exchange plays over the room (cinema bars, red vignette, rumble),
   then a VERSUS screen (both busts slam in), then the HOW TO PLAY page. The player taps FIGHT and the fight puzzle opens. Closing the fight box and tapping again resumes the fight.
   game.json: puzzles.<key> = { first:{panel:"order", ...}, intro:{ say:[dialogue ids], vs:{ title:"VS", left:{name,img}, right:{name,img} }, rules:{ title, rows:[{icon:"tap|swipe|jump|open|web|sense|clock", text}], button:"FIGHT!" } }, fight:{panel:"webfight", ...} } */
(function () {
  const IC = {
    tap: '<svg viewBox="0 0 48 48"><path d="M24 3l5 11 12-4-6 11 10 6-12 2 2 12-11-7-11 7 2-12-12-2 10-6-6-11 12 4z" fill="currentColor"/></svg>',
    swipe: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 24h36M14 15l-8 9 8 9M34 15l8 9-8 9"/></svg>',
    jump: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 42V8M12 20l12-12 12 12"/></svg>',
    open: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9" fill="currentColor"/><g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5"/></g></svg>',
    web: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M24 4v40M4 24h40M9 9l30 30M39 9L9 39"/><path d="M24 12l9 3 3 9-3 9-9 3-9-3-3-9 3-9z"/></svg>',
    sense: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="8"/><path d="M4 24C10 12 38 12 44 24 38 36 10 36 4 24z"/></svg>',
    clock: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><circle cx="24" cy="26" r="16"/><path d="M24 26V16M24 26l7 4M18 4h12"/></svg>'
  };
  let AC = null;
  const tone = (a, type, f0, f1, dur, vol, delay) => { try { if (a.Snd.soundOn === false) return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02); } catch (e) { } };
  const noise = (a, dur, f0, f1, vol, delay, type) => { try { if (a.Snd.soundOn === false) return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime + (delay || 0), n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); } catch (e) { } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const face = (c) => (c && c.img ? '<img src="' + c.img + '" alt="">' : '');
  async function intro(a, I) {
    const { E, S } = a, bars = E('div', 'bfbars', '<i></i><i></i>'), vg = E('div', 'bfvig');
    const host = document.getElementById('dlg').parentElement; host.append(bars, vg); requestAnimationFrame(() => { bars.classList.add('on'); vg.classList.add('on'); }); noise(a, 1.6, 400, 40, 0.5); tone(a, 'sine', 70, 30, 1.4, 0.4);
    if (I.say && I.say.length) await a.say(I.say, { hold: true });
    bars.classList.remove('on'); vg.classList.remove('on'); setTimeout(() => { bars.remove(); vg.remove(); }, 700);
    // VERSUS
    const V = I.vs || {}, vs = E('div', 'bfvs', '<div class="bfsplit"></div><div class="bfside l">' + face(V.left) + '<b>' + ((V.left || {}).name || '') + '</b></div><div class="bfside r">' + face(V.right) + '<b>' + ((V.right || {}).name || '') + '</b></div><div class="bfv"><span>' + (V.title || 'VS') + '</span><i></i></div><div class="bfspeed"></div>');
    document.body.append(vs); noise(a, 0.5, 5000, 400, 0.3, 0, 'highpass'); noise(a, 0.5, 5000, 400, 0.3, 0.1, 'highpass'); tone(a, 'sawtooth', 110, 40, 0.9, 0.2, 0.55); noise(a, 1.0, 600, 35, 0.6, 0.6); tone(a, 'sine', 80, 26, 1.0, 0.5, 0.6);
    await wait(3000); vs.classList.add('out'); await wait(450); vs.remove();
    // HOW TO PLAY
    const R = I.rules || {}; S.pause.add('rules');
    const back = E('div', 'bfrules'), card = E('div', 'bfcard'); card.innerHTML = '<h2>' + (R.title || 'HOW TO FIGHT') + '</h2>' + (R.rows || []).map((r) => '<div class="bfrow"><span class="bfic">' + (IC[r.icon] || IC.tap) + '</span><p>' + r.text + '</p></div>').join('');
    const go = E('button', 'btn bfgo', R.button || 'FIGHT!'); card.append(go); back.append(card); document.body.append(back);
    await new Promise((res) => { go.onclick = res; }); noise(a, 0.3, 3000, 300, 0.3, 0, 'bandpass'); tone(a, 'square', 220, 440, 0.2, 0.1);
    back.classList.add('out'); S.pause.delete('rules'); await wait(350); back.remove();
  }
  G360.panel('bossflow', (b, h, m, P, a) => {
    const st = (a.S.ps[h.id + '.flow'] = a.S.ps[h.id + '.flow'] || { stage: 'first' });
    if (st.busy) { m.close(); return; }
    if (st.stage === 'fight') return G360.panels[P.fight.panel](b, h, m, P.fight, a);
    G360.panels[P.first.panel](b, h, m, P.first, Object.assign({}, a, {
      solve: async () => {
        try { a.Snd.fx('chime'); } catch (e) { } st.stage = 'intro'; st.busy = true; m.close();
        await wait(350); try { await intro(a, P.intro || {}); } finally { st.busy = false; st.stage = 'fight'; }
        const m2 = a.openCard({ title: h.label }); G360.panels[P.fight.panel](m2.body, h, m2, P.fight, a);
      }
    }));
  }, (P, G) => {
    const e = []; ['first', 'fight'].forEach((k) => { const s = P[k]; if (!s || !G360.panels[s.panel]) e.push(k + ': unknown panel ' + (s && s.panel)); else ((G360.checks[s.panel] || (() => []))(s, G) || []).forEach((x) => e.push(k + ': ' + x)); });
    ((P.intro || {}).say || []).forEach((id) => { if (!(G.dialogue || []).some((d) => d.id === id)) e.push('intro: unknown dialogue ' + id); }); return e;
  });
})();
