/* battle: Wildling Battle (Fire Red style, turn based). Pick which of TWO Wildlings to send out; their types differ, so one has the type advantage over the foe and one does not. Each Wildling has 4 attacks of ITS OWN type, each with a power and limited uses (PP). The foe attacks back every turn. Type advantage doubles damage (and halves what you take); disadvantage halves your damage (and doubles what you take). You may Switch Wildlings (the foe gets a free hit); a fainted Wildling is replaced for free. Win = foe faints. Lose = both of your Wildlings faint (the battle resets and it counts as a wrong answer; with loseEndsGame:true the whole game ends on the death screen).
   game.json: puzzles.<key> = { help, scene?:["#1d2a46","#40306a"] (backdrop gradient), chart:{tide:"flame",flame:"leaf",leaf:"volt",volt:"tide"} (KEY beats VALUE), mult?:{good:2,bad:0.5},
     foe:{name,type,hp,cry?:"file name part, default = lowercase name",img?:"cut file name",form?,pattern:[0,1,0,2] (foe move order, repeats),moves:[{name,power}],enrage?:{at:0.5,mult:1.5,text}},
     team:[{id,name,type,hp,img?:"cut file name (back view)",form?,moves:[{name,power,pp}] x4}] (exactly 2),
     heal?:{item:"item id the player must hold",amount:40} (one use per battle), typeNames?, labels?:{...}, loseEndsGame?:true, wrongText?, noPenalty? }
   Damage = round(power * multiplier). Art: assets/cut/<img>.png, falls back to the drawn creature (module wild). check() proves the advantaged Wildling alone beats the foe by always using its strongest move, and that the other one alone can never win (its total possible damage is below the foe HP). Needs module "wild" first. */
