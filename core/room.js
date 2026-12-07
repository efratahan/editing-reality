const Room = (() => {
  function wallOf(S, p) {             
    let best = null, bd = 1e9;
    for (const W of S.walls) {
      const A = S.corners[W.a], B = S.corners[W.b], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2));
      const d = Math.hypot(A[0] + t * dx - p[0], A[1] + t * dy - p[1]);
      if (d < bd) { bd = d; best = [A, B]; }
    }
    return best;
  }
  const dark = c => c !== undefined && (0.299 * (c >> 16 & 255) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255)) < 90;   
  function plan(S, { paper, inside, names = {}, colors = {} }) {
    const G = new THREE.Group();
    const add = (w, d, x, y, c, z, h) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, d, h || 0.02), new THREE.MeshBasicMaterial({ color: c }));
      o.position.set(x, y, z || 0.02); G.add(o); return o;
    };
    add(paper[0], paper[1], paper[2], paper[3], 0xf2efe8, 0.001, 0.002);
    const lbl = (txt, x, y, ang, big, col) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const g = c.getContext('2d'); g.font = '600 52px system-ui';
      g.fillStyle = col || '#4a4336'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, 256, 48);
      const t = new THREE.CanvasTexture(c);
      const w = big ? 0.95 : 0.72;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      m.position.set(x, y, 0.05); if (ang) m.rotation.z = ang; G.add(m); return m;
    };
    for (const W of S.walls) {                                   
      const A = S.corners[W.a], B = S.corners[W.b];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
      const o = add(L, 0.07, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0x3c382f, 0.015, 0.03);
      o.rotation.z = Math.atan2(dy, dx);
      if (L < 0.5) continue;
      let ang = Math.atan2(dy, dx);
      let nx = -dy / L, ny = dx / L;
      if (nx * (inside[0] - A[0]) + ny * (inside[1] - A[1]) < 0) { nx = -nx; ny = -ny; }
      if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
      lbl(L.toFixed(2) + ' m', (A[0] + B[0]) / 2 - nx * 0.26, (A[1] + B[1]) / 2 - ny * 0.26, ang, true);
    }
    for (const O of S.openings) {
      const [A, B] = wallOf(S, O.center);
      const o = add(O.width_m, 0.09, O.center[0], O.center[1], 0x7fc4de, 0.02, 0.035);
      o.rotation.z = Math.atan2(B[1] - A[1], B[0] - A[0]);
    }
    S.furniture.filter(f => f.z0 < 0.3).forEach((f, fi) => {
      f._fp = add(f.sx, f.sy, f.x, f.y, colors[f.label] !== undefined ? colors[f.label] : 0x999999, 0.028 + 0.004 * fi, 0.004);
      const nm = names[f.label];
      if (nm) {
        const L_ = lbl(nm, f.x, f.y, f.sy > f.sx * 1.4 ? Math.PI / 2 : 0, false, dark(colors[f.label]) ? '#f2efe8' : '#3a332a'); L_.position.z = 0.06;
        L_.scale.setScalar(Math.min(1.05, Math.max(f.sx, f.sy) / 0.75));
      }
    });
    for (const O of S.openings) {
      const L_ = lbl(O.kind === 'door' ? 'door' : 'window', O.center[0] - 0.22, O.center[1], Math.PI / 2, false, '#3d7f99');
      L_.position.z = 0.06; L_.scale.setScalar(0.95);
    }
    return G;
  }
  function miniature(S, { scale, centre, z }) {
    const G = new THREE.Group();
    try {
      const g = MaquetteLive.buildMaquette(S, { proxies: false });
      g.rotation.x = Math.PI / 2;            
      G.add(g);
    } catch (e) { try { console.log('[mini] maquette build failed', e); } catch (_) { } }
    G.scale.set(scale, scale, scale);
    G.position.set(centre[0] * (1 - scale), centre[1] * (1 - scale), z);
    return G;
  }
  return { plan, miniature };
})();