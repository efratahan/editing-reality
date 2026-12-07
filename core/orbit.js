function makeOrbit(cam, canvas, { onTap = () => {}, minDist = 0.35, maxDist = 20, minPitch = -0.2, maxPitch = 1.45, toWorld = null, grab = null } = {}) {
  const W = toWorld || (v => v);
  const V = {
    tgt: new THREE.Vector3(), dist: 5, yaw: 0, pitch: 0.5,
    place() {
      const p = new THREE.Vector3(V.tgt.x + V.dist * Math.cos(V.pitch) * Math.cos(V.yaw), V.tgt.y + V.dist * Math.cos(V.pitch) * Math.sin(V.yaw), V.tgt.z + V.dist * Math.sin(V.pitch));
      cam.position.copy(W(p)); cam.lookAt(W(V.tgt.clone()));
    },
    set(t, dist, yaw, pitch) { V.tgt.set(t[0], t[1], t[2]); V.dist = dist; V.yaw = yaw; V.pitch = pitch; V.place(); },
    attach() {
      let drag = null;
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      canvas.addEventListener('pointerdown', e => { if (grab && grab(e)) { drag = null; return; } drag = { x: e.clientX, y: e.clientY, b: (e.shiftKey || e.button === 2) ? 1 : 0, moved: false }; });
      addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        if (drag.b) {
          const s = V.dist * 0.0016; const rt = new THREE.Vector3(Math.sin(V.yaw), -Math.cos(V.yaw), 0);   
          V.tgt.addScaledVector(rt, -dx * s); V.tgt.z += dy * s;
        } else { V.yaw -= dx * 0.006; V.pitch = Math.min(maxPitch, Math.max(minPitch, V.pitch + dy * 0.005)); }
        drag.x = e.clientX; drag.y = e.clientY; V.place();
      });
      addEventListener('pointerup', e => { if (drag && !drag.moved) onTap(e); drag = null; });
      addEventListener('wheel', e => { if (e.target === canvas && Math.abs(e.deltaX) > 0) e.preventDefault(); }, { passive: false, capture: true });
      canvas.addEventListener('wheel', e => {
        e.preventDefault();
        const zoom = k => { V.dist = Math.min(maxDist, Math.max(minDist, V.dist * (1 + k))); };
        const mouseWheel = e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY);
        if (e.ctrlKey) zoom(e.deltaY * 0.01);
        else if (mouseWheel) zoom(Math.sign(e.deltaY) * 0.08);
        else zoom(Math.max(-40, Math.min(40, e.deltaY)) * 0.0025);
        V.place();
      }, { passive: false });
    }
  };
  return V;
}