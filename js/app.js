{
  const $ = (i) => document.getElementById(i),
    SLOTS = [
      ['tip', 'Tip'],
      ['nose', 'Nose half'],
      ['tail', 'Tail half'],
      ['shaft', 'Shaft'],
      ['flight', 'Flight'],
    ];
  const TINTS = [
    ['Black', '#24262b'],
    ['Grey', '#7d8287'],
    ['Silver', '#c3c8cc', 0.75],
    ['White', '#f2f1ec'],
    ['Cream', '#f0e4c6'],
    ['Gold', '#c8a14a', 0.7],
    ['Copper', '#b4683f', 0.7],
    ['Yellow', '#f4d01e'],
    ['Amber', '#ffb12b'],
    ['Orange', '#f0601f'],
    ['Red', '#c9202c'],
    ['Pink', '#e8719c'],
    ['Purple', '#6a45b8'],
    ['Navy', '#1c2f66'],
    ['Blue', '#1f62b0'],
    ['Sky', '#7ab6e2'],
    ['Ice blue', '#cfe6f5'],
    ['Mint', '#7fd1bf'],
    ['Teal', '#0f7f7d'],
    ['Green', '#23804a'],
  ];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
    tint = (n) => TINTS.find((t) => t[0] === n) || TINTS[0];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  let PARTS = [],
    DESIGNS = [],
    S = null,
    slot = 'nose',
    layer = 0,
    past = [],
    apart = false;
  const of = (s) => PARTS.filter((p) => p.slot === s),
    part = (s, st = S) => PARTS.find((p) => p.id === st[s][0]);
  const near = (h) => {
    const v = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)),
      a = v(h);
    return TINTS.map((t) => [v(t[1]).reduce((s, c, i) => s + (c - a[i]) ** 2, 0), t[0]]).sort(
      (x, y) => x[0] - y[0],
    )[0][1];
  };
  const extra = (k) => PARTS.find((p) => p.slot === k);
  const KINDS = [
      ['plain', 'Plain'],
      ['sculpted', 'Sculpted'],
      ['engraved', 'Engraved'],
      ['minimal', 'Minimal'],
    ],
    kindOf = (p) => p.kind || 'plain';
  let kind = 'plain',
    rack = 'plain',
    tab = 'shape';
  const whole = (d) => {
    const s = { scale: S ? S.scale : 100, ring: S ? S.ring : null, hold: S ? S.hold : '' };
    for (const [k] of SLOTS) {
      const p = PARTS.find((p) => p.design === d && p.slot === k) || of(k)[0];
      s[k] = [p.id, near(p.color), near(p.detail || p.color)];
    }
    return s;
  };
  const code = (s) =>
    [
      ...SLOTS.map(
        ([k]) =>
          s[k][0].replace(/_/g, '') +
          '-' +
          [1, 2].map((n) => TINTS.findIndex((t) => t[0] === (s[k][n] || s[k][1])).toString(36)).join(''),
      ),
      s.scale,
      (s.ring ? TINTS.findIndex((t) => t[0] === s.ring).toString(36) : 'z') +
        (s.hold === 'stand' ? 's' : s.hold === 'wall' ? 'w' : '0'),
    ].join('-');
  const decode = (h) => {
    const a = h.replace('#', '').split('-');
    if (a.length !== 11 && a.length !== 12) return null;
    const e = a[11] || 'z0',
      g = e[0] === 'z' ? null : TINTS[parseInt(e[0], 36)],
      s = {
        scale: Math.min(120, Math.max(80, +a[10] || 100)),
        ring: g ? g[0] : null,
        hold: { s: 'stand', w: 'wall' }[e[1]] || '',
      };
    for (let i = 0; i < 5; i++) {
      const p = PARTS.find((p) => p.slot === SLOTS[i][0] && p.id.replace(/_/g, '') === a[2 * i]),
        c = a[2 * i + 1],
        t = TINTS[parseInt(c[0], 36)],
        u = TINTS[parseInt(c[1] || c[0], 36)];
      if (!p || !t || !u) return null;
      s[SLOTS[i][0]] = [p.id, t[0], u[0]];
    }
    return s;
  };
  const byNo = (t) => {
    const c = [...new Set(t.toUpperCase().match(/\b[PSEM][1-6]\d\d(?=[AB]?\b)/g) || [])];
    if (!c.length) return null;
    const s = { ...START(), scale: S ? S.scale : 100, ring: S ? S.ring : null, hold: S ? S.hold : '' },
      bad = [],
      got = new Set();
    for (const n of c) {
      const p = PARTS.find((p) => p.no === n || p.no2 === n);
      if (!p) {
        bad.push(n);
        continue;
      }
      if (p.slot === 'ring') s.ring = s.ring || 'Gold';
      else if (p.slot === 'stand' || p.slot === 'wall') s.hold = p.slot;
      else {
        if (got.has(p.slot))
          return {
            err: 'Two of these codes are for the same place. Use one code each for tip, nose half, tail half, shaft and flight.',
          };
        got.add(p.slot);
        const a = near(p.color);
        s[p.slot] = [p.id, a, p.no2 === n ? a : near(p.detail || p.color)];
      }
    }
    if (bad.length) return { err: 'There is no part with the code ' + bad.join(', ') + '.' };
    if (!got.size) return { err: 'Add the codes for the tip, nose half, tail half, shaft and flight.' };
    if (S) for (const [k] of SLOTS) if (!got.has(k)) s[k] = S[k].slice();
    return { s };
  };
  const BASE = new URL('.', document.baseURI).href;
  const icon = (p, c, u) => {
    if (p.thumb) {
      const [w, h] = p.thumb,
        b =
          p.band && u
            ? `linear-gradient(to top,${c} ${(p.band[0] / p.tall) * 100}%,${u} 0 ${(p.band[1] / p.tall) * 100}%,${c} 0)`
            : c;
      return `<span class="th" style="aspect-ratio:${w}/${h};background:${b};--u:url('${BASE}pictures/parts/${p.id}.webp')"></span>`;
    }
    const o = p.outline,
      xs = o.map((q) => q[0]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      h = Math.max(...o.map((q) => q[1]));
    return `<svg viewBox="${x0 - 2} -2 ${x1 - x0 + 4} ${h + 4}" aria-hidden="true"><g transform="matrix(1 0 0 -1 0 ${h})"><path d="M${o.map((q) => q.join(' ')).join('L')}Z${p.holes || ''}" fill="${c}" fill-rule="evenodd" stroke="#8889" stroke-width="1" vector-effect="non-scaling-stroke"/>${p.art ? `<path d="${p.art}" fill="${u || c}"/>` : ''}</g></svg>`;
  };

  /* 3D view */
  const cv = $('view'),
    R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.outputEncoding = THREE.sRGBEncoding;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(20, 1, 50, 9000),
    tilt = new THREE.Group(),
    dart = new THREE.Group();
  scene.add(tilt);
  tilt.add(dart);
  const sky = new THREE.HemisphereLight(0xffffff, 0x2c443d, 0.52),
    sun = [];
  scene.add(sky);
  for (const [x, y, z, i] of [
    [-600, 700, 900, 0.78],
    [800, 100, 500, 0.24],
    [200, -300, -900, 0.55],
  ]) {
    const l = new THREE.DirectionalLight(0xffffff, i);
    l.position.set(x, y, z);
    scene.add(l);
    sun.push(l);
  }
  /* The wall behind the dart: keep it while the dart stands off from it, else take the paint that differs most. */
  const WALLS = [
    ['#a9cdea', '#1d1426'],
    ['#f2b544', '#1d1426'],
    ['#ee9f90', '#1d1426'],
    ['#c4d996', '#1d1426'],
    ['#0d5c47', '#fbf8ff'],
    ['#54285c', '#fbf8ff'],
  ];
  const lab = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2),
      l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b),
      m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
      s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    return [0.21 * l + 0.794 * m - 0.004 * s, 1.978 * l - 2.429 * m + 0.451 * s, 0.026 * l + 0.783 * m - 0.809 * s];
  };
  let wall = null,
    seed = 0,
    fresh = true;
  const paintWall = (used) => {
    const L = used.map(lab),
      far = (w) => {
        const a = lab(w[0]);
        /* a dark part on a dark wall is lost much sooner than a light one on a light wall */
        return Math.min(
          ...L.map(
            (b) => Math.hypot(1.7 * (a[0] - b[0]), a[1] - b[1], a[2] - b[2]) * (a[0] < 0.5 && b[0] < 0.42 ? 0.4 : 1),
          ),
        );
      };
    if (wall && far(wall) > 0.18 && !fresh) return;
    fresh = false;
    const top = Math.max(...WALLS.map(far)),
      good = WALLS.filter((w) => far(w) > Math.min(0.26, top * 0.92)),
      best = good[seed % good.length];
    if (best === wall) return;
    wall = best;
    const st = document.documentElement.style;
    st.setProperty('--wall', wall[0]);
    st.setProperty('--on', wall[1]);
  };
  const light = () => {
    const c = !!look;
    sky.intensity = c ? 0.46 : 0.52;
    sky.groundColor.set(wall ? wall[0] : '#888888');
    sun[0].intensity = c ? 0.7 : 0.78;
    sun[1].intensity = c ? 0.3 : 0.24;
    sun[2].intensity = c ? 0.06 : 0.55;
  };
  const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)),
    MESH = {};
  const flat = () => {
      const p = part('flight');
      return !!p.plain && S.flight[1] === (S.flight[2] || S.flight[1]);
    },
    plates = () => (flat() ? part('flight').plain : part('flight').m);
  const mesh = (id) =>
    (MESH[id] =
      MESH[id] ||
      fetch('models/' + (id.slice(0, 2) === 'h/' ? 'print/' + id.slice(2) : 'whole/' + id) + '.json')
        .then((r) => {
          if (!r.ok) throw Error(r.status);
          return r.json();
        })
        .then((m) => {
          const g = new THREE.BufferGeometry(),
            p = Float32Array.from(new Int16Array(bytes(m.p).buffer), (v) => v * m.q);
          g.setAttribute('position', new THREE.BufferAttribute(p, 3));
          g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(m.n).buffer), 3, true));
          const i = bytes(m.i).buffer;
          g.setIndex(new THREE.BufferAttribute(m.w === 2 ? new Uint16Array(i) : new Uint32Array(i), 1));
          const n = g.index.count,
            s = m.s === undefined ? n : m.s;
          g.addGroup(0, s, 0);
          if (s < n) g.addGroup(s, n - s, 1);
          g.computeBoundingSphere();
          return g;
        })
        .catch((e) => {
          delete MESH[id];
          throw e;
        }));
  const MAT = {};
  for (const [k] of SLOTS)
    MAT[k] = [0, 1].map(() => new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }));
  /* engraved barrels: the second colour is a band between two heights */
  const BAND = {};
  for (const [k] of SLOTS) {
    const b = (BAND[k] = { uB: { value: new THREE.Vector2(1, 0) }, uC: { value: new THREE.Color() } });
    MAT[k][0].onBeforeCompile = (q) => {
      Object.assign(q.uniforms, b);
      q.vertexShader =
        'varying float vH;\n' +
        q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.z;');
      q.fragmentShader =
        'uniform vec2 uB;uniform vec3 uC;varying float vH;\n' +
        q.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nif(vH>uB.x&&vH<uB.y)diffuseColor.rgb=uC;',
        );
    };
  }
  const node = {};
  for (const [k] of SLOTS) {
    node[k] = new THREE.Group();
    node[k].userData.slot = k;
    dart.add(node[k]);
  }
  const rim = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.2 }),
    ringAt = new THREE.Group(),
    plate2 = new THREE.Group();
  ringAt.userData.slot = 'tail';
  dart.add(ringAt);
  const prop = new THREE.Group(),
    black = [0, 1].map(
      () => new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide, color: 0x24262b }),
    );
  black.forEach((m) => m.color.convertSRGBToLinear());
  dart.add(prop);
  /* look: the part in close-up, {k: slot or add-on, j: one plate of a flight}. zoom and pan work in both views. */
  let look = null,
    zoom = 1,
    goal = 1,
    ext = { w: 1, h: 1 },
    base = 0;
  const pan = { x: 0, y: 0 },
    MAX = 12;
  let len = 700,
    wide = 200,
    gap = 0,
    want = 0,
    lay = 0,
    laid = 0,
    spin = 0.6,
    lean = 0,
    glow = 0,
    run = 0,
    turn = 0;
  const paint = () => {
    if (S.ring) {
      const t = tint(S.ring);
      rim.color.set(t[1]).convertSRGBToLinear();
      rim.metalness = t[2] ? 0.45 : 0.05;
    }
    for (const [k] of SLOTS)
      MAT[k].forEach((m, i) => {
        const t = tint(S[k][i + 1] || S[k][1]);
        m.color.set(t[1]).convertSRGBToLinear();
        m.metalness = t[2] ? 0.45 : 0.05;
        m.roughness = t[2] ? 0.38 : 0.55;
      });
    for (const [k] of SLOTS) {
      const b = part(k).band;
      BAND[k].uB.value.set(...(b || [1, 0]));
      BAND[k].uC.value.set(tint(S[k][2] || S[k][1])[1]).convertSRGBToLinear();
    }
  };
  const stack = async () => {
    const n = ++turn,
      ps = SLOTS.map(([k]) => part(k));
    let gs;
    try {
      gs = await Promise.all(
        [...ps.slice(0, 4).map((p) => p.id), ...plates(), ...(S.ring ? [extra('ring').id] : [])].map(mesh),
      );
    } catch (e) {
      $('wait').textContent = 'A part could not be loaded. Tap it again to retry.';
      $('wait').hidden = false;
      return;
    }
    if (n !== turn) return;
    $('wait').hidden = true;
    ps.forEach((p, i) => {
      const g = node[p.slot];
      g.clear();
      if (p.m)
        p.seats.forEach((s, j) => {
          const m = new THREE.Mesh(gs[4 + j], MAT.flight);
          m.matrixAutoUpdate = false;
          m.matrix.fromArray(s);
          if (j) {
            plate2.clear();
            plate2.add(m);
            g.add(plate2);
          } else g.add(m);
        });
      else g.add(new THREE.Mesh(gs[i], MAT[p.slot]));
    });
    ringAt.clear();
    if (gs[6]) ringAt.add(new THREE.Mesh(gs[6], rim));
    let z = 0;
    node.shaft.userData.z = 0;
    node.flight.userData.z = 0;
    for (const k of ['shaft', 'tail', 'nose']) {
      z += part(k).shoulder;
      if (k === 'tail') {
        ringAt.userData.z = z;
        if (S.ring) z += extra('ring').tall;
      }
      node[{ shaft: 'tail', tail: 'nose', nose: 'tip' }[k]].userData.z = z;
    }
    len = measure().len;
    wide = measure().wide;
    paint();
    fit();
    go();
    sharp();
  };
  const measure = () => {
    const f = part('flight'),
      low = f.low;
    return {
      len:
        part('shaft').shoulder +
        part('tail').shoulder +
        part('nose').shoulder +
        part('tip').tall +
        (S.ring ? extra('ring').tall : 0) -
        low,
      low,
      wide: f.span,
    };
  };
  const at = () => (look.k === 'ring' ? ringAt : node[look.k] || prop);
  const boxOf = () => {
    const b = new THREE.Box3(),
      add = (o) => {
        if (!o.visible) return;
        if (o.isMesh) {
          const g = o.geometry;
          if (!g.boundingBox) g.computeBoundingBox();
          const c = g.boundingBox.clone();
          if (!o.matrixAutoUpdate) c.applyMatrix4(o.matrix);
          if (o.parent === plate2) c.translate(plate2.position);
          b.union(c);
        } else o.children.forEach(add);
      };
    at().children.forEach(add);
    return b;
  };
  const only = () => {
    light();
    const f = look && look.k === 'flight' ? look.j : undefined,
      c = node.flight.children;
    if (c[0]) c[0].visible = f !== 1;
    plate2.visible = f !== 0;
    for (const [k] of SLOTS) node[k].visible = !look || look.k === k;
    ringAt.visible = !look || look.k === 'ring';
    prop.visible = !!look && at() === prop;
  };
  const place = () => {
    const f = 1 - 1 / zoom,
      lim = (v, m) => Math.max(-m, Math.min(m, v));
    pan.x = lim(pan.x, (ext.w / 2) * f);
    pan.y = lim(pan.y, (ext.h / 2) * f);
    cam.zoom = zoom;
    cam.position.x = pan.x;
    cam.position.y = base / zoom + pan.y;
    cam.updateProjectionMatrix();
    $('mag').textContent = (zoom < 9.95 ? zoom.toFixed(1).replace('.0', '') : Math.round(zoom)) + '\u00d7';
    $('more').disabled = zoom > MAX - 0.02;
    $('less').disabled = $('mag').disabled = zoom < 1.01;
    $('stage').classList.toggle('free', !!look || zoom > 1.01);
    $('stage').classList.toggle('near', zoom > 1.01);
  };
  const zoomAt = (f, q) => {
    const a = 1 / zoom,
      hh = cam.position.z * Math.tan((cam.fov * Math.PI) / 360);
    zoom = Math.max(1, Math.min(MAX, zoom * f));
    const d = a - 1 / zoom;
    if (q) {
      pan.x += q.x * hh * cam.aspect * d;
      pan.y += (base + q.y * hh) * d;
    }
    place();
    if (!look && f > 1) sharp();
  };
  let seenW = 0,
    seenH = 0;
  const fit = () => {
    if (!S) return;
    const w = cv.clientWidth,
      h = cv.clientHeight;
    if (!w || !S) return;
    if (w !== seenW || h !== seenH) R.setSize((seenW = w), (seenH = h), false);
    cam.aspect = w / h;
    if (look) {
      only();
      plate2.position.z = -want * 3.3;
      const b = boxOf();
      if (b.isEmpty()) return;
      const H = b.max.z - b.min.z,
        W = 2 * Math.max(-b.min.x, b.max.x, -b.min.y, b.max.y),
        t = Math.tan((cam.fov * Math.PI) / 360);
      tilt.rotation.z = 0;
      ext = { w: W, h: H };
      cam.position.z = Math.max(H / (2 * t * 0.66), W / (2 * t * cam.aspect * 0.8));
      base = cam.position.z * t * 0.035;
      return place();
    }
    /* upright while building, lying down on the print tab where the stage is wide */
    laid = tab === 'print' && w / h > 1.15 ? 1 : 0;
    if (still) lay = laid;
    const m = measure(),
      L = m.len + want * 5.6 + 10,
      a = lay * 1.5;
    tilt.rotation.z = -a;
    const s = Math.sin(a),
      c = Math.cos(a),
      H = L * c + m.wide * s,
      W = L * s + m.wide * c,
      big = innerWidth >= 900,
      top = big ? 104 : 74,
      low = big ? 92 : lay > 0.5 ? 52 : 30,
      t = Math.tan((cam.fov * Math.PI) / 360);
    cam.position.z = Math.max(H / (2 * t * (1 - (top + low) / h)), W / (2 * t * cam.aspect * 0.88));
    base = (cam.position.z * t * (top - low)) / h;
    ext = { w: W, h: H };
    place();
  };
  /* the names beside the dart and the two arrows follow the parts */
  const spot3 = new THREE.Vector3(),
    MARK = {};
  const label = () => {
    if (look || zoom > 1.01 || tab === 'print' || tab === 'darts' || !MARK.tip) return;
    const w = cv.clientWidth,
      h = cv.clientHeight,
      px = h / (2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360)),
      half = (measure().wide / 2) * px,
      from = Math.max(26, w / 2 - half - 130);
    /* never closer than a finger, never over the buttons at the bottom */
    const under = h - (innerWidth >= 900 ? 100 : 64),
      step = Math.min(42, (under - 84) / 4);
    let y = -99;
    for (const [n, k] of ['tip', 'nose', 'tail', 'shaft', 'flight'].entries()) {
      const p = part(k),
        mid = k === 'flight' ? p.low + p.size[1] * 0.45 : k === 'tip' ? p.tall * 0.5 : p.shoulder / 2;
      spot3.set(0, 0, node[k].position.z + mid);
      dart.updateWorldMatrix(true, false);
      spot3.applyMatrix4(dart.matrixWorld).project(cam);
      y = Math.min(under - (4 - n) * step, Math.max(y + step, ((1 - spot3.y) / 2) * h));
      const side = k === 'flight' ? half : 24 * px,
        b = MARK[k];
      b.style.transform = `translate(${from}px,${y.toFixed(1)}px)`;
      b.style.width = Math.max(64, w / 2 - side - 8 - from).toFixed(0) + 'px';
      if (k === slot)
        $('flip').style.transform =
          `translate(${Math.min(w - 118, w / 2 + half + 18).toFixed(0)}px,${Math.min(y, h - 76).toFixed(1)}px)`;
    }
  };
  const draw = () => {
    only();
    const m = measure(),
      mid = m.len / 2 + m.low + gap * 0.6;
    const step = { flight: -1.5, shaft: 0, tail: 1, nose: 2, tip: 3 };
    for (const [k] of SLOTS) {
      node[k].position.z = node[k].userData.z + gap * step[k] - mid;
      for (const m of MAT[k]) {
        m.emissive.setRGB(1, 1, 1);
        m.emissiveIntensity = k === slot && !look ? glow * 0.1 : 0;
      }
    }
    ringAt.position.z = (ringAt.userData.z || 0) + gap * 1.5 - mid;
    ringAt.rotation.z = spin;
    plate2.position.z = -gap * (look ? 3.3 : 1.6);
    if (look) {
      const b = boxOf(),
        g = at();
      if (!b.isEmpty()) g.position.z = -(b.min.z + b.max.z) / 2;
      g.rotation.z = spin;
    }
    dart.rotation.set(-Math.PI / 2 + lean, 0, 0);
    dart.rotation.order = 'XYZ';
    for (const [k] of SLOTS) node[k].rotation.z = spin;
    R.render(scene, cam);
    label();
  };
  const tick = () => {
    run = 0;
    if (!S || !len) return;
    const d = want - gap;
    gap = Math.abs(d) < 0.3 || still ? want : gap + d * 0.14;
    glow *= 0.94;
    if (lay !== laid) {
      lay = still || Math.abs(laid - lay) < 0.004 ? laid : lay + (laid - lay) * 0.16;
      if (!look) fit();
    }
    const calm = look || zoom > 1.01;
    if (!hold && !still && on && !calm) spin += 0.005;
    if (goal !== zoom) {
      zoom = still || Math.abs(goal - zoom) < 0.01 ? goal : zoom + (goal - zoom) * 0.2;
      place();
    }
    draw();
    if ((!still && on && !calm) || gap !== want || goal !== zoom || lay !== laid || glow > 0.02)
      run = requestAnimationFrame(tick);
  };
  const go = () => {
    if (!run) run = requestAnimationFrame(tick);
  };
  let hold = null,
    on = true;
  const seen = new IntersectionObserver((e) => {
    on = e[0].isIntersecting;
    if (on) go();
  });
  seen.observe($('stage'));
  const fingers = new Map(),
    spot = (q) => {
      const b = cv.getBoundingClientRect();
      return { x: ((q.x - b.left) / b.width) * 2 - 1, y: 1 - ((q.y - b.top) / b.height) * 2 };
    };
  let two = null,
    last = 0;
  const pair = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  cv.addEventListener('pointerdown', (e) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (cv.setPointerCapture)
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
    if (fingers.size === 1) hold = { x: e.clientX, y: e.clientY, m: 0 };
    else {
      if (hold) hold.m = 99;
      two = fingers.size === 2 ? pair() : null;
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId) || !hold) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) {
      if (!two) return;
      const n = pair(),
        u = (2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360)) / cv.clientHeight / zoom;
      pan.x -= (n.x - two.x) * u;
      pan.y += (n.y - two.y) * u;
      zoomAt(n.d / two.d, spot(n));
      goal = zoom;
      two = n;
      return go();
    }
    const dx = e.clientX - hold.x,
      dy = e.clientY - hold.y,
      v = 1 / Math.sqrt(zoom);
    hold.m += Math.abs(dx) + Math.abs(dy);
    hold.x = e.clientX;
    hold.y = e.clientY;
    if (look) {
      spin += dx * 0.011 * v;
      lean = Math.max(-1.57, Math.min(1.57, lean + dy * 0.009 * v));
    } else {
      const flat = lay > 0.5;
      spin += (flat ? dy : dx) * 0.011 * v;
      lean = Math.max(-0.9, Math.min(0.9, lean + (flat ? dx : dy) * 0.006 * v));
    }
    go();
  });
  const ray = new THREE.Raycaster(),
    lift = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      two = null;
      if (fingers.size) {
        const q = [...fingers.values()][0];
        hold = { x: q.x, y: q.y, m: 99 };
        return;
      }
      const tap = hold && hold.m < 7 && e.type === 'pointerup';
      hold = null;
      if (tap) {
        const q = spot({ x: e.clientX, y: e.clientY }),
          twice = e.timeStamp - last < 340;
        last = twice ? 0 : e.timeStamp;
        if (look) {
          if (twice) {
            if (zoom > 1.2) goal = 1;
            else {
              zoomAt(3, q);
              goal = zoom;
            }
          }
        } else {
          ray.setFromCamera(q, cam);
          const h = ray.intersectObjects(dart.children, true).find((h) => {
            let o = h.object;
            while (o) {
              if (!o.visible) return false;
              o = o.parent;
            }
            return true;
          });
          if (h) {
            let o = h.object;
            while (!o.userData.slot) o = o.parent;
            if (twice) enter({ k: o.userData.slot });
            else if (tab !== 'print') {
              if (tab === 'darts') go2('shape');
              pick(o.userData.slot);
            }
          }
        }
      }
      go();
    };
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, lift);
  for (const t of ['touchstart', 'touchmove'])
    cv.addEventListener(
      t,
      (e) => {
        if (e.touches.length > 1 && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  cv.addEventListener(
    'wheel',
    (e) => {
      if (!(look || zoom > 1.01 || e.ctrlKey || innerWidth >= 900) || (zoom <= 1 && e.deltaY > 0 && !look)) return;
      e.preventDefault();
      zoomAt(
        Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016) * (e.ctrlKey ? 4 : 1)),
        spot({ x: e.clientX, y: e.clientY }),
      );
      goal = zoom;
      go();
    },
    { passive: false },
  );
  const whole1 = () => {
    zoom = goal = 1;
    pan.x = pan.y = 0;
  };
  /* The dart appears with light models. The full ones follow in the background, at once when somebody zooms. */
  let later = 0;
  const better = (p, group) => {
    if (!p.hd) return;
    mesh('h/' + p.id)
      .then((g) => {
        const m = group.children[0];
        const now = node[p.slot] ? part(p.slot) : extra(p.slot);
        if (now !== p || !m || !m.isMesh || m.geometry === g) return;
        m.geometry = g;
        go();
      })
      .catch(() => {});
  };
  const sharp = () => {
    clearTimeout(later);
    if (look) {
      if (node[look.k] ? look.k !== 'flight' : true) better(node[look.k] ? part(look.k) : extra(look.k), at());
      return;
    }
    const all = () => {
      if (look) return;
      for (const k of ['tip', 'nose', 'tail', 'shaft']) better(part(k), node[k]);
      if (S.ring) better(extra('ring'), ringAt);
    };
    if (zoom > 1.15) all();
    else if (!(navigator.connection && navigator.connection.saveData)) later = setTimeout(all, 1200);
  };
  const enter = (v) => {
    if (v && node[v.k] && slot !== v.k) {
      slot = v.k;
      follow();
    }
    look = v;
    whole1();
    lean = v ? 0.22 : 0;
    glow = 0;
    if (v && v.k === 'wall') spin = 2.6;
    if (v && v.j !== undefined) {
      spin = v.j ? 0 : Math.PI / 2;
      lean = 0;
    }
    if (v && !node[v.k] && v.k !== 'ring') {
      prop.clear();
      mesh(extra(v.k).id)
        .then((g) => {
          if (look !== v) return;
          prop.clear();
          prop.add(new THREE.Mesh(g, black));
          fit();
          go();
          sharp();
        })
        .catch(() => say('This part could not be loaded. Try again.'));
    }
    show();
    fit();
    go();
    sharp();
  };
  const size = new ResizeObserver(() => {
    fit();
    go();
  });
  size.observe($('stage'));

  /* controls */
  const cm = () => (measure().len * S.scale) / 1000,
    grams = (p, n) => p.grams * n * (S.scale / 100) ** 2.6;
  const save = () => {
    try {
      localStorage.setItem('dart-now', JSON.stringify(S));
    } catch (e) {}
    try {
      if (location.hash && location.hash !== '#' + code(S))
        history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {}
  };
  const store = () => {
    try {
      return JSON.parse(localStorage.getItem('dart-mine') || '[]').filter((d) => d && decode(d.code));
    } catch (e) {
      return [];
    }
  };
  const title = (s) => {
    const d = [...new Set(SLOTS.map(([k]) => PARTS.find((p) => p.id === s[k][0]).design))];
    return d.length < 3 ? d.join(' and ') : d.slice(0, 2).join(', ') + ' and more';
  };
  const rows = () =>
    SLOTS.flatMap(([k, n]) => {
      const p = part(k),
        r = {
          k,
          n: p.design + ' ' + n.toLowerCase(),
          p,
          c: 1,
          t: tint(S[k][1]),
          u: p.detail ? tint(S[k][2] || S[k][1]) : null,
          g: grams(p, 1),
        };
      if (p.m && flat()) {
        r.u = null;
        r.g = grams({ grams: p.plaing }, 1);
      }
      const x = p.m && flat() ? ' plain' : '';
      return p.m
        ? [
            { ...r, j: 0, n: r.n + x + ' piece 1, slit at the rear' },
            { ...r, j: 1, n: r.n + x + ' piece 2, slit at the front' },
          ]
        : [r];
    }).concat(
      S.ring ? [{ k: 'ring', n: 'Ring', p: extra('ring'), c: 1, t: tint(S.ring), g: grams(extra('ring'), 1) }] : [],
      S.hold
        ? [
            {
              k: S.hold,
              n: S.hold === 'stand' ? 'Stand foot' : 'Wall arm',
              p: extra(S.hold),
              c: 2,
              t: tint('Black'),
              g: grams(extra(S.hold), 2),
            },
          ]
        : [],
    );
  /* links to MakerWorld come from settings.js */
  const SHOP = (self.DART_SETTINGS || {}).makerworld || {},
    PLACE = { tip: 'tips', nose: 'noseHalves', tail: 'tailHalves', shaft: 'shafts' },
    FLIGHTS = {
      plain: 'flightsPlain',
      sculpted: 'flightsSculptedEngraved',
      engraved: 'flightsSculptedEngraved',
      minimal: 'flightsMinimal',
    };
  const shop = (r) => {
    const u = SHOP[r.k === 'flight' ? FLIGHTS[kindOf(r.p)] : PLACE[r.k] || 'extras'] || SHOP.page || '';
    return /^https:\/\//.test(u) ? u : '';
  };
  const no = (r) => (r.p.no2 && flat() ? r.p.no2 : r.p.no),
    noAB = (r) => no(r) + (r.j === undefined ? '' : 'AB'[r.j]);
  const cmm = (v) => ((v * S.scale) / 1000).toFixed(1);
  const ink = (r) =>
      r.p.panes
        ? r.u === r.t || !r.u
          ? r.t[0] + ' without window panes'
          : r.t[0] + ' with ' + r.u[0].toLowerCase() + ' window panes, needs a multicolour printer'
        : r.u && r.u !== r.t
          ? r.t[0] + ' with ' + r.u[0].toLowerCase() + ' details'
          : r.t[0],
    mm = (v) => ((v * S.scale) / 100).toFixed(2).replace(/0$/, ''),
    swap = (r) =>
      !(r.u && r.u !== r.t && r.p.swap)
        ? ''
        : r.p.swap.length > 1
          ? `. Change to ${r.u[0].toLowerCase()} at ${mm(r.p.swap[0])} mm and back at ${mm(r.p.swap[1])} mm`
          : `. Start in ${r.u[0].toLowerCase()}, change to ${r.t[0].toLowerCase()} at ${mm(r.p.swap[0])} mm`;
  const top1 = (l) => {
    const st = $('stage').classList;
    st.toggle('look', !!look);
    st.toggle('two', !!look && look.k === 'flight' && look.j === undefined);
    st.toggle('solo', !!look && !node[look.k]);
    $('close').textContent = look ? 'Whole dart' : 'Close-up';
    $('close').setAttribute('aria-pressed', !!look);
    const q = look ? l.filter((r) => r.k === look.k) : l;
    paintWall([...new Set(q.flatMap((r) => (r.u ? [r.t[1], r.u[1]] : [r.t[1]])))]);
    if (!look) {
      $('head').textContent = title(S);
      $('len').textContent = cm().toFixed(0) + ' cm long';
      return;
    }
    const i = q[look.j || 0];
    $('head').textContent =
      look.k === 'flight' ? i.p.design + ' flight' + (look.j === undefined ? '' : ' piece ' + (look.j + 1)) : i.n;
    $('len').textContent =
      (look.k === 'flight'
        ? cmm(i.p.size[0]) + ' x ' + cmm(i.p.size[1]) + ' cm'
        : Math.round((i.p.tall * S.scale) / 100) + ' mm tall') +
      ', part ' +
      (look.k === 'flight' && look.j !== undefined ? noAB(i) : no(i));
  };
  const show = () => {
    if (!MARK.tip)
      for (const [k, n] of SLOTS) {
        const b = (MARK[k] = document.createElement('button'));
        b.dataset.k = k;
        b.innerHTML = `<span>${n.replace(' half', '')}</span>`;
        $('marks').append(b);
      }
    for (const [k] of SLOTS) MARK[k].setAttribute('aria-pressed', k === slot);
    const now = tint(S[slot][1]),
      two = part(slot).detail;
    if ((layer === 1 && !two) || (layer === 2 && !S.ring)) layer = 0;
    $('layers').innerHTML = [
      ['Main colour', 1],
      ['Detail', two],
      ['Ring', S.ring],
    ]
      .map(([n, y], i) => (y ? `<button data-l="${i}" aria-pressed="${i === layer}">${n}</button>` : ''))
      .join('');
    $('all').hidden = layer === 2;
    $('hint').textContent =
      layer === 2 || !part(slot).plain
        ? ''
        : flat()
          ? 'A different detail colour adds a border line.'
          : 'The same colour twice removes the border line.';
    const tabs = (l, on) =>
      l.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === on}">${n}</button>`).join('');
    $('kinds').innerHTML = tabs(KINDS, kind);
    $('dkinds').innerHTML = tabs([...KINDS, ['mine', 'Saved']], rack);
    $('parts').innerHTML = of(slot)
      .filter((p) => kindOf(p) === kind)
      .map(
        (p) =>
          `<button data-id="${esc(p.id)}" aria-pressed="${p.id === S[slot][0]}">${icon(p, now[1], tint(S[slot][2] || S[slot][1])[1])}<span>${esc(p.design)}</span></button>`,
      )
      .join('');
    const lit = layer === 2 ? S.ring : S[slot][layer + 1] || S[slot][1];
    $('tints').innerHTML = TINTS.map(
      (t) =>
        `<button data-t="${t[0]}" title="${t[0]}" aria-label="${t[0]}" aria-pressed="${t[0] === lit}"><i style="background:${t[1]}"></i></button>`,
    ).join('');
    const same = SLOTS.map(([k]) => part(k).design).every((d, i, a) => d === a[0]) && part('nose').design;
    $('sets').hidden = rack === 'mine';
    $('mine').hidden = rack !== 'mine';
    $('sets').innerHTML = DESIGNS.filter((d) =>
      PARTS.some((p) => p.slot === 'nose' && p.design === d && kindOf(p) === rack),
    )
      .map(
        (d) =>
          `<button data-d="${esc(d)}" aria-pressed="${d === same}"><img src="pictures/darts/${d.toLowerCase()}.webp" alt="" width="58" height="132" />${esc(d)}</button>`,
      )
      .join('');
    const l = rows();
    if (look && !l.some((r) => r.k === look.k)) {
      look = null;
      whole1();
      lean = 0;
      fit();
    }
    const g = l.reduce((s, r) => s + r.g, 0),
      top = (Math.max(...l.map((r) => (r.k === 'flight' ? 0 : r.p.tall))) * S.scale) / 100;
    $('list').innerHTML = l
      .map(
        (r) =>
          `<li><i style="background:${r.u && r.u !== r.t ? `linear-gradient(135deg,${r.t[1]} 50%,${r.u[1]} 50%)` : r.t[1]}"></i><div><b>${shop(r) ? `<a href="${esc(shop(r))}" target="_blank" rel="noopener">${noAB(r)}</a>` : noAB(r)} ${esc(r.n)}${r.c > 1 ? ', 2 pieces' : ''}</b><small>${ink(r)}, ${Math.round(r.g)} g${swap(r)}</small></div><button data-v="${r.k}"${r.j === undefined ? '' : ` data-j="${r.j}"`} aria-label="Look at ${esc(r.n)} in 3D">View</button></li>`,
      )
      .join('');
    $('how').textContent =
      'Paste a link, or type the part codes. The first digit is the place in the dart, from 1 for the tip to 5 for the flight.';
    $('ring').checked = !!S.ring;
    [...$('hold').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.h === (S.hold || '')));
    $('ribbon').hidden = !S.hold;
    const colours = new Set(l.flatMap((r) => (r.u ? [r.t[0], r.u[0]] : [r.t[0]]))).size;
    $('sum').textContent =
      `${l.reduce((s, r) => s + r.c, 0)} pieces, about ${Math.round(g / 5) * 5} g of filament in ${colours} ${colours > 1 ? 'colours' : 'colour'}. The tallest stands ${Math.round(top)} mm high.`;
    top1(l);
    $('pct').textContent = cm().toFixed(1) + ' cm long';
    $('ratio').textContent = (S.scale / 20).toFixed(2).replace(/\.?0+$/, '') + ' times a real dart';
    $('scale').value = S.scale;
    $('undo').disabled = !past.length;
    const m = store();
    $('mine').innerHTML =
      m
        .map(
          (d, i) =>
            `<div><button data-open="${i}">${esc(d.name)}</button><button data-del="${i}" aria-label="Remove ${esc(d.name)}">Remove</button></div>`,
        )
        .join('') +
      `<p>${m.length ? 'Saved in this browser.' : 'Darts you save stay here, in this browser.'}</p><button data-keep>Save the dart on the wall</button>`;
    save();
  };
  const set = (f, mesh = true) => {
    const had = plates();
    past.push(JSON.stringify(S));
    if (past.length > 60) past.shift();
    f(S);
    if (mesh) follow();
    show();
    paint();
    if (mesh) {
      if (!still && !apart) gap = 16;
      stack();
      center();
    } else {
      if (plates() !== had) stack();
      go();
    }
  };
  const center = () => {
    for (const id of ['parts', 'sets']) {
      const b = $(id).querySelector('[aria-pressed=true]');
      if (b) $(id).scrollLeft = b.offsetLeft - $(id).offsetLeft - $(id).clientWidth / 2 + b.clientWidth / 2;
    }
  };
  const follow = () => {
    kind = kindOf(part(slot));
  };
  const pick = (k) => {
    slot = k;
    follow();
    if (look) enter({ k });
    else {
      glow = 1;
      show();
      go();
    }
    center();
  };
  let hush = 0;
  const say = (t, stay) => {
    clearTimeout(hush);
    $('said').textContent = t;
    $('said').hidden = !t;
    if (t && !stay) hush = setTimeout(() => ($('said').hidden = true), 5000);
  };
  $('said').onclick = () => String(getSelection()) || say('');
  const go2 = (t) => {
    tab = t;
    $('app').dataset.tab = t;
    want = apart || t === 'print' ? 34 : 0;
    document.querySelectorAll('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== t));
    [...$('tabs').children].forEach((b) => b.setAttribute('aria-current', b.dataset.tab === t));
    $('panel').scrollTop = 0;
    if (look) enter(null);
    else if (S) {
      whole1();
      fit();
      go();
    }
    center();
  };
  $('tabs').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) go2(b.dataset.tab);
  };
  const copy = async (t, ok) => {
    try {
      await navigator.clipboard.writeText(t);
      say(ok);
    } catch (e) {
      say(t, true);
    }
  };
  $('marks').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) pick(b.dataset.k);
  };
  const flip = (n) => {
    const l = of(slot),
      i = (l.indexOf(part(slot)) + n + l.length) % l.length;
    set((s) => (s[slot] = [l[i].id, s[slot][1], s[slot][2] || s[slot][1]]));
  };
  $('prev').onclick = () => flip(-1);
  $('next').onclick = () => flip(1);
  $('marks').onkeydown = (e) => {
    const n = { ArrowUp: -1, ArrowDown: 1 }[e.key],
      f = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!n && !f) return;
    e.preventDefault();
    if (f) return flip(f);
    const i = SLOTS.findIndex((x) => x[0] === slot);
    pick(SLOTS[(i + n + 5) % 5][0]);
    MARK[slot].focus();
  };
  $('dkinds').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    rack = b.dataset.k;
    show();
    $('sets').scrollLeft = 0;
  };
  $('kinds').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    kind = b.dataset.k;
    show();
    $('parts').scrollLeft = 0;
    center();
  };
  $('parts').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = $('parts').scrollLeft;
    set((s) => (s[slot] = [b.dataset.id, s[slot][1], s[slot][2] || s[slot][1]]));
    $('parts').scrollLeft = x;
  };
  $('tints').onclick = (e) => {
    const b = e.target.closest('button');
    if (b && layer === 2) set((s) => (s.ring = b.dataset.t), false);
    else if (b)
      set((s) => {
        const v = [...s[slot]];
        v[2] = v[2] || v[1];
        v[layer + 1] = b.dataset.t;
        s[slot] = v;
      }, false);
  };
  $('layers').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      layer = +b.dataset.l;
      show();
    }
  };
  $('all').onclick = () =>
    set((s) => {
      const t = s[slot][layer + 1] || s[slot][1];
      for (const [k] of SLOTS) s[k] = layer ? [s[k][0], s[k][1], t] : [s[k][0], t, s[k][2] || s[k][1]];
    }, false);
  $('close').onclick = () => enter(look ? null : { k: slot });
  $('more').onclick = () => {
    goal = Math.min(MAX, goal * 1.7);
    go();
  };
  $('less').onclick = () => {
    goal = Math.max(1, goal / 1.7);
    go();
  };
  $('mag').onclick = () => {
    goal = 1;
    go();
  };
  $('list').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      enter({ k: b.dataset.v, j: b.dataset.j === undefined ? undefined : +b.dataset.j });
      center();
    }
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && look) enter(null);
  });
  $('scale').oninput = (e) => {
    S.scale = +e.target.value;
    show();
  };
  $('ring').onchange = () => set((s) => (s.ring = s.ring ? null : 'Gold'));
  $('hold').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) set((s) => (s.hold = b.dataset.h), false);
  };
  $('sets').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = $('sets').scrollLeft;
    seed = DESIGNS.indexOf(b.dataset.d);
    fresh = true;
    set((s) => Object.assign(s, whole(b.dataset.d)));
    $('sets').scrollLeft = x;
  };
  $('undo').onclick = () => {
    if (past.length) {
      S = JSON.parse(past.pop());
      follow();
      show();
      stack();
      center();
    }
  };
  $('apart').onclick = (e) => {
    apart = !apart;
    want = apart || tab === 'print' ? 34 : 0;
    e.currentTarget.setAttribute('aria-pressed', apart);
    e.currentTarget.textContent = apart ? 'Put together' : 'Take apart';
    fit();
    go();
  };
  $('mix').onclick = () => {
    seed++;
    fresh = true;
    set((s) => {
      const r = (a) => a[(Math.random() * a.length) | 0],
        c = [r(TINTS)[0], r(TINTS)[0], r(TINTS)[0]];
      SLOTS.forEach(([k], i) => {
        const n = [0, 1, 1, 2, 0][i];
        s[k] = [r(of(k)).id, c[n], c[(n + 1) % 3]];
      });
    });
  };
  let busy = false;
  $('file').onclick = async (e) => {
    if (busy) return;
    const b = e.currentTarget,
      was = b.textContent;
    busy = true;
    b.textContent = 'Preparing the file';
    say('');
    try {
      const items = rows().flatMap((r) =>
        Array.from({ length: r.c }, () => ({
          name: r.n,
          code: noAB(r),
          file: `models/${r.k !== 'flight' && r.p.hd ? 'print' : 'whole'}/${r.k === 'flight' ? plates()[r.j] : r.p.id}.json`,
          colour: r.t[1],
          detail: r.u && r.u !== r.t ? r.u[1] : null,
          swap: r.p.swap || null,
          panes: !!r.p.panes,
          small: ['tip', 'nose', 'tail', 'shaft', 'ring'].includes(r.k),
          brim: r.k === 'tip',
          turn: r.k === 'flight' /* keeps the wide rear away from the corner a P1S cannot print in */,
        })),
      );
      const name = `${title(S)} dart ${S.scale} percent`.replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/ +/g, ' ');
      const blob = await window.bambuFile(title(S) + ' dart', items, S.scale / 100);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name + '.3mf';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      say('File ready. Open it in Bambu Studio.');
    } catch (x) {
      say('The file could not be made. Check your connection and try again.');
    }
    busy = false;
    b.textContent = was;
  };
  $('copy').onclick = () =>
    copy(
      [
        `${title(S)}: ${cm().toFixed(1)} cm, print every part at ${S.scale}%`,
        'Codes: ' + [...new Set(rows().map(no))].join(' '),
        ...rows().map(
          (r) =>
            `${r.c} x ${noAB(r)} ${r.n}${r.p.note ? ' (' + r.p.note + ')' : ''}, ${ink(r)}, ${Math.round(r.g)} g${swap(r)}`,
        ),
      ].join('\n'),
      'Codes and print list copied.',
    );
  $('share').onclick = () => {
    location.hash = code(S);
    copy(location.href, 'Link copied. It opens exactly this dart.');
  };
  $('open').onsubmit = (e) => {
    e.preventDefault();
    const v = $('codebox').value.trim().split('#').pop(),
      n = decode(v) ? null : byNo(v);
    if (n && n.err) return say(n.err);
    const s = n ? n.s : decode(v);
    if (!s)
      return say(
        'That link or code does not work. Copy the whole link, or type part codes such as S101 S201 S301 S401 S501.',
      );
    $('codebox').value = '';
    say('');
    set((o) => Object.assign(o, s));
    go2('shape');
  };
  $('save').onclick = () => {
    const m = store();
    m.unshift({ name: title(S) + ', ' + cm().toFixed(0) + ' cm', code: code(S) });
    try {
      localStorage.setItem('dart-mine', JSON.stringify(m.slice(0, 30)));
    } catch (e) {
      return say('This browser does not let the page save.');
    }
    show();
    if (tab === 'print') say('Saved. Find it under Darts, Saved.');
  };
  $('mine').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.keep !== undefined) return $('save').onclick();
    const m = store();
    if (b.dataset.open) {
      set((s) => Object.assign(s, decode(m[b.dataset.open].code)));
    } else {
      m.splice(+b.dataset.del, 1);
      try {
        localStorage.setItem('dart-mine', JSON.stringify(m));
      } catch (x) {}
      show();
    }
  };
  /* a link can hold a full dart code, or just part codes: #S101-S201-S301-S401-S501 */
  const linked = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return null;
    const n = decode(h) ? null : byNo(h.replace(/[-+,]/g, ' '));
    return decode(h) || (n && n.s) || null;
  };
  addEventListener('hashchange', () => {
    const s = linked();
    if (s && S && code(s) !== code(S)) set((o) => Object.assign(o, s));
  });
  const start = (d) =>
    fetch('parts.json')
      .then((r) => r.json())
      .then((p) => {
        PARTS = p;
        DESIGNS = [...new Set(of('tip').map((x) => x.design))];
        const good = (s) =>
          s && SLOTS.every(([k]) => s[k] && PARTS.some((p) => p.id === s[k][0] && p.slot === k)) ? s : null;
        let old = null;
        try {
          old = JSON.parse(localStorage.getItem('dart-now'));
        } catch (e) {}
        S = good(d && d.S) || linked() || good(old) || START();
        if (d && d.slot) slot = d.slot;
        rack = kindOf(part('nose'));
        go2(d.tab || (linked() || good(old) ? 'shape' : 'darts'));
        pick(slot);
        stack();
      })
      .catch(() => {
        $('wait').textContent = 'The parts could not be loaded. Reload the page to try again.';
      });
  const START = () => whole(DESIGNS[0]);
  start({});
}
