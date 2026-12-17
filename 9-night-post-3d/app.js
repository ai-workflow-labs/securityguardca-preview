/* One night on an example property, drawn in code with three.js (loaded only when the section is near).
   Scrolling moves the camera through the shift; dragging turns the model; nothing takes over the wheel. */
(() => {
  const section = document.querySelector('.np');
  if (!section) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const probe = document.createElement('canvas').getContext('webgl2');
  if (calm || !probe) return;                       // the picture and the list stay as they are

  const stage = section.querySelector('.np-stage'), canvas = section.querySelector('canvas');
  const spotsBox = section.querySelector('.np-spots'), steps = [...section.querySelectorAll('.np-steps li')];
  const timeButtons = [...section.querySelectorAll('.np-times button')], logList = section.querySelector('.np-log ul');
  const resetBtn = section.querySelector('.np-reset'), pauseBtn = section.querySelector('.np-pause');
  const N = steps.length;
  section.classList.add('live');
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();

  const near = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    near.disconnect();
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js').then(start)
      .catch(err => { section.classList.remove('live'); console.warn('3D view not loaded', err); });
  }, { rootMargin: '150% 0px' });
  near.observe(section);

  function start(T) {
    const RED = 0xE02B20, HOT = 0xFF1903;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    const scene = new T.Scene();
    scene.background = new T.Color(0x05060a);
    scene.fog = new T.Fog(0x05060a, 90, 210);
    const camera = new T.PerspectiveCamera(34, 1, 1, 400);

    /* ---------- light ---------- */
    scene.add(new T.HemisphereLight(0xa8bce8, 0x2a2420, 2.1));
    const moon = new T.DirectionalLight(0xc4d4ff, 2.4);
    moon.position.set(-30, 60, 25);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1536, 1536);
    Object.assign(moon.shadow.camera, { left: -55, right: 55, top: 45, bottom: -45, near: 1, far: 150 });
    moon.shadow.bias = -0.0006;
    scene.add(moon);

    /* ---------- helpers ---------- */
    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .82, metalness: .08, ...o });
    const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, ...o });
    const add = (mesh, x = 0, y = 0, z = 0, parent = scene) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
    const box = (w, h, d, material, x, y, z, parent, shadow = true) => {
      const m = add(new T.Mesh(new T.BoxGeometry(w, h, d), material), x, y, z, parent);
      m.castShadow = m.receiveShadow = shadow;
      return m;
    };
    const edges = (mesh, color = 0x6b7689, opacity = .55) => {
      mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry), new T.LineBasicMaterial({ color, transparent: true, opacity })));
    };
    const radial = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      return new T.CanvasTexture(c);
    })();
    const pool = (x, z, size, color, opacity, y = .09) => {
      const m = add(new T.Mesh(new T.PlaneGeometry(size, size), flat(color, { map: radial, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending })), x, y, z);
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    const glow = (color, size, opacity = .8) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: radial, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }));
      s.scale.set(size, size, 1);
      return s;
    };

    /* ---------- ground, road, parking ---------- */
    const ground = add(new T.Mesh(new T.PlaneGeometry(600, 600), mat(0x10131a, { roughness: 1 })));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    const grid = new T.GridHelper(240, 80, 0x1b2130, 0x141926); grid.position.y = .02; scene.add(grid);
    box(60, .1, 44, mat(0x222733, { roughness: .95 }), 0, .03, 0, scene, false);               // the property slab
    box(160, .08, 9, mat(0x101218), 0, .05, 29, scene, false);                                  // street
    for (let x = -76; x <= 76; x += 6) box(2.6, .02, .16, flat(0x5d6475), x, .11, 29, scene, false);
    box(8, .09, 8, mat(0x101218), 0, .09, 21, scene, false);                                    // entry
    for (let i = 0; i <= 8; i++) box(.12, .02, 5.4, flat(0x7a8193), -26 + i * 2.9, .12, 4.4, scene, false);
    for (let i = 0; i <= 8; i++) box(.12, .02, 5.4, flat(0x7a8193), -26 + i * 2.9, .12, 15.2, scene, false);

    /* ---------- buildings with lit windows ---------- */
    const windows = [];
    function building(x, z, w, h, d) {
      const b = box(w, h, d, mat(0x39414f), x, h / 2, z); edges(b, 0x8d9ab3, .7);
      const roof = box(w - .8, .35, d - .8, mat(0x2a303d), x, h + .17, z); edges(roof, 0x8d9ab3, .45);
      box(2.6, .9, 2, mat(0x2b313e), x - w / 4, h + .8, z, scene);                              // roof plant
      for (let floor = 1.7; floor < h - .6; floor += 2.5) {
        for (let wx = -w / 2 + 1.3; wx <= w / 2 - 1.2; wx += 1.9) windows.push([x + wx, floor, z + d / 2 + .03, 0]);
        for (let wz = -d / 2 + 1.3; wz <= d / 2 - 1.2; wz += 1.9) {
          windows.push([x + w / 2 + .03, floor, z + wz, Math.PI / 2], [x - w / 2 - .03, floor, z + wz, -Math.PI / 2]);
        }
      }
      return b;
    }
    building(-14, -10, 20, 8.4, 11);
    building(14, -10, 19, 6.4, 13);
    building(18, 9, 9, 4.2, 8);
    const panes = new T.InstancedMesh(new T.PlaneGeometry(1.15, 1.25), flat(0xffffff, { side: T.DoubleSide }), windows.length);
    const dummy = new T.Object3D(), tint = new T.Color();
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    windows.forEach(([x, y, z, r], i) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, r, 0); dummy.updateMatrix();
      panes.setMatrixAt(i, dummy.matrix);
      const n = rnd();
      panes.setColorAt(i, tint.set(n > .8 ? 0xffd39a : n > .7 ? 0xb4c8ee : 0x0d1119));
    });
    scene.add(panes);

    /* loading bay of the warehouse: the fire watch spot */
    const bay = box(6, 3.6, .2, flat(0x2a1310), 14, 1.85, -3.42, scene, false); edges(bay, RED, .9);
    const bayGlow = pool(14, -.6, 11, HOT, 0);
    const rings = [0, 1, 2].map(() => {
      const r = add(new T.Mesh(new T.RingGeometry(.92, 1, 64), flat(HOT, { transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })), 14, .2, -.8);
      r.rotation.x = -Math.PI / 2; return r;
    });

    /* ---------- fence with one gap, gate house, barrier ---------- */
    const posts = [];
    const fenceRun = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 1.5);
      for (let i = 0; i <= n; i++) posts.push([x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n]);
      [.85, 1.75].forEach(y => {
        const rail = box(len, .07, .07, mat(0x8a93a6, { metalness: .5, roughness: .4 }), (x1 + x2) / 2, y, (z1 + z2) / 2, scene, false);
        rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      });
    };
    fenceRun(-30, -22, 30, -22); fenceRun(30, -22, 30, 22); fenceRun(30, 22, 4.4, 22); fenceRun(-4.4, 22, -30, 22);
    fenceRun(-30, 22, -30, -3); fenceRun(-30, -8.5, -30, -22);                                  // the gap the site walk finds
    const postMesh = new T.InstancedMesh(new T.BoxGeometry(.12, 2.1, .12), mat(0x9aa3b5, { metalness: .55, roughness: .4 }), posts.length);
    posts.forEach(([x, z], i) => { dummy.position.set(x, 1.05, z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); postMesh.setMatrixAt(i, dummy.matrix); });
    postMesh.castShadow = true; scene.add(postMesh);

    const booth = box(3.4, 2.9, 3, mat(0xe9ebf0, { roughness: .55 }), -6.6, 1.45, 19.4); edges(booth, 0x222833, .8);
    box(4.1, .3, 3.7, mat(RED), -6.6, 3.05, 19.4);
    box(2.2, 1.1, .08, flat(0xffd9a6), -6.6, 1.85, 20.93, scene, false);
    pool(-5, 21, 12, 0xffd9a6, .42);
    const arm = new T.Group(); arm.position.set(-4.2, 1.25, 22); scene.add(arm);
    for (let i = 0; i < 8; i++) box(1, .17, .17, flat(i % 2 ? 0xffffff : RED), .5 + i, 0, 0, arm, false);
    box(.5, 1.4, .5, mat(0xd7dae2), -4.3, .7, 22);

    /* ---------- lamps ---------- */
    [[-28, 10], [-28, -16], [-12, 2], [-12, 19.5], [4, 19.5], [28, 17], [28, -2], [-1, -19]].forEach(([x, z]) => {
      box(.16, 5.4, .16, mat(0x6d7587, { metalness: .6 }), x, 2.7, z, scene, false);
      box(.7, .16, .34, flat(0xfff0cf), x, 5.45, z, scene, false);
      add(glow(0xffd9a0, 2.6, .6), x, 5.35, z);
      pool(x, z, 11, 0xffc77d, .2);
    });

    /* ---------- cars ---------- */
    const side = new T.Shape();                       // a saloon seen from the side, extruded across
    side.moveTo(-2.25, .42);
    side.lineTo(-2.2, 1.0); side.quadraticCurveTo(-2.1, 1.18, -1.55, 1.2);
    side.quadraticCurveTo(-.85, 1.88, -.1, 1.88); side.quadraticCurveTo(.62, 1.87, 1.15, 1.25);
    side.quadraticCurveTo(2.18, 1.14, 2.27, .82); side.lineTo(2.25, .42); side.closePath();
    const carGeo = new T.ExtrudeGeometry(side, { depth: 1.68, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 14 });
    carGeo.translate(0, 0, -.84);
    const glass = new T.Shape();
    glass.moveTo(-1.25, 1.27); glass.quadraticCurveTo(-.7, 1.76, -.1, 1.76); glass.quadraticCurveTo(.5, 1.75, .93, 1.27); glass.closePath();
    const glassGeo = new T.ExtrudeGeometry(glass, { depth: 1.92, bevelEnabled: false, curveSegments: 12 });
    glassGeo.translate(0, 0, -.96);
    const wheelGeo = new T.CylinderGeometry(.43, .43, .3, 20); wheelGeo.rotateX(Math.PI / 2);
    function car(color, o = {}) {
      const g = new T.Group();
      const body = new T.Mesh(carGeo, mat(color, { metalness: .55, roughness: .3, ...o })); body.castShadow = true; g.add(body);
      g.add(new T.Mesh(glassGeo, mat(0x0a0d14, { metalness: .8, roughness: .12 })));
      [[-1.45, -.93], [-1.45, .93], [1.45, -.93], [1.45, .93]].forEach(([x, z]) => add(new T.Mesh(wheelGeo, mat(0x07080a)), x, .45, z, g));
      scene.add(g);
      return g;
    }
    [[0, 0x2a2f3a], [1, 0x59606e], [3, 0x1c2029], [6, 0x3b414e]].forEach(([i, c]) => { const g = car(c); g.position.set(-24.5 + i * 2.9, 0, 4.4); g.rotation.y = Math.PI / 2; });
    [[1, 0x454b59], [4, 0x23272f], [5, 0x6a7180]].forEach(([i, c]) => { const g = car(c); g.position.set(-24.5 + i * 2.9, 0, 15.2); g.rotation.y = -Math.PI / 2; });

    const patrol = car(0xf4f5f8, { metalness: .15, roughness: .35 });
    patrol.scale.setScalar(1.08);
    box(3.5, .16, 1.9, mat(RED), 0, .82, 0, patrol, false);
    box(.34, .2, .62, flat(HOT), -.1, 2.02, -.34, patrol, false);
    box(.34, .2, .62, flat(0xffffff), -.1, 2.02, .34, patrol, false);
    const beacon = add(glow(HOT, 3.4, .7), -.1, 2.2, 0, patrol);
    [-.6, .6].forEach(z => {
      add(glow(0xfff2d0, 1.3, .9), 2.3, .85, z, patrol);
      const beam = add(new T.Mesh(new T.PlaneGeometry(9, 2.6), flat(0xfff0cc, { map: radial, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending })), 6.4, .16, z * 1.5, patrol);
      beam.rotation.x = -Math.PI / 2;
    });
    const loop = new T.CatmullRomCurve3([[-24, 9.8], [-12, 9.8], [-1, 9.4], [3, 12], [-1, 14], [-4, 10.4], [-14, 9.8], [-24, 9.8], [-27, 6], [-25, -1], [-18, -1], [-6, .4], [0, 5], [-8, 9.8], [-18, 10]]
      .map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');

    /* ---------- officers: a lit marker with a torch, not a cartoon figure ---------- */
    function officer() {
      const g = new T.Group();
      add(new T.Mesh(new T.CapsuleGeometry(.48, 1.05, 6, 16), mat(0xf2f3f6, { emissive: 0x555a66 })), 0, 1.15, 0, g).castShadow = true;
      add(new T.Mesh(new T.SphereGeometry(.34, 20, 16), mat(0x11141b)), 0, 2.45, 0, g);
      add(new T.Mesh(new T.TorusGeometry(.5, .11, 8, 24), flat(RED)), 0, 1.35, 0, g).rotation.x = Math.PI / 2;
      const ring = add(new T.Mesh(new T.RingGeometry(1.05, 1.28, 48), flat(HOT, { transparent: true, opacity: .95, side: T.DoubleSide, depthWrite: false })), 0, .18, 0, g);
      ring.rotation.x = -Math.PI / 2;
      add(glow(HOT, 5, .45), 0, 1.4, 0, g);
      const torch = new T.Mesh(new T.ConeGeometry(2.1, 6.5, 32, 1, true), flat(0xfff3d6, { transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
      torch.geometry.translate(0, -3.25, 0); torch.geometry.rotateX(-Math.PI / 2);
      add(torch, 0, 1.6, .4, g).rotation.x = .16;
      scene.add(g);
      return g;
    }
    const guard = officer(), watch = officer();

    /* the perimeter round, its tags and the red line drawn behind the officer */
    const round = [[-2, 19.2], [-27.4, 19.2], [-27.4, -19.4], [0, -19.4], [27.4, -19.4], [27.4, 0], [27.4, 19.2], [4, 19.2]].map(([x, z]) => new T.Vector3(x, .3, z));
    const path = new T.CurvePath();
    for (let i = 1; i < round.length; i++) path.add(new T.LineCurve3(round[i - 1], round[i]));
    const tube = new T.TubeGeometry(path, 700, .17, 6, false);
    add(new T.Mesh(tube, flat(RED)));
    add(new T.Mesh(new T.TubeGeometry(path, 700, .08, 4, false), flat(RED, { transparent: true, opacity: .22 })));
    const total = path.getLength();
    const tags = [1, 2, 3, 4, 5, 6].map((i, k) => {
      const p = round[[1, 2, 3, 4, 5, 6][k]];
      let d = 0; for (let j = 1; j <= [1, 2, 3, 4, 5, 6][k]; j++) d += round[j].distanceTo(round[j - 1]);
      box(.3, 1.5, .3, mat(0xc9ced9, { metalness: .5 }), p.x, .75, p.z, scene, false);
      const cap = box(.62, .62, .2, flat(0x4a5266), p.x, 1.75, p.z, scene, false);
      const halo = add(glow(HOT, 4.6, 0), p.x, 1.75, p.z);
      return { n: i, at: d / total, cap, halo, p, lit: false };
    });

    /* ---------- the three weak points found on the site walk ---------- */
    const weak = [[-30, 1.2, -5.7], [28, 1.2, -20], [14, 2.4, -3.2]].map(([x, y, z]) => ({ halo: add(glow(HOT, 6, 0), x, y, z), ring: pool(x, z, 9, HOT, 0, .14) }));

    /* ---------- labels ---------- */
    const spots = [
      { at: [-30, 2.6, -5.7], on: [0], name: 'Gap in the fence', note: 'Weak points are noted on the site walk and written into the post orders.' },
      { at: [28, 3, -20], on: [0], name: 'Unlit rear corner', note: 'A scan tag goes where you care about most, so the corner is checked on every round.' },
      { at: [14, 4.2, -3.2], on: [0], name: 'Open loading bay', note: 'Post orders say who may use it and when it must be shut.' },
      { at: [-6.6, 4.6, 19.4], on: [1, 5], name: 'Gate post', note: 'Visitors and vehicles are checked before the arm lifts.' },
      { follow: guard, lift: 3.6, on: [1, 2], name: 'Officer on post', note: 'Uniformed, California Guard Card holder, trained on your site.' },
      { at: [-27.4, 3.2, -19.4], on: [2, 5], name: 'RFID scan tag', note: 'Scanned every hour of the shift, with a time stamp.' },
      { follow: patrol, lift: 3.4, on: [3, 5], name: 'Patrol car', note: 'Random property checks and written incident reports.' },
      { follow: watch, lift: 3.6, on: [4], name: 'Fire watch', note: 'Logged patrols while an alarm or sprinkler system is down.' },
    ].map(s => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'np-spot off'; el.innerHTML = `<i></i>${s.name}<span>${s.note}</span>`;
      el.addEventListener('click', () => el.classList.toggle('open'));
      spotsBox.append(el);
      return { ...s, el, v: new T.Vector3() };
    });

    /* ---------- camera positions, one per chapter: look-at, turn, tilt, distance ---------- */
    const views = [
      { t: [0, 0, 1], a: 28, e: 44, r: 82 },
      { t: [-4, 1.5, 19], a: 24, e: 23, r: 37 },
      { t: [0, 0, 0], a: -24, e: 55, r: 80 },
      { t: [-10, 1, 8], a: -34, e: 31, r: 50 },
      { t: [12, 2, -1], a: 12, e: 31, r: 47 },
      { t: [0, 0, 2], a: 44, e: 42, r: 86 },
    ];

    /* ---------- state ---------- */
    let width = 0, height = 0, wide = true;
    let target = 0, shown = 0, chapter = -1;
    let dragYaw = 0, dragPitch = 0, spinning = 0, dragging = null, hoverX = 0, hoverY = 0;
    let time = 0, last = 0, paused = false, visible = false, frame = 0, lit = 0;
    const aim = new T.Vector3(0, 0, 0), look = new T.Vector3(), here = new T.Vector3(), tmp = new T.Vector3();
    const smooth = x => x * x * (3 - 2 * x), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    function size() {
      width = stage.clientWidth; height = stage.clientHeight; wide = width > 900;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // keep the model clear of the words: to their right on a wide screen, above them on a phone
      camera.setViewOffset(width, height, wide ? -Math.min(230, width * .14) : 0, wide ? 0 : height * .19, width, height);
      camera.updateProjectionMatrix();
    }
    function read() {
      const head = parseFloat(getComputedStyle(stage).top) || 0, r = section.getBoundingClientRect();
      target = clamp((head - r.top) / Math.max(1, r.height - stage.offsetHeight), 0, 1) * (N - 1);
      wake();
    }

    /* the log: what has happened up to this point of the night */
    let logged = '';
    function writeLog() {
      const rows = [];
      for (let i = 0; i <= chapter; i++) {
        if (i === 2) tags.filter(t => t.lit).forEach(t => rows.push([`19:0${t.n}`, `Tag ${t.n} scanned`]));
        if (i !== 2 || lit === tags.length) rows.push([steps[i].dataset.time, steps[i].dataset.log]);
      }
      const last4 = rows.slice(-4).reverse(), key = JSON.stringify(last4);
      if (key === logged) return;
      const fresh = logged && JSON.parse(logged)[0]?.[1];
      logged = key;
      logList.innerHTML = last4.map(([t, s], i) => `<li class="${i === 0 && s !== fresh ? 'new' : ''}"><time>${t}</time><span>${s}</span></li>`).join('');
    }

    function update(dt) {
      shown += (target - shown) * (1 - Math.exp(-dt * 5));
      if (Math.abs(target - shown) < .001) shown = target;
      const p = shown, i = Math.min(N - 2, Math.floor(p)), k = smooth(clamp((p - i - .15) / .7, 0, 1));
      const A = views[i], B = views[i + 1], mix = key => A[key] + (B[key] - A[key]) * k;

      const now = Math.round(p);
      if (now !== chapter) {
        chapter = now;
        steps.forEach((li, n) => li.classList.toggle('on', n === chapter));
        timeButtons.forEach((b, n) => { b.classList.toggle('done', n <= chapter); b.setAttribute('aria-current', n === chapter ? 'step' : 'false'); });
      }

      /* officer: at the gate, then round the fence as you scroll, then back at the gate */
      const u = clamp((p - 1.45) / 1.0, 0, 1);
      if (u > 0 && u < 1) {
        path.getPointAt(u, here); guard.position.set(here.x, 0, here.z);
        path.getTangentAt(u, tmp); guard.rotation.y = Math.atan2(tmp.x, tmp.z);
      } else {
        guard.position.set(u ? 4 : -2.4, 0, 19.2);
        guard.rotation.y = .25 + Math.sin(time * .5) * .5;
      }
      tube.setDrawRange(0, Math.floor(tube.index.count * u / 36) * 36);
      lit = 0;
      tags.forEach(t => {
        t.lit = u >= t.at - .004 && u > 0;
        if (t.lit) lit++;
        t.cap.material.color.setHex(t.lit ? HOT : 0x4a5266);
        t.halo.material.opacity = t.lit ? .55 + Math.sin(time * 2.2 + t.n) * .15 : 0;
      });
      writeLog();

      /* gate arm lifts while the officer checks a car in */
      const open = clamp(1 - Math.abs(p - 1) * 2.2, 0, 1);
      arm.rotation.z = open * (.55 + Math.sin(time * .9) * .45);

      /* patrol car */
      const c = (time * .032) % 1;
      loop.getPointAt(c, here); patrol.position.set(here.x, 0, here.z);
      loop.getTangentAt(c, tmp); patrol.rotation.y = Math.atan2(-tmp.z, tmp.x);
      beacon.material.opacity = .4 + Math.abs(Math.sin(time * 3)) * .45;

      /* fire watch */
      const fire = clamp(1 - Math.abs(p - 4) * 1.6, 0, 1);
      watch.visible = fire > 0;
      watch.position.set(14 + Math.sin(time * .45) * 4.5, 0, -1);
      watch.rotation.y = Math.cos(time * .45) > 0 ? Math.PI / 2 : -Math.PI / 2;
      bayGlow.material.opacity = .1 + fire * (.45 + Math.sin(time * 2) * .1);
      rings.forEach((r, n) => {
        const w = (time * .35 + n / 3) % 1;
        r.scale.setScalar(1.5 + w * 7); r.material.opacity = fire * (1 - w) * .8;
      });

      const found = clamp(1 - p * 1.7, 0, 1);
      weak.forEach((w, n) => {
        const beat = .65 + Math.sin(time * 2.4 + n * 2) * .35;
        w.halo.material.opacity = found * beat; w.ring.material.opacity = found * beat * .8;
      });

      /* camera */
      look.set(A.t[0] + (B.t[0] - A.t[0]) * k, A.t[1] + (B.t[1] - A.t[1]) * k, A.t[2] + (B.t[2] - A.t[2]) * k);
      const follow = clamp(1 - Math.abs(p - 3) * 1.5, 0, 1);
      if (follow) look.lerp(tmp.set(patrol.position.x, 1, patrol.position.z), follow * .75);
      aim.lerp(look, 1 - Math.exp(-dt * 4));
      if (!dragging) {
        dragYaw += spinning * dt; spinning *= Math.exp(-dt * 3);
      }
      const phone = camera.aspect < 1.2 ? Math.pow(1.2 / camera.aspect, .84) : 1;
      const r = mix('r') * phone;
      const yaw = T.MathUtils.degToRad(mix('a') + Math.sin(time * .12) * 2.5) + dragYaw + hoverX * .06;
      const pitch = clamp(T.MathUtils.degToRad(mix('e')) + dragPitch + hoverY * .04, .2, 1.35);
      camera.position.set(aim.x + r * Math.cos(pitch) * Math.sin(yaw), aim.y + r * Math.sin(pitch), aim.z + r * Math.cos(pitch) * Math.cos(yaw));
      camera.lookAt(aim);
      scene.fog.near = r * .95; scene.fog.far = r * 2.3;
      camera.updateMatrixWorld();

      /* pin the labels */
      const words = wide ? 40 + Math.min(390, width - 40) : 0;
      spots.forEach(s => {
        if (s.follow) s.v.set(s.follow.position.x, s.lift, s.follow.position.z); else s.v.set(...s.at);
        s.v.project(camera);
        const x = (s.v.x + 1) / 2 * width, y = (1 - s.v.y) / 2 * height;
        const room = x + s.el.offsetWidth < width - 8 && !(wide && x + s.el.offsetWidth > width - 340 && y < 270);   // not over the log
        const seen = s.on.includes(chapter) && s.v.z < 1 && x > (wide ? words : 20) && room && y > 90 && y < height - (wide ? 80 : 330);
        s.el.classList.toggle('off', !seen);
        if (seen) s.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        else s.el.classList.remove('open');
      });
    }

    function tick(t) {
      frame = 0;
      const dt = Math.min(.05, last ? (t - last) / 1000 : .016);
      last = t;
      if (!paused) time += dt;
      update(dt);
      renderer.render(scene, camera);
      section.classList.add('ready');
      const moving = !paused || dragging || Math.abs(target - shown) > .001 || Math.abs(spinning) > .01 || aim.distanceTo(look) > .02;
      if (visible && !document.hidden && moving) frame = requestAnimationFrame(tick); else last = 0;
    }
    function wake() { if (!frame && visible) frame = requestAnimationFrame(tick); }

    /* ---------- controls ---------- */
    canvas.addEventListener('pointerdown', e => {
      dragging = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
      spinning = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); wake();
    });
    canvas.addEventListener('pointermove', e => {
      if (dragging) {
        const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
        dragging.x = e.clientX; dragging.y = e.clientY;
        dragYaw -= dx * .006; spinning = -dx * .12;
        if (!dragging.touch) dragPitch = clamp(dragPitch + dy * .004, -.6, .7);
        resetBtn.hidden = false;
      } else if (e.pointerType === 'mouse') {
        const r = canvas.getBoundingClientRect();
        hoverX = (e.clientX - r.left) / r.width - .5; hoverY = (e.clientY - r.top) / r.height - .5;
      }
      wake();
    });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { dragging = null; canvas.classList.remove('drag'); wake(); }));
    resetBtn.addEventListener('click', () => { dragYaw = dragPitch = spinning = 0; resetBtn.hidden = true; wake(); });
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', paused);
      pauseBtn.textContent = paused ? 'Play motion' : 'Pause motion';
      wake();
    });
    timeButtons.forEach((b, n) => b.addEventListener('click', () => {
      const head = parseFloat(getComputedStyle(stage).top) || 0;
      const top = section.getBoundingClientRect().top + scrollY - head + (section.offsetHeight - stage.offsetHeight) * n / (N - 1);
      scrollTo({ top, behavior: 'smooth' });
    }));
    addEventListener('scroll', read, { passive: true });
    new ResizeObserver(() => { size(); read(); }).observe(stage);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(stage);
    document.addEventListener('visibilitychange', wake);
    size(); read(); shown = target; aim.set(...views[Math.round(target)].t);
    section.npReady = true;
  }
})();
