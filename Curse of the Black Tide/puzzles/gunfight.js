/* gunfight: a turn-based flintlock duel against a boss. Both sides have health; the player can LOSE (game over screen "death") or win (the panel is solved).
   The clock is stopped while the fight runs (S.pause 'fight'). No reflexes needed: every turn the enemy SHOWS what he will do, then you choose.
   Rules: each pistol holds ONE shot. SHOOT (needs a loaded pistol) hits unless the enemy ducks. RELOAD loads your pistol. DUCK avoids his shot.
   The enemy: if loaded he FIRES (hits unless you duck) or sometimes DUCKS (never twice in a row); if empty he RELOADS. Shots and reloads happen in the same turn.
   So: shoot when he reloads, duck when he fires, reload when you are empty and he is not about to fire.
   game.json: puzzles.<key> = { help, meHp:3, foeHp:3, me:"Isla", foe:"Captain Morrow", meImg, foeImg, labels?:{...texts below} }  Health survives closing the panel. */
G360.panel('gunfight', (b, h, m, P, a) => {
  const { E, S } = a, ME = P.meHp || 3, FOE = P.foeHp || 3, who = P.foe || 'The enemy';
  const L = Object.assign({
    shoot: 'Shoot', reload: 'Reload', duck: 'Duck', shootSub: 'one shot', reloadSub: 'load it', duckSub: 'dodge his shot', loaded: 'Loaded', empty: 'Empty',
    fire: '{who} aims his pistol. He will FIRE!', reloading: '{who} is reloading. He cannot shoot.', ducking: '{who} ducks behind the chest. Your shot would miss.',
    youHit: 'You shoot and hit {who}!', youMiss: 'You shoot, but {who} is behind cover. A wasted shot.', youReload: 'You reload your pistol.', youDuck: 'You duck behind a barrel.',
    hitYou: '{who} shoots you!', dodged: 'His shot whistles over your head.', trade: 'You both fire! You hit {who}, and he hits you!', won: '{who} falls.', lost: 'You fall. The duel is lost.', yourTurn: 'Your move.' }, P.labels);
  const f = (t) => t.replace('{who}', who);
  const st = (S.ps[h.id] = S.ps[h.id] || {});
  if (st.over || st.me == null) Object.assign(st, { me: ME, foe: FOE, meL: true, foeL: true, intent: 'fire', last: '', over: false });
  if (P.help) b.append(E('p', 'help', P.help));
  const pips = (n, c, cls) => Array.from({ length: n }, (_, i) => '<i class="' + cls + (i < c ? ' on' : '') + '"></i>').join('');
  const portrait = (src) => (src ? '<img src="' + src + '" alt="">' : '');
  const bar = E('div', 'gfbars'), meB = E('div', 'gfside'), foeB = E('div', 'gfside foe');
  const arena = E('div', 'gfarena'), enemy = E('div', 'gfenemy', portrait(P.foeImg)), intent = E('div', 'gfintent'), tint = E('div', 'gfhurt');
  arena.append(enemy, intent, tint);
  const log = E('div', 'dulog gflog', '&nbsp;'), row = E('div', 'row gfctl');
  const mk = (cls, main, sub) => { const q = E('button', 'btn ' + cls, '<b>' + main + '</b><small>' + sub + '</small>'); return q; };
  const bShoot = mk('gfshoot', L.shoot, L.shootSub), bReload = mk('gfreload ghost', L.reload, L.reloadSub), bDuck = mk('gfduck ghost', L.duck, L.duckSub);
  row.append(bShoot, bReload, bDuck); bar.append(meB, foeB); b.append(bar, arena, log, row);
  const tag = (loaded) => '<em class="gfammo' + (loaded ? ' on' : '') + '">' + (loaded ? L.loaded : L.empty) + '</em>';
  const ICON = { fire: '<svg viewBox="0 0 48 48"><path d="M6 20h26l6-4v12l-6-4H22l-4 12h-8l3-12H6z" fill="currentColor"/></svg>', reload: '<svg viewBox="0 0 48 48"><path d="M24 8a16 16 0 1 0 14 9M38 6v12H26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>', duck: '<svg viewBox="0 0 48 48"><path d="M8 18h32v22H8z M8 18q16-12 32 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>' };
  const paint = () => {
    meB.innerHTML = portrait(P.meImg) + '<div><b>' + (P.me || 'You') + '</b><span class="gfpips">' + pips(ME, st.me, 'me') + '</span>' + tag(st.meL) + '</div>';
    foeB.innerHTML = portrait(P.foeImg) + '<div><b>' + who + '</b><span class="gfpips">' + pips(FOE, st.foe, 'foe') + '</span>' + tag(st.foeL) + '</div>';
    const key = st.intent === 'fire' ? 'fire' : st.intent === 'reload' ? 'reloading' : 'ducking';
    intent.className = 'gfintent ' + st.intent; intent.innerHTML = ICON[st.intent] + '<span>' + f(L[key]) + '</span>';
    arena.classList.toggle('foeduck', st.intent === 'duck');
    bShoot.disabled = busy || st.over || !st.meL; bReload.disabled = busy || st.over || st.meL; bDuck.disabled = busy || st.over;
    bShoot.classList.toggle('ghost', !st.meL); bReload.classList.toggle('ghost', st.meL); log.innerHTML = st.last || L.yourTurn;
  };
  let busy = false, prev = st.intent;
  const nextIntent = () => { if (!st.foeL) return 'reload'; if (prev === 'duck' || !st.meL || Math.random() < 0.6) return 'fire'; return 'duck'; };
  const end = (win) => {
    st.over = true; S.pause.delete('fight'); st.last = win ? f(L.won) : L.lost; paint();
    setTimeout(() => { if (!arena.isConnected) return; if (win) a.solve(h, m); else a.endScreen('death'); }, 1100);
  };
  const turn = (act) => {
    if (busy || st.over) return; busy = true; const it = st.intent; let msg = [], meHit = false, foeHit = false;
    if (act === 'shoot' && st.meL) { st.meL = false; if (it === 'duck') msg.push(f(L.youMiss)); else foeHit = true; }
    else if (act === 'reload') { st.meL = true; msg.push(L.youReload); }
    else if (act === 'duck') msg.push(L.youDuck);
    if (it === 'fire') { st.foeL = false; if (act === 'duck') msg.push(L.dodged); else meHit = true; }
    else if (it === 'reload') st.foeL = true;
    if (foeHit) { st.foe--; enemy.classList.add('hit'); setTimeout(() => enemy.classList.remove('hit'), 500); }
    if (meHit) { st.me--; tint.classList.add('on'); setTimeout(() => tint.classList.remove('on'), 600); try { a.fx.sfx('bad'); } catch (e) { } }
    if (foeHit && meHit) msg = [f(L.trade)]; else if (foeHit) msg.unshift(f(L.youHit)); else if (meHit) msg.push(f(L.hitYou));
    arena.classList.toggle('duckme', act === 'duck'); st.last = msg.join(' ');
    if (st.foe <= 0) return end(true); if (st.me <= 0) return end(false);
    prev = it; st.intent = nextIntent(); busy = true; paint();
    setTimeout(() => { busy = false; arena.classList.remove('duckme'); paint(); }, 1500);
  };
  bShoot.onclick = () => turn('shoot'); bReload.onclick = () => turn('reload'); bDuck.onclick = () => turn('duck');
  S.pause.add('fight'); paint();
  const watch = setInterval(() => { if (!arena.isConnected) { clearInterval(watch); S.pause.delete('fight'); } }, 250);
}, (P) => { const e = []; if (!(P.meHp > 0) || !(P.foeHp > 0)) e.push('needs meHp and foeHp'); return e; });
