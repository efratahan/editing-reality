const Shell = (() => {
  let ov = null;
  const chips = v => { const ce = document.getElementById('chips'); if (ce) ce.style.visibility = v; };
  function openGrid(P) {
    if (ov) { ov.style.display = 'flex'; chips('hidden'); return; }
    ov = document.createElement('div'); ov.id = 'partsGrid';
    ov.style.cssText = 'position:absolute;inset:0;z-index:40;background:rgba(16,14,11,.96);overflow-y:auto;padding:18px 16px 28px;box-sizing:border-box;'
      + 'display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:18px';
    ov.innerHTML = '<div style="font:600 20px system-ui;color:#f2c178">' + P.title + '</div>'
      + '<div style="font:13px system-ui;color:#b9b2a6;max-width:560px;text-align:center">' + P.chain + '</div>';
    chips('hidden');
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,172px));gap:14px;width:100%;max-width:544px;justify-content:center';
    for (const T of P.tiles) {
      const t = document.createElement('div');
      t.style.cssText = 'cursor:pointer;border:1px solid #4a4336;border-radius:10px;' + 'overflow:hidden;background:#201c16';
      t.innerHTML = '<img src="' + T.img + '" alt="' + T.label + '" style="width:100%;aspect-ratio:1;display:block;object-fit:cover">'
        + '<div style="font:12px system-ui;color:#e8e0d2;padding:6px 8px 1px;text-align:center">' + T.label + '</div>'
        + '<div style="font:11px/1.35 system-ui;color:#a39b8e;padding:0 8px 7px;text-align:center;min-height:30px">' + (T.line || '') + '</div>';
      t.onclick = () => { window._gridPicked = true; ov.style.display = 'none'; chips(''); T.act(); };
      grid.appendChild(t);
    }
    ov.appendChild(grid);
    const howBtn = document.createElement('div');
    howBtn.textContent = 'how it was built ↓';
    howBtn.setAttribute('role', 'button'); howBtn.tabIndex = 0;
    howBtn.style.cssText = 'font:13px system-ui;color:#e8c37a;cursor:pointer';
    const how = document.createElement('div');
    how.style.cssText = 'display:none;width:100%;max-width:640px;padding:6px 4px 10px;font:15.5px/1.65 system-ui;color:#e6dfd3;box-sizing:border-box';
    how.innerHTML = P.how.map(([h, t]) => '<section style="margin:0 0 22px;padding-left:14px;border-left:2px solid #5a4a30">'
      + '<h3 style="margin:0 0 6px;font:600 16.5px/1.3 system-ui;color:#f2c178;text-wrap:balance">' + h + '</h3>'
      + '<p style="margin:0;max-width:62ch">' + t + '</p></section>').join('');
    howBtn.onclick = () => { const on = how.style.display === 'none'; how.style.display = on ? 'block' : 'none'; howBtn.textContent = on ? 'how it was built ↑' : 'how it was built ↓'; };
    howBtn.onkeydown = e => { if (e.key === 'Enter') howBtn.onclick(); };
    ov.appendChild(howBtn); ov.appendChild(how);
    const skip = document.createElement('div');
    skip.textContent = 'skip →';
    skip.style.cssText = 'font:12px system-ui;color:#8d867a;cursor:pointer';
    skip.onclick = () => { ov.style.display = 'none'; chips(''); if (P.skip) P.skip(); };
    ov.appendChild(skip);
    document.getElementById('view').appendChild(ov);
  }
  function openSplat(s, { versions, alt, altLabel, back }) {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:60;background:#101412';
    const btn = 'font:13px system-ui;padding:6px 12px;border-radius:6px;border:1px solid #7a6336;background:#201c16;color:#e8c37a;cursor:pointer';
    o.innerHTML = '<iframe src="splat.html?s=' + s + '" style="border:0;width:100%;height:100%" allow="fullscreen"></iframe>'
      + '<div style="position:absolute;right:14px;top:12px;display:flex;gap:8px">'
      + (alt ? '<button id="spAlt" style="' + btn + '">' + (altLabel || 'scan with photo walls') + '</button>' : '')
      + '<button id="spBack" style="' + btn + '">' + back + '</button></div>';
    o.querySelector('#spBack').onclick = () => { o.remove(); ov.style.display = 'flex'; };
    if (versions) {
      const bar = o.querySelector('#spBack').parentNode, fr = o.querySelector('iframe');
      const bs = versions.map(([lab, sc]) => {
        const b = document.createElement('button'); b.textContent = lab; b.style.cssText = btn;
        b.setAttribute('aria-pressed', String(sc === s)); if (sc === s) b.style.background = '#4a3a1e';
        b.onclick = () => {
          fr.src = 'splat.html?s=' + sc; bs.forEach(x => { x.style.background = '#201c16'; x.setAttribute('aria-pressed', 'false'); });
          b.style.background = '#4a3a1e'; b.setAttribute('aria-pressed', 'true');
        };
        bar.insertBefore(b, bar.lastChild); return b;
      });
    }
    if (alt) o.querySelector('#spAlt').onclick = () => { o.remove(); alt(); };
    document.body.appendChild(o);
  }
  function closeGrid() { if (ov) { ov.style.display = 'none'; chips(''); } }
  return { openGrid, closeGrid, openSplat };
})();