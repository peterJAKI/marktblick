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
  // ---- Feine, geschnitzte Holzfiguren (nur Tablet und PC) ----
  const FEIN = Math.min(screen.width, screen.height) >= 600;
  function maserung(hell) {
    const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H), P = Math.PI * 2;
    const A = hell ? [226, 200, 156] : [32, 24, 20], B = hell ? [186, 146, 98] : [10, 8, 7], L = hell ? [240, 222, 186] : [62, 47, 38], S = hell ? 0.55 : 0.8;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = j / H;
      let r = Math.sin(P * 6 * u + 2.2 * Math.sin(P * (2 * u + 1.3 * v)) + 1.4 * Math.sin(P * 3 * v + P * u));
      r = 0.5 + 0.5 * r; const fein = 0.5 + 0.5 * Math.sin(P * 37 * u + 4 * Math.sin(P * 5 * v + P * 3 * u));
      const k = (Math.pow(r, 4) * 0.6 + fein * 0.1 + Math.random() * 0.05) * S, g = Math.pow(1 - r, 8) * 0.35, o = (j * W + i) * 4;
      for (let n = 0; n < 3; n++) d.data[o + n] = A[n] + (B[n] - A[n]) * Math.min(1, k) + (L[n] - A[n]) * g;
      d.data[o + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; return t;
  }
  let FM = null;
  function feinMat() {
    if (FM) return FM; const mk = (hell) => { const t = maserung(hell), b = t.clone(); b.encoding = T.LinearEncoding; b.needsUpdate = true;
      return new T.MeshPhysicalMaterial({ map: t, bumpMap: b, bumpScale: 0.006, roughness: hell ? 0.42 : 0.34, clearcoat: 0.45, clearcoatRoughness: 0.32, sheen: 0 }); };
    FM = { w: mk(true), b: mk(false), aw: new T.MeshStandardMaterial({ color: 0x6b5238, roughness: 0.6 }), ab: new T.MeshStandardMaterial({ color: 0x050404, roughness: 0.5 }),
      filz: new T.MeshStandardMaterial({ color: 0x0d2f52, roughness: 1 }) };
    return FM;
  }
  const glatt = (p, n = 110) => { const k = new T.CatmullRomCurve3(p.map(([r, h]) => new T.Vector3(r, h, 0)), false, 'centripetal');
    return new T.LatheGeometry(k.getPoints(n).map((q) => new T.Vector2(Math.max(0, q.x), q.y)), 56); };
  const fuss = [[0, 0.012], [0.36, 0.012], [0.385, 0.03], [0.38, 0.058], [0.35, 0.072], [0.345, 0.088], [0.36, 0.1], [0.34, 0.118], [0.3, 0.13], [0.28, 0.15], [0.29, 0.168], [0.27, 0.185]];
  const ring = (r, y, t = 0.022) => { const m = new T.Mesh(new T.TorusGeometry(r, t, 12, 56)); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };
  const kugel = (r, y) => teil(new T.SphereGeometry(r, 32, 22), y);
  const FBAU = {
    p: () => [teil(glatt([...fuss, [0.22, 0.23], [0.16, 0.31], [0.12, 0.4], [0.11, 0.44], [0.19, 0.47], [0.2, 0.49], [0.12, 0.51], [0.09, 0.53], [0, 0.54]])), kugel(0.145, 0.64)],
    r: () => { const g = [teil(glatt([...fuss, [0.25, 0.24], [0.225, 0.34], [0.215, 0.5], [0.23, 0.55], [0.29, 0.58], [0.3, 0.6], [0.295, 0.7], [0.305, 0.75], [0.31, 0.78], [0.22, 0.78], [0.21, 0.72], [0, 0.72]])), ring(0.235, 0.53, 0.018)];
      for (let i = 0; i < 6; i++) { const s = new T.Shape(), a0 = i * Math.PI / 3 + 0.12, a1 = a0 + Math.PI / 3 - 0.3;
        s.absarc(0, 0, 0.31, a0, a1, false); s.absarc(0, 0, 0.22, a1, a0, true);
        const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.77; g.push(m); }
      return g; },
    b: () => { const mitra = teil(glatt([[0, 0.7], [0.12, 0.7], [0.165, 0.75], [0.185, 0.82], [0.17, 0.9], [0.13, 0.97], [0.07, 1.02], [0, 1.04]], 80));
      const schlitz = new T.Mesh(new T.BoxGeometry(0.028, 0.17, 0.27)); schlitz.position.set(0.085, 0.88, 0); schlitz.rotation.z = -0.7; schlitz.userData.akzent = true;
      return [teil(glatt([...fuss, [0.24, 0.24], [0.17, 0.32], [0.13, 0.5], [0.12, 0.6], [0.2, 0.63], [0.21, 0.65], [0.13, 0.67], [0.19, 0.69], [0.12, 0.71], [0, 0.71]])), ring(0.13, 0.48, 0.015), mitra, schlitz, kugel(0.05, 1.08)]; },
    q: () => { const g = [teil(glatt([...fuss, [0.26, 0.25], [0.19, 0.34], [0.14, 0.6], [0.13, 0.69], [0.23, 0.72], [0.24, 0.74], [0.14, 0.76], [0.21, 0.79], [0.13, 0.82], [0.15, 0.87], [0.2, 0.95], [0.235, 1.0], [0.215, 1.02], [0.13, 0.99], [0, 0.99]])), ring(0.145, 0.55, 0.016)];
      for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9, z = teil(new T.ConeGeometry(0.04, 0.09, 12), 1.05); z.position.x = Math.cos(a) * 0.205; z.position.z = Math.sin(a) * 0.205; g.push(z, kugel(0.024, 1.1).translateX(Math.cos(a) * 0.205).translateZ(Math.sin(a) * 0.205)); }
      g.push(teil(glatt([[0, 0.99], [0.12, 0.99], [0.11, 1.05], [0.06, 1.1], [0, 1.11]], 40)), kugel(0.055, 1.15)); return g; },
    k: () => { const kr = new T.Shape(), a = 0.035, b = 0.11, o = 0.17; kr.moveTo(-a, 0); kr.lineTo(a, 0); kr.lineTo(a, o - a); kr.lineTo(b - 0.03, o - a); kr.lineTo(b - 0.03, o + a); kr.lineTo(a, o + a); kr.lineTo(a, 0.26); kr.lineTo(-a, 0.26); kr.lineTo(-a, o + a); kr.lineTo(-b + 0.03, o + a); kr.lineTo(-b + 0.03, o - a); kr.lineTo(-a, o - a); kr.lineTo(-a, 0);
      const kreuz = new T.Mesh(new T.ExtrudeGeometry(kr, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3 })); kreuz.geometry.translate(0, 0, -0.025); kreuz.position.y = 1.13;
      return [teil(glatt([...fuss, [0.27, 0.25], [0.2, 0.34], [0.15, 0.66], [0.14, 0.75], [0.245, 0.78], [0.255, 0.8], [0.15, 0.82], [0.22, 0.85], [0.14, 0.87], [0.16, 0.92], [0.22, 1.02], [0.235, 1.05], [0.17, 1.08], [0.09, 1.12], [0.05, 1.14], [0, 1.15]])), ring(0.155, 0.58, 0.016), kreuz]; },
    n: () => { const s = new T.Shape();
      s.moveTo(0.21, 0); s.quadraticCurveTo(0.25, 0.14, 0.24, 0.26); s.quadraticCurveTo(0.24, 0.46, 0.15, 0.6); s.quadraticCurveTo(0.1, 0.68, 0.06, 0.72);
      s.lineTo(0.03, 0.8); s.lineTo(-0.01, 0.72); s.quadraticCurveTo(-0.08, 0.7, -0.14, 0.64); s.quadraticCurveTo(-0.24, 0.56, -0.32, 0.46);
      s.quadraticCurveTo(-0.36, 0.41, -0.33, 0.37); s.quadraticCurveTo(-0.29, 0.34, -0.24, 0.36); s.lineTo(-0.2, 0.38);
      s.quadraticCurveTo(-0.13, 0.4, -0.08, 0.34); s.quadraticCurveTo(-0.05, 0.3, -0.12, 0.2); s.quadraticCurveTo(-0.2, 0.1, -0.22, 0); s.lineTo(0.21, 0);
      const kopf = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.055, bevelSegments: 6, curveSegments: 24 }));
      kopf.geometry.translate(0, 0, -0.08); kopf.geometry.scale(1, 1, 1); kopf.position.y = 0.2; const g = [teil(glatt([...fuss, [0.25, 0.2], [0, 0.2]], 70)), kopf];
      for (const z of [-1, 1]) {
        const auge = kugel(0.026, 0.79); auge.position.set(-0.11, 0.79, z * 0.125); auge.userData.akzent = true; g.push(auge);
        const nuester = kugel(0.018, 0.62); nuester.position.set(-0.31, 0.62, z * 0.07); nuester.userData.akzent = true; g.push(nuester);
        const ohr = teil(new T.ConeGeometry(0.04, 0.13, 14), 1.01); ohr.position.set(0.04, 1.01, z * 0.06); ohr.rotation.z = 0.25; g.push(ohr); }
      for (let i = 0; i < 8; i++) { const k = i / 7, m = kugel(0.05, 0); m.scale.set(0.7, 1.5, 0.75); m.position.set(0.09 + k * 0.17 - k * k * 0.02, 0.93 - k * 0.55, 0); m.rotation.z = -0.5 - k * 0.3; g.push(m); }
      return g; }
  };
  const vorlage = {};
  function figur(t, c) {
    const key = t + c; if (!vorlage[key]) { const g = new T.Group();
      if (FEIN) { const M = feinMat(); for (const m of FBAU[t]()) { m.material = m.userData.akzent ? M['a' + c] : M[c]; m.castShadow = true; m.receiveShadow = true; g.add(m); }
        const f = new T.Mesh(new T.CylinderGeometry(0.355, 0.355, 0.012, 48), M.filz); f.position.y = 0.006; g.add(f); g.scale.setScalar(1.04); }
      else { for (const m of BAU[t]()) { m.material = MAT[c]; m.castShadow = true; m.receiveShadow = true; g.add(m); } g.scale.setScalar(1.08); }
      vorlage[key] = g; }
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
  function kamera(flip) { const s = flip ? -1 : 1, k = Math.max(0.8, Math.min(1, 1 - (cam.aspect - 1) * 0.75)); cam.position.set(0, 11.6 * k, 10.4 * s * k); ctrl.target.set(0, 0, 0.45 * s); ctrl.update(); }

  function start(el, cb) {
    wrap = el; klick = cb;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
    wrap.appendChild(renderer.domElement);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new T.HemisphereLight(0xffffff, 0x223344, 0.62)); if (FEIN) { const spitz = new T.DirectionalLight(0xfff1dc, 0.35); spitz.position.set(5, 6, -7); scene.add(spitz); }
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
  function groesseAnpassen() { const w = wrap.clientWidth, h = wrap.clientHeight || w; if (!w || (w + 'x' + h === groesse)) { render(); return; } groesse = w + 'x' + h; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; const alt = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); if (Math.abs(alt - cam.aspect) > 0.04 && flipAlt !== null) kamera(flipAlt); render(); }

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
