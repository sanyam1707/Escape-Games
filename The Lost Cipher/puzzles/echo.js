/* echo: copy the sequence (Simon). Watch the pads light up, then repeat them. The sequence grows each round.
   game.json: puzzles.<key> = { help, pads:[{label,glyph?}], cols?:n (pads per row, default up to 3), sequence:[padIndex,...] (fixed, the last round plays all of it), start?:2 (length of round 1), speed?:ms per light (default 650), watch?:"Watch", wrongText?, noPenalty? } */
G360.panel('echo', (b, h, m, P, a) => {
  const { E, S } = a, seq = P.sequence, ms = P.speed || 650, st = (S.ps[h.id] = S.ps[h.id] || { r: Math.min(P.start || 2, seq.length) });
  if (P.help) b.append(E('p', 'help', P.help));
  const grid = E('div', 'pgrid'), info = E('div', 'msg'), msg = E('div', 'msg'), go = a.mkConfirm(P.watch || 'Watch'), row = E('div', 'row'); let busy = false, inp = [], ready = false;
  grid.style.gridTemplateColumns = 'repeat(' + (P.cols || Math.min(P.pads.length, 3)) + ',1fr)';
  const pads = P.pads.map((p, i) => { const e = E('button', 'opt', (p.glyph ? a.glyph(p.glyph) : '') + '<span>' + p.label + '</span>'); e.onclick = () => tap(i); grid.append(e); return e; });
  const flash = async (i, t) => { try { a.Snd.fx('pad' + (i % 6)); } catch (e) { } pads[i].classList.add('sel'); await a.sleep(t); pads[i].classList.remove('sel'); };
  const label = () => { info.textContent = (P.roundLabel || 'Echo') + ' ' + st.r + ' / ' + seq.length; };
  async function play() { busy = true; ready = false; inp = []; msg.textContent = ''; go.disabled = true; await a.sleep(300); for (let i = 0; i < st.r; i++) { if (!grid.isConnected) return; await flash(seq[i], ms * 0.6); await a.sleep(ms * 0.4); } busy = false; ready = true; go.disabled = false; }
  async function tap(i) {
    if (busy || !ready) return; inp.push(i); flash(i, 250);
    if (seq[inp.length - 1] !== i) { ready = false; st.r = Math.min(P.start || 2, seq.length); label(); a.wrong([go], msg, P.wrongText || 'Not that echo. Listen again.', { free: P.noPenalty }); return a.applyLock(go, go.dataset.label); }
    if (inp.length < st.r) return;
    ready = false; if (st.r >= seq.length) return setTimeout(() => a.solve(h, m), 400);
    st.r++; label(); msg.textContent = P.okText || 'Yes. One more.'; setTimeout(() => grid.isConnected && play(), 800);
  }
  go.onclick = () => { if (!busy) play(); }; row.append(go); b.append(info, grid, msg, row); label(); a.applyLock(go, go.dataset.label);
}, (P) => {
  const e = [], n = (P.pads || []).length; if (n < 2) e.push('needs 2+ pads'); if (!P.sequence || P.sequence.length < 3) e.push('sequence needs 3+ steps'); else if (P.sequence.some((x) => !(x >= 0 && x < n))) e.push('sequence uses an unknown pad'); return e;
});
