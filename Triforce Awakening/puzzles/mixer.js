/* mixer: make something. Add scoops of ingredients until every gauge reads its target (potion, fuel, paint, antidote, recipe). Confirm when ready.
   game.json: puzzles.<key> = { help, gauges:{heat:{label,target,max?}}, ingredients:[{id,label,glyph?,max?:5,effects:{heat:2}}], maxTotal?:scoops, confirm?, wrongText?, noPenalty? }  effects may be negative. */
G360.panel('mixer', (b, h, m, P, a) => {
  const { E, S } = a, st = (S.ps[h.id] = S.ps[h.id] || { c: {} }), keys = Object.keys(P.gauges);
  if (P.help) b.append(E('p', 'help', P.help));
  const gauges = E('div', ''), list = E('div', ''), msg = E('div', 'msg'), ok = a.mkConfirm(P.confirm), rs = E('button', 'btn ghost', a.T('restartPanel')), row = E('div', 'row');
  gauges.style.cssText = 'display:grid;gap:8px;margin:6px 0'; list.style.cssText = 'display:grid;gap:8px';
  const val = (k) => P.ingredients.reduce((s, i) => s + (st.c[i.id] || 0) * (i.effects[k] || 0), 0), total = () => Object.values(st.c).reduce((s, v) => s + v, 0);
  function draw() {
    gauges.innerHTML = ''; keys.forEach((k) => { const g = P.gauges[k], mx = g.max || g.target * 2, v = val(k), pc = (x) => Math.max(0, Math.min(100, x / mx * 100)), d = E('div', ''); d.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:13px"><span>' + g.label + '</span><b>' + v + ' / ' + g.target + '</b></div><div style="position:relative;height:14px;border:2px solid var(--edge2);border-radius:8px;background:rgba(0,0,0,.35);overflow:hidden"><i style="position:absolute;left:0;top:0;bottom:0;width:' + pc(v) + '%;background:' + (v === g.target ? 'var(--good2)' : 'var(--gold)') + ';transition:width .2s"></i><u style="position:absolute;top:0;bottom:0;width:3px;left:' + pc(g.target) + '%;background:var(--edge)"></u></div>'; gauges.append(d); });
    list.innerHTML = ''; P.ingredients.forEach((i) => {
      const r = E('div', ''), n = st.c[i.id] || 0, mk = (t, d) => { const bt = E('button', 'btn ghost', t); bt.style.cssText = 'min-height:44px;min-width:44px;padding:0 10px'; bt.onclick = () => { const x = n + d; if (x < 0 || x > (i.max == null ? 5 : i.max) || (d > 0 && P.maxTotal && total() >= P.maxTotal)) return; st.c[i.id] = x; msg.textContent = ''; draw(); }; return bt; };
      r.style.cssText = 'display:flex;align-items:center;gap:8px;justify-content:space-between;padding:4px 10px;border:2px solid var(--edge2);border-radius:10px;background:rgba(0,0,0,.25)'; const nm = E('span', '', (i.glyph ? a.glyph(i.glyph) : '') + ' ' + i.label); nm.style.flex = '1'; r.append(nm, mk('-', -1), E('b', '', n), mk('+', 1)); list.append(r);
    });
    ok.disabled = Date.now() < S.lockUntil;
  }
  ok.onclick = () => { if (keys.every((k) => val(k) === P.gauges[k].target)) return a.solve(h, m); a.wrong([ok], msg, P.wrongText || 'The mixture is not right yet.', { free: P.noPenalty }); };
  rs.onclick = () => { st.c = {}; msg.textContent = ''; draw(); };
  row.append(rs, ok); b.append(gauges, list, msg, row); draw(); a.applyLock(ok, ok.dataset.label);
}, (P) => {
  const ing = P.ingredients || [], keys = Object.keys(P.gauges || {}); if (!ing.length || !keys.length) return ['needs gauges and ingredients'];
  const f = (i, c) => { if (i === ing.length) return keys.every((k) => ing.reduce((s, x, j) => s + c[j] * (x.effects[k] || 0), 0) === P.gauges[k].target); for (let n = 0; n <= (ing[i].max == null ? 5 : ing[i].max); n++) { if (P.maxTotal && c.reduce((s, v) => s + v, 0) + n > P.maxTotal) break; if (f(i + 1, c.concat(n))) return true; } return false; };
  return f(0, []) ? [] : ['no mixture reaches every target'];
});
