/* clash: a fight of stances. The foe shows a TELL before each attack; the player picks the stance that beats the move that tell means. Counter hits it, a wrong stance hurts you, same stance bounces off.
   game.json: puzzles.<key> = { help, foe:"Name", moves:[{id,label,glyph?,tell:"shoulders drop"}], beats:{a:"c",b:"a",c:"b"} (key beats value), script:[ids...] (foe's move order, repeats), hits?:4, hp?:3, labels?:{you,foe,win,hurt,hit,tie,lose}, wrongText?, noPenalty? }
   Put the tell-to-move key (and the beats rule) on a clue card so the fight is deduction, not luck. Losing resets the fight with the normal wrong-answer lockout. */
G360.panel('clash', (b, h, m, P, a) => {
  const { E, S } = a, HITS = P.hits || 4, HP = P.hp || 3, mv = Object.fromEntries(P.moves.map((x) => [x.id, x])), L = Object.assign({ you: 'You', foe: P.foe || 'Foe', hit: 'Clean counter!', hurt: 'It lands on you.', tie: 'Blades meet. Nothing gained.' }, P.labels), st = (S.ps[h.id] = S.ps[h.id] || { me: HP, foe: HITS, t: 0 });
  if (P.help) b.append(E('p', 'help', P.help));
  const bars = E('div', 'msg'), tell = E('div', ''), btns = E('div', 'pgrid'), msg = E('div', 'msg'); tell.style.cssText = 'text-align:center;font-size:18px;margin:10px 0;min-height:30px;color:var(--gold)'; btns.style.gridTemplateColumns = 'repeat(' + P.moves.length + ',1fr)';
  const cur = () => mv[P.script[st.t % P.script.length]], pips = (n, t) => '&#9670;'.repeat(n) + '<span style="opacity:.3">' + '&#9670;'.repeat(Math.max(0, t - n)) + '</span>';
  function draw() { bars.innerHTML = L.you + ' ' + pips(st.me, HP) + '&nbsp;&nbsp;|&nbsp;&nbsp;' + L.foe + ' ' + pips(st.foe, HITS); tell.textContent = cur().tell; }
  P.moves.forEach((x) => { const e = E('button', 'opt', (x.glyph ? a.glyph(x.glyph) : '') + '<span>' + x.label + '</span>'); e.onclick = () => {
    if (Date.now() < S.lockUntil || e.disabled) return; const f = cur().id; st.t++;
    if (P.beats[x.id] === f) { st.foe--; msg.textContent = L.hit; } else if (P.beats[f] === x.id) { st.me--; msg.textContent = L.hurt; } else msg.textContent = L.tie;
    if (st.foe <= 0) { draw(); return setTimeout(() => a.solve(h, m), 450); }
    if (st.me <= 0) { st.me = HP; st.foe = HITS; st.t = 0; draw(); a.wrong([], msg, P.wrongText || L.lose || 'You are beaten back. The fight starts again.', { free: P.noPenalty }); return; } draw(); }; btns.append(e); });
  b.append(bars, tell, btns, msg); draw();
}, (P) => {
  const e = [], ids = (P.moves || []).map((x) => x.id); if (ids.length < 3) e.push('needs 3+ moves'); ids.forEach((i) => { if (!ids.includes(P.beats && P.beats[i])) e.push(i + ' must beat another move'); }); if ((P.script || []).some((s) => !ids.includes(s)) || !(P.script || []).length) e.push('script must use move ids'); if (new Set((P.moves || []).map((x) => x.tell)).size !== ids.length) e.push('every move needs its own tell'); return e;
});
