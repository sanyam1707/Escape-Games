/* scales: find the odd one with a balance scale and a limited number of weighings (counterfeit coin, cursed relic, sabotaged cell). Tap a piece to cycle Left, Right, Off. Weigh, then Name the odd one.
   game.json: puzzles.<key> = { help, count:9, odd:4 (0-based index), heavy?:true (false = lighter), weighings?:2, label?:"Coin", weigh?:"Weigh", name?:"Name the odd one", confirm?, wrongText?, noPenalty? }  needs count <= 3^weighings. */
G360.panel('scales', (b, h, m, P, a) => {
  const { E, S } = a, N = P.count, W = P.weighings || 2, st = (S.ps[h.id] = S.ps[h.id] || { side: Array(N).fill(0), used: 0, log: [] }); let accuse = false;
  if (P.help) b.append(E('p', 'help', P.help));
  const beam = E('div', ''), info = E('div', 'msg'), grid = E('div', 'pgrid'), log = E('div', 'msg'), msg = E('div', 'msg'), wb = a.mkConfirm(P.weigh || 'Weigh'), nb = E('button', 'btn ghost', P.name || 'Name the odd one'), row = E('div', 'row');
  beam.style.cssText = 'height:8px;width:70%;margin:26px auto 14px;background:var(--gold);border-radius:4px;transition:transform .6s;transform-origin:50% 50%'; grid.style.gridTemplateColumns = 'repeat(' + Math.min(N, 3) + ',1fr)';
  const nm = (i) => (P.label || 'Coin') + ' ' + (i + 1), SIDE = [' ', 'L', 'R'];
  function draw() {
    grid.innerHTML = ''; for (let i = 0; i < N; i++) { const e = E('button', 'opt' + (st.side[i] ? ' sel' : ''), '<span>' + nm(i) + '</span><b>' + (accuse ? '?' : SIDE[st.side[i]]) + '</b>'); e.onclick = () => { if (accuse) return pick(i); st.side[i] = (st.side[i] + 1) % 3; msg.textContent = ''; draw(); }; grid.append(e); }
    info.textContent = (P.weighLabel || 'Weighings left') + ': ' + (W - st.used) + (accuse ? '  |  tap the odd one' : ''); log.innerHTML = st.log.join('<br>'); wb.disabled = st.used >= W || accuse; nb.textContent = accuse ? (P.cancel || 'Back') : (P.name || 'Name the odd one');
  }
  wb.onclick = () => {
    const l = st.side.map((s, i) => s === 1 ? i : -1).filter((i) => i >= 0), r = st.side.map((s, i) => s === 2 ? i : -1).filter((i) => i >= 0); if (!l.length || !r.length) { msg.textContent = P.needText || 'Put pieces on both sides.'; return; } if (l.length !== r.length) { msg.textContent = P.evenText || 'Use the same number on each side.'; return; }
    const wt = (L) => L.reduce((s, i) => s + (i === P.odd ? (P.heavy === false ? 0 : 2) : 1), 0), x = wt(l) - wt(r); st.used++; beam.style.transform = 'rotate(' + (x === 0 ? 0 : x > 0 ? -9 : 9) + 'deg)';
    st.log.push(st.used + '. ' + l.map((i) => i + 1).join('+') + ' vs ' + r.map((i) => i + 1).join('+') + ': ' + (x === 0 ? (P.balanced || 'balanced') : x > 0 ? (P.leftDown || 'left side down') : (P.rightDown || 'right side down'))); st.side.fill(0); msg.textContent = ''; draw();
  };
  const pick = (i) => { if (i === P.odd) return a.solve(h, m); accuse = false; st.used = 0; st.log = []; st.side.fill(0); beam.style.transform = ''; draw(); a.wrong([wb], msg, P.wrongText || 'That one is genuine. The scale resets.', { free: P.noPenalty }); };
  nb.onclick = () => { accuse = !accuse; draw(); };
  row.append(wb, nb); b.append(beam, info, grid, log, msg, row); draw();
}, (P) => { const e = [], W = P.weighings || 2; if (!(P.count >= 3) || P.count > Math.pow(3, W)) e.push('count must be 3..3^weighings'); if (!(P.odd >= 0 && P.odd < P.count)) e.push('odd out of range'); return e; });
