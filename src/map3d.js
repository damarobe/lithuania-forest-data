// 3D map of Lithuania. Built with: npx esbuild src/map3d.js --bundle --minify --format=iife --outfile=js/map3d.min.js
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const K = 3, LON = 23.88, LAT = 55.17, CX = Math.cos(LAT * Math.PI / 180) * K;
const pt = ([lon, lat]) => new THREE.Vector2((lon - LON) * CX, (lat - LAT) * K);
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;

window.Map3D = {
  create(el, { mun, cty, cities, onHover, onPick }) {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2'))) return null;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
    const cv = renderer.domElement; el.appendChild(cv);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
    const home = new THREE.Vector3(0, 9.6, 10.2), target = new THREE.Vector3(0, .1, .3);
    const ctl = new OrbitControls(cam, cv);
    ctl.enablePan = false; ctl.enableZoom = false; ctl.enableDamping = true; ctl.minDistance = 5; ctl.maxDistance = 30;
    ctl.minPolarAngle = .15; ctl.maxPolarAngle = 1.35; cv.style.touchAction = 'pan-y';
    scene.add(new THREE.HemisphereLight(0xffffff, 0x41604f, 2.1));
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.6); sun.position.set(-7, 9, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 30 });
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun);
    const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);

    const lineMat = new THREE.LineBasicMaterial({ color: 0x14392c, transparent: true, opacity: .55 });
    const build = list => list.map(d => {
      const shapes = polys(d.geo).map(p => { const s = new THREE.Shape(p[0].map(pt)); s.holes = p.slice(1).map(h => new THREE.Path(h.map(pt))); return s; });
      const geo = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false });
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.scale.z = .05;
      const seg = []; polys(d.geo).forEach(p => p.forEach(r => { for (let i = 1; i < r.length; i++) { const a = pt(r[i - 1]), b = pt(r[i]); seg.push(a.x, a.y, 1.002, b.x, b.y, 1.002); } }));
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
      m.add(new THREE.LineSegments(lg, lineMat)); m.userData = { id: d.id, h: .05, to: .05, c: new THREE.Color(), from: new THREE.Color() }; return m;
    });
    const G = { mun: new THREE.Group(), cty: new THREE.Group() };
    build(mun).forEach(m => G.mun.add(m)); build(cty).forEach(m => G.cty.add(m)); root.add(G.mun, G.cty);

    // One tree stands for a fixed area of forest; positions are random inside each municipality.
    const all = []; mun.forEach((m, i) => m.trees.forEach((t, j) => all.push({ i, j, p: pt(t), s: .75 + ((j * 37 % 100) / 100) * .5, k: 0 })));
    const cone = new THREE.ConeGeometry(.034, .17, 6); cone.rotateX(Math.PI / 2); cone.translate(0, 0, .085);
    const trees = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial({ color: 0xffffff }), all.length); trees.castShadow = true; trees.frustumCulled = false;
    all.forEach((t, n) => trees.setColorAt(n, new THREE.Color().setHSL(.40 - (t.j % 7) * .008, .46, .19 + (t.j % 5) * .022))); root.add(trees);
    const M4 = new THREE.Matrix4();
    let want = null, showTrees = false;

    const tags = cities.map(c => { const d = document.createElement('span'); d.className = 'tag'; d.textContent = c.n; el.appendChild(d); return { d, c, p: pt(c.at) }; });
    const v3 = new THREE.Vector3();
    let W = 1, H = 1, raf = 0, t0 = 0, moving = false, dirty = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const active = () => G.mun.visible ? G.mun : G.cty;

    function place(k) {
      active().children.forEach(m => { const u = m.userData; u.h = u.h0 + (u.to - u.h0) * k; m.scale.z = Math.max(u.h, .02); m.material.color.copy(u.from).lerp(u.c, k); });
      if (showTrees) { all.forEach((t, n) => { const goal = t.j < want[t.i] ? 1 : 0, s = (t.k + (goal - t.k) * k) * t.s; M4.makeScale(s || 1e-4, s || 1e-4, s || 1e-4); M4.setPosition(t.p.x, t.p.y, G.mun.children[t.i].scale.z); trees.setMatrixAt(n, M4); if (k === 1) t.k = goal; }); trees.instanceMatrix.needsUpdate = true; }
      renderer.shadowMap.needsUpdate = true;
    }
    function tick(now) {
      raf = 0; let again = false;
      if (moving) { const k = reduce ? 1 : Math.min(1, (now - t0) / 550), e = 1 - (1 - k) ** 3; place(k === 1 ? 1 : e); moving = k < 1; again = moving; }
      if (ctl.update()) again = true;
      renderer.render(scene, cam);
      tags.forEach(t => { const m = t.m; v3.set(t.p.x, (m ? m.scale.z : 0) + .1, -t.p.y).project(cam); t.d.style.transform = `translate(${(v3.x + 1) / 2 * W}px,${(1 - v3.y) / 2 * H}px) translate(-50%,-100%)`; });
      if (again) kick();
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    ctl.addEventListener('change', kick);

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null, last = null;
    const hit = e => { const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(active().children, false)[0]; return h && h.object; };
    const lift = m => { if (last === m) return; if (last) last.material.emissive.setHex(0); last = m || null; if (m) m.material.emissive.setHex(0x3a2a08); kick(); };
    cv.addEventListener('pointermove', e => { if (e.buttons) return; const m = hit(e); lift(m); cv.style.cursor = m ? 'pointer' : 'grab'; onHover(m ? m.userData.id : null, e); });
    cv.addEventListener('pointerleave', e => { lift(null); onHover(null, e); });
    cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const m = hit(e); if (m) onPick(m.userData.id, e); } });

    function size() {
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return; renderer.setSize(W, H); cam.aspect = W / H;
      const f = Math.max(1, 1.32 / cam.aspect); cam.position.copy(home).multiplyScalar(f); ctl.maxDistance = 30 * f; ctl.target.copy(target); cam.updateProjectionMatrix(); ctl.update(); kick();
    }
    const ro = new ResizeObserver(size); ro.observe(el); size();
    return {
      // rows: Map id -> { h: 0..1, color: css colour, trees: count }
      set({ level, rows, trees: tr }) {
        G.mun.visible = level === 'mun'; G.cty.visible = level === 'cty'; showTrees = trees.visible = !!tr;
        if (tr) want = mun.map(m => rows.get(m.id)?.trees || 0);
        active().children.forEach(m => { const u = m.userData, r = rows.get(u.id); u.h0 = u.h; u.to = .06 + (r ? r.h : 0) * 1.15; u.from.copy(m.material.color); u.c.set(r ? r.color : '#8a958c'); });
        const kids = active().children;
        tags.forEach(t => { const id = level === 'mun' ? t.c.mun : t.c.cty; t.m = kids.find(k => k.userData.id === id); });
        t0 = performance.now(); moving = true; kick();
      },
      zoom(f) { cam.position.sub(ctl.target).multiplyScalar(f).clampLength(5, 34).add(ctl.target); kick(); },
      turn(a) { cam.position.sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(ctl.target); kick(); },
      reset: size, destroy() { ro.disconnect(); cancelAnimationFrame(raf); ctl.dispose(); renderer.dispose(); el.replaceChildren(); }
    };
  }
};
