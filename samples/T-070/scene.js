// 产品开发布会：记者提问，杯子不说话，台上的大屏放出买家好评原话替它回答；第三条是 4 星，缺点也照念
// 素材：产品图（AI 生成，抠图）、好评原话（虚构店铺，一字未改）、旁白本地语音合成、配乐音效 CC0
// 做法：Three.js 搭会场，记者只有背影；大屏是一张每帧重画的画布，字跟着念的声音逐个出现，时刻写在 AT 里
(() => {
const AT = { q0: .5, q1: 6.05, a1: 8.45, q2: 17.75, a2: 21.2, q3: 28.3, a3: 31.5, end: 42.5 }, END = 46.2;
const F = "'Noto Sans SC'", C = { navy: '#14263B', blue: '#3F75A8', mist: '#8FB4D6', cream: '#F5F1E8', gold: '#F2A93B' };
// 好评：[起点, 收起, 星数, 分行, 标出来的词]
const REV = [
  ['a1', 17.3, 5, LAND ? ['早上六点半灌的开水，', '晚上十点到家喝，还烫嘴。', '我还以为自己记错了时间。'] : ['早上六点半灌的开水，', '晚上十点到家喝，', '还烫嘴。', '我还以为自己', '记错了时间。'], '还烫嘴'],
  ['a2', 27.8, 5, LAND ? ['杯子倒着放包里', '跑了一趟高铁，', '书和电脑都是干的，', '一滴没漏。'] : ['杯子倒着放包里', '跑了一趟高铁，', '书和电脑', '都是干的，', '一滴没漏。'], '一滴没漏'],
  ['a3', 42.0, 4, ['保温没话说，', '颜色也好看。', '就是比我想的重一点，', '走路背久了能感觉到。'], '重一点']];
const CAP = [[.5, 3.4, '拾温随行杯，{新品发布会}'], [3.75, 5.5, '下面，{开始提问}'], [6.05, 8.1, '请问，它{保温}吗？'], [17.75, 20.4, '倒着放包里，{漏不漏}？'], [28.3, 30.6, '那，有没有{缺点}？'], [42.5, 46, '好不好，让{用过的人}回答。']];
const SW = LAND ? 12.8 : 9.4, SH = LAND ? 6.9 : 8.6, SX = LAND ? 2.9 : 0, SY = LAND ? 5.75 : 9.9, SZ = -5, TX = LAND ? -6.5 : 0, TZ = -2, TY = 1.7, CH = LAND ? 3.7 : 3.4;
// 记者：[x, z, 发型, 衣服色, 手里拿着相机?]
const FRONT = LAND ? [[-7.4, 7.2], [-4.4, 7.5], [-1.4, 7.1], [1.6, 7.5], [4.6, 7.2], [7.6, 7.4]] : [[-3.5, 7.2], [-1.2, 7.5], [1.2, 7.2], [3.5, 7.4]], BACK = LAND ? [[-8.9, 3.9], [-3.0, 4.1], [.1, 3.8], [3.1, 4.1], [6.1, 3.9], [9.0, 4.1]] : [[-4.6, 4.0], [-2.3, 4.2], [0, 3.9], [2.4, 4.2], [4.7, 4.0]];
const ASK = [[1, AT.q1 - .75, AT.q1 + 2.1], [LAND ? 3 : 2, AT.q2 - .75, AT.q2 + 2.7], [LAND ? 2 : 0, AT.q3 - .75, AT.q3 + 2.3]];
const FL = [.7, 1.15, 1.9, 2.4, 3.3, 4.2, 5.0, 8.55, 9.3, 14.2, 15.3, 16.6, 21.3, 26.6, 27.1, 31.65, 32.2, 37.4, 38.1, 39.2, 42.3, 42.9, 43.6, 44.3, 45.1];
const inOut = (t, a, b, d = .35) => smooth(a, a + d, t) * (1 - smooth(b - d, b, t));

scene({
  id: 'T-070', name: '产品开发布会', dur: END, still: 15.6, libs: ['three'],
  fonts: [`900 60px ${F}`, `700 40px ${F}`],
  text: REV.map(r => r[3].join('')).join('') + CAP.map(c => c[2]).join('') + '拾温随行杯新品发布会雾蓝色 · 450 毫升买过的人说★☆提问请回答',
  async init() {
    const A = await loadAssets(), body = await loadImage('cup-body.png'), lid = await loadImage('cup-lid.png'), D = three3d({ fov: LAND ? 30 : 38, near: .5, far: 120 }), T = D.THREE, S = D.scene;
    const acc = accum3d(D, { n: +(Q.get('n') || 4), key: { pos: [-7, 15, 12], size: 1.6, color: '#fff0dc', intensity: 3.3 }, dome: { color: '#7f9cc4', intensity: 1.25 }, center: [0, 3, 1], radius: LAND ? 13 : 13, map: 1024, soft: 1.4, ao: .4, exposure: 1.05, bloom: .22, bloomAt: 1.05, vignette: .42, shutter: .4, tone: .5, bias: -.0006, normalBias: .04 });
    S.background = new T.Color('#0B1522');
    const lam = (c, map) => new T.MeshLambertMaterial({ color: map ? '#fff' : c, map: map || null }), mesh = (g, m, p = S, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    // 幕布、地面、台子
    const cur = new T.PlaneGeometry(60, 26, 480, 1), P = cur.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 4.4) * .26 + Math.sin(P.getX(i) * 1.7) * .16); cur.computeVertexNormals(); mesh(cur, lam('#1F4368'), S, 0, 12, -7).castShadow = false;
    const fl = mesh(new T.PlaneGeometry(70, 50), lam('#1A2A3C'), S, 0, 0, 8); fl.rotation.x = -Math.PI / 2; mesh(new T.BoxGeometry(LAND ? 26 : 15, .5, 6.4), lam('#2A4662'), S, 0, .25, -3.6);
    mesh(new T.BoxGeometry(LAND ? 26 : 15, .06, .06), new T.MeshBasicMaterial({ color: '#BFE0FF' }), S, 0, .47, -.38);
    // 大屏
    const cv = document.createElement('canvas'), K = 130; cv.width = Math.round(SW * K); cv.height = Math.round(SH * K); const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    mesh(rboxGeo(SW + .36, SH + .36, .3, .12), lam('#0C131B'), S, SX, SY, SZ - .2); const scr = mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), S, SX, SY, SZ); scr.castShadow = scr.receiveShadow = false;
    [-1, 1].forEach(k => mesh(new T.CylinderGeometry(.11, .11, SY, 12), lam('#0C131B'), S, SX + k * SW * .36, SY / 2 - .8, SZ - .3));
    // 发言桌：蓝桌布，一排话筒
    const TW = LAND ? 5.4 : 6.8, cloth = new T.PlaneGeometry(TW, TY - .5, 200, 1), q = cloth.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 9) * .06); cloth.computeVertexNormals();
    mesh(cloth, lam('#C9D9E8'), S, TX, (TY + .5) / 2, TZ + 1.08); mesh(rboxGeo(TW + .1, .14, 2.1, .05), lam('#E4ECF3'), S, TX, TY - .07, TZ); mesh(new T.BoxGeometry(TW - .2, TY - .6, 1.9), lam('#A9BFD3'), S, TX, (TY + .4) / 2, TZ);
    [[-2.1, '#D8472F'], [-1.45, '#2B7F6B'], [1.45, '#E9A52B'], [2.1, '#6A4FA3']].forEach(([x, c], i) => { const g = new T.Group(); g.position.set(TX + x, TY, TZ + .72); S.add(g); g.rotation.y = -x * .28; mesh(new T.CylinderGeometry(.2, .23, .07, 24), lam('#1b2026'), g, 0, .035, 0); const n = mesh(new T.CylinderGeometry(.03, .03, .85, 10), lam('#30363d'), g, 0, .46, -.12); n.rotation.x = -.28; const h = new T.Group(); h.position.set(0, .92, -.26); h.rotation.x = -.7; g.add(h); mesh(new T.CylinderGeometry(.085, .07, .34, 16), lam('#22272d'), h); const s = mesh(new T.SphereGeometry(.15, 20, 16), lam(['#23282e', '#7d2c22', '#23282e', '#2a4c7d'][i]), h, 0, .24, 0); s.scale.y = 1.2; mesh(rboxGeo(.24, .2, .24, .03), lam(c), h, 0, -.02, 0); });
    // 杯子：盖子单独一层
    const mk = im => { const t = new T.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c; })()); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .35, side: T.DoubleSide, toneMapped: false, color: '#f4f4f4' }); };
    const k = CH / 971, pg = new T.PlaneGeometry(440 * k, 1000 * k), cup = new T.Group(), inn = new T.Group(); cup.add(inn); S.add(cup); mesh(pg, mk(body), inn, -.02, (984 - 500) * k - CH / 2, 0); const lg = new T.Group(); inn.add(lg); lg.position.set(150 * k, (984 - 94) * k - CH / 2, .02); mesh(pg, mk(lid), lg, -150 * k - .02, (94 - 500) * k, 0); inn.traverse(o => { o.receiveShadow = false; });
    const sh = mesh(new T.CircleGeometry(.95, 32), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texFrom(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(12,28,46,.75)'); r.addColorStop(1, 'rgba(12,28,46,0)'); g.clearRect(0, 0, w, w); g.fillStyle = r; g.fillRect(0, 0, w, w); }) })); sh.rotation.x = -Math.PI / 2; sh.castShadow = sh.receiveShadow = false;
    const bk = new T.Group(); S.add(bk); mesh(rboxGeo(2.1, .2, 1.4, .04), lam('#B9473A'), bk, 0, .1, 0); mesh(new T.BoxGeometry(2.06, .13, 1.36), lam('#FBF6EA'), bk, .04, .1, .03); mesh(rboxGeo(2.4, .1, 1.6, .04), lam('#AEB6BE'), bk, 0, -.05, 0); bk.position.set(TX, TY + .1, TZ);
    // 热气
    const puff = texFrom(128, 128, (g, w) => { g.clearRect(0, 0, w, w); const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const steam = Array.from({ length: 14 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false })); S.add(s); return s; });
    // 记者背影
    const skin = ['#E3B08C', '#D9A07A', '#EBC0A0', '#C98F69'], hair = ['#1E1A1A', '#2C211C', '#151518', '#3A2A22'], wear = ['#5E6C7B', '#7A5A4C', '#3E5B57', '#6B5A7C', '#8A8272', '#46566E'], sph = new T.SphereGeometry(1, 32, 24);
    const people = [...FRONT, ...BACK].map(([x, z], i) => {
      const g = new T.Group(); g.position.set(x, 0, z); S.add(g); const w = lam(wear[(i * 5 + 1) % 6]), sk = lam(skin[i % 4]), ha = lam(hair[(i * 3) % 4]), ell = (m, X, Y, Z, a, b, c, p = g) => { const o = mesh(sph, m, p, X, Y, Z); o.scale.set(a, b, c); return o; };
      ell(w, 0, .75, 0, .92, .98, .52); mesh(new T.CylinderGeometry(.17, .21, .4, 16), sk, g, 0, 1.75, 0); const h = new T.Group(); h.position.set(0, 2.18, 0); g.add(h); ell(sk, 0, 0, -.03, .4, .48, .42, h); ell(sk, -.4, -.04, -.02, .07, .12, .08, h); ell(sk, .4, -.04, -.02, .07, .12, .08, h);
      const st = i < FRONT.length ? (LAND ? [2, 0, 3, 1, 0, 2] : [0, 0, 1, 2])[i] : (i * 2 + 1) % 4;    // 0 短发 1 马尾 2 齐肩 3 平头
      ell(ha, 0, .12, .06, .43, .43, .43, h); if (st === 0) ell(ha, 0, -.1, .12, .37, .3, .33, h); if (st === 1) { ell(ha, 0, -.04, .1, .41, .38, .36, h); const p = ell(ha, 0, -.34, .5, .13, .46, .14, h); p.rotation.x = .25; } if (st === 2) { ell(ha, 0, -.26, .08, .47, .46, .38, h); } if (st === 3) ell(ha, 0, -.02, .08, .4, .34, .36, h);
      // 右臂：举手的抬起来，其余的举相机
      const arm = new T.Group(); arm.position.set(.7, 1.32, 0); g.add(arm); const up = mesh(new T.CapsuleGeometry(.19, 1.1, 6, 14), w, arm, 0, .62, 0); ell(sk, 0, 1.5, 0, .17, .22, .1, arm); [-.11, -.037, .037, .11].forEach((a, j) => { const f = mesh(new T.CapsuleGeometry(.036, .2, 4, 8), sk, arm, a, 1.73 + (j % 3 ? .03 : 0), 0); f.rotation.z = -a * 1.4; }); const th = mesh(new T.CapsuleGeometry(.04, .15, 4, 8), sk, arm, -.2, 1.52, 0); th.rotation.z = .8;
      let cam = null; if (i % 2 === 0) { cam = new T.Group(); cam.position.set(.12, 2.72, -.35); g.add(cam); mesh(rboxGeo(.62, .4, .3, .05), lam('#1a1d21'), cam); mesh(rboxGeo(.26, .2, .22, .04), lam('#2b3036'), cam, 0, .28, 0); const sc = mesh(new T.PlaneGeometry(.44, .28), new T.MeshBasicMaterial({ color: '#7FA6C9' }), cam, 0, 0, .156); sc.castShadow = false; ell(sk, -.36, -.1, .02, .1, .18, .14, cam); ell(sk, .36, -.1, .02, .1, .18, .14, cam); [-1, 1].forEach(k => { const a = mesh(new T.CapsuleGeometry(.15, .75, 5, 12), w, g, k * .52 + .06, 2.0, -.2); a.rotation.z = k * .28; }); }
      return { g, h, arm, cam, i };
    });
    const glow = texFrom(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); const r = g.createRadialGradient(128, 128, 2, 128, 128, 126); r.addColorStop(0, '#fff'); r.addColorStop(.12, '#cfe4ff'); r.addColorStop(.4, '#27405e'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const flash = people.filter(p => p.cam).map(p => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false })); s.position.set(p.g.position.x + .12, 3.05, p.g.position.z - .5); S.add(s); return s; });
    return { A, D, T, acc, cv, tex, cup, inn, lg, sh, bk, steam, people, flash };
  },
  draw(ctx, t0, s) {
    const { D, T, acc, A } = s, cam = D.camera, dur = k => A.items.find(i => i.file === `assets/${k}.mp3`);
    // —— 大屏内容
    { const g = s.cv.getContext('2d'), w = s.cv.width, h = s.cv.height, K = 130, gr = g.createLinearGradient(0, 0, 0, h); const R = REV.find(r => t0 >= AT[r[0]] - .5 && t0 < r[1]);
      if (!R) { gr.addColorStop(0, '#5C92C4'); gr.addColorStop(1, '#2C5C8C'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#fff'; const fin = t0 > 41.9, idle = !fin && t0 > 5.5;
        if (idle) { g.fillStyle = 'rgba(255,255,255,.92)'; const n = 3; for (let i = 0; i < n; i++) { g.globalAlpha = .35 + .65 * Math.max(0, Math.sin(t0 * 5 - i * .9)); g.beginPath(); g.arc(w / 2 + (i - 1) * 1.1 * K, h / 2, .26 * K, 0, TAU); g.fill(); } g.globalAlpha = 1; }
        else { const e = eOutCubic(clamp((t0 - (fin ? 41.9 : 0)) / .5)); g.globalAlpha = e; g.font = `900 ${(LAND ? 1.75 : 1.45) * K}px ${F}`; g.fillText('拾温随行杯', w / 2, h * .5 + (1 - e) * 40); g.font = `700 ${(LAND ? .78 : .74) * K}px ${F}`; g.fillStyle = '#E4F0FB'; g.fillText(fin ? '雾蓝色 · 450 毫升' : '新品发布会', w / 2, h * .5 + 1.35 * K + (1 - e) * 40); g.globalAlpha = 1; }
      } else {
        g.fillStyle = C.cream; g.fillRect(0, 0, w, h); g.fillStyle = C.blue; g.fillRect(0, 0, w, 1.35 * K); const ap = AT[R[0]] - .5; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `900 ${.72 * K}px ${F}`; g.fillText('买过的人说', .55 * K, .94 * K);
        for (let i = 0; i < 5; i++) { const p = eOutBack(clamp((t0 - ap - .15 - i * .09) / .25)), x = w - (4.55 - i * .86) * K, y = .68 * K; if (p <= 0) continue; g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = (j % 2 ? .17 : .39) * K * p; g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); if (i < R[2]) { g.fillStyle = '#FFC043'; g.fill(); } else { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; g.stroke(); } }
        const it = dur(R[0]), tm = []; it.lines.forEach(l => { const n = [...l.text].filter(c => !/[，。！？]/.test(c)).length; for (let i = 0; i < n; i++) tm.push(AT[R[0]] + lerp(l.t0, l.t1, i / n)); });
        const all = R[3].join(''), hi = all.indexOf(R[4]), sz = (LAND ? (R[3].length > 3 ? .92 : 1.0) : .84) * K, gap = sz * (LAND ? 1.38 : 1.55), y0 = 1.35 * K + (h - 1.35 * K - gap * R[3].length) / 2 + sz * .98; let n = 0, idx = 0, last = 0;
        g.font = `900 ${sz}px ${F}`; R[3].forEach((ln, li) => { [...ln].forEach((c, ci) => { const pu = /[，。]/.test(c), at = pu ? last + .08 : tm[n++]; last = at; const a = clamp((t0 - at + .05) / .14), x = (LAND ? .6 : .5) * K + ci * sz, y = y0 + li * gap, H1 = idx >= hi && idx < hi + R[4].length, hs = tm[[...all.slice(0, hi)].filter(q => !/[，。]/.test(q)).length + R[4].length - 1] + .3; if (H1 && t0 > hs) { const u = clamp((t0 - hs) / .35 * R[4].length - (idx - hi)); g.fillStyle = R[2] < 5 ? '#FFC86B' : '#BBD8F2'; g.fillRect(x - 1, y - sz * .16, sz * u + 2, sz * .3); } g.globalAlpha = a; g.fillStyle = C.navy; g.fillText(c, x, y + (1 - a) * 12); g.globalAlpha = 1; idx++; }); });
      } s.tex.needsUpdate = true; }
    // —— 机位：[x, y, z, 看向 x, y, z]
    const ax = i => FRONT[ASK[i][0]][0], q = (i, dz = 0) => LAND ? [ax(i) + 2.0, 3.9, 15.6 + dz, lerp(ax(i), TX, .42), 3.2, -2] : [ax(i) + 1.0, 4.4, 17.6 + dz, ax(i) * .45, 4.3, -2], wide = LAND ? [0, 4.3, 19.4, 0, 4.35, -4] : [0, 6.4, 24, 0, 6.8, -4], ans = LAND ? [.1, 4.7, 17.2, .1, 4.95, -4] : [0, 6.9, 21.6, 0, 7.5, -4], ans2 = LAND ? [0, 4.7, 16.6, .1, 4.9, -4] : [0, 6.8, 20.8, 0, 7.4, -4], low = LAND ? [-.4, 3.9, 15.9, 0, 4.7, -4] : [0, 6.6, 20.2, 0, 7.2, -4];
    const KF = [[0, LAND ? [1.8, 3.2, 21.5, .3, 4.6, -4] : [.8, 5.2, 26, 0, 7.2, -4]], [4.6, wide], [5.75, q(0)], [7.95, q(0, -.6)], [8.75, ans], [16.9, ans2], [17.55, q(1)], [20.1, q(1, -.6)], [20.85, ans2], [27.3, ans], [28.1, q(2)], [30.6, q(2, -1.2)], [31.45, ans], [35.6, ans2], [36.4, low], [41.4, low], [42.6, wide], [46.2, LAND ? [0, 4.3, 20.4, 0, 4.4, -4] : [0, 6.4, 25, 0, 6.8, -4]]];
    const fk = t => FL.reduce((m, f, i) => { const d = t - f; return d >= 0 && d < .5 ? Math.max(m, Math.exp(-d * 11)) : m; }, 0);
    acc.frame(t0, t => {
      const c = keyAt(KF, t); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]);
      // 杯子：回答第一条时掀盖冒热气；第二条倒立在书和电脑上；第三条说到「重一点」鞠一躬
      const inv2 = eInOutCubic(clamp((t - 20.35) / .55)) * (1 - eInOutCubic(clamp((t - 27.55) / .5))), hop = Math.sin(Math.PI * clamp((t - 20.35) / .55)) * 1.0 + Math.sin(Math.PI * clamp((t - 27.55) / .5)) * .8, bk = inOut(t, 20.2, 28.0, .25), nod = [6.9, 19.9, 30.3, 43.4].reduce((m, a) => m + Math.sin(Math.PI * clamp((t - a) / .5)) * .06, 0), bow = smooth(38.4, 38.9, t) * (1 - smooth(39.7, 40.3, t));
      s.bk.visible = bk > .01; s.bk.scale.setScalar(Math.max(.01, bk)); s.cup.position.set(TX, TY + CH / 2 + bk * .3 + hop, TZ + .1); s.cup.rotation.y = Math.atan2(cam.position.x - TX, cam.position.z - TZ) * .9; s.inn.rotation.set(0, 0, Math.PI * inv2 + nod);
      s.inn.position.set(0, 0, 0); if (bow > 0) { const a = bow * .34; s.inn.rotation.z += -a; const hw = CH * .2; s.inn.position.set(hw - hw * Math.cos(a) + CH / 2 * Math.sin(a), hw * Math.sin(a) + CH / 2 * (Math.cos(a) - 1), 0); }
      const op = inOut(t, 14.05, 17.0, .3); s.lg.rotation.z = -op * .95; s.lg.position.y = (984 - 94) * CH / 971 - CH / 2 + op * .04; s.sh.position.set(TX, TY + .02 + bk * .3, TZ + .15); s.sh.scale.setScalar(1 - hop * .35);
      s.steam.forEach((p, i) => { const life = ((t * .55 + i / 14) % 1), a = op * Math.sin(Math.PI * life) * .5; p.visible = a > .01; p.material.opacity = a; p.position.set(TX - .1 + Math.sin(i * 2.4 + t * 1.1) * .28 * (.4 + life), TY + CH - .25 + life * 2.0, TZ + .16); p.scale.setScalar(.45 + life * 1.0); });
      // 记者：轮到谁谁举手
      s.people.forEach((p, i) => { let up = 0; ASK.forEach(([k, a, b]) => { if (k === i) up = Math.max(up, inOut(t, a, b, .35)); }); const any = i % 2 ? smooth(4.2, 4.5, t) * (1 - smooth(5.25, 5.5, t)) : 0; up = Math.max(up, any); p.arm.visible = up > .02; p.arm.scale.setScalar(Math.max(.02, Math.min(1, up * 1.6))); p.arm.rotation.z = (1 - up) * -1.9 - .1 + Math.sin(t * 5 + i) * .03 * up; p.arm.rotation.x = -.12;
        p.h.rotation.z = Math.sin(t * .9 + i * 1.7) * .035; p.h.rotation.y = Math.sin(t * .5 + i * 2.1) * .12 + (LAND ? clamp((TX - p.g.position.x) * -.018, -.2, .2) : 0); p.g.position.y = (hash1(i + 3) - .5) * .22 + (ASK.some(([k]) => k === i) ? up * .18 : 0) - (i >= FRONT.length ? .15 : 0); if (p.cam) { const hide = ASK.some(([k]) => k === i) ? 0 : 1; p.cam.visible = !!hide; } });
      s.flash.forEach((f, i) => { let a = 0; FL.forEach((x, j) => { if (Math.floor(hash1(j * 7 + 1) * s.flash.length) === i && t >= x && t < x + .4) a = Math.max(a, Math.exp(-(t - x) * 11)); }); f.visible = a > .02; f.material.opacity = a; f.scale.setScalar(2.2 + a * 1.6); });
      return { focus: Math.hypot(cam.position.z - TZ), aperture: .06 };
    });
    ctx.drawImage(D.canvas, 0, 0); const fa = fk(t0); if (fa > .02) { ctx.fillStyle = `rgba(215,232,255,${.1 * fa})`; ctx.fillRect(0, 0, W, H); }
    // —— 字幕
    const cp = CAP.find(l => t0 >= l[0] && t0 < l[1]); if (cp) {
      const u = SHORT / 1080, sz = (LAND ? 66 : 74) * u, y = LAND ? H - 66 * u : H - 290 * u; ctx.font = `900 ${sz}px ${F}`; ctx.textAlign = 'left'; const P = cp[2].split(/[{}]/), w = P.reduce((a, b) => a + ctx.measureText(b).width, 0); let x = W / 2 - w / 2;
      ctx.fillStyle = 'rgba(8,16,27,.84)'; rr(ctx, x - 36 * u, y - sz * 1.08, w + 72 * u, sz * 1.5, 22 * u); ctx.fill(); P.forEach((b, i) => { ctx.fillStyle = i % 2 ? '#FFC24D' : '#fff'; ctx.fillText(b, x, y); x += ctx.measureText(b).width; });
    }
  }
});
})();
