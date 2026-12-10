/* webfight: Thread Duel v2. A real-time action boss fight in three lanes.
   - The boss telegraphs every attack (red lane warning + a lean), then strikes. Be in another lane (swipe left/right or the arrows), or JUMP (swipe up) over a low sweep.
   - TAP the arena (or STRIKE) to hit the boss. After an attack wave the boss is EXPOSED: hits do double damage. A near-miss dodge fills Sense.
   - WEB-SHOT pins the boss and cancels its next attacks (cooldown). A full Sense bar = SPIDER-SENSE: slow motion and triple damage for a few seconds.
   - Three phases, faster each time. The player can LOSE (death screen) or win (the panel is solved). The game clock keeps running while fighting (only the pause menu freezes it). Health survives closing the panel.
   game.json: puzzles.<key> = { help, me, foe, meImg, foeImg, meHp:4, phases:[{name, hp, warn (ms), gap (ms), expo (ms), pats:["a","b","c","d"...], line}], labels? }
   Patterns: lash (one lane), pair (two lanes at once, one safe), sweep (low bar, jump), chain (two single lanes 0.6 s apart), wide (two lanes then sweep). */
G360.panel('webfight', (b, h, m, P, a) => {
  const { E, S } = a, ME = P.meHp || 4, PH = P.phases, TOT = PH.reduce((s, p) => s + p.hp, 0), who = P.foe || 'The boss';
  const L = Object.assign({ strike: 'STRIKE', web: 'WEB', sense: 'SENSE', jump: 'JUMP', phase: 'PHASE', perfect: 'PERFECT!', exposed: 'OPEN!', jumpNow: 'JUMP!', won: '{who} crumbles into smoke.', lost: 'You fall. The shadow wins.', sensed: 'SPIDER-SENSE', webbed: 'PINNED!', hint: 'Tap to strike. Swipe to dodge. Swipe up to jump.' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || {});
  if (st.over || st.me == null) Object.assign(st, { me: ME, foe: TOT, sense: 0, over: false });
  if (P.help) b.append(E('p', 'help', P.help));
  /* ---------- sound: tiny synth, no files ---------- */
  let AC = null; const AX = () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } };
  const on = () => { try { return a.Snd.soundOn !== false; } catch (e) { return true; } };
  const tone = (type, f0, f1, dur, vol, delay) => { if (!on()) return; const c = AX(); if (!c) return; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02); };
  const noise = (dur, ft, f0, f1, vol, delay) => { if (!on()) return; const c = AX(); if (!c) return; const t = c.currentTime + (delay || 0), n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = ft; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); };
  const SFX = {
    warn: () => { tone('square', 520, 780, 0.16, 0.05); },
    lash: () => { noise(0.32, 'bandpass', 2600, 300, 0.28); tone('sawtooth', 160, 50, 0.3, 0.1); },
    slam: () => { noise(0.45, 'lowpass', 900, 60, 0.5); tone('sine', 110, 35, 0.5, 0.45); },
    hit: () => { noise(0.25, 'lowpass', 1800, 120, 0.45); tone('square', 220, 60, 0.28, 0.16); },
    punch: () => { noise(0.12, 'bandpass', 1500, 400, 0.3); tone('sine', 180, 60, 0.14, 0.3); },
    crit: () => { noise(0.2, 'highpass', 3500, 800, 0.3); tone('sawtooth', 300, 90, 0.25, 0.14); tone('sine', 880, 1320, 0.18, 0.1, 0.04); },
    web: () => { noise(0.28, 'highpass', 1500, 6500, 0.22); tone('triangle', 900, 2200, 0.18, 0.1); },
    dodge: () => { noise(0.18, 'bandpass', 800, 3000, 0.16); },
    perfect: () => { tone('sine', 880, 880, 0.18, 0.12); tone('sine', 1320, 1320, 0.3, 0.12, 0.09); },
    sense: () => { tone('sine', 90, 40, 0.8, 0.35); tone('sawtooth', 200, 1200, 0.7, 0.07); },
    growl: () => { tone('sawtooth', 120, 45, 0.55, 0.22); noise(0.5, 'lowpass', 500, 90, 0.2); },
    boom: () => { noise(0.9, 'lowpass', 700, 40, 0.55); tone('sine', 90, 28, 0.9, 0.5); },
    jump: () => { tone('triangle', 300, 700, 0.14, 0.1); },
    ready: () => { tone('sine', 660, 990, 0.2, 0.12); tone('sine', 990, 1320, 0.2, 0.12, 0.12); }
  };
  const snd = (k) => { try { SFX[k](); } catch (e) { } };
  /* ---------- DOM ---------- */
  const portrait = (src) => (src ? '<img src="' + src + '" alt="">' : '');
  const wrap = E('div', 'wfwrap'), arena = E('div', 'wfarena');
  arena.innerHTML = '<svg class="wfsky" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="wfg" cx=".5" cy=".4" r=".65"><stop offset="0" stop-color="#8a1530" stop-opacity=".85"/><stop offset="1" stop-color="#05070f" stop-opacity="0"/></radialGradient><linearGradient id="wfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1320"/><stop offset="1" stop-color="#1b1f2c"/></linearGradient></defs><rect width="100" height="60" fill="#070a14"/><rect width="100" height="60" fill="url(#wfg)"/>' +
    '<g fill="#0a0f1a">' + [4, 14, 24, 70, 80, 92].map((x, i) => '<rect x="' + x + '" y="' + (22 - (i % 3) * 5) + '" width="8" height="40"/>').join('') + '</g><g fill="#ffcf6a" opacity=".35">' + [6, 16, 26, 72, 82, 94].map((x, i) => '<rect x="' + x + '" y="' + (26 - (i % 3) * 5) + '" width="1.2" height="1.4"/>').join('') + '</g>' +
    '<path d="M0 40h100v20H0z" fill="url(#wfl)"/><g stroke="#2a3550" stroke-width=".35" fill="none"><path d="M33.3 40V60M66.6 40V60M0 40H100"/></g>' +
    '<g class="wftend l"><path d="M0 6C12 12 10 24 18 32S24 46 20 60" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></g><g class="wftend r"><path d="M100 4C86 12 90 26 82 34S76 48 80 60" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></g></svg>';
  if (P.skin === 'sword') {  // skin "sword": a storm-black spire top (dark fantasy duel), light-arrow and Triad-focus icons
    wrap.classList.add('wf-sword');
    arena.querySelector('.wfsky').innerHTML = '<defs><radialGradient id="wfg" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#6a3aa8" stop-opacity=".8"/><stop offset="1" stop-color="#07040f" stop-opacity="0"/></radialGradient><linearGradient id="wfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1426"/><stop offset="1" stop-color="#2a2238"/></linearGradient></defs><rect width="100" height="60" fill="#09050f"/><rect width="100" height="60" fill="url(#wfg)"/>' +
      '<g fill="#150d22"><path d="M0 40V26l6-3v-9l3 3 3-3v9l5 3v14zM100 40V24l-6-3v-8l-3 3-3-3v8l-5 4v15z"/><path d="M40 40V12l5-5 5 5 5-5 5 5v28z"/></g><g stroke="#b78cff" stroke-width=".5" fill="none" opacity=".8"><path d="M22 0l-3 9 4 2-3 10"/><path d="M80 0l3 8-4 3 3 9"/></g><g fill="#1c1230"><rect x="14" y="20" width="6" height="22"/><rect x="82" y="24" width="6" height="18"/></g>' +
      '<path d="M0 40h100v20H0z" fill="url(#wfl)"/><g stroke="#e8c547" stroke-opacity=".35" stroke-width=".35" fill="none"><path d="M33.3 40V60M66.6 40V60M0 40H100"/><path d="M42 58l8-12 8 12z"/></g>';
  }
  const rain = E('div', 'wfrain'), lanes = [0, 1, 2].map((i) => { const l = E('div', 'wflane l' + i, '<div class="wfwarn"></div><svg class="wftnd" viewBox="0 0 30 100" preserveAspectRatio="none"><path d="M15 0C8 20 22 34 14 52S18 80 15 100" fill="none" stroke="#000" stroke-width="9" stroke-linecap="round"/><path d="M15 0C8 20 22 34 14 52S18 80 15 100" fill="none" stroke="#e8304a" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg><i class="wfring"></i>'); return l; });
  const lanesBox = E('div', 'wflanes'); lanesBox.append(...lanes);
  const sweep = E('div', 'wfsweepbar', '<span>' + L.jumpNow + '</span><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 5C15 0 25 10 40 5S65 0 80 5 95 8 100 5" fill="none" stroke="#000" stroke-width="7"/><path d="M0 5C15 0 25 10 40 5S65 0 80 5 95 8 100 5" fill="none" stroke="#ff4d5e" stroke-width="1.4"/></svg>');
  const boss = E('div', 'wfboss', portrait(P.foeImg) + '<u class="wfcore"></u><div class="wfwebbed"></div>'), meTok = E('div', 'wfme', '<div class="wfshadow"></div>' + portrait(P.meImg) + '<i class="wfaura"></i>'), fxl = E('div', 'wffx'), webSvg = E('div', 'wfwebline', '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 90L50 40" stroke="#fff" stroke-width="1.6" fill="none"/></svg>');
  const hud = E('div', 'wfhud', '<div class="wfboss-bar"><b></b><span class="wfbar"></span></div><div class="wfhero-bar"><span class="wfhearts"></span><span class="wfsensebar"><i></i><em>' + L.sense + '</em></span><span class="wfcombo"></span></div>');
  const banner = E('div', 'wfbanner'), vig = E('div', 'wfvig'), hurt = E('div', 'wfhurt');
  arena.append(rain, lanesBox, sweep, boss, meTok, webSvg, fxl, hud, banner, vig, hurt);
  const pad = E('div', 'wfpad', '<div class="wfmove"><button class="btn wfbtn mv" data-a="l" aria-label="Dodge left"><svg viewBox="0 0 24 24"><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="btn wfbtn mv" data-a="j" aria-label="' + L.jump + '"><svg viewBox="0 0 24 24"><path d="M4 16l8-9 8 9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg><small>' + L.jump + '</small></button><button class="btn wfbtn mv" data-a="r" aria-label="Dodge right"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
    '<div class="wfact"><button class="btn wfbtn web" data-a="w"><svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M24 4v40M4 24h40M9 9l30 30M39 9L9 39"/><path d="M24 12l9 3 3 9-3 9-9 3-9-3-3-9 3-9z"/></g></svg><small>' + L.web + '</small><u></u></button><button class="btn wfbtn str" data-a="s"><svg viewBox="0 0 48 48"><path d="M24 3l5 11 12-4-6 11 10 6-12 2 2 12-11-7-11 7 2-12-12-2 10-6-6-11 12 4z" fill="currentColor"/></svg><b>' + L.strike + '</b></button><button class="btn wfbtn sen" data-a="e" disabled><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 24C10 12 38 12 44 24 38 36 10 36 4 24z" fill="none" stroke="currentColor" stroke-width="3"/></svg><small>' + L.sense + '</small></button></div>');
  wrap.append(arena, pad); b.append(wrap);
  const $q = (s) => arena.querySelector(s), bossBar = $q('.wfbar'), bossName = $q('.wfboss-bar b'), hearts = $q('.wfhearts'), senseFill = $q('.wfsensebar i'), comboEl = $q('.wfcombo');
  const btnWeb = pad.querySelector('.web'), btnSen = pad.querySelector('.sen'), btnStr = pad.querySelector('.str');
  if (P.skin === 'sword') {
    btnWeb.querySelector('svg').innerHTML = '<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 42L40 8M40 8l-14 2M40 8l-2 14"/><path d="M6 42l5-1M6 42l1-5"/></g>';
    btnSen.querySelector('svg').innerHTML = '<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"><path d="M24 6L40 34H8z"/><path d="M16 20h16" /></g>';
  }
  /* ---------- state ---------- */
  const R = () => arena.getBoundingClientRect();
  let lane = 1, jumpT = 0, jumpCd = 0, strikeCd = 0, webCd = 0, inv = 0, slow = 0, combo = 0, comboT = 0, bossState = 'intro', bossT = 1200, atks = [], lastIn = [-9999, -9999, -9999], gameT = 0, phaseBan = 0, over = false, dead = false, pending = [], bossHitAt = 0;
  const phase = () => { let left = TOT - st.foe, i = 0; while (i < PH.length - 1 && left >= PH[i].hp) { left -= PH[i].hp; i++; } return i; };
  let ph = phase(), rnd = Math.random;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const draw = () => {
    const p = PH[phase()], base = PH.slice(0, phase()).reduce((s, q) => s + q.hp, 0);
    bossName.textContent = who + '  /  ' + L.phase + ' ' + (phase() + 1) + (p.name ? ': ' + p.name : '');
    bossBar.innerHTML = PH.map((q, i) => { const bs = PH.slice(0, i).reduce((s, x) => s + x.hp, 0), f = Math.max(0, Math.min(q.hp, st.foe - bs)); return '<i style="flex:' + q.hp + '"><u style="width:' + (100 * f / q.hp) + '%"></u></i>'; }).join('');
    hearts.innerHTML = Array.from({ length: ME }, (_, i) => '<i class="' + (i < st.me ? 'on' : '') + '"></i>').join('');
    senseFill.style.width = st.sense + '%'; arena.classList.toggle('senseready', st.sense >= 100 && slow <= 0); btnSen.disabled = !(st.sense >= 100 && slow <= 0);
    comboEl.textContent = combo > 1 ? 'x' + combo : '';
  };
  const say = (txt, cls, ms) => { banner.className = 'wfbanner on ' + (cls || ''); banner.textContent = txt; clearTimeout(say.t); say.t = setTimeout(() => { banner.className = 'wfbanner'; }, ms || 900); };
  const pop = (txt, xp, yp, cls) => { const e = E('div', 'wfpop ' + (cls || ''), txt); e.style.left = xp + '%'; e.style.top = yp + '%'; fxl.append(e); setTimeout(() => e.remove(), 900); };
  const sparks = (xp, yp, color, n) => { for (let i = 0; i < (n || 9); i++) { const e = E('i', 'wfspark'); const an = Math.random() * 6.28, d = 14 + Math.random() * 26; e.style.cssText = 'left:' + xp + '%;top:' + yp + '%;background:' + color + ';--dx:' + (Math.cos(an) * d).toFixed(1) + 'px;--dy:' + (Math.sin(an) * d).toFixed(1) + 'px'; fxl.append(e); setTimeout(() => e.remove(), 600); } };
  const ring = (xp, yp, cls) => { const e = E('i', 'wfshock ' + (cls || '')); e.style.left = xp + '%'; e.style.top = yp + '%'; fxl.append(e); setTimeout(() => e.remove(), 700); };
  const shake = () => { arena.classList.remove('shk'); void arena.offsetWidth; arena.classList.add('shk'); };
  const lx = (i) => 16.7 + i * 33.3;
  /* ---------- hero actions ---------- */
  const moveTo = (n) => { if (over || n < 0 || n > 2 || n === lane) return; for (let k = 0; k < 3; k++) if (k === lane) lastIn[k] = gameT; const gh = meTok.cloneNode(true); gh.className = 'wfme ghost'; gh.style.left = lx(lane) + '%'; arena.append(gh); setTimeout(() => gh.remove(), 380); lane = n; snd('dodge'); };
  const jump = () => { if (over || jumpCd > 0) return; jumpT = 700; jumpCd = 850; snd('jump'); meTok.classList.add('jmp'); setTimeout(() => meTok.classList.remove('jmp'), 700); };
  const hitBoss = (dmg, kind) => {
    if (over || bossState === 'intro' || bossState === 'phase') return; const mult = slow > 0 ? 3 : 1, ex = (bossState === 'exposed' || bossState === 'webbed') ? 2 : 1, d = dmg * mult * ex;
    st.foe = Math.max(0, st.foe - d); st.sense = Math.min(100, st.sense + (kind === 'web' ? 6 : 5)); if (st.sense >= 100 && !draw.rdy) { draw.rdy = true; snd('ready'); } combo++; comboT = 1600;
    boss.classList.remove('hit'); void boss.offsetWidth; boss.classList.add('hit'); bossHitAt = gameT; sparks(50, 26, ex > 1 || mult > 1 ? '#ffd84a' : '#fff', ex > 1 ? 14 : 8); pop('-' + d, 44 + Math.random() * 12, 14 + Math.random() * 8, ex > 1 || mult > 1 ? 'crit' : '');
    snd(ex > 1 || mult > 1 ? 'crit' : 'punch'); if (ex > 1) { shake(); } if (st.foe <= 0) return win(); const np = phase(); if (np !== ph) return phaseUp(np); draw();
  };
  const strike = () => { if (over || strikeCd > 0) return; strikeCd = 300; meTok.classList.remove('atk'); void meTok.offsetWidth; meTok.classList.add('atk'); setTimeout(() => meTok.classList.remove('atk'), 260); hitBoss(1, 'strike'); };
  const webshot = () => {
    if (over || webCd > 0 || bossState === 'intro' || bossState === 'phase') return; webCd = 5000; snd('web');
    webSvg.style.left = (lx(lane) - 8) + '%'; webSvg.classList.remove('go'); void webSvg.offsetWidth; webSvg.classList.add('go'); sparks(50, 30, '#fff', 12);
    atks.forEach((x) => { if (!x.struck) x.cancel = true; }); atks = atks.filter((x) => !x.cancel); pending = [];
    lanes.forEach((l) => l.classList.remove('warn')); sweep.classList.remove('warn'); bossState = 'webbed'; bossT = P.webMs || 2200; boss.classList.add('webbed'); say(L.webbed, 'web', 900); hitBoss(2, 'web'); draw();
  };
  const sense = () => { if (st.sense < 100 || slow > 0 || over) return; st.sense = 0; draw.rdy = false; slow = 4200; arena.classList.add('slowmo'); snd('sense'); say(L.sensed, 'sense', 1200); draw(); };
  const hurtMe = () => {
    if (inv > 0 || over) return; st.me--; inv = 1300; combo = 0; hurt.classList.remove('on'); void hurt.offsetWidth; hurt.classList.add('on'); snd('hit'); shake(); sparks(lx(lane), 84, '#ff5a6a', 10); meTok.classList.add('flash'); setTimeout(() => meTok.classList.remove('flash'), 1300); draw();
    if (st.me <= 0) { over = true; dead = true; st.over = true; S.pause.delete('fight'); say(L.lost, 'lose', 1500); setTimeout(() => { if (arena.isConnected) a.endScreen('death'); }, 1300); }
  };
  const win = () => { over = true; st.over = true; S.pause.delete('fight'); atks = []; lanes.forEach((l) => l.classList.remove('warn', 'strike')); sweep.classList.remove('warn', 'strike'); boss.classList.add('die'); snd('boom'); say(who + ' falls!', 'win', 1500); sparks(50, 30, '#b890ff', 24); shake(); draw(); setTimeout(() => { if (arena.isConnected) a.solve(h, m); }, 1500); };
  const phaseUp = (np) => { ph = np; bossState = 'phase'; bossT = 2200; atks = []; pending = []; lanes.forEach((l) => l.classList.remove('warn', 'strike')); sweep.classList.remove('warn', 'strike'); boss.classList.remove('webbed'); snd('growl'); say(L.phase + ' ' + (np + 1) + (PH[np].name ? ': ' + PH[np].name : ''), 'phase', 1900); arena.classList.add('phasechg'); setTimeout(() => arena.classList.remove('phasechg'), 1900); if (PH[np].line) pop(PH[np].line, 50, 60, 'line'); draw(); };
  /* ---------- boss patterns ---------- */
  const mk = (type, ln, at, warn) => ({ type, lane: ln, at, warn, t: -at, struck: false, done: false });
  const spawn = () => {
    const p = PH[phase()], w = p.warn, kind = pick(p.pats), L0 = Math.floor(rnd() * 3); let list = [];
    if (kind === 'lash') list = [mk('lash', L0, 0, w)];
    else if (kind === 'pair') { const safe = Math.floor(rnd() * 3); [0, 1, 2].filter((x) => x !== safe).forEach((x) => list.push(mk('lash', x, 0, w * 1.1))); }
    else if (kind === 'sweep') list = [mk('sweep', -1, 0, w * 1.05)];
    else if (kind === 'chain') { const a2 = (L0 + 1 + Math.floor(rnd() * 2)) % 3; list = [mk('lash', L0, 0, w), mk('lash', a2, 520, w)]; }
    else if (kind === 'wide') { const safe = Math.floor(rnd() * 3); [0, 1, 2].filter((x) => x !== safe).forEach((x) => list.push(mk('lash', x, 0, w * 1.1))); list.push(mk('sweep', -1, 900, w * 0.95)); }
    atks = list; bossState = 'attack'; const lean = list.find((x) => x.type === 'lash'); boss.style.setProperty('--lean', lean ? (lean.lane - 1) * 14 + '%' : '0%'); snd('warn');
  };
  /* ---------- loop ---------- */
  let last = performance.now(), warnSnd = 0;
  const frame = (now) => {
    if (!arena.isConnected) return cleanup();
    if (S.pause.has('menu') || S.phase !== 'play') { last = now; requestAnimationFrame(frame); return; }   /* the pause menu freezes the fight; the game clock keeps running during the fight */
    const rdt = Math.min(50, now - last); last = now; const dt = rdt * (slow > 0 ? 0.4 : 1); gameT += rdt;
    strikeCd -= rdt; jumpCd -= rdt; webCd -= rdt; inv -= rdt; jumpT -= rdt; if (slow > 0) { slow -= rdt; if (slow <= 0) arena.classList.remove('slowmo'); } if (comboT > 0) { comboT -= rdt; if (comboT <= 0) { combo = 0; draw(); } }
    if (!over) {
      if (bossState === 'intro' || bossState === 'phase') { bossT -= dt; if (bossT <= 0) { bossState = 'idle'; bossT = 500; } }
      else if (bossState === 'idle') { bossT -= dt; if (bossT <= 0) spawn(); }
      else if (bossState === 'attack') {
        let alive = false;
        atks.forEach((x) => {
          x.t += dt; if (x.done) return; alive = true; const W = x.warn, el = x.type === 'sweep' ? sweep : lanes[x.lane];
          if (x.t >= 0 && x.t < W) { el.classList.add('warn'); el.style.setProperty('--p', (x.t / W).toFixed(2)); }
          if (x.t >= W && !x.struck) {
            x.struck = true; el.classList.remove('warn'); el.classList.add('strike'); setTimeout(() => el.classList.remove('strike'), 420);
            if (x.type === 'sweep') { snd('slam'); ring(50, 82, 'wide'); shake(); if (jumpT <= 0) hurtMe(); else { say(L.perfect, 'good', 700); st.sense = Math.min(100, st.sense + 12); draw(); } }
            else { snd('lash'); ring(lx(x.lane), 86); if (x.lane === lane) hurtMe(); else if (gameT - lastIn[x.lane] < 520 && lastIn[x.lane] > 0) { st.sense = Math.min(100, st.sense + 18); say(L.perfect, 'good', 700); pop(L.perfect, lx(x.lane), 60, 'good'); snd('perfect'); if (st.sense >= 100 && !draw.rdy) { draw.rdy = true; snd('ready'); } draw(); } }
          }
          if (x.t >= W + 450) x.done = true;
        });
        if (!alive || atks.every((x) => x.done)) { atks = []; bossState = 'exposed'; bossT = PH[phase()].expo; boss.style.setProperty('--lean', '0%'); boss.classList.add('open'); say(L.exposed, 'open', 700); snd('ready'); }
        else { const nw = atks.filter((x) => x.t >= 0 && !x.struck && x.t < x.warn - 5).length; if (nw && gameT - warnSnd > 330) { warnSnd = gameT; if (atks.some((x) => x.t >= 0 && x.t < 40)) snd('warn'); } }
      }
      else if (bossState === 'exposed' || bossState === 'webbed') { bossT -= dt; if (bossT <= 0) { boss.classList.remove('open', 'webbed'); bossState = 'idle'; bossT = PH[phase()].gap; } }
    }
    const aimX = lx(lane); meTok.style.left = aimX + '%'; meTok.classList.toggle('inv', inv > 0);
    arena.dataset.state = bossState; arena.dataset.lane = lane;
    arena.dataset.danger = atks.filter((x) => !x.struck && x.t >= 0 && x.type === 'lash').map((x) => x.lane).join(','); arena.dataset.sweep = atks.some((x) => !x.struck && x.t >= 0 && x.type === 'sweep') ? '1' : '';
    arena.dataset.soon = atks.filter((x) => !x.struck && x.type === 'lash' && x.t >= -250).map((x) => x.lane).join(',');
    requestAnimationFrame(frame);
  };
  const cleanup = () => { document.removeEventListener('keydown', keys); S.pause.delete('fight'); };
  /* ---------- input ---------- */
  const keys = (e) => { if (!arena.isConnected) return; const k = e.key; if (k === 'ArrowLeft' || k === 'a') moveTo(lane - 1); else if (k === 'ArrowRight' || k === 'd') moveTo(lane + 1); else if (k === 'ArrowUp' || k === 'w') jump(); else if (k === ' ' || k === 'Enter') { e.preventDefault(); strike(); } else if (k === 'e' || k === 'q') sense(); else if (k === 'f') webshot(); };
  document.addEventListener('keydown', keys);
  let px = 0, py = 0, pt = 0;
  arena.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; pt = performance.now(); });
  arena.addEventListener('pointerup', (e) => { const dx = e.clientX - px, dy = e.clientY - py; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) moveTo(lane + (dx > 0 ? 1 : -1)); else if (dy < -34) jump(); else strike(); });
  pad.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-a]'); if (!t) return; e.preventDefault(); const k = t.dataset.a; if (k === 'l') moveTo(lane - 1); else if (k === 'r') moveTo(lane + 1); else if (k === 'j') jump(); else if (k === 's') strike(); else if (k === 'w') webshot(); else if (k === 'e') sense(); });
  const cdv = () => { if (!arena.isConnected) return; btnWeb.classList.toggle('cool', webCd > 0); btnWeb.querySelector('u').style.transform = 'scaleY(' + Math.max(0, Math.min(1, webCd / 5000)) + ')'; setTimeout(cdv, 100); }; cdv();
  draw(); say(PH[ph].name ? L.phase + ' ' + (ph + 1) + ': ' + PH[ph].name : who, 'phase', 1400); if (PH[0].line) pop(PH[0].line, 50, 58, 'line'); snd('growl'); requestAnimationFrame(frame);
}, (P) => {
  const e = []; if (!(P.meHp > 0)) e.push('needs meHp'); if (!P.phases || !P.phases.length) return e.concat('needs phases');
  P.phases.forEach((p, i) => { if (!(p.hp > 0)) e.push('phase ' + (i + 1) + ' needs hp'); if (!(p.warn >= 450)) e.push('phase ' + (i + 1) + ' warn must be 450 ms or more'); if (!(p.expo > 0) || !(p.gap >= 0)) e.push('phase ' + (i + 1) + ' needs expo and gap'); if (!p.pats || !p.pats.length) e.push('phase ' + (i + 1) + ' needs pats'); }); return e;
});
