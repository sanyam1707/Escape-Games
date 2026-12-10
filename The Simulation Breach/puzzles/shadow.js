/* shadow: Shadow Cast. A lamp rig with turnable rings throws a shadow on a bright wall; turn each ring (45 degree steps) until the shadow fills the dashed glyph. Solves itself when every ring fits.
   game.json: puzzles.<key> = { help, wall?:"Projector wall", rings:[{name, color, shape:"arc"|"claw"|"blade", answer:0-7 (steps of 45 deg), start:0-7}, ...], okText?, alignText?:"{n} of {t} rings fit" } */
(function () {
  const SH = { // shapes centred on 0,0, pointing up at step 0
    arc: 'M0 -26 A26 26 0 0 1 22.5 13 L12 7 A14 14 0 0 0 0 -14Z',
    claw: 'M0 -26 L5 -8 L24 -12 L9 2 L12 22 L0 9 L-12 22 L-9 2 L-24 -12 L-5 -8Z',
    blade: 'M0 -20 L9 8 L0 3 L-9 8Z'
  };
  G360.panel('shadow', (b, h, m, P, a) => {
    const { E, S } = a, NS = 'http://www.w3.org/2000/svg', st = (S.ps[h.id] = S.ps[h.id] || { ang: P.rings.map((r) => r.start | 0) });
    const L = Object.assign({ okText: 'The glyph is whole. The cage lock clicks.', alignText: '{n} of {t} rings fit' }, P);
    if (P.help) b.append(E('p', 'help', P.help));
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 62'); svg.setAttribute('class', 'shdsvg');
    const piece = (r, ang) => '<path d="' + SH[r.shape] + '" transform="rotate(' + (ang * 45) + ')"';
    svg.innerHTML = '<defs><radialGradient id="shdbeam" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb4c0"/></radialGradient></defs><rect class="shdwall" width="100" height="62" fill="url(#shdbeam)"/>' +
      '<g transform="translate(50 31) scale(1.05)"><g class="shdghost">' + P.rings.map((r) => piece(r, r.answer) + '/>').join('') + '</g><g class="shdlive">' + P.rings.map((r, i) => piece(r, st.ang[i]) + ' class="shdp" style="fill:' + r.color + '"/>').join('') + '</g></g>' +
      '<text class="shdcap" x="50" y="59" text-anchor="middle">' + (P.wall || '') + '</text>';
    const live = svg.querySelectorAll('.shdp'), msg = E('div', 'msg shdcount'), rows = E('div', 'shdrows'); let done = false;
    const dots = [];
    const fit = () => P.rings.filter((r, i) => st.ang[i] % 8 === r.answer).length;
    function draw() {
      P.rings.forEach((r, i) => { live[i].setAttribute('transform', 'rotate(' + (st.ang[i] * 45) + ')'); dots[i].setAttribute('transform', 'rotate(' + (st.ang[i] * 45) + ')'); });
      const n = fit(); msg.textContent = n === P.rings.length ? L.okText : L.alignText.replace('{n}', n).replace('{t}', P.rings.length);
      msg.className = 'msg shdcount' + (n === P.rings.length ? ' ok' : '');
      if (n === P.rings.length && !done) { done = true; setTimeout(() => a.solve(h, m), 650); }
    }
    P.rings.forEach((r, i) => {
      const row = E('div', 'shdrow'), dial = document.createElementNS(NS, 'svg'); dial.setAttribute('viewBox', '-30 -30 60 60'); dial.setAttribute('class', 'shddial');
      dial.innerHTML = '<circle r="28" class="shdring" style="stroke:' + r.color + '"/>' + [...Array(8)].map((_, k) => '<line x1="0" y1="-28" x2="0" y2="-24" transform="rotate(' + k * 45 + ')"/>').join('') + '<g class="shdshape"><path d="' + SH[r.shape] + '" transform="scale(.8)" style="fill:' + r.color + '"/></g>';
      dots[i] = dial.querySelector('.shdshape');
      const lab = E('span', 'shdname', r.name), l = E('button', 'btn ghost shdbtn', '&#8630;'), rr = E('button', 'btn ghost shdbtn', '&#8631;');
      l.setAttribute('aria-label', r.name + ' left'); rr.setAttribute('aria-label', r.name + ' right');
      const turn = (d) => { if (done) return; st.ang[i] = (st.ang[i] + d + 8) % 8; draw(); };
      l.onclick = () => turn(-1); rr.onclick = () => turn(1); dial.onclick = () => turn(1);
      row.append(dial, lab, l, rr); rows.append(row);
    });
    b.append(svg, msg, rows); draw();
  }, (P) => {
    const e = []; if (!P.rings || P.rings.length < 2) return ['needs 2+ rings'];
    P.rings.forEach((r, i) => { if (!SH[r.shape]) e.push('ring ' + (i + 1) + ' unknown shape'); if (!(r.answer >= 0 && r.answer < 8)) e.push('ring ' + (i + 1) + ' answer must be 0-7'); if ((r.start | 0) === r.answer) e.push('ring ' + (i + 1) + ' starts solved'); });
    return e;
  });
})();