(function () {
  const mulOf = (P, atk, def) => { const M = Object.assign({ good: 2, bad: 0.5 }, P.mult); return P.chart[atk] === def ? M.good : P.chart[def] === atk ? M.bad : 1; };
  const foeHit = (P, f, mon, turn, hp) => { const m = f.moves[f.pattern[turn % f.pattern.length]], en = f.enrage && hp <= f.hp * f.enrage.at ? f.enrage.mult : 1; return { m, d: Math.max(1, Math.round(m.power * en * mulOf(P, f.type, mon.type))) }; };
  G360.battleSim = (P, mon) => {   // greedy: always the strongest move with PP left; returns {won, left}
    let hp = P.foe.hp, me = mon.hp, t = 0; const pp = mon.moves.map((m) => m.pp);
    for (let i = 0; i < 200; i++) { let k = -1; mon.moves.forEach((m, j) => { if (pp[j] > 0 && (k < 0 || m.power > mon.moves[k].power)) k = j; }); if (k < 0) return { won: false, left: me }; pp[k]--; hp -= Math.round(mon.moves[k].power * mulOf(P, mon.type, P.foe.type)); if (hp <= 0) return { won: true, left: me }; me -= foeHit(P, P.foe, mon, t++, hp).d; if (me <= 0) return { won: false, left: 0 }; }
    return { won: false, left: me };
  };
  const E_ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  G360.panel('battle', (b, h, m, P, a) => {
    const { E, S, Snd } = a, TN = P.typeNames, M = Object.assign({ good: 2, bad: 0.5 }, P.mult), sleep = a.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
    const L = Object.assign({ choose: 'Who do you send out?', go: 'Go, {n}!', used: '{n} used {m}!', good: "It's super effective!", bad: "It's not very effective...", faint: '{n} fainted!', won: '{n} is calm. You win!', lost: 'Both Wildlings fainted...', fight: 'Fight', swap: 'Switch', item: 'Potion', back: 'Back', pp: 'PP', pow: 'Pow', enraged: '{n} is enraged!', heal: '{n} recovers!', sendin: 'Send out', what: 'What will {n} do?' }, P.labels);
    const cryOf = (o) => o.cry || String(o.name).toLowerCase(), cry = (o, r) => { try { Snd.cry(cryOf(o), { rate: r }); } catch (e) { } };
    const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
    const mk = () => ({ foe: P.foe.hp, t: 0, cur: -1, hp: P.team.map((x) => x.hp), pp: P.team.map((x) => x.moves.map((y) => y.pp)), dead: [false, false], pot: false, enr: false, done: false });
    const st = (S.ps[h.id] = S.ps[h.id] || mk()); let busy = false;
    if (P.help) b.append(E('p', 'help', P.help));
    const sc = P.scene || ['#2a3a5c', '#4a3a74'];
    const img = (o, w, cls) => { const i = E_('img', cls); i.src = 'assets/cut/' + o.img + '.png'; i.alt = o.name; i.style.height = w + 'px'; i.style.width = 'auto'; i.draggable = false; i.onerror = () => { const d = E_('span', cls, G360.wild(o.type, { form: o.form, w })); i.replaceWith(d); }; return i; };
    const wrap = E('div', 'btl'), scene = E_('div', 'btlscene'), foeBox = E_('div', 'btlbox foe'), meBox = E_('div', 'btlbox me'), foeSp = E_('div', 'btlsp foe'), meSp = E_('div', 'btlsp me'), fxl = E_('div', 'btlfx'), msg = E_('div', 'btlmsg'), menu = E_('div', 'btlmenu');
    scene.style.background = 'radial-gradient(ellipse at 50% 100%,rgba(255,255,255,.18),transparent 55%),linear-gradient(180deg,' + sc[0] + ',' + sc[1] + ')';
    const plat = (c) => { const p = E_('i', 'btlplat ' + c); return p; };
    foeSp.append(img(P.foe, 150)); scene.append(plat('foe'), plat('me'), foeSp, meSp, foeBox, meBox, fxl); wrap.append(scene, msg, menu); b.append(wrap);
    const bar = (v, t) => '<div class="btlbar"><u style="width:' + Math.max(0, Math.round(v / t * 100)) + '%;background:' + (v / t > .5 ? '#5fd35f' : v / t > .2 ? '#f0c030' : '#e04a3a') + '"></u></div>';
    const cur = () => P.team[st.cur];
    function boxes() {
      foeBox.innerHTML = '<b>' + P.foe.name + '</b> ' + G360.chip(P.foe.type, TN) + bar(st.foe, P.foe.hp) + '<small>HP ' + Math.max(0, st.foe) + ' / ' + P.foe.hp + '</small>';
      if (st.cur >= 0) { const c = cur(); meBox.innerHTML = '<b>' + c.name + '</b> ' + G360.chip(c.type, TN) + bar(st.hp[st.cur], c.hp) + '<small>HP ' + Math.max(0, st.hp[st.cur]) + ' / ' + c.hp + '</small>'; meBox.style.display = ''; } else meBox.style.display = 'none';
    }
    const say = async (t, ms) => { msg.textContent = t; await sleep(ms == null ? 900 : ms); };
    function setMe() { meSp.classList.remove('faint'); meSp.replaceChildren(); if (st.cur >= 0) meSp.append(img(cur(), 116)); boxes(); }
    const fxHit = async (type, fromMe, dmg, text) => {
      const col = (G360.TYPES[type] || G360.TYPES.leaf).c, from = fromMe ? meSp : foeSp, to = fromMe ? foeSp : meSp;
      from.classList.add('lunge'); await sleep(170); from.classList.remove('lunge');
      const o = E_('i', 'btlorb ' + type); o.style.cssText = 'background:radial-gradient(circle,#fff,' + col + ' 55%,transparent 72%);box-shadow:0 0 18px ' + col + ';left:' + (fromMe ? '22%' : '70%') + ';top:' + (fromMe ? '66%' : '28%'); fxl.append(o); await sleep(20);
      o.style.left = fromMe ? '72%' : '24%'; o.style.top = fromMe ? '30%' : '64%'; await sleep(330); o.remove();
      const ring = E_('i', 'btlring'); ring.style.cssText = 'border-color:' + col + ';box-shadow:0 0 16px ' + col + ';left:' + (fromMe ? '72%' : '24%') + ';top:' + (fromMe ? '30%' : '64%'); fxl.append(ring); setTimeout(() => ring.remove(), 500);
      const num = E_('i', 'btlnum', '-' + dmg); num.style.cssText = 'left:' + (fromMe ? '72%' : '24%') + ';top:' + (fromMe ? '22%' : '56%'); fxl.append(num); setTimeout(() => num.remove(), 900);
      to.classList.add('hit'); setTimeout(() => to.classList.remove('hit'), 420);
    };
    async function faintAnim(sp) { sp.classList.add('faint'); await sleep(650); }
    async function foeTurn() {
      const c = cur(), r = foeHit(P, P.foe, c, st.t, st.foe); st.t++;
      if (P.foe.enrage && !st.enr && st.foe <= P.foe.hp * P.foe.enrage.at) { st.enr = true; await say(fill(P.foe.enrage.text || L.enraged, { n: P.foe.name }), 1100); }
      await say(fill(L.used, { n: P.foe.name, m: r.m.name }), 450); const mul = mulOf(P, P.foe.type, c.type); await fxHit(P.foe.type, false, r.d);
      st.hp[st.cur] -= r.d; boxes(); await sleep(250); if (mul >= M.good) await say(L.good, 800); else if (mul <= M.bad) await say(L.bad, 800);
      if (st.hp[st.cur] <= 0) { st.hp[st.cur] = 0; st.dead[st.cur] = true; boxes(); await say(fill(L.faint, { n: c.name }), 300); await faintAnim(meSp); const nx = st.dead.findIndex((d) => !d); if (nx < 0) return 'lost'; st.cur = nx; await say(fill(L.go, { n: P.team[nx].name }), 700); setMe(); }
      return null;
    }
    async function lose() { await say(L.lost, 1100); if (!b.isConnected) return; if (P.loseEndsGame) { Object.assign(st, mk()); return a.endScreen('death'); } Object.assign(st, mk()); a.wrong([], msg, P.wrongText || 'Your Wildlings are worn out. Rest, then try again.', { free: P.noPenalty }); await sleep(300); if (b.isConnected) { foeSp.classList.remove('faint'); meSp.classList.remove('faint'); pick(); } }
    async function attack(k) {
      if (busy || st.done) return; busy = true; menu.replaceChildren(); const c = cur(), mv = c.moves[k]; st.pp[st.cur][k]--;
      await say(fill(L.used, { n: c.name, m: mv.name }), 450); const mul = mulOf(P, c.type, P.foe.type), d = Math.round(mv.power * mul); await fxHit(c.type, true, d);
      st.foe -= d; boxes(); await sleep(250); if (mul >= M.good) await say(L.good, 800); else if (mul <= M.bad) await say(L.bad, 800);
      if (!b.isConnected) return;
      if (st.foe <= 0) { st.foe = 0; st.done = true; boxes(); cry(P.foe, 0.75); await faintAnim(foeSp); await say(fill(L.won, { n: P.foe.name }), 900); busy = false; return a.solve(h, m); }
      if (await foeTurn() === 'lost') { busy = false; return lose(); } busy = false; if (b.isConnected) home();
    }
    async function swapTo(i) { if (busy) return; busy = true; menu.replaceChildren(); cry(P.team[i]); await say(fill(L.go, { n: P.team[i].name }), 500); st.cur = i; setMe(); if (await foeTurn() === 'lost') { busy = false; return lose(); } busy = false; if (b.isConnected) home(); }
    function canHeal() { return P.heal && !st.pot && S.items.includes(P.heal.item) && st.hp[st.cur] < cur().hp; }
    async function usePot() { if (busy) return; busy = true; menu.replaceChildren(); st.pot = true; const c = cur(); st.hp[st.cur] = Math.min(c.hp, st.hp[st.cur] + P.heal.amount); boxes(); await say(fill(L.heal, { n: c.name }), 800); if (await foeTurn() === 'lost') { busy = false; return lose(); } busy = false; if (b.isConnected) home(); }
    const btn = (html, cls, fn, dis) => { const e = E('button', 'opt btlbtn ' + (cls || ''), html); e.disabled = !!dis; e.onclick = fn; return e; };
    function home() {
      menu.replaceChildren(); const c = cur(); msg.textContent = fill(L.what, { n: c.name }); const g = E_('div', 'btlmoves');
      c.moves.forEach((mv, k) => { const left = st.pp[st.cur][k]; g.append(btn('<span>' + mv.name + '</span>' + G360.chip(c.type, TN) + '<small>' + L.pow + ' ' + mv.power + ' &nbsp; ' + L.pp + ' ' + left + '/' + mv.pp + '</small>', 'mv', () => attack(k), left <= 0)); });
      const row = E_('div', 'btlrow'), other = st.cur === 0 ? 1 : 0;
      row.append(btn(L.swap, 'ghost', () => swapTo(other), st.dead[other])); if (P.heal) row.append(btn(L.item + (st.pot ? ' (0)' : S.items.includes(P.heal.item) ? ' (1)' : ' (0)'), 'ghost', usePot, !canHeal()));
      menu.append(g, row);
      if (c.moves.every((_, k) => st.pp[st.cur][k] <= 0)) { msg.textContent = fill(L.nopp || '{n} has no moves left! Switch.', { n: c.name }); }
    }
    function pick() {
      menu.replaceChildren(); msg.textContent = L.choose; setMe(); const g = E_('div', 'btlpick');
      P.team.forEach((x, i) => { const c = E('button', 'opt btlcard', ''); c.append(img(x, 78, 'btlcimg')); c.insertAdjacentHTML('beforeend', '<b>' + x.name + '</b>' + G360.chip(x.type, TN) + '<small>HP ' + x.hp + '</small><small>' + x.moves.map((y) => y.name).join(', ') + '</small>'); c.onclick = async () => { if (busy) return; busy = true; st.cur = i; cry(x); await say(fill(L.go, { n: x.name }), 600); setMe(); busy = false; home(); }; g.append(c); });
      menu.append(g);
    }
    boxes(); if (st.cur < 0) { cry(P.foe); pick(); } else { setMe(); home(); }
  }, (P) => {
    const e = G360.chartCheck(P); if (e.length) return e; if ((P.team || []).length !== 2) e.push('needs exactly 2 team Wildlings'); if (!P.foe || !P.foe.moves || !P.foe.pattern) e.push('foe needs moves and pattern'); if (e.length) return e;
    P.team.forEach((t) => { if (t.moves.length !== 4) e.push(t.name + ' needs 4 moves'); });
    const mm = P.team.map((t) => mulOf(P, t.type, P.foe.type)), M = Object.assign({ good: 2, bad: 0.5 }, P.mult);
    const gi = mm.findIndex((x) => x >= M.good), bi = mm.findIndex((x) => x <= M.bad); if (gi < 0 || bi < 0) { e.push('one Wildling must have the advantage and one the disadvantage'); return e; }
    const s = G360.battleSim(P, P.team[gi]); if (!s.won) e.push('the advantaged Wildling cannot win by itself'); else if (s.left < P.team[gi].hp * 0.1) e.push('the advantaged Wildling only just survives (' + s.left + ')');
    const pot = P.team[bi].moves.reduce((q, x) => q + Math.round(x.power * mm[bi]) * x.pp, 0); if (pot >= P.foe.hp) e.push('the disadvantaged Wildling could win alone (' + pot + ' >= ' + P.foe.hp + ')'); return e;
  });
})();
