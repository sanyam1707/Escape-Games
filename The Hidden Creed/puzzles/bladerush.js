/* bladerush: a tap-and-slash defence fight. Blades, tags and bombs fly at the hero from RANDOM spots on every edge. Tap or swipe over them to cut them down. Every cut hurts the boss; every one that reaches the hero costs a heart. Three phases, faster each time. Out of hearts = the fight resets and counts as a wrong answer (lives rules of the final room apply); boss health survives closing the panel. The pause menu freezes the fight.
   game.json: puzzles.<key> = { help, foe:"Name", foeImg?:"assets/cut/x.png", meImg?:"assets/cut/y.png", meHp?:3, sprites:{ kunai:"assets/cut/kunai.png", tag:"assets/cut/paper_tag.png", bomb:"assets/cut/smoke_bomb.png" } (any subset; art must exist),
   phases?:[{ name, hp (cuts to clear), every (ms between spawns), travel (ms from edge to hero), mix:{kunai:5,tag:2,bomb:1} }], labels?:{begin,hits,phase,won,lost,again} }
   Types: kunai = 1 cut, tag = 1 cut and fast, bomb = 2 cuts and slow (it shrinks after the first). */
G360.panel('bladerush', (b, h, m, P, a) => {
  const { E, S } = a, ME = P.meHp || 3, who = P.foe || 'The boss', SP = P.sprites || {};
  const PH = P.phases || [{ name: 'Opening', hp: 6, every: 1100, travel: 2900, mix: { kunai: 1 } }, { name: 'Storm', hp: 8, every: 800, travel: 2400, mix: { kunai: 3, tag: 2, bomb: 1 } }, { name: 'Last stand', hp: 10, every: 620, travel: 2100, mix: { kunai: 3, tag: 3, bomb: 2 } }];
  const TOT = PH.reduce((s, p) => s + p.hp, 0), L = Object.assign({ begin: 'Begin', hits: 'Cuts', phase: 'Phase', won: '{who} falls back!', lost: 'The blades overwhelm you. Start again.', again: 'Try again', hint: 'Tap or swipe the blades before they reach you.' }, P.labels);
  const st = (S.ps[h.id] = S.ps[h.id] || { dealt: 0 }); st.me = ME; let over = false, running = false, live = [], last = 0, acc = 0, lastPt = null, banner = 0;
  if (P.help) b.append(E('p', 'help', P.help));
  /* HUD row: foe portrait + health bar, hearts */
  const hud = E('div', ''), foe = document.createElement('div'), bar = document.createElement('div'), fill = document.createElement('u'), hearts = E('div', ''), tag = E('div', 'msg');
  hud.style.cssText = 'display:flex;align-items:center;gap:10px;margin:2px auto 6px;max-width:520px'; foe.style.cssText = 'width:46px;height:46px;border-radius:50%;border:2px solid var(--edge2);background:var(--bg) center/cover;flex:none;overflow:hidden;position:relative';
  if (P.foeImg) { const i = document.createElement('img'); i.src = P.foeImg; i.style.cssText = 'width:100%;height:150%;object-fit:cover;object-position:50% 12%'; foe.append(i); }
  bar.style.cssText = 'flex:1;height:14px;border:2px solid var(--edge);border-radius:8px;background:rgba(0,0,0,.45);overflow:hidden'; fill.style.cssText = 'display:block;height:100%;background:linear-gradient(90deg,#b02a3a,#e0506a);transition:width .25s'; bar.append(fill);
  hearts.style.cssText = 'font-size:20px;letter-spacing:2px;color:#e0506a;white-space:nowrap'; tag.style.cssText = 'text-align:center;min-height:20px;font-size:13px;opacity:.9;margin:0';
  const col = document.createElement('div'); col.style.cssText = 'flex:1;min-width:0'; const nm = document.createElement('div'); nm.textContent = who; nm.style.cssText = 'font:700 12px var(--head);letter-spacing:.08em;margin-bottom:3px;text-transform:uppercase'; col.append(nm, bar); hud.append(foe, col, hearts);
  const arena = E('div', ''); arena.style.cssText = 'position:relative;width:100%;max-width:520px;height:min(50vh,420px);min-height:290px;margin:0 auto;border:2px solid var(--edge);border-radius:12px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:radial-gradient(circle at 50% 50%,color-mix(in srgb,var(--edge) 55%,var(--bg3)),var(--bg3) 70%,var(--bg2));transition:border-color .2s,box-shadow .2s';
  const me = document.createElement('div'); me.style.cssText = 'position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;border:3px solid var(--gold);background:var(--bg) center/cover;overflow:hidden;box-shadow:0 0 18px color-mix(in srgb,var(--gold) 35%,transparent);pointer-events:none';
  if (P.meImg) { const i = document.createElement('img'); i.src = P.meImg; i.style.cssText = 'width:100%;height:140%;object-fit:cover;object-position:50% 10%'; me.append(i); }
  const ring = document.createElement('div'); ring.style.cssText = 'position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;border:1.5px dashed color-mix(in srgb,var(--edge2) 55%,transparent);pointer-events:none'; arena.append(ring, me);
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,.55);text-align:center;padding:16px;z-index:5'; const ovT = document.createElement('div'); ovT.style.cssText = 'font-size:15px;max-width:300px'; const go = a.mkConfirm(L.begin); ov.append(ovT, go); arena.append(ov);
  b.append(hud, arena, tag);
  const need = () => { let c = 0; for (let i = 0; i < PH.length; i++) { c += PH[i].hp; if (st.dealt < c) return i; } return PH.length - 1; };
  const draw = () => { hearts.innerHTML = '&#9829;'.repeat(st.me) + '<span style="opacity:.25">' + '&#9829;'.repeat(ME - st.me) + '</span>'; fill.style.width = Math.max(0, 100 - st.dealt / TOT * 100) + '%'; const pi = need(); tag.textContent = L.phase + ' ' + (pi + 1) + ' / ' + PH.length + ' | ' + PH[pi].name + ' | ' + L.hits + ' ' + st.dealt + ' / ' + TOT; };
  const pick = (mix) => { const e = Object.entries(mix).filter(([k]) => SP[k]), t = e.reduce((s, x) => s + x[1], 0); let r = Math.random() * t; for (const [k, w] of e) { if ((r -= w) <= 0) return k; } return e[0][0]; };
  const SPEC = { kunai: { hp: 1, sz: 66, speed: 1, spin: 520 }, tag: { hp: 1, sz: 56, speed: 0.72, spin: 900 }, bomb: { hp: 2, sz: 70, speed: 1.35, spin: 160 } };
  function spawn() {
    const ph = PH[need()], kind = pick(ph.mix || { kunai: 1 }), sp = SPEC[kind], W = arena.clientWidth, H = arena.clientHeight, side = Math.floor(Math.random() * 4), r = Math.random(), pad = 30;
    const x = side === 0 ? r * W : side === 1 ? W + pad : side === 2 ? r * W : -pad, y = side === 0 ? -pad : side === 1 ? r * H : side === 2 ? H + pad : r * H;
    const el = document.createElement('img'); el.src = SP[kind]; el.draggable = false; el.style.cssText = 'position:absolute;left:0;top:0;width:' + sp.sz + 'px;height:' + sp.sz + 'px;object-fit:contain;pointer-events:none;will-change:transform;filter:drop-shadow(0 0 3px rgba(255,236,200,.95)) drop-shadow(0 0 9px rgba(255,200,120,.55))'; arena.append(el);
    live.push({ el, x0: x, y0: y, t: 0, dur: ph.travel * sp.speed, kind, hp: sp.hp, sz: sp.sz, spin: sp.spin * (Math.random() < .5 ? 1 : -1), a0: Math.random() * 360, x, y });
  }
  function place(p) { const W = arena.clientWidth, H = arena.clientHeight, e = p.t; p.x = p.x0 + (W / 2 - p.x0) * e; p.y = p.y0 + (H / 2 - p.y0) * e; p.el.style.transform = 'translate(' + (p.x - p.sz / 2) + 'px,' + (p.y - p.sz / 2) + 'px) rotate(' + (p.a0 + p.spin * e * p.dur / 1000) + 'deg) scale(' + (p.hp === 2 && p.cut ? 0.78 : 1) + ')'; }
  const slashFx = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1); if (d < 4) return; const s = document.createElement('div'); s.style.cssText = 'position:absolute;left:' + x1 + 'px;top:' + y1 + 'px;width:' + d + 'px;height:3px;transform-origin:0 50%;transform:rotate(' + Math.atan2(y2 - y1, x2 - x1) + 'rad);background:linear-gradient(90deg,transparent,#fff);border-radius:2px;opacity:.9;pointer-events:none;transition:opacity .25s;z-index:4'; arena.append(s); requestAnimationFrame(() => { s.style.opacity = '0'; }); setTimeout(() => s.remove(), 280); };
  const cutP = (p) => { p.hp--; if (p.hp > 0) { p.cut = true; return; } p.dead = true; p.el.style.transition = 'opacity .18s'; p.el.style.opacity = '0'; setTimeout(() => p.el.remove(), 200); st.dealt++; foe.style.borderColor = '#e0506a'; setTimeout(() => { foe.style.borderColor = ''; }, 150); draw(); checkPhase(); };
  function hit(x, y) { live.forEach((p) => { if (!p.dead && Math.hypot(p.x - x, p.y - y) < p.sz * 0.5 + 16) cutP(p); }); }
  function rel(e) { const r = arena.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  arena.onpointerdown = (e) => { if (!running) return; e.preventDefault(); arena.setPointerCapture(e.pointerId); const [x, y] = rel(e); lastPt = [x, y]; hit(x, y); slashFx(x - 14, y + 14, x + 14, y - 14); };
  arena.onpointermove = (e) => { if (!running || !lastPt || !(e.buttons || e.pointerType === 'touch')) return; const [x, y] = rel(e); slashFx(lastPt[0], lastPt[1], x, y); const n = Math.ceil(Math.hypot(x - lastPt[0], y - lastPt[1]) / 14); for (let i = 1; i <= n; i++) hit(lastPt[0] + (x - lastPt[0]) * i / n, lastPt[1] + (y - lastPt[1]) * i / n); lastPt = [x, y]; };
  arena.onpointerup = arena.onpointercancel = () => { lastPt = null; };
  let curPh = need();
  function checkPhase() {
    if (st.dealt >= TOT) return win(); const n = need();
    if (n !== curPh) { curPh = n; live.forEach((p) => { p.dead = true; p.el.remove(); }); live = []; running = false; banner = 1; ovT.textContent = L.phase + ' ' + (n + 1) + ': ' + PH[n].name; go.style.display = 'none'; ov.style.display = 'flex'; setTimeout(() => { if (!arena.isConnected || over) return; ov.style.display = 'none'; running = true; acc = 0; last = performance.now(); }, 1300); }
  }
  function win() { over = true; running = false; live.forEach((p) => { p.dead = true; p.el.remove(); }); live = []; ovT.textContent = L.won.replace('{who}', who); go.style.display = 'none'; ov.style.display = 'flex'; fill.style.width = '0%'; foe.style.opacity = '.45'; setTimeout(() => { if (arena.isConnected) a.solve(h, m); }, 1100); }
  function lose() {
    running = false; live.forEach((p) => { p.dead = true; p.el.remove(); }); live = []; ovT.textContent = L.lost; go.textContent = L.again; go.style.display = ''; ov.style.display = 'flex'; a.wrong([], tag, L.lost, { free: P.noPenalty });
  }
  function frame(now) {
    if (!arena.isConnected) return; if (over) return;
    if (S.pause.has('menu') || S.phase !== 'play' || !running) { last = now; return requestAnimationFrame(frame); }
    const dt = Math.min(64, now - last); last = now; acc += dt; const ph = PH[need()];
    if (acc >= ph.every) { acc = 0; spawn(); }
    live.forEach((p) => { if (p.dead) return; p.t += dt / p.dur; if (p.t >= 1) { p.dead = true; p.el.remove(); st.me--; arena.style.borderColor = '#e0506a'; arena.style.boxShadow = 'inset 0 0 24px rgba(224,80,106,.55)'; setTimeout(() => { arena.style.borderColor = ''; arena.style.boxShadow = ''; }, 220); draw(); if (st.me <= 0 && running) { lose(); } } else place(p); });
    live = live.filter((p) => !p.dead); requestAnimationFrame(frame);
  }
  let loop = false; go.onclick = (e) => { e.preventDefault(); if (over) return; st.me = ME; ov.style.display = 'none'; running = true; acc = 0; last = performance.now(); draw(); if (!loop) { loop = true; requestAnimationFrame(frame); } };
  ovT.textContent = L.hint; draw();
}, (P) => { const e = []; if (!P.sprites || !Object.keys(P.sprites).length) e.push('sprites needed'); (P.phases || []).forEach((p, i) => { if (!p.hp || !p.every || !p.travel) e.push('phase ' + (i + 1) + ' needs hp, every, travel'); }); return e; });
