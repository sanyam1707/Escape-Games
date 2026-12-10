/* maze: walk a hidden or foggy maze with the arrows (or arrow keys) from S to E. Traps (x) send you back to the start. With fog only the tiles next to you are shown, so the player must remember the way.
   game.json: puzzles.<key> = { help, rows:["#######","#S..x.#","#.##.#E","#.....#"...] (# wall, . floor, S start, E exit, x trap), fog?:1 (sight radius; omit to see everything), trapText?, labels?:{start,exit} } Solves on reaching E. */
G360.panel('maze', (b, h, m, P, a) => {
  const { E, S } = a, rows = P.rows, H = rows.length, W = rows[0].length; let sx = 0, sy = 0; rows.forEach((r, y) => { const x = r.indexOf('S'); if (x >= 0) { sx = x; sy = y; } });
  const st = (S.ps[h.id] = S.ps[h.id] || { x: sx, y: sy, seen: [sx + ',' + sy] }); let done = false;
  if (P.help) b.append(E('p', 'help', P.help));
  const grid = E('div', ''), msg = E('div', 'msg'), pad = E('div', ''); grid.style.cssText = 'display:grid;grid-template-columns:repeat(' + W + ',1fr);gap:2px;max-width:340px;margin:8px auto;touch-action:none';
  pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,52px);gap:6px;justify-content:center;margin:8px 0';
  const vis = (x, y) => !P.fog || st.seen.includes(x + ',' + y) || Math.max(Math.abs(x - st.x), Math.abs(y - st.y)) <= P.fog;
  function draw() {
    grid.innerHTML = ''; rows.forEach((r, y) => [...r].forEach((c, x) => {
      const e = E('i', ''), me = x === st.x && y === st.y, v = vis(x, y), near = Math.max(Math.abs(x - st.x), Math.abs(y - st.y)) <= (P.fog || 99);
      e.className = 'mz ' + (!v ? 'fog' : c === '#' ? 'wall' : c === 'x' ? 'trap' : c === 'E' ? 'goal' : 'floor') + (v && !near ? ' dim' : ''); e.style.cssText = 'aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;';
      if (v && c === 'x' && (near || !P.fog)) e.textContent = P.trapMark || '!'; if (v && c === 'E') e.textContent = (P.labels && P.labels.exit) || 'E'; if (me) { e.textContent = '●'; e.style.color = 'var(--gold)'; e.style.fontSize = '18px'; } grid.append(e);
    }));
  }
  function go(dx, dy) {
    if (done) return; const x = st.x + dx, y = st.y + dy; if (x < 0 || y < 0 || x >= W || y >= H || rows[y][x] === '#') return; st.x = x; st.y = y; const k = x + ',' + y; if (!st.seen.includes(k)) st.seen.push(k);
    if (rows[y][x] === 'x') { msg.textContent = P.trapText || 'A trap! Back to the start.'; st.x = sx; st.y = sy; } else msg.textContent = '';
    draw(); if (rows[y][x] === 'E') { done = true; setTimeout(() => a.solve(h, m), 400); }
  }
  [[null], ['^', 0, -1], [null], ['<', -1, 0], ['v', 0, 1], ['>', 1, 0]].forEach((d) => { if (!d[0]) { pad.append(E('span', '')); return; } const bt = E('button', 'btn ghost', d[0]); bt.style.minHeight = '48px'; bt.onclick = () => go(d[1], d[2]); pad.append(bt); });
  const key = (e) => { if (!grid.isConnected) return removeEventListener('keydown', key); const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) { e.preventDefault(); go(d[0], d[1]); } }; addEventListener('keydown', key);
  b.append(grid, msg, pad); draw();
}, (P) => {
  const r = P.rows || [], e = []; let s = null, x = null; r.forEach((l, y) => { if (l.length !== r[0].length) e.push('rows differ in length'); [...l].forEach((c, i) => { if (c === 'S') s = [i, y]; if (c === 'E') x = [i, y]; }); }); if (!s || !x) return e.concat('needs one S and one E');
  const seen = new Set([s.join()]), q = [s]; while (q.length) { const [cx, cy] = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = cx + dx, ny = cy + dy, c = r[ny] && r[ny][nx]; if (c && c !== '#' && c !== 'x' && !seen.has(nx + ',' + ny)) { seen.add(nx + ',' + ny); q.push([nx, ny]); } }); }
  if (!seen.has(x.join())) e.push('exit not reachable without crossing a trap'); return e;
});
