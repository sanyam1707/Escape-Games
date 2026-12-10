/* letters: a word riddle. Fill the blanks from a rack of letter tiles (the answer's letters plus a few decoys). Confirm checks the word.
   game.json: puzzles.<key> = { help, answers:["MIRROR"] (first one builds the rack; others accepted), decoys?:"QXZ", confirm?, wrongText?, noPenalty?, seed?:3 }  Put the riddle text in help or on a clue card. */
G360.panel('letters', (b, h, m, P, a) => {
  const { E, S } = a, ans = P.answers.map((x) => x.toUpperCase().replace(/\s/g, '')), main = ans[0], st = (S.ps[h.id] = S.ps[h.id] || { pick: [] });
  if (P.help) b.append(E('p', 'help', P.help));
  let s = (P.seed || 3) * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const rack = (main + (P.decoys || '').toUpperCase()).split(''); for (let i = rack.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rack[i], rack[j]] = [rack[j], rack[i]]; }
  const slots = E('div', 'row'), pool = E('div', 'row'), msg = E('div', 'msg'), ok = a.mkConfirm(P.confirm), rs = E('button', 'btn ghost', a.T('restartPanel')), row = E('div', 'row');
  function draw() {
    slots.innerHTML = ''; pool.innerHTML = '';
    for (let i = 0; i < main.length; i++) { const k = st.pick[i], e = E('button', 'opt' + (k != null ? ' sel' : ''), k != null ? rack[k] : '_'); e.style.cssText = 'min-width:44px;min-height:48px;font-size:22px;padding:0 6px'; if (k != null) e.onclick = () => { st.pick.splice(i, 1); msg.textContent = ''; draw(); }; slots.append(e); }
    rack.forEach((c, k) => { const e = E('button', 'opt', c); e.style.cssText = 'min-width:44px;min-height:48px;font-size:20px;padding:0 6px'; e.disabled = st.pick.includes(k); e.onclick = () => { if (st.pick.length < main.length) { st.pick.push(k); msg.textContent = ''; draw(); } }; pool.append(e); });
    ok.disabled = st.pick.length < main.length || Date.now() < S.lockUntil;
  }
  ok.onclick = () => { const w = st.pick.map((k) => rack[k]).join(''); if (ans.includes(w)) return a.solve(h, m); st.pick = []; draw(); a.wrong([ok], msg, P.wrongText || 'That is not the word.', { free: P.noPenalty }); };
  rs.onclick = () => { st.pick = []; msg.textContent = ''; draw(); };
  row.append(rs, ok); b.append(slots, pool, msg, row); draw(); a.applyLock(ok, ok.dataset.label);
}, (P) => { const e = []; if (!(P.answers || []).length) return ['needs answers']; if (P.answers[0].replace(/\s/g, '').length > 10) e.push('answer longer than 10 letters'); if (P.answers.some((x) => /[^A-Za-z ]/.test(x))) e.push('answers use letters only'); return e; });
