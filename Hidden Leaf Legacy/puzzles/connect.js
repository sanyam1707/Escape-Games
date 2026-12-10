/* connect: link every item on the left to its partner on the right (wire to socket, hero to tool, symbol to meaning), then confirm.
   game.json: puzzles.<key> = { help, left:[{label,glyph?}], right:[{label,glyph?}], answer:[rightIndexForEachLeft], confirm?, feedback?:"{n} links are right", wrongText?, noPenalty? } */
G360.panel('connect', (b, h, m, P, a) => {
  const { E, S } = a, st = (S.ps[h.id] = S.ps[h.id] || { link: {} }), COL = ['#e6b34a', '#4ec3c9', '#e0708f', '#8fd45a', '#a58bf0', '#f0904e', '#6aa8f0'];
  if (P.help) b.append(E('p', 'help', P.help));
  const wrap = E('div', 'pgrid'), msg = E('div', 'msg'), ok = a.mkConfirm(P.confirm), rs = E('button', 'btn ghost', a.T('restartPanel')), row = E('div', 'row'); wrap.style.gridTemplateColumns = '1fr 1fr'; let sel = null;
  const face = (x) => (x.glyph ? a.glyph(x.glyph) : '') + '<span>' + x.label + '</span>';
  function draw() {
    wrap.innerHTML = ''; const lc = E('div', ''), rc = E('div', ''); [lc, rc].forEach((c) => { c.style.cssText = 'display:grid;gap:8px'; });
    P.left.forEach((x, i) => { const e = E('button', 'opt' + (sel === i ? ' sel' : ''), face(x)), r = st.link[i]; if (r != null) e.style.borderColor = COL[i % COL.length]; e.onclick = () => { if (r != null && sel == null) delete st.link[i]; else sel = sel === i ? null : i; msg.textContent = ''; draw(); }; lc.append(e); });
    P.right.forEach((x, j) => { const e = E('button', 'opt', face(x)), i = Object.keys(st.link).find((k) => st.link[k] === j); if (i != null) e.style.borderColor = COL[i % COL.length]; e.onclick = () => { if (i != null && sel == null) delete st.link[i]; else if (sel != null) { Object.keys(st.link).forEach((k) => { if (st.link[k] === j) delete st.link[k]; }); st.link[sel] = j; sel = null; } msg.textContent = ''; draw(); }; rc.append(e); });
    wrap.append(lc, rc); ok.disabled = Object.keys(st.link).length < P.left.length || Date.now() < S.lockUntil;
  }
  ok.onclick = () => { const nOk = P.answer.filter((r, i) => st.link[i] === r).length; if (nOk === P.answer.length) return a.solve(h, m); st.link = {}; sel = null; draw(); a.wrong([ok], msg, P.feedback ? P.feedback.replace('{n}', nOk) : (P.wrongText || ''), { free: P.noPenalty }); };
  rs.onclick = () => { st.link = {}; sel = null; msg.textContent = ''; draw(); };
  row.append(rs, ok); b.append(wrap, msg, row); draw(); a.applyLock(ok, ok.dataset.label);
}, (P) => {
  const e = [], an = P.answer || []; if (!P.left || !P.right || an.length !== P.left.length) return ['answer needs one right index per left item']; if (new Set(an).size !== an.length) e.push('each right item may be used once'); if (an.some((r) => !(r >= 0 && r < P.right.length))) e.push('answer index out of range'); return e;
});
