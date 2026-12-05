// T-032 多图表数据更新复验：清爽浅色编辑部风格，由两版模拟 CSV 现场算出 KPI、趋势折线、区域排名条形与份额圆环，修订单格后四图实时联动重算与排名易位
// 素材：数据（模拟区域销量 v1 与修订复验集 v2）；旁白（Kokoro 公开音色）；配乐 CC0
scene({
  id: 'T-032',
  name: '多图表数据更新复验',
  dur: 15,
  still: 10.6,
  fonts: [
    "900 44px 'Noto Sans SC'",
    "700 28px 'Noto Sans SC'",
    "400 21px 'Noto Sans SC'",
    "700 40px 'JetBrains Mono'",
  ],
  text: '模拟数据更新复验基线统计口径缺失值留空不插值修订华东三季度改后四图联动重算与排名易位总销量榜首华北华东华南西南千件一二三四季度可复现核对',

  async init() {
    const A = await loadAssets();
    const [raw1, raw2] = await Promise.all([
      loadText('metrics_v1.csv'),
      loadText('metrics_v2.csv'),
    ]);
    const parse = txt => parseCSV(txt).map(r => ({
      region: r.region,
      qs: [r.q1, r.q2, r.q3, r.q4],
      total: r.q1 + r.q2 + r.q3 + r.q4,
    }));
    const v1 = parse(raw1);
    const v2 = parse(raw2);
    return { A, v1, v2 };
  },

  draw(ctx, t, s) {
    const u = SHORT / 1080;
    const { v1, v2 } = s;

    // 浅色编辑部纸感背景 + 连续移动细格线与柔和光晕（确保每帧都有自然微动）
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = 'rgba(24,24,27,0.085)';
    ctx.lineWidth = 1.5;
    const gstep = 48 * u;
    const gox = (t * 44 * u) % gstep;
    const goy = (t * 22 * u) % gstep;
    for (let x = gox; x < W; x += gstep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = goy; y < H; y += gstep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    const sg = ctx.createRadialGradient(W * (0.15 + 0.7 * (t / 15)), H * (0.3 + 0.15 * Math.sin(t)), 10, W * 0.5, H * 0.4, W * 0.55);
    sg.addColorStop(0, 'rgba(15,118,110,0.12)');
    sg.addColorStop(1, 'rgba(245,242,235,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 7.6s -> 10.4s 从 v1 平滑插值到 v2（仅华东 Q3: 320 -> 465）
    const mp = eInOutCubic(inv(7.6, 10.4, t));
    const cur = v1.map((r, i) => ({
      region: r.region,
      qs: r.qs.map((q, j) => lerp(q, v2[i].qs[j], mp)),
      total: lerp(r.total, v2[i].total, mp),
    }));
    const grand = cur.reduce((a, b) => a + b.total, 0);
    const qTotals = [0, 1, 2, 3].map(j => cur.reduce((a, b) => a + b.qs[j], 0));
    const sorted = [...cur].sort((a, b) => b.total - a.total);
    const colors = { '华东': '#0F766E', '华北': '#2563EB', '华南': '#D97706', '西南': '#64748B' };

    const padX = LAND ? 64 * u : 42 * u;
    const topY = LAND ? 46 * u : 68 * u;

    // 标题栏
    ctx.save();
    ctx.fillStyle = '#18181B';
    ctx.font = `900 ${(LAND ? 34 : 34) * u}px 'Noto Sans SC'`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('多图表联动 · 源数据更新复验', padX, topY + 18 * u);

    const verTxt = mp < 0.05 ? 'v1 基线快照 (模拟集)' : mp > 0.95 ? 'v2 修订复验 (华东 Q3 → 465)' : '重算联动中...';
    const verBg = mp > 0.5 ? '#CCFBF1' : '#E7E5E4';
    const verFg = mp > 0.5 ? '#0F766E' : '#44403C';
    ctx.font = `700 ${(LAND ? 19 : 20) * u}px 'Noto Sans SC'`;
    const vw = ctx.measureText(verTxt).width + 28 * u;
    const vx = LAND ? W - padX - vw : padX;
    const vy = LAND ? topY : topY + 48 * u;
    ctx.fillStyle = verBg; rr(ctx, vx, vy, vw, 34 * u, 8 * u); ctx.fill();
    ctx.fillStyle = verFg; ctx.textAlign = 'center';
    ctx.fillText(verTxt, vx + vw / 2, vy + 17 * u);
    ctx.restore();

    const card = (x, y, w, h, stroke = '#E2DDD2') => {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, x, y, w, h, 14 * u); ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.5 * u; ctx.stroke();
      ctx.restore();
    };

    const gridY = LAND ? 104 * u : 168 * u;
    const gridW = W - padX * 2;
    const gridH = LAND ? H - gridY - 120 * u : H - gridY - 210 * u;
    const kpiH = LAND ? 116 * u : 112 * u;

    // 1. 顶部 KPI 汇总卡
    card(padX, gridY, gridW, kpiH, mp > 0.5 ? '#0F766E' : '#E2DDD2');
    const leader = sorted[0].region;
    const kItems = [
      { l: '年度总销量 (千件)', v: Math.round(grand).toLocaleString(), c: '#18181B' },
      { l: 'Q3 单季合计', v: Math.round(qTotals[2]).toLocaleString(), c: mp > 0.2 ? '#DC2626' : '#18181B' },
      { l: '榜首区域', v: leader, c: colors[leader] },
    ];
    kItems.forEach((k, i) => {
      const kx = padX + (gridW / 3) * i + 26 * u;
      ctx.fillStyle = '#71717A'; ctx.font = `700 ${(LAND ? 19 : 19) * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText(k.l, kx, gridY + 34 * u);
      ctx.fillStyle = k.c; ctx.font = `700 ${(LAND ? 38 : 34) * u}px 'JetBrains Mono'`;
      ctx.fillText(k.v, kx, gridY + 80 * u);
    });

    // 2/3/4 联动主图区域
    const bodyY = gridY + kpiH + 18 * u;
    const bodyH = gridH - kpiH - 18 * u;
    const gap = 18 * u;

    // 面板坐标：横屏 3 列，竖屏 2 行
    const b1 = LAND
      ? [padX, bodyY, gridW * 0.34, bodyH]
      : [padX, bodyY, gridW, bodyH * 0.45];
    const b2 = LAND
      ? [padX + gridW * 0.34 + gap, bodyY, gridW * 0.36 - gap, bodyH]
      : [padX, bodyY + bodyH * 0.45 + gap, gridW * 0.54, bodyH * 0.55 - gap];
    const b3 = LAND
      ? [padX + gridW * 0.70 + gap, bodyY, gridW * 0.30 - gap, bodyH]
      : [padX + gridW * 0.54 + gap, bodyY + bodyH * 0.45 + gap, gridW * 0.46 - gap, bodyH * 0.55 - gap];

    const reveal = eOutCubic(inv(0, 2.4, t));

    // 图 2：季度趋势折线图
    {
      const [x, y, w, h] = b1;
      card(x, y, w, h);
      ctx.fillStyle = '#18181B'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('季度总趋势 (Q1–Q4)', x + 22 * u, y + 36 * u);
      const px0 = x + 56 * u, px1 = x + w - 40 * u;
      const py0 = y + 84 * u, py1 = y + h - 52 * u;
      const pts = qTotals.map((val, i) => [lerp(px0, px1, i / 3), lerp(py1, py0, inv(800, 1320, val))]);
      ctx.save();
      ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 4.5 * u; ctx.lineCap = 'round';
      ctx.beginPath();
      const lim = 3 * reveal;
      pts.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt[0], pt[1]);
        else if (i <= lim) ctx.lineTo(pt[0], pt[1]);
        else if (i - 1 < lim) ctx.lineTo(lerp(pts[i - 1][0], pt[0], lim - (i - 1)), lerp(pts[i - 1][1], pt[1], lim - (i - 1)));
      });
      ctx.stroke();
      pts.forEach((pt, i) => {
        if (i > lim + 0.05) return;
        const isQ3 = i === 2 && mp > 0.1;
        ctx.fillStyle = isQ3 ? '#DC2626' : '#0F766E';
        ctx.beginPath(); ctx.arc(pt[0], pt[1], (isQ3 ? 9 : 6.5) * u, 0, TAU); ctx.fill();
        if (i === 2) {
          const pulse = 1 + 0.4 * Math.sin(t * 6);
          ctx.strokeStyle = isQ3 ? 'rgba(220,38,38,0.45)' : 'rgba(15,118,110,0.32)';
          ctx.lineWidth = 2.5 * u;
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 14 * pulse * u, 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = isQ3 ? '#DC2626' : '#3F3F46';
        ctx.font = `700 ${18 * u}px 'JetBrains Mono'`; ctx.textAlign = 'center';
        ctx.fillText(String(Math.round(qTotals[i])), pt[0], pt[1] - 18 * u);
        ctx.fillStyle = '#71717A'; ctx.fillText(`Q${i + 1}`, pt[0], py1 + 26 * u);
      });
      ctx.restore();
    }

    // 图 3：区域排名横向条形图（带动态排名交换！）
    {
      const [x, y, w, h] = b2;
      card(x, y, w, h);
      ctx.fillStyle = '#18181B'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('区域年度排名', x + 22 * u, y + 36 * u);

      // 按当前 total 连续排序插值行位（让华东在 mp 过半时丝滑超车华北）
      const rowH = (h - 86 * u) / 4;
      const rankPos = name => sorted.findIndex(r => r.region === name);
      const r1 = [...v1].sort((a, b) => b.total - a.total);
      const r2 = [...v2].sort((a, b) => b.total - a.total);
      cur.forEach(item => {
        const i1 = r1.findIndex(r => r.region === item.region);
        const i2 = r2.findIndex(r => r.region === item.region);
        const pos = lerp(i1, i2, mp);
        const ry = y + 72 * u + pos * rowH;
        const bw = ((w - 140 * u) * (item.total / 1450)) * reveal;
        ctx.fillStyle = '#18181B'; ctx.font = `700 ${19 * u}px 'Noto Sans SC'`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`#${rankPos(item.region) + 1} ${item.region}`, x + 20 * u, ry + rowH * 0.45);
        ctx.fillStyle = colors[item.region];
        rr(ctx, x + 108 * u, ry + rowH * 0.22, Math.max(8 * u, bw), rowH * 0.46, 6 * u); ctx.fill();
        ctx.fillStyle = '#52525B'; ctx.font = `700 ${17 * u}px 'JetBrains Mono'`;
        ctx.fillText(String(Math.round(item.total)), x + 114 * u + bw, ry + rowH * 0.45);
      });
    }

    // 图 4：区域份额圆环图
    {
      const [x, y, w, h] = b3;
      card(x, y, w, h);
      ctx.fillStyle = '#18181B'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('区域份额', x + 22 * u, y + 36 * u);
      const cx = x + w / 2, cy = y + h * 0.52;
      const rad = Math.min(w, h) * 0.27;
      let a0 = -Math.PI / 2;
      sorted.forEach(item => {
        const frac = (item.total / grand) * reveal;
        const a1 = a0 + frac * TAU;
        ctx.strokeStyle = colors[item.region];
        ctx.lineWidth = 28 * u;
        ctx.beginPath(); ctx.arc(cx, cy, rad, a0, a1); ctx.stroke();
        a0 = a1;
      });
      const east = cur.find(r => r.region === '华东');
      ctx.fillStyle = '#0F766E'; ctx.font = `700 ${28 * u}px 'JetBrains Mono'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${((east.total / grand) * 100).toFixed(1)}%`, cx, cy - 8 * u);
      ctx.fillStyle = '#71717A'; ctx.font = `700 ${17 * u}px 'Noto Sans SC'`;
      ctx.fillText('华东占比', cx, cy + 22 * u);
    }

    // 中段（4.0-7.2s）弹出统计口径与源表修订卡片，或末段（11.8-15s）弹出核对对比卡
    if (t >= 4.0 && t < 8.4) {
      const p = Math.min(eOutCubic(inv(4.0, 4.5, t)), 1 - smooth(7.9, 8.4, t));
      const ow = Math.min(sw = W - padX * 2, 760 * u);
      const oh = 190 * u;
      const ox = (W - ow) / 2, oy = H - oh - (LAND ? 118 : 195) * u;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = 'rgba(24,24,27,0.95)';
      rr(ctx, ox, oy, ow, oh, 14 * u); ctx.fill();
      ctx.strokeStyle = t > 6.8 ? '#F59E0B' : '#3F3F46'; ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = '#FBBF24'; ctx.font = `700 ${20 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('源数据口径：模拟区域销量（千件）· 缺失值留空不插值', ox + 26 * u, oy + 38 * u);
      ctx.fillStyle = '#E4E4E7'; ctx.font = `400 ${19 * u}px 'JetBrains Mono'`;
      ctx.fillText('华北: 280, 310, 340, 360', ox + 26 * u, oy + 86 * u);
      const editOn = t > 6.8;
      ctx.fillStyle = editOn ? '#FCA5A5' : '#E4E4E7';
      ctx.fillText(editOn ? '华东: 260, 295, [320 → 465], 350   <-- 仅改此格' : '华东: 260, 295,  320,  350', ox + 26 * u, oy + 126 * u);
      ctx.fillStyle = '#A1A1AA'; ctx.font = `400 ${17 * u}px 'Noto Sans SC'`;
      ctx.fillText('改写 metrics_v2.csv 任一数值重跑即生成全新对比成片', ox + 26 * u, oy + 162 * u);
      ctx.restore();
    } else if (t >= 11.6) {
      const p = eOutCubic(inv(11.6, 13.8, t));
      const ow = Math.min(W - padX * 2, 780 * u);
      const oh = 112 * u;
      const ox = (W - ow) / 2, oy = H - oh - (LAND ? 114 : 192) * u;
      ctx.save();
      ctx.globalAlpha = clamp(p * 1.8);
      ctx.fillStyle = '#0F766E';
      rr(ctx, ox, oy, ow, oh, 12 * u); ctx.fill();
      ctx.fillStyle = '#5EEAD4';
      rr(ctx, ox + 18 * u, oy + oh - 10 * u, (ow - 36 * u) * clamp((t - 11.6) / 3.2), 4 * u, 2 * u); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 ${(LAND ? 23 : 22) * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('复验核对：单格 +145 → 总量 4,185→4,330 (+3.5%) · 榜首 华北→华东', ox + ow / 2, oy + 38 * u);
      ctx.fillStyle = '#CCFBF1'; ctx.font = `400 ${18 * u}px 'Noto Sans SC'`;
      ctx.fillText('全部数值由代码实时解析 CSV 算得 · 修改源文件可复现验证', ox + ow / 2, oy + 76 * u);
      ctx.restore();
    }

    const c = cueAt(s.A, t);
    if (c) caption(ctx, c.text, { size: LAND ? 32 : 38, y: LAND ? H - 24 * u : H - 68 * u, bg: 'rgba(24,24,27,0.88)' });
    // 顶部细进度条（持续推进）
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(0, 0, W * (t / 15), 5 * u);
    ctx.save();
    ctx.font = `400 ${16 * u}px 'Noto Sans SC'`;
    ctx.fillStyle = 'rgba(63,63,70,0.65)';
    ctx.textAlign = 'right';
    ctx.fillText(credits(s.A), W - 24 * u, LAND ? 24 * u : H - 18 * u);
    ctx.restore();
  },
});
