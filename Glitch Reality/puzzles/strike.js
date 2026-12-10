/* strike: a timing fight. A marker sweeps a bar; press Strike while it is inside the bright zone. Each hit shrinks the zone and speeds the marker; a miss costs a heart; no hearts left resets the fight.
   game.json: puzzles.<key> = { help, foe?:"Name", hits?:5, hearts?:3, width?:26 (% of the bar), shrink?:3, speed?:1.5 (sweeps per 2 s, grows 12% per hit), zones?:[50,30,70,40] (zone centres, %), strike?:"Strike", wrongText?, noPenalty? } */
G360.panel('strike', (b, h, m, P, a) => {
  const { E, S } = a, HITS = P.hits || 5, HE = P.hearts || 3, Z = P.zones || [50, 28, 72, 40, 60], st = (S.ps[h.id] = S.ps[h.id] || { hit: 0, he: HE });
  if (P.help) b.append(E('p', 'help', P.help));
  const info = E('div', 'msg'), bar = E('div', ''), zone = E('i', ''), mark = E('u', ''), msg = E('div', 'msg'), go = a.mkConfirm(P.strike || 'Strike'), row = E('div', 'row');
  bar.style.cssText = 'position:relative;height:34px;border:3px solid var(--edge2);border-radius:10px;background:rgba(0,0,0,.4);margin:14px 0;overflow:hidden'; zone.style.cssText = 'position:absolute;top:0;bottom:0;background:var(--good2);opacity:.55'; mark.style.cssText = 'position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:var(--gold);box-shadow:0 0 8px var(--gold)';
  bar.append(zone, mark); go.style.minHeight = '64px'; go.style.width = '100%';
  const wd = () => Math.max(8, (P.width || 26) - (P.shrink || 3) * st.hit), cen = () => Z[st.hit % Z.length], spd = () => (P.speed || 1.5) * Math.pow(1.12, st.hit); let t0 = performance.now(), pos = 0, done = false;
  function lay() { zone.style.left = cen() - wd() / 2 + '%'; zone.style.width = wd() + '%'; info.innerHTML = (P.foe ? P.foe + ' | ' : '') + (P.hitLabel || 'Hits') + ' ' + st.hit + ' / ' + HITS + '  |  ' + '&#9829;'.repeat(st.he) + '<span style="opacity:.3">' + '&#9829;'.repeat(HE - st.he) + '</span>'; }
  const tick = (t) => { if (!bar.isConnected || done) return; pos = 50 - 50 * Math.cos((t - t0) / 1000 * Math.PI * spd()); mark.style.left = pos + '%'; requestAnimationFrame(tick); };
  go.onpointerdown = (e) => {
    e.preventDefault(); if (done || go.disabled) return;
    if (Math.abs(pos - cen()) <= wd() / 2) { st.hit++; msg.textContent = P.hitText || 'Hit!'; if (st.hit >= HITS) { done = true; lay(); return setTimeout(() => a.solve(h, m), 400); } lay(); return; }
    st.he--; msg.textContent = P.missText || 'Missed!'; lay(); if (st.he <= 0) { st.hit = 0; st.he = HE; lay(); a.wrong([go], msg, P.wrongText || 'Out of hearts. Start again.', { free: P.noPenalty }); a.applyLock(go, go.dataset.label); }
  };
  go.onclick = (e) => e.preventDefault(); row.append(go); b.append(info, bar, msg, row); lay(); requestAnimationFrame(tick); a.applyLock(go, go.dataset.label);
}, (P) => { const w = (P.width || 26) - (P.shrink || 3) * ((P.hits || 5) - 1); return w < 8 ? ['zone shrinks below 8% before the last hit'] : []; });
