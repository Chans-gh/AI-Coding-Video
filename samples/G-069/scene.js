// 29 个硬切镜头共用一道弧线：每张画面的主轮廓都对到同一个弧顶，照片绕弧顶极慢地推近，动的镜头用生成视频；按配乐一拍一格地剪。
// G-069 一道弧线看广州：镬耳墙、笼盖、石桥、龙舟、醒狮、红伞、珠江月，从清晨到入夜，最后鸟回到墙头。素材见 assets.json。
const B = 0.5457;                                  // 一拍几秒（配乐 110 BPM）
// [素材编号, 画面名, 几拍, 视频从第几秒取（没有就是照片）, 视频放多快]
const CUT = [
  ['01', '西关晨光', 4, .1, 1.1], ['02', '木棉', 1], ['03', '早茶开笼', 2, .1, 1], ['04', '虾饺', 1],
  ['05', '荔枝湾', 3, .2, 1], ['06', '骑楼', 2, .1, 1], ['07', '陈家祠', 1], ['09', '白云山', 1], ['10', '镇海楼', 1], ['11', '迎春花市', 1],
  ['12', '有轨电车', 2, .1, 1], ['13', '石室', 1], ['14', '扒龙舟', 3, .1, 1],
  ['15', '广彩', 2, .1, 1], ['16', '广彩', 1], ['17', '广绣', 2, .1, 1],
  ['18', '醒狮', 4, .2, LAND ? 1.25 : 1.3],                // 放快一点，让睁眼落在第 4 拍的重鼓上
  ['19', '肠粉', 2, .1, 1], ['20', '白切鸡', 1], ['21', '煲仔饭', 2, .1, 1], ['22', '双皮奶', 1],
  ['23', '夜雨骑楼', 3, LAND ? .1 : 0, LAND ? 1 : .7],
  ['24', '中山纪念堂', 1], ['25', '广州圆', 1], ['27', '大剧院', 1], ['28', '猎德大桥', 1],
  ['26', '海心桥', 3, .1, 1], ['30', '珠江月', 4, .1, 1],
  ['31', '西关将晓', 8, .1, 1],
];
let k0 = 0;
const SHOTS = CUT.map(([id, name, n, ss, sp]) => { const s = { id, name, t0: k0 * B, d: n * B, ss, sp }; k0 += n; return s; });

scene({
  id: 'G-069',
  name: '一道弧线看一座城',
  dur: +(k0 * B).toFixed(3),
  still: 18.0,
  fonts: ["700 48px 'Noto Serif SC'", "500 24px 'Noto Serif SC'", '200px "Ma Shan Zheng"'],
  text: '广州从一笼早茶，到一江月色配乐' + CUT.map(c => c[1]).join(''),

  async init() {
    const o = LAND ? 'L' : 'P';
    await Promise.all(SHOTS.map(async s => { s.src = s.ss == null ? await loadImage(`${s.id}-${o}.jpg`) : await loadVideo(`${s.id}-${o}.mp4`); }));
    return { prev: SHOTS.findIndex(s => s.id === '15') };
  },

  async draw(ctx, t, s, f) {
    const u = SHORT / 1080, ax = W / 2, ay = H * (LAND ? .41 : .45);      // 弧顶：所有镜头的锚点
    const pic = async (S, lt) => {
      const p = clamp(lt / S.d), z = S.ss == null ? 1.004 + .022 * p : 1.004 + .01 * p;   // 绕弧顶推近，弧顶不动
      const src = S.ss == null ? S.src : await videoAt(S.src, lt, { offset: S.ss, speed: S.sp });
      ctx.save(); ctx.translate(ax, ay); ctx.scale(z, z); ctx.translate(-ax, -ay);
      drawCover(ctx, src, 0, 0, W, H); ctx.restore();
    };
    let i = SHOTS.findIndex(S => t < S.t0 + S.d - 1e-4); if (i < 0) i = SHOTS.length - 1;
    const S = SHOTS[i], lt = t - S.t0;

    if (S.id === '16' && lt < .34) {                       // 广彩：颜色从弧顶（笔尖）沿盘子漫开，线稿变成彩瓷
      await pic(SHOTS[s.prev], SHOTS[s.prev].d);
      const r = eOutCubic(lt / .34) * Math.hypot(W, H) * .8 + 1;
      const m = mk(W, H), g = m.getContext('2d');
      drawCover(g, S.src, 0, 0, W, H);
      const q = g.createRadialGradient(ax, ay, r * .72, ax, ay, r);
      q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = q; g.fillRect(0, 0, W, H);
      ctx.drawImage(m, 0, 0);
    } else await pic(S, lt);

    // 左下压一点暗，字才看得清
    const x = (LAND ? 104 : 76) * u, y = H - (LAND ? 104 : 330) * u;
    const sh = ctx.createRadialGradient(x + 90 * u, y, 0, x + 90 * u, y, 460 * u);
    sh.addColorStop(0, 'rgba(8,6,5,.5)'); sh.addColorStop(1, 'rgba(8,6,5,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, y - 460 * u, x + 560 * u, 920 * u);

    // 画面名：位置不动，上面一道小弧线
    const fs = Math.round((LAND ? 50 : 58) * u);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = '#E8452C'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + 34 * u, y - fs * .98 + 36 * u, 48 * u, -Math.PI * .75, -Math.PI * .25); ctx.stroke();
    ctx.font = `700 ${fs}px 'Noto Serif SC'`; ctx.fillStyle = '#FFF8EC';
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 10 * u;
    ctx.fillText(S.name, x, y + 24 * u); ctx.shadowBlur = 0;

    if (S.id === '31') {                                   // 片名：天空里写「广州」
      const a = smooth(.25, .95, lt), b = smooth(1.05, 1.7, lt), c = smooth(1.5, 2.1, lt);
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(10,14,40,.5)'; ctx.shadowBlur = 24 * u;
      ctx.globalAlpha = a; ctx.fillStyle = '#FFF9EE'; ctx.font = `${Math.round((LAND ? 190 : 250) * u)}px 'Ma Shan Zheng'`;
      const tx = LAND ? W * .235 : ax, ty = LAND ? H * .24 : H * .2;   // 横版写在左边天空，让开弧顶的鸟
      ctx.fillText('广州', tx, ty + (1 - a) * 14 * u);
      ctx.globalAlpha = b; ctx.font = `500 ${Math.round((LAND ? 36 : 44) * u)}px 'Noto Serif SC'`;
      ctx.fillText('从一笼早茶，到一江月色', tx, ty + (LAND ? 72 : 100) * u);
      ctx.globalAlpha = c * .8; ctx.font = `500 ${Math.round((LAND ? 20 : 24) * u)}px 'Noto Serif SC'`;
      ctx.textAlign = LAND ? 'right' : 'left';
      ctx.fillText('配乐：Sunrise in the Dynasty · Yottabyte1024 · CC BY 3.0', LAND ? W - 104 * u : x, H - (LAND ? 48 : 236) * u);
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    vignette(ctx, .16, .55);
    grain(ctx, f, .07);
  },
});
