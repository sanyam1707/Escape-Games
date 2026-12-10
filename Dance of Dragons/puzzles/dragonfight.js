/* dragonfight: real-time aerial dragon duel (free flight, not lanes). Drag to fly your dragon anywhere in the lower sky; it breathes fire on its own.
   The boss telegraphs every attack (mouth glow + warnings) then fires: aimed fireballs, fans, meteor rain, rings, flame walls with a gap, flame beams.
   After each attack the boss is OPEN (double damage). Close calls (grazes) and ember orbs charge SKYFIRE, a big beam that also clears fire and shields you.
   Three phases, faster each time. The player can LOSE (endScreens.death) or win (the panel is solved). Health survives closing the panel.
   game.json: puzzles.<key> = { help, me, foe, meImg, foeImg, bg?:"assets/rooms/room4.webp", meHp:5, phases:[{name, hp, spd?:1, gap:ms, expo:ms, pats:["aimed","fan","rain","ring","sweep","beam"], line?}], labels? } */
G360.panel('dragonfight', (b, h, m, P, a) => {
  const { E, S } = a, PH = P.phases, ME = P.meHp || 5, TOT = PH.reduce((s, p) => s + p.hp, 0), who = P.foe || 'The boss';
  const L = Object.assign({ phase: 'PHASE', sky: 'SKYFIRE', open: 'OPEN!', close: 'CLOSE CALL!', heal: '+1', won: '{who} falls!', lost: 'You fall.', hint: 'Drag to fly. Your dragon breathes fire by itself. Dodge the fire and hit him when he is OPEN.', skyOn: 'SKYFIRE!' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || {});
  if (st.over || st.me == null) Object.assign(st, { me: ME, foe: TOT, sky: 0, over: false });
  if (P.help) b.append(E('p', 'help', P.help));
  /* ---------- sound: tiny synth ---------- */
  let AC = null; const AX = () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } };
  const on = () => { try { return a.Snd.soundOn !== false; } catch (e) { return true; } };
  const tone = (type, f0, f1, dur, vol, delay) => { if (!on()) return; const c = AX(); if (!c) return; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02); };
  const noise = (dur, ft, f0, f1, vol) => { if (!on()) return; const c = AX(); if (!c) return; const t = c.currentTime, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = ft; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); };
  const lastSnd = {}; const SFX = {
    warn: () => tone('square', 420, 700, 0.18, 0.04), spit: () => { noise(0.22, 'bandpass', 2200, 400, 0.14); tone('sawtooth', 200, 70, 0.2, 0.05); },
    hit: () => { noise(0.1, 'lowpass', 1400, 200, 0.18); tone('sine', 150, 60, 0.12, 0.2); }, crit: () => { noise(0.2, 'highpass', 3000, 800, 0.22); tone('sawtooth', 320, 90, 0.22, 0.1); },
    hurt: () => { noise(0.3, 'lowpass', 1800, 100, 0.4); tone('square', 200, 55, 0.3, 0.14); }, boom: () => { noise(0.9, 'lowpass', 700, 40, 0.5); tone('sine', 90, 28, 0.9, 0.45); },
    roar: () => { tone('sawtooth', 130, 45, 0.7, 0.2); noise(0.6, 'lowpass', 600, 90, 0.2); }, orb: () => { tone('sine', 660, 990, 0.14, 0.1); tone('sine', 990, 1320, 0.18, 0.1, 0.08); },
    sky: () => { tone('sine', 90, 40, 0.9, 0.3); tone('sawtooth', 200, 1100, 0.8, 0.06); }, ready: () => { tone('sine', 700, 1050, 0.2, 0.1); }, graze: () => tone('triangle', 900, 1500, 0.07, 0.05)
  };
  const snd = (k, gap) => { const n = performance.now(); if (gap && n - (lastSnd[k] || 0) < gap) return; lastSnd[k] = n; try { SFX[k](); } catch (e) { } };
  /* ---------- DOM ---------- */
  const wrap = E('div', 'dfwrap'), arena = E('div', 'dfarena'), cv = E('canvas', 'dfcv'), ctx = cv.getContext('2d');
  arena.innerHTML = (P.bg ? '<div class="dfbg" style="background-image:url(' + P.bg + ')"></div>' : '<div class="dfbg plain"></div>') + '<div class="dfglow"></div>';
  arena.append(cv);
  const hud = E('div', 'dfhud', '<div class="dfboss"><b></b><span class="dfbar"></span></div><div class="dfme"><span class="dfhearts"></span></div>'), banner = E('div', 'dfbanner'), fxl = E('div', 'dffx'), hurt = E('div', 'dfhurt'), vig = E('div', 'dfvig');
  arena.append(fxl, hud, banner, vig, hurt);
  const padBtn = E('button', 'btn dfsky', '<i class="dffill"></i><span>' + L.sky + '</span>'), pad = E('div', 'dfpad'), hint = E('small', 'dfhint', L.hint);
  pad.append(padBtn, hint); wrap.append(arena, pad); b.append(wrap);
  const $q = (s) => arena.querySelector(s), bossBar = $q('.dfbar'), bossName = $q('.dfboss b'), hearts = $q('.dfhearts'), fill = padBtn.querySelector('.dffill');
  const img = (src) => { if (!src) return null; const i = new Image(); i.src = src; return i; }, meI = img(P.meImg), foeI = img(P.foeImg);
  /* ---------- state ---------- */
  let W = 360, H = 520, dpr = 1, over = false, t = 0, px = 0, py = 0, tx = 0, ty = 0, inv = 0, boltT = 0, orbT = 5000, sk = 0, skT = 0, hitFlash = 0, shk = 0, dying = 0;
  let bossState = 'intro', bossT = 1800, bossHp = 0, bx = 0, by = 0, queue = [], cur = null, openT = 0, mouth = 0, deadT = 0;
  const bolts = [], shots = [], parts = [], rings = [], orbs = [], hazards = [], streaks = [];
  const phaseOf = () => { let left = TOT - st.foe, i = 0; while (i < PH.length - 1 && left >= PH[i].hp) { left -= PH[i].hp; i++; } return i; };
  let ph = phaseOf(); const rnd = Math.random, pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const size = () => { const r = arena.getBoundingClientRect(); if (!r.width) return; if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1 || !cv.width) { W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; if (!px) { px = tx = W / 2; py = ty = H * 0.8; } } };
  size();
  const draw = () => {
    const p = PH[phaseOf()];
    bossName.textContent = who + '  /  ' + L.phase + ' ' + (phaseOf() + 1) + (p.name ? ': ' + p.name : '');
    bossBar.innerHTML = PH.map((q, i) => { const bs = PH.slice(0, i).reduce((s, x) => s + x.hp, 0), f = Math.max(0, Math.min(q.hp, st.foe - bs)); return '<i style="flex:' + q.hp + '"><u style="width:' + (100 * f / q.hp) + '%"></u></i>'; }).join('');
    hearts.innerHTML = Array.from({ length: ME }, (_, i) => '<i class="' + (i < st.me ? 'on' : '') + '"></i>').join('');
    fill.style.width = st.sky + '%'; padBtn.disabled = !(st.sky >= 100 && skT <= 0); padBtn.classList.toggle('rdy', st.sky >= 100 && skT <= 0);
  };
  const say = (txt, cls, ms) => { banner.className = 'dfbanner on ' + (cls || ''); banner.textContent = txt; clearTimeout(say.t); say.t = setTimeout(() => { banner.className = 'dfbanner'; }, ms || 1000); };
  const pop = (txt, x, y, cls) => { const e = E('div', 'dfpop ' + (cls || ''), txt); e.style.left = x + 'px'; e.style.top = y + 'px'; fxl.append(e); setTimeout(() => e.remove(), 900); };
  const burst = (x, y, n, cols, sp, life, size0, add) => { for (let i = 0; i < n && parts.length < 420; i++) { const an = rnd() * 6.283, v = (0.3 + rnd()) * sp; parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: life * (0.6 + rnd() * 0.6), max: life, s: size0 * (0.6 + rnd() * 0.8), c: pick(cols), add: add !== false, g: 0 }); } };
  const ring = (x, y, max, col, life) => rings.push({ x, y, r: 4, max, life: life || 0.6, t: 0, c: col || '#ffb23a' });
  const addShot = (x, y, vx, vy, r, kind) => { shots.push({ x, y, vx, vy, r, kind: kind || 'fire', gr: false, a: 0 }); };
  /* ---------- boss attack patterns: each pushes timed spawns into the queue ---------- */
  const U = () => W / 360;
  const q = (at, fn) => queue.push({ at, fn });
  const PAT = {
    aimed: (p, k) => { const n = 3 + k, sp = (0.5 + 0.06 * k) * H * (p.spd || 1); for (let i = 0; i < n; i++) q(300 + i * 360 / (p.spd || 1), () => { const dx = px - bx, dy = py - (by + H * 0.1), d = Math.hypot(dx, dy) || 1; addShot(bx, by + H * 0.1, dx / d * sp, dy / d * sp, 10 * U()); snd('spit', 120); }); return 700 + n * 360; },
    fan: (p, k) => { const n = 5 + k * 2, sp = 0.4 * H * (p.spd || 1); q(300, () => { for (let i = 0; i < n; i++) { const an = Math.PI / 2 + (i - (n - 1) / 2) * (1.7 / (n - 1)); addShot(bx, by + H * 0.1, Math.cos(an) * sp, Math.sin(an) * sp, 9 * U()); } snd('spit'); }); if (k > 0) q(1000, () => { for (let i = 0; i < n - 1; i++) { const an = Math.PI / 2 + (i - (n - 2) / 2) * (1.7 / (n - 1)) + 0.1; addShot(bx, by + H * 0.1, Math.cos(an) * sp, Math.sin(an) * sp, 9 * U()); } snd('spit'); }); return 1400; },
    rain: (p, k) => { const n = 6 + k * 2; for (let i = 0; i < n; i++) q(200 + i * 260, () => { const x = W * (0.08 + rnd() * 0.84); hazards.push({ k: 'warn', x, t: 0, dur: 0.75 / (p.spd || 1) }); setTimeout(() => { if (!over && arena.isConnected) { addShot(x, -20, 0, 1.15 * H * (p.spd || 1), 12 * U(), 'meteor'); } }, 750 / (p.spd || 1)); }); return 400 + n * 260 + 800; },
    ring: (p, k) => { const n = 12 + k * 3, sp = 0.3 * H * (p.spd || 1); for (let r = 0; r < 2 + (k > 0 ? 1 : 0); r++) q(300 + r * 650, () => { const off = rnd() * 6.283; for (let i = 0; i < n; i++) { const an = off + i * 6.283 / n; addShot(bx, by + H * 0.08, Math.cos(an) * sp, Math.sin(an) * sp + 12, 8 * U()); } ring(bx, by + H * 0.08, 70 * U(), '#ff7a30', 0.5); snd('spit'); }); return 1300 + k * 650; },
    sweep: (p, k) => { const n = 1 + (k > 0 ? 1 : 0) + (k > 1 ? 1 : 0); for (let i = 0; i < n; i++) q(300 + i * 1500, () => { const gw = Math.max(0.26 * W - k * 0.02 * W, 0.2 * W), gx = gw / 2 + 0.05 * W + rnd() * (W * 0.9 - gw); hazards.push({ k: 'wall', y: -30, gx, gw, v: 0.3 * H * (p.spd || 1), h: 0.07 * H }); snd('warn'); }); return 300 + n * 1500 + 1200; },
    beam: (p, k) => { const n = 2 + k; for (let i = 0; i < n; i++) q(200 + i * 500, () => { const x = i === 0 ? px : W * (0.1 + rnd() * 0.8); hazards.push({ k: 'beam', x, t: 0, warn: 0.95 / (p.spd || 1), dur: 0.55, w: 0.15 * W }); snd('warn'); }); return 300 + n * 500 + 1500; }
  };
  const nextAttack = () => { const p = PH[phaseOf()], k = phaseOf(); let name = pick(p.pats); if (name === (cur && cur.name) && p.pats.length > 1) name = pick(p.pats); queue = []; const dur = PAT[name](p, k); cur = { name, dur }; bossState = 'tele'; bossT = 650; mouth = 1; snd('warn'); };
  /* ---------- actions ---------- */
  const hurtMe = () => {
    if (inv > 0 || over || skT > 0) return; st.me--; inv = 1.6; hurt.classList.remove('on'); void hurt.offsetWidth; hurt.classList.add('on'); snd('hurt'); shk = 0.25; burst(px, py, 26, ['#ff5a2a', '#ffb23a', '#fff0b8'], 220 * U(), 0.6, 4 * U()); ring(px, py, 60 * U(), '#ff6a2a', 0.5); draw();
    if (st.me <= 0) { over = true; st.over = true; S.pause.delete('fight'); say(L.lost, 'lose', 1500); burst(px, py, 60, ['#ff5a2a', '#ffb23a'], 300 * U(), 1, 5 * U()); setTimeout(() => { if (arena.isConnected) a.endScreen('death'); }, 1300); }
  };
  const gainSky = (v) => { const was = st.sky; st.sky = Math.min(100, st.sky + v); if (was < 100 && st.sky >= 100) { snd('ready'); say(L.sky + ' READY', 'sky', 900); } draw(); };
  const skyfire = () => { if (over || st.sky < 100 || skT > 0) return; st.sky = 0; skT = 2.2; snd('sky'); say(L.skyOn, 'sky', 1100); ring(px, py, 120 * U(), '#fff0b8', 0.7); draw(); };
  const hitBoss = (dmg, x, y) => {
    if (over || bossState === 'intro' || bossState === 'phase' || deadT) return; const ex = bossState === 'open' ? 2 : 1, d = dmg * ex;
    st.foe = Math.max(0, st.foe - d); hitFlash = 0.1; burst(x, y, ex > 1 ? 5 : 2, ex > 1 ? ['#ffd84a', '#fff'] : ['#ffb23a', '#fff0b8'], 130 * U(), 0.35, 3 * U()); if (skT <= 0) gainSky(ex > 1 ? 1.4 : 0.9); snd(ex > 1 ? 'crit' : 'hit', 90);
    if (ex > 1 && rnd() < 0.18) pop('-' + Math.round(d * 6), x, y - 20, 'crit');
    if (st.foe <= 0) return win(); const np = phaseOf(); if (np !== ph) return phaseUp(np); if (!hitBoss.tick || t - hitBoss.tick > 0.12) { hitBoss.tick = t; draw(); }
  };
  const win = () => {
    over = true; st.over = true; deadT = 0.001; S.pause.delete('fight'); shots.length = 0; hazards.length = 0; snd('boom'); say(L.won.replace('{who}', who), 'win', 1700);
    for (let k = 0; k < 7; k++) setTimeout(() => { if (!arena.isConnected) return; const x = bx + (rnd() - 0.5) * W * 0.5, y = by + (rnd() - 0.3) * H * 0.2; burst(x, y, 34, ['#ffb23a', '#ff5a2a', '#fff0b8'], 260 * U(), 0.9, 5 * U()); ring(x, y, 90 * U(), '#ffb23a', 0.7); snd('boom'); }, k * 230);
    draw(); setTimeout(() => { if (arena.isConnected) a.solve(h, m); }, 2000);
  };
  const phaseUp = (np) => { ph = np; bossState = 'phase'; bossT = 2200; queue = []; hazards.length = 0; shots.forEach((s) => burst(s.x, s.y, 4, ['#ffb23a'], 90 * U(), 0.4, 3 * U())); shots.length = 0; snd('roar'); [0, 260, 520].forEach((d) => setTimeout(() => ring(bx, by + H * 0.08, W * 0.8, '#ff8a30', 0.9), d)); say(L.phase + ' ' + (np + 1) + (PH[np].name ? ': ' + PH[np].name : ''), 'phase', 1900); if (PH[np].line) pop(PH[np].line, W / 2, H * 0.58, 'line'); hitFlash = 0.3; draw(); };
  /* ---------- loop ---------- */
  let last = performance.now(), keysDown = {};
  const hurtBoxBoss = (x, y) => { const rx = W * 0.22, ry = H * 0.14, dx = (x - bx) / rx, dy = (y - (by + H * 0.03)) / ry; return dx * dx + dy * dy <= 1; };
  const frame = (now) => {
    if (!arena.isConnected) return cleanup();
    if (S.pause.has('menu') || S.phase !== 'play') { last = now; requestAnimationFrame(frame); return; }
    const rdt = Math.min(50, now - last); last = now; const dt = rdt / 1000; t += dt; size(); const u = U();
    /* player */
    if (!over) {
      const kx = (keysDown.ArrowRight || keysDown.d ? 1 : 0) - (keysDown.ArrowLeft || keysDown.a ? 1 : 0), ky = (keysDown.ArrowDown || keysDown.s ? 1 : 0) - (keysDown.ArrowUp || keysDown.w ? 1 : 0); tx += kx * W * 0.9 * dt; ty += ky * H * 0.8 * dt;
      tx = Math.max(W * 0.07, Math.min(W * 0.93, tx)); ty = Math.max(H * 0.3, Math.min(H * 0.92, ty)); const k = 1 - Math.pow(0.0004, dt); px += (tx - px) * k; py += (ty - py) * k;
      inv -= dt; skT -= dt; hitFlash -= dt; shk -= dt; if (skT > 0) { sk = skT; } else if (skT < 0 && skT > -1) { skT = -1; draw(); }
      boltT -= dt; if (boltT <= 0 && bossState !== 'intro') { boltT = skT > 0 ? 0.09 : 0.17; bolts.push({ x: px - 9 * u, y: py - 30 * u, vy: -1.5 * H }, { x: px + 9 * u, y: py - 30 * u, vy: -1.5 * H }); }
      if (rnd() < 0.7) parts.push({ x: px + (rnd() - 0.5) * 18 * u, y: py + 20 * u, vx: (rnd() - 0.5) * 30, vy: 60 + rnd() * 60, life: 0.5, max: 0.5, s: 3.5 * u, c: pick(['#ffb23a', '#ff6a2a', '#fff0b8']), add: true, g: 0 });
    }
    /* boss ai */
    const p = PH[Math.min(ph, PH.length - 1)], spd = p.spd || 1;
    bx = W / 2 + Math.sin(t * 0.7 * spd) * W * 0.2; by = H * 0.2 + Math.sin(t * 1.3) * H * 0.012 + (deadT ? deadT * H * 0.12 : 0);
    if (!over) {
      bossT -= rdt;
      if (bossState === 'intro' || bossState === 'phase') { if (bossT <= 0) { bossState = 'idle'; bossT = 600; } }
      else if (bossState === 'idle') { if (bossT <= 0) nextAttack(); }
      else if (bossState === 'tele') { if (bossT <= 0) { bossState = 'attack'; bossT = cur.dur; cur.t0 = t; mouth = 0.4; } }
      else if (bossState === 'attack') { mouth = Math.max(0, mouth - dt); const el = (t - cur.t0) * 1000; while (queue.length && queue[0].at <= el) queue.shift().fn(); if (bossT <= 0 && !queue.length) { bossState = 'open'; bossT = p.expo; say(L.open, 'open', 700); snd('ready'); } else if (bossT <= -3000) { queue.length = 0; } }
      else if (bossState === 'open') { if (bossT <= 0) { bossState = 'idle'; bossT = p.gap; } }
      queue.sort((x, y) => x.at - y.at);
    } else if (deadT) deadT += dt;
    /* player bolts */
    for (let i = bolts.length - 1; i >= 0; i--) { const o = bolts[i]; o.y += o.vy * dt; if (o.y < -20) { bolts.splice(i, 1); continue; } if (!deadT && hurtBoxBoss(o.x, o.y)) { bolts.splice(i, 1); hitBoss(1, o.x, o.y); } }
    /* skyfire beam */
    if (skT > 0 && !over) { const bw = 0.15 * W; if (!deadT && Math.abs(bx - px) < bw / 2 + W * 0.2 && py > by) hitBoss(0.5 * dt * 60 * 0.28, px, by + H * 0.12); for (let i = shots.length - 1; i >= 0; i--) if (Math.abs(shots[i].x - px) < bw / 2 + shots[i].r && shots[i].y < py) { burst(shots[i].x, shots[i].y, 6, ['#ffd070', '#fff'], 100 * u, 0.4, 3 * u); shots.splice(i, 1); } }
    /* enemy shots */
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt; if (s.y > H + 30 || s.y < -60 || s.x < -40 || s.x > W + 40) { shots.splice(i, 1); continue; }
      if (rnd() < 0.5 && parts.length < 400) parts.push({ x: s.x, y: s.y, vx: -s.vx * 0.05, vy: -s.vy * 0.05, life: 0.35, max: 0.35, s: s.r * 0.7, c: '#ff7a2a', add: true, g: 0 });
      const d = Math.hypot(s.x - px, s.y - py), core = 11 * u + s.r * 0.55;
      if (!over && d < core && inv <= 0 && skT <= 0) { shots.splice(i, 1); burst(s.x, s.y, 10, ['#ffb23a', '#fff0b8'], 140 * u, 0.4, 3 * u); hurtMe(); continue; }
      if (!s.gr && d < core + 26 * u && d > core && inv <= 0 && !over) { s.gr = true; gainSky(5); snd('graze', 80); if (rnd() < 0.4) pop(L.close, px, py - 40 * u, 'good'); burst(px, py, 4, ['#fff0b8'], 90 * u, 0.3, 2.5 * u); }
    }
    /* hazards */
    for (let i = hazards.length - 1; i >= 0; i--) {
      const z = hazards[i];
      if (z.k === 'warn') { z.t += dt; if (z.t > z.dur) hazards.splice(i, 1); }
      else if (z.k === 'wall') { z.y += z.v * dt; if (z.y > H + 40) { hazards.splice(i, 1); continue; } if (!over && inv <= 0 && skT <= 0 && Math.abs(py - z.y) < z.h / 2 + 10 * u && (px < z.gx - z.gw / 2 || px > z.gx + z.gw / 2)) hurtMe(); }
      else if (z.k === 'beam') { z.t += dt; if (z.t > z.warn + z.dur) { hazards.splice(i, 1); continue; } if (z.t > z.warn && !z.fired) { z.fired = true; snd('boom'); burst(z.x, by + H * 0.1, 18, ['#ffb23a', '#fff0b8'], 200 * u, 0.5, 4 * u); } if (z.t > z.warn && !over && inv <= 0 && skT <= 0 && Math.abs(px - z.x) < z.w / 2 - 4 * u) hurtMe(); }
    }
    /* orbs */
    if (!over && bossState !== 'intro' && bossState !== 'phase') { orbT -= rdt; if (orbT <= 0) { orbT = 6500 + rnd() * 3500; orbs.push({ x: W * (0.12 + rnd() * 0.76), y: -10, heal: st.me < ME && rnd() < 0.55, ph: rnd() * 6 }); } }
    for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; o.y += 0.2 * H * dt; o.x += Math.sin(t * 2 + o.ph) * 14 * dt; if (o.y > H + 20) { orbs.splice(i, 1); continue; } if (!over && Math.hypot(o.x - px, o.y - py) < 30 * u) { orbs.splice(i, 1); snd('orb'); burst(o.x, o.y, 14, o.heal ? ['#7fe0a8', '#fff'] : ['#ffd070', '#fff'], 130 * u, 0.5, 3 * u); if (o.heal && st.me < ME) { st.me++; pop(L.heal, px, py - 40 * u, 'good'); draw(); } else gainSky(30); } }
    /* ambient */
    if (streaks.length < 18) streaks.push({ x: rnd() * W, y: -40, v: (0.5 + rnd()) * H, l: 30 + rnd() * 60, a: 0.08 + rnd() * 0.12 });
    for (let i = streaks.length - 1; i >= 0; i--) { streaks[i].y += streaks[i].v * dt; if (streaks[i].y > H + 80) streaks.splice(i, 1); }
    for (let i = parts.length - 1; i >= 0; i--) { const o = parts[i]; o.life -= dt; if (o.life <= 0) { parts.splice(i, 1); continue; } o.x += o.vx * dt; o.y += o.vy * dt; o.vy += o.g * dt; }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; if (r.t > r.life) rings.splice(i, 1); }
    render(u); requestAnimationFrame(frame);
  };
  /* ---------- drawing ---------- */
  const glowDot = (x, y, r, c1, c2) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c1); g.addColorStop(0.4, c2); g.addColorStop(1, 'rgba(255,60,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); };
  const render = (u) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    if (shk > 0) ctx.translate((rnd() - 0.5) * 6, (rnd() - 0.5) * 6);
    streaks.forEach((s) => { ctx.strokeStyle = 'rgba(255,220,180,' + s.a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y + s.l); ctx.stroke(); });
    /* boss */
    if (foeI && foeI.complete && foeI.naturalWidth) {
      const bw = W * 0.92, bh = bw * foeI.naturalHeight / foeI.naturalWidth, x = bx - bw / 2, y = by - bh * 0.42; ctx.save(); if (deadT) ctx.globalAlpha = Math.max(0, 1 - deadT * 0.55);
      ctx.shadowColor = bossState === 'open' ? 'rgba(255,230,120,.9)' : 'rgba(255,90,30,.6)'; ctx.shadowBlur = (bossState === 'open' ? 30 : 16) * u; ctx.drawImage(foeI, x, y, bw, bh); ctx.shadowBlur = 0;
      if (hitFlash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.7, hitFlash * 6); ctx.drawImage(foeI, x, y, bw, bh); }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    if (mouth > 0 || bossState === 'tele') { const k = bossState === 'tele' ? 1 - Math.max(0, bossT) / 650 : mouth; glowDot(bx, by + H * 0.1, (28 + 40 * k) * u, 'rgba(255,246,200,' + (0.4 + k * 0.6) + ')', 'rgba(255,170,40,' + (0.3 + k * 0.5) + ')'); }
    if (bossState === 'open') glowDot(bx, by + H * 0.06, 44 * u * (1 + Math.sin(t * 14) * 0.08), 'rgba(255,255,220,.85)', 'rgba(255,190,50,.5)');
    /* hazards */
    hazards.forEach((z) => {
      if (z.k === 'warn') { const a = 0.25 + 0.5 * (z.t / z.dur); ctx.strokeStyle = 'rgba(255,120,40,' + a + ')'; ctx.lineWidth = 3 * u; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(z.x, 0); ctx.lineTo(z.x, H); ctx.stroke(); ctx.setLineDash([]); glowDot(z.x, 12, 16 * u, 'rgba(255,240,180,' + a + ')', 'rgba(255,100,20,' + a * 0.6 + ')'); }
      else if (z.k === 'wall') { const L0 = z.gx - z.gw / 2, R0 = z.gx + z.gw / 2, y0 = z.y - z.h / 2; const g = ctx.createLinearGradient(0, y0, 0, y0 + z.h); g.addColorStop(0, 'rgba(255,90,20,.1)'); g.addColorStop(0.5, 'rgba(255,200,80,.95)'); g.addColorStop(1, 'rgba(255,90,20,.1)'); ctx.fillStyle = g; ctx.fillRect(0, y0, L0, z.h); ctx.fillRect(R0, y0, W - R0, z.h); for (let x = 0; x < W; x += 14 * u) { if (x > L0 - 8 && x < R0) continue; glowDot(x, z.y + Math.sin(t * 12 + x) * 4, 10 * u, 'rgba(255,240,180,.8)', 'rgba(255,120,30,.5)'); } ctx.strokeStyle = 'rgba(120,255,170,.85)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.strokeRect(L0, y0 - 2, R0 - L0, z.h + 4); ctx.setLineDash([]); }
      else if (z.k === 'beam') { if (z.t < z.warn) { const a = 0.15 + 0.5 * (z.t / z.warn); ctx.fillStyle = 'rgba(255,100,30,' + a * 0.5 + ')'; ctx.fillRect(z.x - z.w / 2, 0, z.w, H); ctx.strokeStyle = 'rgba(255,200,120,' + a + ')'; ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.strokeRect(z.x - z.w / 2, 0, z.w, H); ctx.setLineDash([]); } else { const f = 1 - (z.t - z.warn) / z.dur; for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(255,' + (120 + k * 55) + ',' + (30 + k * 60) + ',' + (0.5 + k * 0.2) * f + ')'; const w = z.w * (1 - k * 0.3) * (0.9 + Math.sin(t * 40 + k) * 0.08); ctx.fillRect(z.x - w / 2, by + H * 0.08, w, H); } } }
    });
    /* enemy shots */
    shots.forEach((s) => { if (s.kind === 'meteor') { glowDot(s.x, s.y - 20 * u, s.r * 3.6, 'rgba(255,200,120,.6)', 'rgba(255,80,20,.4)'); } glowDot(s.x, s.y, s.r * 2.3, 'rgba(255,255,230,1)', 'rgba(255,150,40,.8)'); });
    /* orbs */
    orbs.forEach((o) => { const c1 = o.heal ? 'rgba(220,255,235,1)' : 'rgba(255,246,200,1)', c2 = o.heal ? 'rgba(90,230,150,.7)' : 'rgba(255,170,40,.7)'; glowDot(o.x, o.y, 22 * u * (1 + Math.sin(t * 8 + o.ph) * 0.1), c1, c2); });
    /* player bolts */
    bolts.forEach((o) => { const g = ctx.createLinearGradient(o.x, o.y, o.x, o.y + 40 * u); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.4, 'rgba(255,170,40,.8)'); g.addColorStop(1, 'rgba(255,60,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(o.x, o.y + 14 * u, 4.5 * u, 20 * u, 0, 0, 6.283); ctx.fill(); });
    /* skyfire beam */
    if (skT > 0) { const a = Math.min(1, skT * 2); for (let k = 0; k < 3; k++) { const w = (0.16 - k * 0.045) * W * (0.92 + Math.sin(t * 30 + k) * 0.08); ctx.fillStyle = k === 2 ? 'rgba(255,255,235,' + a + ')' : 'rgba(255,' + (150 + k * 50) + ',' + (30 + k * 40) + ',' + 0.6 * a + ')'; ctx.fillRect(px - w / 2, 0, w, py - 10 * u); } glowDot(px, py - 20 * u, 60 * u, 'rgba(255,255,230,.9)', 'rgba(255,160,40,.5)'); }
    ctx.globalCompositeOperation = 'source-over';
    /* player dragon */
    if (meI && meI.complete && meI.naturalWidth && !(over && st.me <= 0)) {
      const mw = W * 0.36, mh = mw * meI.naturalHeight / meI.naturalWidth, flap = 1 + Math.sin(t * 16) * 0.04; ctx.save(); ctx.translate(px, py); if (inv > 0 && Math.floor(inv * 14) % 2) ctx.globalAlpha = 0.35; ctx.rotate(Math.max(-0.25, Math.min(0.25, (tx - px) / W * 1.4)));
      ctx.shadowColor = skT > 0 ? 'rgba(255,240,160,1)' : 'rgba(255,140,40,.8)'; ctx.shadowBlur = (skT > 0 ? 30 : 14) * u; ctx.scale(flap, 1); ctx.filter = 'brightness(1.2) saturate(1.15)'; ctx.drawImage(meI, -mw / 2, -mh * 0.55, mw, mh); ctx.restore();
    }
    /* particles + rings */
    ctx.globalCompositeOperation = 'lighter';
    parts.forEach((o) => { const a = Math.max(0, o.life / o.max); ctx.globalAlpha = a; ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, Math.max(0.5, o.s * a), 0, 6.283); ctx.fill(); }); ctx.globalAlpha = 1;
    rings.forEach((r) => { const k = r.t / r.life; ctx.strokeStyle = r.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, 4 + (r.max - 4) * k, 0, 6.283); ctx.stroke(); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
  /* ---------- input ---------- */
  const cleanup = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); S.pause.delete('fight'); };
  const kd = (e) => { if (!arena.isConnected) return; keysDown[e.key] = true; if (e.key === ' ' || e.key === 'e' || e.key === 'Enter') { e.preventDefault(); skyfire(); } if (e.key.startsWith('Arrow')) e.preventDefault(); };
  const ku = (e) => { delete keysDown[e.key]; };
  document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  let drag = null;
  arena.addEventListener('pointerdown', (e) => { const r = arena.getBoundingClientRect(); drag = { ox: px - (e.clientX - r.left), oy: py - (e.clientY - r.top) }; arena.setPointerCapture && arena.setPointerCapture(e.pointerId); });
  arena.addEventListener('pointermove', (e) => { if (!drag || over) return; const r = arena.getBoundingClientRect(); tx = e.clientX - r.left + drag.ox; ty = e.clientY - r.top + drag.oy; tx = Math.max(W * 0.07, Math.min(W * 0.93, tx)); ty = Math.max(H * 0.3, Math.min(H * 0.92, ty)); });
  const up = () => { drag = null; }; arena.addEventListener('pointerup', up); arena.addEventListener('pointercancel', up);
  padBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); skyfire(); });
  draw(); say(PH[ph].name ? L.phase + ' ' + (ph + 1) + ': ' + PH[ph].name : who, 'phase', 1500); if (PH[0].line) pop(PH[0].line, W / 2, H * 0.58, 'line'); snd('roar'); requestAnimationFrame(frame);
}, (P) => {
  const e = []; if (!(P.meHp > 0)) e.push('needs meHp'); if (!P.phases || !P.phases.length) return e.concat('needs phases');
  const ok = ['aimed', 'fan', 'rain', 'ring', 'sweep', 'beam'];
  P.phases.forEach((p, i) => { if (!(p.hp > 0)) e.push('phase ' + (i + 1) + ' needs hp'); if (!(p.expo > 0) || !(p.gap >= 0)) e.push('phase ' + (i + 1) + ' needs expo and gap'); if (!p.pats || !p.pats.length || p.pats.some((x) => ok.indexOf(x) < 0)) e.push('phase ' + (i + 1) + ' pats must be from ' + ok.join(',')); }); return e;
});
