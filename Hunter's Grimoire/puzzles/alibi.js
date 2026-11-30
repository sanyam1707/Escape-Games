/* alibi: Who Talked? A logic grid. Rows = people, columns = places (booths). Tap a box: empty > cross (no) > tick (yes). Seal when every person is ticked in exactly the right place.
   game.json: puzzles.<key> = { help, title?, rows:["Vex",...], cols:["Booth 1",...], icons?:["V","G",...], answer:[column index per row], rules:[ ["in",row,[cols]], ["not",row,[cols]], ["lt",rowA,rowB], ["adj",rowA,rowB] ], confirm?, wrongText?, okText?, reveal?:{row:<row index>,text} }
   `rules` is the machine copy of the clue sentences (which live in the Book): check() runs every arrangement and proves EXACTLY ONE satisfies all rules and equals `answer`. */
G360.panel('alibi', (b, h, m, P, a) => {
  const { E, S } = a, st = (S.ps[h.id] = S.ps[h.id] || { c: P.rows.map(() => P.cols.map(() => 0)) });
  if (P.help) b.append(E('p', 'help', P.help));
  const board = E('div', 'alibiboard'), msg = E('div', 'msg'), ok = a.mkConfirm(P.confirm), ICON = ['', 'x', 'v'], TXT = ['', '\u2715', '\u2713'];
  const draw = () => {
    board.replaceChildren(); board.style.gridTemplateColumns = 'minmax(68px,1.25fr) repeat(' + P.cols.length + ',1fr)';
    board.append(E('div', 'corner'));
    P.cols.forEach((c, j) => board.append(E('div', 'booth', '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M3 28 V14 Q3 4 20 4 Q37 4 37 14 V28Z"/><circle cx="20" cy="9" r="3.4" class="lamp"/></svg><span>' + c + '</span>')));
    P.rows.forEach((r, i) => {
      board.append(E('div', 'patron', '<i>' + ((P.icons || [])[i] || r[0]) + '</i><span>' + r + '</span>'));
      P.cols.forEach((c, j) => { const bt = E('button', 'tok ' + ICON[st.c[i][j]], TXT[st.c[i][j]]); bt.setAttribute('aria-label', r + ', ' + c); bt.onclick = () => { st.c[i][j] = (st.c[i][j] + 1) % 3; msg.textContent = ''; draw(); }; board.append(bt); });
    });
  };
  ok.onclick = () => {
    const good = P.rows.every((_, i) => P.cols.every((_, j) => (st.c[i][j] === 2) === (P.answer[i] === j)));
    if (good) { msg.textContent = P.okText || ''; return a.solve(h, m); }
    a.fx.puff(innerWidth / 2, innerHeight * 0.6); a.wrong([ok], msg, P.wrongText || '', { free: P.noPenalty });
  };
  const row = E('div', 'row'); row.append(ok); b.append(board, msg, row); draw(); a.applyLock(ok, ok.dataset.label);
}, (P) => {
  const e = [], n = (P.rows || []).length; if (!n || (P.cols || []).length !== n) return ['rows and cols must be the same length'];
  const perms = (k) => (k <= 1 ? [[0]] : perms(k - 1).flatMap((p) => Array.from({ length: k }, (_, i) => [...p.slice(0, i), k - 1, ...p.slice(i)])));
  const okRule = (p, r) => { const [t, x, y] = r; return t === 'in' ? y.includes(p[x]) : t === 'not' ? !y.includes(p[x]) : t === 'lt' ? p[x] < p[y] : t === 'adj' ? Math.abs(p[x] - p[y]) === 1 : false; };
  const sols = perms(n).filter((p) => (P.rules || []).every((r) => okRule(p, r)));
  if (!(P.rules || []).length) e.push('needs rules');
  else if (sols.length !== 1) e.push('rules allow ' + sols.length + ' arrangements (need exactly 1)'); else if (sols[0].join() !== (P.answer || []).join()) e.push('answer ' + P.answer + ' is not the one the rules give (' + sols[0] + ')');
  return e;
});
