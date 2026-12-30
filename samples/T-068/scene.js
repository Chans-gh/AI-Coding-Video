// T-068 产品自己长出来：一根线从画面外拉进来，绕成鞋面，合上鞋底，落品牌名
// 目前是静帧试样：t<5 针织纹理特写；5–12 织到一半；12 以后成鞋落版。品牌「绕一」和鞋款都是虚构的
// 做法：鞋面是「袜筒」式参数曲面（从鞋头绕到鞋口），一根线沿螺旋走出每一针，针脚是真实的线圈几何；线按先后排好，画到第几针就露出第几针
scene({
  id: 'T-068', name: '产品自己长出来', dur: 20, still: 16,
  fonts: ["900 160px 'Noto Sans SC'", "700 60px 'Noto Sans SC'"], text: '绕一从根线开始。',
  libs: ['three'],
  async init() {
    const PAL = {
      cream: { yarn: '#fdf9f1', deep: '#d6cab6', sole: '#fbf7ee', out: '#b07a48', bg: '#7d8375', ink: '#f8f3e8', lace: '#ffffff', fuzz: '#fffdf6' },
      blue: { yarn: '#2f56b5', deep: '#1a357c', sole: '#f2f3f5', out: '#1f3f91', bg: '#a9bad6', ink: '#12275c', lace: '#e8eefb', fuzz: '#5b7bd6' },
      night: { yarn: '#eadfcd', deep: '#a8977d', sole: '#f7f1e5', out: '#8f6238', bg: '#2b2f38', ink: '#f4ecdf', lace: '#ffffff', fuzz: '#fff4e0' } }[Q.get('c') || 'blue'];
    const D = three3d({ fov: 26, near: .3, far: 200 }), T = D.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    const acc = accum3d(D, { n: +(Q.get('n') || 6), key: { pos: [-5, 8, 5.6], size: 2.6, color: '#fff7ec', intensity: 3.3 }, dome: { color: '#eef2ff', intensity: .75 }, center: [5, 2, 0], radius: 9, map: 3072, soft: .5, ao: .25, exposure: 1, bloom: .1, vignette: .3, tone: .5 });
    studioEnv(D, { top: '#f4f2ee', mid: PAL.bg, floor: PAL.deep, bottom: '#4a4038', bars: [[.2, .12, .8, '#ffffff'], [.7, .06, .6, '#e6efff']] });
    const rim = new T.DirectionalLight('#ffffff', 1.1); rim.position.set(7, 5, -9); D.scene.add(rim);
    // ---- 鞋面曲面：脚背线 A 和鞋底线 B 按弧长配对，每一对撑起一圈 ----
    const cr = L => new T.CatmullRomCurve3(L.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
    const cA = cr([[9.98, 1.2], [9.8, 1.62], [9.2, 2.0], [8.3, 2.24], [7.2, 2.56], [6, 3.06], [5, 3.6], [4.25, 4.1], [3.8, 4.5]]);
    const cB = cr([[9.98, 1.2], [9.85, .85], [9.2, .62], [7.5, .55], [5, .7], [2.6, .85], [1.2, .9], [.55, 1.15], [.22, 1.9], [.3, 2.8], [.44, 3.4], [.46, 3.75], [.4, 4.08]]);
    cA.arcLengthDivisions = cB.arcLengthDivisions = 800;
    const cub = K => x => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], m = j => j <= 0 || j >= K.length - 1 ? 0 : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0]), h = b[0] - a[0], u = clamp((x - a[0]) / h), v = u * u, w = v * u; return (2 * w - 3 * v + 1) * a[1] + (w - 2 * v + u) * h * m(i) + (3 * v - 2 * w) * b[1] + (w - v) * h * m(i + 1); };
    const w0 = cub([[0, 1.2], [1.8, 1.24], [4.2, 1.17], [6, 1.42], [7.4, 1.64], [10.2, 1.64]]);
    // 俯视轮廓：鞋头、鞋跟两端收圆；鞋面和鞋底共用，k 是往外放多少
    const wid = (x, k = 0) => { const e = clamp((x - 7.1) / (2.88 + k)), h = clamp((1.5 - x) / (1.36 + k)); return (w0(x) + k) * Math.sqrt(Math.max(0, 1 - Math.pow(e, 2.15))) * Math.sqrt(Math.max(0, 1 - Math.pow(h, 2.3))); }, bend = x => -.26 * Math.sin((x - 1) / 9 * Math.PI) + .12 - .02 * Math.max(0, x - 7) ** 2;
    const NR = 240, NC = 192, G = new Float32Array((NR + 1) * (NC + 1) * 3), circ = new Float32Array(NR + 1);
    for (let i = 0; i <= NR; i++) { const s = i / NR, a = cA.getPointAt(s), b = cB.getPointAt(s), eb = lerp(.42, .3, smooth(.6, .72, s)), P = [], M = 720; let L = 0; const acL = [0];
      for (let j = 0; j <= M; j++) { const f = j / M * TAU, q = .5 - .5 * Math.cos(f), x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q), sn = Math.sin(f), e = q < .5 ? 1 : lerp(1, eb, smooth(.5, .85, q)), z = Math.sign(sn) * Math.abs(sn) ** e * wid(x) * (1 - .24 * smooth(2, 4.6, y) * smooth(5.2, 3.6, x)) + bend(x); P.push([x, y - Math.abs(sn) ** 2.2 * lerp(.6, .34, smooth(.3, .8, q)) * smooth(.62, 1, s), z]); if (j) { L += Math.hypot(x - P[j - 1][0], y - P[j - 1][1], z - P[j - 1][2]); acL.push(L); } }
      circ[i] = L; let k = 0; for (let j = 0; j <= NC; j++) { const w = j / NC * L; while (k < M - 1 && acL[k + 1] < w) k++; const u = clamp((w - acL[k]) / (acL[k + 1] - acL[k] || 1)); for (let d = 0; d < 3; d++) G[(i * (NC + 1) + j) * 3 + d] = lerp(P[k][d], P[k + 1][d], u); } }
    const S = (s, c, o) => { const u = clamp(s) * NR, i = Math.min(NR - 1, u | 0), a = u - i, w = ((c % 1) + 1) % 1 * NC, j = Math.min(NC - 1, w | 0), b = w - j, p = (i * (NC + 1) + j) * 3, q = p + (NC + 1) * 3; for (let d = 0; d < 3; d++) o[d] = (G[p + d] * (1 - b) + G[p + 3 + d] * b) * (1 - a) + (G[q + d] * (1 - b) + G[q + 3 + d] * b) * a; return o; };
    const rel = (s, c) => { const L = circ[Math.round(clamp(s) * NR)], w = (((c + .5) % 1 + 1) % 1 - .5) * L, a = Math.abs(w), side = smooth(.72, 1.0, a) * smooth(.2, .32, s) * smooth(.66, .5, s) * smooth(.4, .62, L / 2 - a), rib = Math.sin((a * 1.1 + s * 13.5) * 9), th = smooth(.34, .42, s) * smooth(.98, .9, s) * Math.exp(-Math.pow((a - .66) / .06, 2)); return side * (rib > 0 ? Math.sqrt(rib) : -Math.sqrt(-rib)) * .022 - th * .055 + smooth(.885, .9, s) * smooth(1.01, .99, s) * .03; };
    const p1 = [0, 0, 0], p2 = [0, 0, 0], p3 = [0, 0, 0], p4 = [0, 0, 0];
    const Nrm = (s, c, o) => { S(s + .006, c, p1); S(s - .006, c, p2); S(s, c + .006, p3); S(s, c - .006, p4); const a = p1.map((v, i) => v - p2[i]), b = p3.map((v, i) => v - p4[i]); o[0] = b[1] * a[2] - b[2] * a[1]; o[1] = b[2] * a[0] - b[0] * a[2]; o[2] = b[0] * a[1] - b[1] * a[0]; const l = Math.hypot(...o) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; };
    // 法线朝外
    { const c = S(.5, .25, []), n = Nrm(.5, .25, []); s0 = n[2] * (c[2] - bend(c[0])) < 0 ? -1 : 1; } var s0;
    // ---- 每一针 ----
    const ROWS = 132, FULL = 96, CW = .108, cnt = r => { const c = circ[Math.round(clamp((r + .5) / ROWS) * NR)] / CW; return c > 68 ? 96 : c > 34 ? 48 : c > 17 ? 24 : 12; };
    const base0 = new T.Color(PAL.yarn), deep = new T.Color(PAL.deep), col = new T.Color();
    const colorAt = (r, i, n) => { const h = rel((r + .5) / ROWS, .5 + (i + .5) / n), k = clamp(.5 - h / .06); col.copy(base0).lerp(deep, k * .38); return col.multiplyScalar(.95 + .08 * hash2(i, r + 7)); };
    // seg 每针几段，sd 截面几边，ply 是否真做三股绞合；sel(r,i) 选哪些针
    const yarn = (seg, sd, ply, sel) => { const P = [], N = [], C = [], UVs = [], I = [], ends = []; let along = 0; const o = [0, 0, 0], n = [0, 0, 0];
      for (let r = 0; r < ROWS; r++) { const cn = cnt(r), k = 96 / cn; for (let i = 0; i < cn; i++) { if (!sel(r, i / cn)) { ends.push(I.length); continue; }
        const c = colorAt(r, i, cn).clone(), base = P.length / 3, pts = [], ns = [], W = circ[Math.round((r + .5) / ROWS * NR)] / cn, R = Math.min(.021, W * .19);
        for (let j = -1; j <= seg + 1; j++) { const u = j / seg, th = u * TAU, xx = u + .235 * Math.sin(2 * th), bb = .5 - .8 * Math.cos(th), dz = -.13 * Math.cos(2 * th) * Math.min(W, CW * 1.2), s = (r + bb + (i + u) / cn * .999) / ROWS, cc = .5 + (i + xx) / cn; S(s, cc, o); Nrm(clamp(s, .01, .99), cc, n); const off = (dz + rel(clamp(s), cc)) * s0; pts.push([o[0] + n[0] * off, o[1] + n[1] * off, o[2] + n[2] * off]); ns.push([n[0] * s0, n[1] * s0, n[2] * s0]); }
        for (let j = 0; j <= seg; j++) { const a = pts[j], b = pts[j + 2], p = pts[j + 1], q = ns[j + 1]; let t0 = b[0] - a[0], t1 = b[1] - a[1], t2 = b[2] - a[2], l = Math.hypot(t0, t1, t2) || 1; t0 /= l; t1 /= l; t2 /= l; along += Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1], p[2] - pts[j][2]);
          let b0 = t1 * q[2] - t2 * q[1], b1 = t2 * q[0] - t0 * q[2], b2 = t0 * q[1] - t1 * q[0]; l = Math.hypot(b0, b1, b2) || 1; b0 /= l; b1 /= l; b2 /= l; const m0 = b1 * t2 - b2 * t1, m1 = b2 * t0 - b0 * t2, m2 = b0 * t1 - b1 * t0;
          for (let d = 0; d <= sd; d++) { const al = d / sd * TAU, rad = x => ply ? R * (.74 + .34 * Math.abs(Math.cos(1.5 * (x + along * 34)))) : R, rr0 = rad(al), dr = ply ? (rad(al + .05) - rad(al - .05)) / .1 : 0, ca = Math.cos(al), sa = Math.sin(al); P.push(p[0] + rr0 * (ca * m0 + sa * b0), p[1] + rr0 * (ca * m1 + sa * b1), p[2] + rr0 * (ca * m2 + sa * b2));
            const e = rr0 * ca + dr * sa, f = rr0 * sa - dr * ca, g = Math.hypot(e, f); N.push((e * m0 + f * b0) / g, (e * m1 + f * b1) / g, (e * m2 + f * b2) / g); const sh = ply ? .72 + .28 * smooth(.76, .98, rr0 / R) : 1; C.push(c.r * sh, c.g * sh, c.b * sh); UVs.push(along * 5, d / sd); }
          if (j < seg) for (let d = 0; d < sd; d++) { const a0 = base + j * (sd + 1) + d, b0 = a0 + sd + 1; I.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); } }
        ends.push(I.length); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(UVs), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); return { g, ends }; };
    const fib = ply => texFrom(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const v = hash1(i) * 255 | 0, y = hash1(i + 900) * h, x = hash1(i + 1800) * w; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + hash1(i + 50) * 2; for (const a of [-w, 0]) for (const b of [-h, 0]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + 90, y + b + (ply ? 60 : 130)); g.stroke(); } } }, { srgb: false, rx: 1, ry: 1 });
    const mat = (ply) => { const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .92, bumpMap: fib(ply), bumpScale: ply ? 2.6 : 1, sheen: .35, sheenRoughness: .8, sheenColor: new T.Color(PAL.fuzz), envMapIntensity: .5, side: T.DoubleSide }); m.bumpMap.wrapS = m.bumpMap.wrapT = T.RepeatWrapping; return m; };
    const shoe = new T.Group(); D.scene.add(shoe);
    const mR = [24, 50], mC = [.09, .31], inP = (r, c) => { c = (.5 + c) % 1; return r >= mR[0] && r < mR[1] && c > mC[0] && c < mC[1]; };
    const shot = Q.get('shot'), far = yarn(12, 5, false, (r, c) => c > .06 && c < .94 || r < 20 || r > 96), farM = new T.Mesh(far.g, mat(false)); farM.castShadow = farM.receiveShadow = true; farM.frustumCulled = false; shoe.add(farM);
    const lo = yarn(12, 6, false, (r, c) => !inP(r, c)), loM = new T.Mesh(lo.g, farM.material); const hi = yarn(40, 24, true, inP), hiM = new T.Mesh(hi.g, mat(true)); for (const m of [loM, hiM]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; shoe.add(m); }
    // 绒毛：从线上飘出来的细纤维
    { const P = [], a = hi.g.attributes.position, n = hi.g.attributes.normal, R = ((q) => () => hash1(q++ * 1.37 + 7))(0); for (let i = 0; i < 42000; i++) { const k = Math.floor(R() * a.count); let p = V(a.getX(k), a.getY(k), a.getZ(k)), d = V(n.getX(k), n.getY(k), n.getZ(k)).multiplyScalar(.6).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(1.7)).normalize(); const L = .003 + R() ** 2 * .013, w = V(R() - .5, R() - .5, R() - .5).multiplyScalar(.9); for (let j = 0; j < 4; j++) { const q = p.clone().addScaledVector(d, L); P.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; d.add(w).normalize(); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: PAL.fuzz, transparent: true, opacity: .3, depthWrite: false })); m.frustumCulled = false; hiM.add(m); }
    // 里衬：贴着线圈里面的一层深色布，缝隙里不透光
    const sheet = (off, s1, m) => { const P = [], I = [], uv = [], n1 = 160, n2 = 128, o = [], n = []; for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) { S(i / n1 * s1, j / n2, o); Nrm(clamp(i / n1 * s1, .012, .99), j / n2, n); P.push(...o.map((v, d) => v + n[d] * s0 * off)); uv.push(o[0] / 5, o[1] / 5 + o[2] * .04); } for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { const a = i * (n2 + 1) + j, b = a + n2 + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.userData.n = n1; shoe.add(x); return x; };
    const lining = sheet(-.035, 1, new T.MeshStandardMaterial({ color: PAL.deep, roughness: 1, side: T.DoubleSide, envMapIntensity: .3 }));
    // ---- 鞋底：外形从鞋面最宽处量出来，再往外放一点 ----
    const sole = new T.Group(); shoe.add(sole);
    { const n = 120, SO = .1, x0 = 1.5 - 1.36 - SO, x1 = 9.95 + SO, hw = []; for (let k = 0; k <= n; k++) { const u = k / n, x = lerp(x0, x1, .5 - .5 * Math.cos(u * Math.PI)); hw.push([x, wid(x, SO)]); }
      const ring = hw.map(([x, w]) => [x, bend(x) + w]).concat(hw.slice(1, -1).reverse().map(([x, w]) => [x, bend(x) - w])), m = ring.length;
      const yb = x => .78 * clamp((x - 6.6) / 3.45) ** 2 + .34 * clamp((1.5 - x) / 1.5) ** 2, yt = x => lerp(1.42, 1.0, smooth(1, 7.4, x)) + .62 * clamp((1.7 - x) / 1.7) ** 2 + .3 * clamp((x - 7.4) / 2.65) ** 2;
      const loft = (lay, mt) => { const P = [], I = []; for (const [ins0, h00, h1] of lay) { let ins = ins0, h0 = h00; ring.forEach(([x, z], i) => { if (typeof ins0 === 'function') { ins = ins0(x); h0 = h00(x); } const a = ring[(i + m - 1) % m], b = ring[(i + 1) % m], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; P.push(x + tz / l * ins, lerp(yb(x), yt(x), h0) + h1, z - tx / l * ins); }); } for (let j = 0; j < lay.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } for (const [j, f] of [[0, 1], [lay.length - 1, 0]]) { const c = P.length / 3; P.push(5, f ? yb(5) + lay[0][2] : .8, 0); for (let i = 0; i < m; i++) f ? I.push(c, j * m + i, j * m + (i + 1) % m) : I.push(c, j * m + (i + 1) % m, j * m + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const x = new T.Mesh(g, mt); x.castShadow = x.receiveShadow = true; mt.side = T.DoubleSide; sole.add(x); };
      const foam = new T.MeshStandardMaterial({ color: PAL.sole, roughness: .7, envMapIntensity: .75 }), rub = new T.MeshStandardMaterial({ color: PAL.out, roughness: .6 });
      const fl = x => .16 * smooth(3.6, .3, x) + .03, gv = x => .26 + .44 * smooth(8.6, .6, x), L = (i, h) => [x => i - fl(x) * (1 - clamp(h(x))), h, 0];
      loft([L(.12, x => .06), L(0, x => .09), L(-.05, x => .16), L(-.07, x => gv(x) - .07), L(-.055, x => gv(x) - .025), L(.015, x => gv(x)), L(-.03, x => gv(x) + .025), L(-.045, x => gv(x) + .06), L(-.02, x => .86), L(.03, x => .97), L(.09, x => 1), L(.34, x => .97)], foam);
      loft([L(.2, x => 0), L(.05, x => 0), L(.0, x => .03), L(.0, x => .09), L(.2, x => .1)], rub); }
    // 鞋带：扁平织带，交叉穿六排；每段贴着鞋面走，交叉处一上一下
    const laces = new T.Group(); shoe.add(laces); { const lt = texFrom(256, 64, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) { const k = ((x + y) / 8) % 2; g.fillStyle = k ? '#c8c8c8' : '#484848'; g.beginPath(); g.ellipse(x + 4, y + 4, 4.4, 2.6, k ? .7 : -.7, 0, TAU); g.fill(); } }, { srgb: false }); lt.wrapS = lt.wrapT = T.RepeatWrapping;
      const m = new T.MeshStandardMaterial({ color: PAL.lace, roughness: .8, bumpMap: lt, bumpScale: .5, side: T.DoubleSide }), o = [], n = [];
      const ribbon = (f) => { const N = 48, M = 14, P = [], I = [], uv = [], pt = []; for (let j = -1; j <= N + 1; j++) { const [s, w, h] = f(clamp(j / N, -.02, 1.02)), c = w / circ[Math.round(clamp(s) * NR)]; S(s, c, o); Nrm(s, c, n); pt.push([V(o[0], o[1], o[2]).addScaledVector(V(...n), s0 * h), V(...n).multiplyScalar(s0)]); }
        for (let j = 0; j <= N; j++) { const t = pt[j + 2][0].clone().sub(pt[j][0]).normalize(), b = t.clone().cross(pt[j + 1][1]).normalize(), q = b.clone().cross(t); for (let k = 0; k <= M; k++) { const a = k / M * TAU, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .7 * .125, y = Math.sin(a) * .032; const p = pt[j + 1][0].clone().addScaledVector(b, x).addScaledVector(q, y); P.push(p.x, p.y, p.z); uv.push(j / N * 5, k / M * 2); } } for (let j = 0; j < N; j++) for (let k = 0; k < M; k++) { const a = j * (M + 1) + k, b = a + M + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; laces.add(x); };
      const E = k => .43 + k * .078, hw = .52, H = (u, up) => -.05 + .13 * Math.min(1, Math.sin(u * Math.PI) * 3) + up * .07 * Math.exp(-Math.pow((u - .5) / .16, 2));
      ribbon(u => [E(0), lerp(-hw, hw, u), H(u, 0)]); for (let k = 0; k < 5; k++) { ribbon(u => [lerp(E(k), E(k + 1), u), lerp(-hw, hw, u), H(u, 0)]); ribbon(u => [lerp(E(k), E(k + 1), u), lerp(hw, -hw, u), H(u, 1)]); } ribbon(u => [E(5), lerp(-hw, hw, u), H(u, 1)]); }
    // 地面和背景是一整张弧形纸
    const cyc = new T.Mesh((() => { const pr = [[0, 26]]; const g = new T.PlaneGeometry(160, 80, 1, 80), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 40, z = 30 - v, R = 9, z0 = -9; let y = 0, zz = z; if (z < z0) { const d = z0 - z, A = Math.PI / 2 * R; if (d < A) { zz = z0 - Math.sin(d / R) * R; y = R - Math.cos(d / R) * R; } else { zz = z0 - R; y = R + d - A; } } p.setY(i, y); p.setZ(i, zz); } g.computeVertexNormals(); return g; })(), new T.MeshStandardMaterial({ color: PAL.bg, roughness: .95, envMapIntensity: .55, side: T.DoubleSide })); cyc.receiveShadow = true; D.scene.add(cyc);
    // 拉进来的那根线
    const feed = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: PAL.yarn, roughness: .9, bumpMap: farM.material.bumpMap })); feed.castShadow = feed.receiveShadow = true; D.scene.add(feed);
    return { D, T, V, acc, shoe, far, farM, loM, hiM, lining, sole, laces, feed, S, Nrm, cnt, ROWS, s0, PAL };
  },
  draw(ctx, t, s, f) {
    const { D, T, V, acc, shoe, far, farM, loM, hiM, lining, sole, laces, feed, S, ROWS, PAL } = s, F = "'Noto Sans SC'", cam = D.camera, mode = t < 5 ? 0 : t < 12 ? 1 : 2;
    farM.visible = mode > 0; loM.visible = hiM.visible = mode === 0; sole.visible = laces.visible = mode !== 1; feed.visible = mode === 1;
    const total = far.ends.length, R0 = 72, C0 = .3, ni = mode === 1 ? (() => { let a = 0; for (let q = 0; q < R0; q++) a += s.cnt(q); return a + Math.floor(s.cnt(R0) * C0); })() : total; farM.geometry.setDrawRange(0, far.ends[ni - 1]);
    lining.geometry.setDrawRange(0, Math.floor((mode === 1 ? (R0 - 1) / ROWS : 1) * 160) * 128 * 6);
    shoe.position.set(0, mode === 1 ? 1.1 : 0, 0); shoe.rotation.set(0, 0, mode === 1 ? .08 : 0);
    // 还没织到的部分：同一根线松松地绕出鞋的样子，再飞出画面
    if (mode === 1 && !s.fed) { s.fed = 1; shoe.updateMatrixWorld(); const P = [], turns = 9.45, o = [], n = []; for (let j = 0; j <= 420; j++) { const u = j / 420, ss = lerp((R0 + C0) / ROWS, .985, u ** .9), c = .5 + C0 + u * turns; S(ss, c, o); s.Nrm(Math.min(ss, .99), c, n); const lift = .03 + .10 * u * (1 + Math.sin(u * 40)) * .5; P.push(V(...o).addScaledVector(V(...n), s.s0 * lift).applyMatrix4(shoe.matrixWorld)); }
      const e = P[P.length - 1], d = e.clone().sub(P[P.length - 6]).normalize(); P.push(...[e.clone().addScaledVector(d, 1.2).add(V(0, .25, 0)), ...(LAND ? [V(-2.6, 7.2, 1.2), V(-5.5, 6.2, 1), V(-9, 8.2, 0), V(-14, 9.5, -1)] : [V(-.4, 8.2, 1.2), V(2.6, 9.8, .6), V(.5, 12.4, 0), V(3, 18, -1)])]);
      feed.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(P, false, 'centripetal'), 3000, .034, 8); }
    const p = S(.34, .24, []).slice(), q = s.Nrm(.34, .24, []).map(v => v * s.s0);
    const img = acc.frame(t, () => {
      if (mode === 0) { const d = LAND ? 1.5 : 1.8; cam.fov = 26; cam.position.set(p[0] + q[0] * d + .75, p[1] + q[1] * d - .1, p[2] + q[2] * d); cam.up.set(.25, 1, 0); cam.lookAt(...p); return { focus: cam.position.distanceTo(V(...p)) - .02, aperture: .035 }; }
      cam.up.set(0, 1, 0); cam.fov = LAND ? 17 : 22;
      if (mode === 1) { cam.position.set(LAND ? -2 : -2, 8.5, LAND ? 27 : 39); cam.lookAt(LAND ? 4.2 : 4.9, LAND ? 3.5 : 4.4, 0); return { focus: LAND ? 27.5 : 39, aperture: .14 }; }
      cam.position.set(LAND ? 14.5 : 15, LAND ? 8 : 11, LAND ? 28 : 40); cam.lookAt(LAND ? 3.6 : 5, LAND ? 2.5 : 4.6, 0); return { focus: LAND ? 30 : 41, aperture: .14 };
    });
    ctx.drawImage(img, 0, 0, W, H);
    if (mode === 2) { ctx.fillStyle = PAL.ink; ctx.textBaseline = 'middle'; ctx.textAlign = LAND ? 'left' : 'center'; const x = LAND ? 140 : W / 2; ctx.font = `900 ${LAND ? 132 : 190}px ${F}`; ctx.fillText('绕一', x, LAND ? 250 : 330); ctx.font = `700 ${LAND ? 42 : 60}px ${F}`; ctx.fillText('从一根线开始。', LAND ? x + 6 : x, LAND ? 365 : 480); }
  }
});
