// T-070 产品自己长出来：一根线从画面外拉进来，绕成鞋面，合上鞋底，落品牌名
// 目前是静帧试样：t<5 针织纹理特写；5–12 织到一半；12 以后成鞋落版。品牌「绕一」和鞋款都是虚构的
// 做法：鞋面是「袜筒」式参数曲面（从鞋头绕到鞋口），一根线沿螺旋走出每一针，针脚是真实的线圈几何；线按先后排好，画到第几针就露出第几针
scene({
  id: 'T-070', name: '产品自己长出来', dur: 20, still: 16,
  fonts: ["900 160px 'Noto Sans SC'", "700 60px 'Noto Sans SC'"], text: '绕一从根线开始。',
  libs: ['three'],
  async init() {
    const D = three3d({ fov: 26, near: .3, far: 200 }), T = D.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    const acc = accum3d(D, { n: +(Q.get('n') || 6), key: { pos: [-4, 9, 7], size: 2.4, color: '#fff7ee', intensity: 2.9 }, dome: { color: '#dfe8ff', intensity: .9 }, center: [5, 2, 0], radius: 9, map: 3072, soft: .5, ao: .25, exposure: 1, bloom: .12, vignette: .22, tone: .55 });
    studioEnv(D, { top: '#fff4e6', mid: '#d9a88c', floor: '#a9674a', bottom: '#5a2f22', bars: [[.2, .12, .8, '#ffffff'], [.7, .06, .6, '#cfe4ff']] });
    // ---- 鞋面曲面：脚背线 A 和鞋底线 B 按弧长配对，每一对撑起一圈 ----
    const cr = L => new T.CatmullRomCurve3(L.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
    const cA = cr([[9.95, 1.0], [9.72, 1.5], [9.1, 1.95], [8.1, 2.3], [7, 2.68], [5.95, 3.2], [5.1, 3.75], [4.5, 4.25], [4.2, 4.7]]);
    const cB = cr([[9.95, 1.0], [9.75, .62], [9.1, .42], [7.5, .3], [5, .3], [2.6, .3], [1.1, .34], [.42, .72], [.15, 1.6], [.32, 2.6], [.48, 3.5], [.4, 4.3], [.05, 5.2]]);
    cA.arcLengthDivisions = cB.arcLengthDivisions = 800;
    const cub = K => x => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], m = j => j <= 0 || j >= K.length - 1 ? 0 : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0]), h = b[0] - a[0], u = clamp((x - a[0]) / h), v = u * u, w = v * u; return (2 * w - 3 * v + 1) * a[1] + (w - 2 * v + u) * h * m(i) + (3 * v - 2 * w) * b[1] + (w - v) * h * m(i + 1); };
    const w0 = cub([[0, 1.3], [2.4, 1.32], [4.6, 1.38], [6.4, 1.66], [7.7, 1.8], [10.2, 1.8]]);
    // 俯视轮廓：鞋头、鞋跟两端收圆；鞋面和鞋底共用，k 是往外放多少
    const wid = (x, k = 0) => { const e = clamp((x - 7.5) / (2.45 + k)), h = clamp((1.5 - x) / (1.36 + k)); return (w0(x) + k) * Math.sqrt(Math.max(0, 1 - Math.pow(e, 2.35))) * Math.sqrt(Math.max(0, 1 - Math.pow(h, 2.3))); }, bend = x => -.28 * Math.sin((x - 1) / 9 * Math.PI) + .18;
    const NR = 240, NC = 192, G = new Float32Array((NR + 1) * (NC + 1) * 3), circ = new Float32Array(NR + 1);
    for (let i = 0; i <= NR; i++) { const s = i / NR, a = cA.getPointAt(s), b = cB.getPointAt(s), eb = lerp(.42, .3, smooth(.6, .72, s)), P = [], M = 720; let L = 0; const acL = [0];
      for (let j = 0; j <= M; j++) { const f = j / M * TAU, q = .5 - .5 * Math.cos(f), x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q), sn = Math.sin(f), e = q < .5 ? 1 : lerp(1, eb, smooth(.5, .85, q)), z = Math.sign(sn) * Math.abs(sn) ** e * wid(x) + bend(x); P.push([x, y, z]); if (j) { L += Math.hypot(x - P[j - 1][0], y - P[j - 1][1], z - P[j - 1][2]); acL.push(L); } }
      circ[i] = L; let k = 0; for (let j = 0; j <= NC; j++) { const w = j / NC * L; while (k < M - 1 && acL[k + 1] < w) k++; const u = clamp((w - acL[k]) / (acL[k + 1] - acL[k] || 1)); for (let d = 0; d < 3; d++) G[(i * (NC + 1) + j) * 3 + d] = lerp(P[k][d], P[k + 1][d], u); } }
    const S = (s, c, o) => { const u = clamp(s) * NR, i = Math.min(NR - 1, u | 0), a = u - i, w = ((c % 1) + 1) % 1 * NC, j = Math.min(NC - 1, w | 0), b = w - j, p = (i * (NC + 1) + j) * 3, q = p + (NC + 1) * 3; for (let d = 0; d < 3; d++) o[d] = (G[p + d] * (1 - b) + G[p + 3 + d] * b) * (1 - a) + (G[q + d] * (1 - b) + G[q + 3 + d] * b) * a; return o; };
    const p1 = [0, 0, 0], p2 = [0, 0, 0], p3 = [0, 0, 0], p4 = [0, 0, 0];
    const Nrm = (s, c, o) => { S(s + .006, c, p1); S(s - .006, c, p2); S(s, c + .006, p3); S(s, c - .006, p4); const a = p1.map((v, i) => v - p2[i]), b = p3.map((v, i) => v - p4[i]); o[0] = b[1] * a[2] - b[2] * a[1]; o[1] = b[2] * a[0] - b[0] * a[2]; o[2] = b[0] * a[1] - b[1] * a[0]; const l = Math.hypot(...o) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; };
    // 法线朝外
    { const c = S(.5, .25, []), n = Nrm(.5, .25, []); s0 = n[2] * (c[2] - bend(c[0])) < 0 ? -1 : 1; } var s0;
    // ---- 每一针 ----
    const ROWS = 132, FULL = 96, CW = .108, cnt = r => { const c = circ[Math.round(clamp((r + .5) / ROWS) * NR)] / CW; return c > 68 ? 96 : c > 34 ? 48 : c > 17 ? 24 : 12; };
    const cobalt = new T.Color('#1f49d6'), deep = new T.Color('#12309c'), mint = new T.Color('#6fe3bd'), cream = new T.Color('#fff3dd'), col = new T.Color();
    const colorAt = (r, i, n) => { const s = r / ROWS, h = hash2(r, i * 96 / n | 0), m = 1 - clamp((s - .1) / .42); col.copy(h < m * m * (3 - 2 * m) ? mint : cobalt); if (r >= ROWS - 12) col.copy(r >= ROWS - 3 ? mint : deep); return col.multiplyScalar(.93 + .12 * hash2(i, r + 7)); };
    // seg 每针几段，sd 截面几边，ply 是否真做三股绞合；sel(r,i) 选哪些针
    const yarn = (seg, sd, ply, sel) => { const P = [], N = [], C = [], UVs = [], I = [], ends = []; let along = 0; const o = [0, 0, 0], n = [0, 0, 0];
      for (let r = 0; r < ROWS; r++) { const cn = cnt(r), k = 96 / cn; for (let i = 0; i < cn; i++) { if (!sel(r, i / cn)) { ends.push(I.length); continue; }
        const c = colorAt(r, i, cn).clone(), base = P.length / 3, pts = [], ns = [], W = circ[Math.round((r + .5) / ROWS * NR)] / cn, R = Math.min(.021, W * .19);
        for (let j = -1; j <= seg + 1; j++) { const u = j / seg, th = u * TAU, xx = u + .235 * Math.sin(2 * th), bb = .5 - .8 * Math.cos(th), dz = -.13 * Math.cos(2 * th) * Math.min(W, CW * 1.2), s = (r + bb + (i + u) / cn * .999) / ROWS, cc = .5 + (i + xx) / cn; S(s, cc, o); Nrm(clamp(s, .01, .99), cc, n); const off = dz * s0 * 1; pts.push([o[0] + n[0] * off, o[1] + n[1] * off, o[2] + n[2] * off]); ns.push([n[0] * s0, n[1] * s0, n[2] * s0]); }
        for (let j = 0; j <= seg; j++) { const a = pts[j], b = pts[j + 2], p = pts[j + 1], q = ns[j + 1]; let t0 = b[0] - a[0], t1 = b[1] - a[1], t2 = b[2] - a[2], l = Math.hypot(t0, t1, t2) || 1; t0 /= l; t1 /= l; t2 /= l; along += Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1], p[2] - pts[j][2]);
          let b0 = t1 * q[2] - t2 * q[1], b1 = t2 * q[0] - t0 * q[2], b2 = t0 * q[1] - t1 * q[0]; l = Math.hypot(b0, b1, b2) || 1; b0 /= l; b1 /= l; b2 /= l; const m0 = b1 * t2 - b2 * t1, m1 = b2 * t0 - b0 * t2, m2 = b0 * t1 - b1 * t0;
          for (let d = 0; d <= sd; d++) { const al = d / sd * TAU, rad = x => ply ? R * (.74 + .34 * Math.abs(Math.cos(1.5 * (x + along * 34)))) : R, rr0 = rad(al), dr = ply ? (rad(al + .05) - rad(al - .05)) / .1 : 0, ca = Math.cos(al), sa = Math.sin(al); P.push(p[0] + rr0 * (ca * m0 + sa * b0), p[1] + rr0 * (ca * m1 + sa * b1), p[2] + rr0 * (ca * m2 + sa * b2));
            const e = rr0 * ca + dr * sa, f = rr0 * sa - dr * ca, g = Math.hypot(e, f); N.push((e * m0 + f * b0) / g, (e * m1 + f * b1) / g, (e * m2 + f * b2) / g); const sh = ply ? .72 + .28 * smooth(.76, .98, rr0 / R) : 1; C.push(c.r * sh, c.g * sh, c.b * sh); UVs.push(along * 5, d / sd); }
          if (j < seg) for (let d = 0; d < sd; d++) { const a0 = base + j * (sd + 1) + d, b0 = a0 + sd + 1; I.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); } }
        ends.push(I.length); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(UVs), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); return { g, ends }; };
    const fib = ply => texFrom(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const v = hash1(i) * 255 | 0, y = hash1(i + 900) * h, x = hash1(i + 1800) * w; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + hash1(i + 50) * 2; for (const a of [-w, 0]) for (const b of [-h, 0]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + 90, y + b + (ply ? 60 : 130)); g.stroke(); } } }, { srgb: false, rx: 1, ry: 1 });
    const mat = (ply) => { const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .92, bumpMap: fib(ply), bumpScale: ply ? 2.6 : 1, sheen: .35, sheenRoughness: .8, sheenColor: new T.Color('#9fb8ff'), envMapIntensity: .5, side: T.DoubleSide }); m.bumpMap.wrapS = m.bumpMap.wrapT = T.RepeatWrapping; return m; };
    const shoe = new T.Group(); D.scene.add(shoe);
    const mR = [24, 50], mC = [.09, .31], inP = (r, c) => { c = (.5 + c) % 1; return r >= mR[0] && r < mR[1] && c > mC[0] && c < mC[1]; };
    const shot = Q.get('shot'), far = yarn(12, 5, false, (r, c) => c > .06 && c < .94 || r < 20 || r > 96), farM = new T.Mesh(far.g, mat(false)); farM.castShadow = farM.receiveShadow = true; farM.frustumCulled = false; shoe.add(farM);
    const lo = yarn(12, 6, false, (r, c) => !inP(r, c)), loM = new T.Mesh(lo.g, farM.material); const hi = yarn(40, 24, true, inP), hiM = new T.Mesh(hi.g, mat(true)); for (const m of [loM, hiM]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; shoe.add(m); }
    // 绒毛：从线上飘出来的细纤维
    { const P = [], a = hi.g.attributes.position, n = hi.g.attributes.normal, R = ((q) => () => hash1(q++ * 1.37 + 7))(0); for (let i = 0; i < 42000; i++) { const k = Math.floor(R() * a.count); let p = V(a.getX(k), a.getY(k), a.getZ(k)), d = V(n.getX(k), n.getY(k), n.getZ(k)).multiplyScalar(.6).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(1.7)).normalize(); const L = .003 + R() ** 2 * .013, w = V(R() - .5, R() - .5, R() - .5).multiplyScalar(.9); for (let j = 0; j < 4; j++) { const q = p.clone().addScaledVector(d, L); P.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; d.add(w).normalize(); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#bcd4ff', transparent: true, opacity: .34, depthWrite: false })); m.frustumCulled = false; hiM.add(m); }
    // 里衬：贴着线圈里面的一层深色布，缝隙里不透光
    const sheet = (off, s1, m) => { const P = [], I = [], uv = [], n1 = 160, n2 = 128, o = [], n = []; for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) { S(i / n1 * s1, j / n2, o); Nrm(clamp(i / n1 * s1, .012, .99), j / n2, n); P.push(...o.map((v, d) => v + n[d] * s0 * off)); uv.push(o[0] / 5, o[1] / 5 + o[2] * .04); } for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { const a = i * (n2 + 1) + j, b = a + n2 + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.userData.n = n1; shoe.add(x); return x; };
    const lining = sheet(-.035, 1, new T.MeshStandardMaterial({ color: '#16286e', roughness: 1, side: T.DoubleSide, envMapIntensity: .3 }));
    // 鞋楦：织到一半时露出来的木头脚型
    const last = sheet(-.07, 1.0, new T.MeshStandardMaterial({ map: texFrom(1024, 1024, (g, w, h) => { g.fillStyle = '#c98d57'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = i / 90 * h; g.strokeStyle = hash1(i) > .4 ? `rgba(110,58,24,${.12 + .3 * hash1(i + 5)})` : 'rgba(255,214,160,.3)'; g.lineWidth = 1 + hash1(i + 3) * 5; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 1024 * TAU + i * .12) * 16 + Math.sin(x / 512 * TAU + 1 + i * .05) * 6); g.stroke(); } }), roughness: .45, side: T.DoubleSide, envMapIntensity: .7 }));
    { const n = 64, sh = new T.Shape(), a = []; for (let j = 0; j < n; j++) a.push(S(1, j / n, []).slice()); let uv; const P = [], I = [], c = a.reduce((q, p) => q.map((v, d) => v + p[d] / n), [0, 0, 0]); uv = []; P.push(c[0], c[1] - .02, c[2]); a.forEach(p => P.push(lerp(p[0], c[0], .03), p[1] - .02, lerp(p[2], c[2], .05))); for (let j = 0; j < n; j++) I.push(0, 1 + j, 1 + (j + 1) % n); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); last.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: '#b97b48', roughness: .5, side: T.DoubleSide }))); const pin = new T.Mesh(new T.CylinderGeometry(.2, .2, 3.2, 40), new T.MeshStandardMaterial({ color: '#8a5228', roughness: .6 })); pin.rotation.x = Math.PI / 2; pin.position.set(2.3, 3.9, bend(2.3) - .28); last.add(pin); }
    // ---- 鞋底：外形从鞋面最宽处量出来，再往外放一点 ----
    const sole = new T.Group(); shoe.add(sole);
    { const n = 120, SO = .1, x0 = 1.5 - 1.36 - SO, x1 = 9.95 + SO, hw = []; for (let k = 0; k <= n; k++) { const u = k / n, x = lerp(x0, x1, .5 - .5 * Math.cos(u * Math.PI)); hw.push([x, wid(x, SO)]); }
      const ring = hw.map(([x, w]) => [x, bend(x) + w]).concat(hw.slice(1, -1).reverse().map(([x, w]) => [x, bend(x) - w])), m = ring.length;
      const yb = x => .55 * clamp((x - 7.2) / 3) ** 2 + .22 * clamp((1.2 - x) / 1.3) ** 2, yt = x => .98 + .5 * clamp((4.9 - x) / 5) ** 2 + .42 * clamp((x - 6) / 4.1) ** 2;
      const loft = (lay, mt) => { const P = [], I = []; for (const [ins, h0, h1] of lay) ring.forEach(([x, z], i) => { const a = ring[(i + m - 1) % m], b = ring[(i + 1) % m], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; P.push(x + tz / l * ins, lerp(yb(x), yt(x), h0) + h1, z - tx / l * ins); }); for (let j = 0; j < lay.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } for (const [j, f] of [[0, 1], [lay.length - 1, 0]]) { const c = P.length / 3; P.push(5, f ? yb(5) + lay[0][2] : .8, 0); for (let i = 0; i < m; i++) f ? I.push(c, j * m + i, j * m + (i + 1) % m) : I.push(c, j * m + (i + 1) % m, j * m + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const x = new T.Mesh(g, mt); x.castShadow = x.receiveShadow = true; mt.side = T.DoubleSide; sole.add(x); };
      const foam = new T.MeshStandardMaterial({ color: '#fff5e4', roughness: .62, envMapIntensity: .8 }), rub = new T.MeshStandardMaterial({ color: '#7fe6c4', roughness: .5 });
      loft([[.2, 0, .14], [.02, 0, .14], [-.07, .12, .1], [-.13, .3, .05], [-.13, .42, .02], [-.05, .47, 0], [-.05, .5, 0], [-.12, .55, 0], [-.1, .8, 0], [-.05, .93, 0], [.01, .985, 0], [.08, 1, 0], [.3, .97, 0]], foam); loft([[.24, 0, 0], [.08, 0, 0], [0, 0, .03], [-.02, 0, .1], [.02, 0, .16], [.2, 0, .17]], rub); }
    // 鞋带：五道，横跨脚背；提环
    const laces = new T.Group(); shoe.add(laces); { const m = new T.MeshStandardMaterial({ color: '#fff3dd', roughness: .85, bumpMap: farM.material.bumpMap, bumpScale: 1 }), o = [], n = [];
      for (let k = 0; k < 5; k++) { const s = .50 + k * .085, h = .82 / circ[Math.round(s * NR)], P = []; for (let j = 0; j <= 20; j++) { const u = j / 20 * 2 - 1, c = u * h; S(s + .012 * Math.abs(u) * 0, c, o); Nrm(s, c, n); const e = Math.abs(u) > .9 ? -.05 : .075; P.push(V(o[0] + n[0] * s0 * e, o[1] + n[1] * s0 * e, o[2] + n[2] * s0 * e)); } const g = new T.TubeGeometry(new T.CatmullRomCurve3(P), 60, .085, 10); const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; laces.add(x); }
      const a = S(.955, .5, []).slice(), b = S(.86, .5, []).slice(), tab = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(b[0] + .1, b[1], b[2]), V(b[0] - .22, b[1] + .12, b[2]), V(a[0] - .30, a[1] - .1, a[2]), V(a[0] + .12, a[1] + .2, a[2])]), 30, .07, 10), new T.MeshStandardMaterial({ color: '#7fe6c4', roughness: .8 })); tab.castShadow = true; laces.add(tab); }
    // 地面和背景是一整张弧形纸
    const cyc = new T.Mesh((() => { const pr = [[0, 26]]; const g = new T.PlaneGeometry(160, 80, 1, 80), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 40, z = 30 - v, R = 9, z0 = -9; let y = 0, zz = z; if (z < z0) { const d = z0 - z, A = Math.PI / 2 * R; if (d < A) { zz = z0 - Math.sin(d / R) * R; y = R - Math.cos(d / R) * R; } else { zz = z0 - R; y = R + d - A; } } p.setY(i, y); p.setZ(i, zz); } g.computeVertexNormals(); return g; })(), new T.MeshStandardMaterial({ color: '#dfa99b', roughness: .95, envMapIntensity: .55, side: T.DoubleSide })); cyc.receiveShadow = true; D.scene.add(cyc);
    // 拉进来的那根线
    const feed = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#1f49d6', roughness: .9, bumpMap: farM.material.bumpMap })); feed.castShadow = feed.receiveShadow = true; D.scene.add(feed);
    return { D, T, V, acc, shoe, far, farM, loM, hiM, lining, last, sole, laces, feed, S, Nrm, cnt, ROWS, s0 };
  },
  draw(ctx, t, s, f) {
    const { D, T, V, acc, shoe, far, farM, loM, hiM, lining, last, sole, laces, feed, S, ROWS } = s, F = "'Noto Sans SC'", cam = D.camera, mode = t < 5 ? 0 : t < 12 ? 1 : 2;
    farM.visible = mode > 0; loM.visible = hiM.visible = mode === 0; last.visible = mode === 1; sole.visible = laces.visible = mode !== 1; feed.visible = mode === 1;
    const total = far.ends.length, ni = mode === 1 ? (() => { let a = 0; for (let q = 0; q < 76; q++) a += s.cnt(q); return a + Math.floor(s.cnt(76) * .74); })() : total; farM.geometry.setDrawRange(0, far.ends[ni - 1]);
    // 织到第几针 → 第几行
    let r = 0, c = 0, a = 0; while (r < ROWS - 1 && a + s.cnt(r) <= ni) { a += s.cnt(r); r++; } c = (ni - a) / s.cnt(r); if (mode < 1 || mode > 1) r = ROWS; lining.geometry.setDrawRange(0, Math.floor(clamp(r / ROWS) * 160) * 128 * 6);
    shoe.position.set(0, mode === 1 ? .9 : 0, 0); shoe.rotation.set(0, 0, mode === 1 ? .06 : 0);
    if (mode === 1) { shoe.updateMatrixWorld(); const p = V(...S((r + c) / ROWS, .5 + c, [])).applyMatrix4(shoe.matrixWorld), P = LAND ? [p, p.clone().add(V(-.5, .35, .7)), V(-1.2, 3.2, 3.4), V(-3.6, 4.4, 3.2), V(-6.5, 3.6, 2.2), V(-11, 6.5, 1)] : [p, p.clone().add(V(-.3, .4, .7)), V(1.6, 5.4, 3), V(.6, 8.3, 2.6), V(3.6, 10, 1.6), V(1, 15, 1)]; feed.geometry.dispose(); feed.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(P), 220, .036, 8); }
    const p = S(.30, .19, []).slice(), q = s.Nrm(.30, .19, []).map(v => v * s.s0);
    const img = acc.frame(t, () => {
      if (mode === 0) { const d = LAND ? 1.35 : 1.7; cam.fov = 26; cam.position.set(p[0] + q[0] * d + .5, p[1] + q[1] * d + .15, p[2] + q[2] * d); cam.up.set(.35, 1, 0); cam.lookAt(...p); return { focus: cam.position.distanceTo(V(...p)) - .03, aperture: .03 }; }
      cam.up.set(0, 1, 0); cam.fov = LAND ? 24 : 30;
      if (mode === 1) { cam.position.set(LAND ? 8.5 : 9.5, 6.5, LAND ? 25 : 30); cam.lookAt(LAND ? 3.7 : 4.9, LAND ? 3.5 : 4.6, 0); return { focus: LAND ? 24.5 : 29, aperture: .12 }; }
      cam.position.set(LAND ? 13 : 13.5, LAND ? 7.2 : 9.5, LAND ? 22.5 : 32); cam.lookAt(LAND ? 2.7 : 5, LAND ? 2.6 : 4.6, 0); return { focus: LAND ? 23.5 : 33, aperture: .1 };
    });
    ctx.drawImage(img, 0, 0, W, H);
    if (mode === 2) { ctx.fillStyle = '#1B2C86'; ctx.textBaseline = 'middle'; ctx.textAlign = LAND ? 'left' : 'center'; const x = LAND ? 130 : W / 2; ctx.font = `900 ${LAND ? 190 : 230}px ${F}`; ctx.fillText('绕一', x, LAND ? 430 : 330); ctx.font = `700 ${LAND ? 58 : 68}px ${F}`; ctx.fillText('从一根线开始。', LAND ? x + 8 : x, LAND ? 590 : 520); }
  }
});
