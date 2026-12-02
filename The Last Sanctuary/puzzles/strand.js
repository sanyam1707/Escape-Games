/* strand: DNA Strand Pairing. A ladder of rungs; each rung = one base on the top strand + its partner on the bottom strand. Some cells are gaps: tap a gap, then tap a base to fill it. Confirm checks pairing + the extra rules.
   game.json: puzzles.<key> = { help, rungs:[[top,bottom],...] (null = gap), bases?:["A","C","G","T"], pairs?:{A:"T",C:"G"} (default), rules?:[{type:"count",strand:"top|bottom",base:"G",n:2} | {type:"kind",rung:3,kind:"strong|weak"} (strong = C-G rung, weak = A-T) | {type:"noRun",strand:"top",n:3} (no base n times in a row)], confirm?, clear?, gapsLeft?, badPairs?:"{n} rungs do not pair.", badRules? }
   check() PROVES exactly one completion satisfies pairing + rules (the rules are the Book clues). The pairing rule itself is never printed on the board. */
(function () {
  const pairMap = (P) => { const m = {}, p = P.pairs || { A: 'T', C: 'G' }; Object.keys(p).forEach((k) => { m[k] = p[k]; m[p[k]] = k; }); return m; };
  const rulesOk = (P, top, bot) => (P.rules || []).every((r) => {
    const s = (r.strand || 'top') === 'top' ? top : bot;
    if (r.type === 'count') return s.filter((x) => x === r.base).length === r.n;
    if (r.type === 'kind') { const b = top[r.rung - 1]; return ('CG'.includes(b) ? 'strong' : 'weak') === r.kind; }
    if (r.type === 'noRun') { for (let i = 0; i + r.n <= s.length; i++) if (s.slice(i, i + r.n).every((x) => x === s[i])) return false; }
    return true;
  });
  function solutions(P) {
    const M = pairMap(P), B = P.bases || ['A', 'C', 'G', 'T'], out = [];
    const opts = P.rungs.map(([t, b]) => B.filter((x) => (t == null || t === x) && (b == null || b === M[x])).map((x) => [x, M[x]]));
    const go = (i, top, bot) => { if (i === opts.length) { if (rulesOk(P, top, bot)) out.push(top.join('')); return; } opts[i].forEach(([t, b]) => go(i + 1, top.concat(t), bot.concat(b))); };
    go(0, [], []); return out;
  }
  G360.panel('strand', (body, h, m, P, a) => {
    const { E, S } = a, M = pairMap(P), B = P.bases || ['A', 'C', 'G', 'T'], N = P.rungs.length;
    const st = (S.ps[h.id] = S.ps[h.id] || { fill: {}, sel: null }), key = (i, s) => i + s;
    const known = (i, s) => P.rungs[i][s === 't' ? 0 : 1], val = (i, s) => known(i, s) || st.fill[key(i, s)] || '';
    const gaps = []; P.rungs.forEach((r, i) => { if (r[0] == null) gaps.push([i, 't']); if (r[1] == null) gaps.push([i, 'b']); });
    if (st.sel == null && gaps.length) st.sel = key(...gaps[0]);
    if (P.help) body.append(E('p', 'help', P.help));
    const lad = E('div', 'sdna'), left = E('div', 'sdleft'), pad = E('div', 'sdpad'), msg = E('div', 'msg'), ok = a.mkConfirm(P.confirm || 'Seal the strand'), clr = E('button', 'btn ghost', P.clear || 'Clear gaps');
    lad.style.setProperty('--n', N);
    const cell = (i, s) => {
      const v = val(i, s), isGap = known(i, s) == null, c = E('button', 'sdc b' + v + (isGap ? ' gap' : ' fixed') + (st.sel === key(i, s) ? ' sel' : ''), v || '?');
      c.disabled = !isGap; c.setAttribute('aria-label', (s === 't' ? 'Top' : 'Bottom') + ' strand, rung ' + (i + 1) + (v ? ', ' + v : ', gap'));
      if (isGap) c.onclick = () => { st.sel = key(i, s); draw(); }; return c;
    };
    function draw() {
      lad.replaceChildren(...P.rungs.map((_, i) => {
        const col = E('div', 'sdcol' + (st.bad && st.bad.includes(i) ? ' bad' : '')); col.style.setProperty('--i', i);
        const linked = val(i, 't') && val(i, 'b'); col.append(cell(i, 't'), E('i', 'sdbond' + (linked ? ' on' : '')), cell(i, 'b'), E('small', '', String(i + 1))); return col;
      }));
      const n = gaps.filter(([i, s]) => !val(i, s)).length; left.textContent = (P.gapsLeft || 'Gaps left') + ': ' + n; ok.disabled = n > 0 || Date.now() < S.lockUntil; a.applyLock(ok, ok.dataset.label);
    }
    B.forEach((x) => {
      const k = E('button', 'opt sdkey b' + x, '<b>' + x + '</b>'); k.setAttribute('aria-label', 'Base ' + x);
      k.onclick = () => { if (st.sel == null) return; st.fill[st.sel] = x; st.bad = null; msg.textContent = ''; const nxt = gaps.map(([i, s]) => key(i, s)).find((g) => !st.fill[g]); st.sel = nxt != null ? nxt : st.sel; draw(); }; pad.append(k);
    });
    clr.onclick = () => { st.fill = {}; st.bad = null; st.sel = gaps.length ? key(...gaps[0]) : null; msg.textContent = ''; draw(); };
    ok.onclick = () => {
      const top = P.rungs.map((_, i) => val(i, 't')), bot = P.rungs.map((_, i) => val(i, 'b')), bad = top.map((t, i) => (M[t] === bot[i] ? -1 : i)).filter((i) => i >= 0);
      if (!bad.length && rulesOk(P, top, bot)) return a.solve(h, m);
      st.bad = bad; a.fx.puff(innerWidth / 2, innerHeight * 0.6); draw();
      a.wrong([ok], msg, bad.length ? (P.badPairs || '{n} rungs do not pair.').replace('{n}', bad.length) : (P.badRules || 'Every rung pairs, but the lab sheet rules are broken.'));
    };
    const row = E('div', 'row'); row.append(clr, ok); body.append(left, lad, pad, msg, row); draw();
  }, (P) => {
    const e = [], B = P.bases || ['A', 'C', 'G', 'T']; if (!P.rungs || P.rungs.length < 4) return ['needs 4+ rungs'];
    const M = pairMap(P); P.rungs.forEach(([t, b], i) => { if (t != null && b != null && M[t] !== b) e.push('rung ' + (i + 1) + ' is fixed but does not pair'); if ((t != null && !B.includes(t)) || (b != null && !B.includes(b))) e.push('rung ' + (i + 1) + ' uses an unknown base'); });
    if (!e.length) { const n = solutions(P).length; if (n !== 1) e.push('strand has ' + n + ' solutions, needs exactly 1'); } return e;
  });
  G360.strandSolutions = solutions;
})();
