/* Peters Schach – 3D-Ansicht (braucht three.js 0.147 + OrbitControls) */
(function () {
  const T = window.THREE;
  let renderer, scene, cam, ctrl, wrap, klick, ebene, figGruppe, markGruppe, zuletzt = null, flipAlt = null, groesse = 0;
  const MAT = {
    w: new T.MeshStandardMaterial({ color: 0xf4e9d4, roughness: 0.42, metalness: 0.02 }),
    b: new T.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.28, metalness: 0.1 })
  };
  const V = (r, h) => new T.Vector2(r, h);
  const lathe = (p) => new T.LatheGeometry(p.map(([r, h]) => V(r, h)), 40);
  const sockel = [[0, 0], [0.36, 0], [0.37, 0.04], [0.35, 0.08], [0.3, 0.1], [0.3, 0.13], [0.25, 0.15]];

  // Figuren als Gruppen aus Drehkörpern bauen
  function teil(geo, y = 0) { const m = new T.Mesh(geo); m.position.y = y; return m; }
  const BAU = {
    p: () => [teil(lathe([...sockel, [0.18, 0.2], [0.12, 0.38], [0.17, 0.42], [0.11, 0.45], [0, 0.45]])), teil(new T.SphereGeometry(0.15, 28, 20), 0.56)],
    r: () => { const g = [teil(lathe([...sockel, [0.24, 0.2], [0.22, 0.5], [0.28, 0.54], [0.28, 0.68], [0, 0.68]]))];
      for (let i = 0; i < 4; i++) { const z = teil(new T.BoxGeometry(0.12, 0.1, 0.12), 0.72); const a = i * Math.PI / 2 + Math.PI / 4; z.position.x = Math.cos(a) * 0.19; z.position.z = Math.sin(a) * 0.19; g.push(z); } return g; },
    b: () => { const k = teil(new T.SphereGeometry(0.16, 28, 20), 0.78); k.scale.set(1, 1.45, 1);
      return [teil(lathe([...sockel, [0.2, 0.22], [0.12, 0.55], [0.2, 0.58], [0.12, 0.61], [0, 0.61]])), k, teil(new T.SphereGeometry(0.055, 16, 12), 1.03)]; },
    q: () => { const g = [teil(lathe([...sockel, [0.22, 0.22], [0.13, 0.66], [0.22, 0.7], [0.14, 0.73], [0.2, 0.9], [0, 0.9]]))];
      for (let i = 0; i < 8; i++) { const s = teil(new T.SphereGeometry(0.04, 12, 10), 0.92); const a = i * Math.PI / 4; s.position.x = Math.cos(a) * 0.18; s.position.z = Math.sin(a) * 0.18; g.push(s); }
      g.push(teil(new T.SphereGeometry(0.07, 16, 12), 0.97)); return g; },
    k: () => [teil(lathe([...sockel, [0.23, 0.22], [0.14, 0.7], [0.23, 0.74], [0.15, 0.77], [0.21, 0.94], [0, 0.94]])),
      teil(new T.BoxGeometry(0.06, 0.24, 0.06), 1.06), teil(new T.BoxGeometry(0.18, 0.06, 0.06), 1.1)],
    n: () => { const s = new T.Shape();
      s.moveTo(-0.17, 0); s.lineTo(0.2, 0); s.lineTo(0.16, 0.2); s.quadraticCurveTo(0.26, 0.42, 0.06, 0.6); s.lineTo(0.02, 0.7);
      s.lineTo(-0.04, 0.6); s.quadraticCurveTo(-0.22, 0.56, -0.3, 0.42); s.lineTo(-0.26, 0.36); s.quadraticCurveTo(-0.12, 0.4, -0.06, 0.32);
      s.quadraticCurveTo(-0.2, 0.2, -0.17, 0);
      const kopf = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }));
      kopf.geometry.translate(0, 0, -0.13); kopf.position.y = 0.17;
      return [teil(lathe([...sockel, [0.24, 0.17], [0, 0.17]])), kopf]; }
  };
  const vorlage = {};
  function figur(t, c) {
    const key = t + c; if (!vorlage[key]) { const g = new T.Group(); for (const m of BAU[t]()) { m.material = MAT[c]; m.castShadow = true; m.receiveShadow = true; g.add(m); } g.scale.setScalar(1.08); vorlage[key] = g; }
    const g = vorlage[key].clone(); if (t === 'n') g.rotation.y = c === 'w' ? 0 : Math.PI; return g;
  }
  const pos = (sq) => [('abcdefgh'.indexOf(sq[0])) - 3.5, 3.5 - (+sq[1] - 1)];

  // Brett-Textur aus Holz
  function holz() {
    const c = document.createElement('canvas'), N = 1024, f = N / 8, x = c.getContext('2d'); c.width = c.height = N;
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) {
      const hell = (r + q) % 2 === 0; x.fillStyle = hell ? '#efd3a4' : '#8f5c33'; x.fillRect(q * f, r * f, f, f);
      x.save(); x.beginPath(); x.rect(q * f, r * f, f, f); x.clip();
      for (let i = 0; i < 26; i++) { x.strokeStyle = hell ? `rgba(150,100,50,${0.05 + Math.random() * 0.08})` : `rgba(40,20,5,${0.08 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 2.5;
        x.beginPath(); const y0 = r * f + Math.random() * f, vert = (r + q) % 2 === 1;
        if (vert) { const x0 = q * f + Math.random() * f; x.moveTo(x0, r * f); x.bezierCurveTo(x0 + 6, r * f + f / 3, x0 - 6, r * f + 2 * f / 3, x0 + 3, r * f + f); }
        else { x.moveTo(q * f, y0); x.bezierCurveTo(q * f + f / 3, y0 + 6, q * f + 2 * f / 3, y0 - 6, q * f + f, y0 + 3); } x.stroke(); }
      x.restore(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; return t;
  }

  function render() { if (renderer) renderer.render(scene, cam); }
  function kamera(flip) { const s = flip ? -1 : 1; cam.position.set(0, 11.6, 10.4 * s); ctrl.target.set(0, 0, 0.45 * s); ctrl.update(); }

  function start(el, cb) {
    wrap = el; klick = cb;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
    wrap.appendChild(renderer.domElement);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new T.HemisphereLight(0xffffff, 0x223344, 0.62));
    const sonne = new T.DirectionalLight(0xffffff, 0.85); sonne.position.set(-4, 10, 6); sonne.castShadow = true;
    sonne.shadow.mapSize.set(1024, 1024); Object.assign(sonne.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); sonne.shadow.bias = -0.0005; scene.add(sonne);
    const rahmen = new T.Mesh(new T.BoxGeometry(9.1, 0.35, 9.1), new T.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.6 })); rahmen.position.y = -0.2; rahmen.receiveShadow = true; scene.add(rahmen);
    const gold = new T.Mesh(new T.BoxGeometry(8.16, 0.36, 8.16), new T.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.35, metalness: 0.5 })); gold.position.y = -0.19; scene.add(gold);
    ebene = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshStandardMaterial({ map: holz(), roughness: 0.55 })); ebene.rotation.x = -Math.PI / 2; ebene.receiveShadow = true; scene.add(ebene);
    figGruppe = new T.Group(); markGruppe = new T.Group(); scene.add(markGruppe, figGruppe);
    ctrl = new T.OrbitControls(cam, renderer.domElement); ctrl.enablePan = false; ctrl.minDistance = 7; ctrl.maxDistance = 20; ctrl.maxPolarAngle = 1.32; ctrl.minPolarAngle = 0.15;
    ctrl.addEventListener('change', render); kamera(false);
    let d0 = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { d0 = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8) return; const r = renderer.domElement.getBoundingClientRect();
      const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
      const hit = ray.intersectObject(ebene)[0]; if (!hit) return; const f = Math.floor(hit.point.x + 4), rk = Math.floor(4 - hit.point.z);
      if (f >= 0 && f < 8 && rk >= 0 && rk < 8) klick('abcdefgh'[f] + (rk + 1));
    });
    new ResizeObserver(groesseAnpassen).observe(wrap); groesseAnpassen();
  }
  function groesseAnpassen() { const w = wrap.clientWidth, h = wrap.clientHeight || w; if (!w || (w === groesse && h)) { render(); return; } groesse = w; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = w / h; cam.updateProjectionMatrix(); render(); }

  const markMat = (farbe, op) => new T.MeshBasicMaterial({ color: farbe, transparent: true, opacity: op, depthWrite: false });
  function feld(sq, farbe, op) { const [x, z] = pos(sq); const m = new T.Mesh(new T.PlaneGeometry(1, 1), markMat(farbe, op)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.005, z); markGruppe.add(m); }

  function sync(s) {
    if (!renderer) return;
    if (s.flip !== flipAlt) { flipAlt = s.flip; kamera(s.flip); }
    figGruppe.clear(); markGruppe.clear();
    if (s.last) for (const q of s.last) feld(q, 0xf5c542, 0.38);
    if (s.sel) feld(s.sel, 0xf5c542, 0.7);
    if (s.check) feld(s.check, 0xff3b3b, 0.6);
    if (s.hint) for (const q of s.hint) feld(q, 0x1e6bff, 0.55);
    for (const l of s.legal) { const [x, z] = pos(l.to);
      const m = l.cap ? new T.Mesh(new T.RingGeometry(0.36, 0.46, 32), markMat(0x0b3a5c, 0.55)) : new T.Mesh(new T.CircleGeometry(0.14, 24), markMat(0x0b3a5c, 0.55));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); markGruppe.add(m); }
    let anim = null; const neu = s.last ? s.last.join('') : '';
    for (const p of s.pieces) { const g = figur(p.type, p.color), [x, z] = pos(p.sq); g.position.set(x, 0, z); figGruppe.add(g);
      if (neu && neu !== zuletzt && s.last[1] === p.sq) anim = { g, von: pos(s.last[0]), nach: [x, z] }; }
    zuletzt = neu;
    if (anim) { const t0 = performance.now(), D = 320; const step = (t) => { const k = Math.min(1, (t - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        anim.g.position.set(anim.von[0] + (anim.nach[0] - anim.von[0]) * e, Math.sin(Math.PI * k) * 0.6, anim.von[1] + (anim.nach[1] - anim.von[1]) * e); render(); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); }
    render();
  }
  function reset() { flipAlt = null; }
  window.Drei = { start, sync, reset, ansicht: () => { if (cam) { kamera(!!flipAlt); render(); } } };
})();
