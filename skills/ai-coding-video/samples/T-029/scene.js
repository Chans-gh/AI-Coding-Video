// T-029 企业经营汇报：深板岩黑配琥珀金与青绿看板，由模拟季度经营 CSV 驱动 KPI 翻牌、项目进度仪表、Q3 毛利红框预警与下季行动路线图
// 素材：数据（模拟企业经营集）；旁白（Kokoro 公开音色）；配乐 CC0
scene({
  id: 'T-029',
  name: '企业经营汇报',
  dur: 15,
  still: 8.6,
  fonts: [
    "900 56px 'Noto Sans SC'",
    "700 32px 'Noto Sans SC'",
    "400 22px 'Noto Sans SC'",
    "700 44px 'JetBrains Mono'",
  ],
  text: '星云智造二零二五年度经营汇报模拟企业数据教学示例全年营收九千八百万平均毛利率客户留存率重点项目进度准时交付率核心网关重构边缘计算平台多云调度引擎企业智算套件正常成本偏高待收尾三季度交付成本拉低毛利至二十九点四波动预警下季度聚焦降本增效与项目收尾压缩冗余成本闭环交付提升一二三四季度目标',

  async init() {
    const A = await loadAssets();
    const rows = parseCSV(await loadText('quarterly_ops.csv'));
    const totalRev = rows.reduce((acc, r) => acc + r.revenue_m, 0);
    const avgMargin = rows.reduce((acc, r) => acc + r.margin_pct, 0) / rows.length;
    const q4Ret = rows[rows.length - 1].retention_pct;
    const q4Del = rows[rows.length - 1].delivery_pct;
    return { A, rows, totalRev, avgMargin, q4Ret, q4Del };
  },

  draw(ctx, t, s) {
    const u = SHORT / 1080;
    const { rows, totalRev, avgMargin, q4Ret, q4Del } = s;

    // 背景与微弱动态网格
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090F1D');
    bg.addColorStop(1, '#111A2E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1.5;
    const step = 58 * u;
    const ox = (t * 28 * u) % step;
    const oy = (t * 14 * u) % step;
    for (let x = ox; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = oy; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    const orbX = W * (0.5 + 0.35 * Math.sin(t * 0.7));
    const orbY = H * (0.45 + 0.2 * Math.cos(t * 0.55));
    const og = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, W * 0.45);
    og.addColorStop(0, 'rgba(45,212,191,0.14)');
    og.addColorStop(1, 'rgba(9,15,29,0)');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 顶部栏
    const padX = LAND ? 80 * u : 48 * u;
    const topY = LAND ? 54 * u : 76 * u;
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(padX, topY, 8 * u, 40 * u);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `900 ${(LAND ? 34 : 36) * u}px 'Noto Sans SC'`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('星云智造 · 2025 经营汇报', padX + 22 * u, topY + 20 * u);

    // 模拟数据徽标
    const tagTxt = '模拟企业数据 · 教学示例';
    ctx.font = `700 ${(LAND ? 19 : 21) * u}px 'Noto Sans SC'`;
    const tagW = ctx.measureText(tagTxt).width + 28 * u;
    const tagX = LAND ? W - padX - tagW : padX;
    const tagY = LAND ? topY + 2 * u : topY + 56 * u;
    ctx.fillStyle = 'rgba(245,158,11,0.14)';
    rr(ctx, tagX, tagY, tagW, 34 * u, 8 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(245,158,11,0.45)'; ctx.lineWidth = 1.5 * u; ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.textAlign = 'center';
    ctx.fillText(tagTxt, tagX + tagW / 2, tagY + 17 * u);
    ctx.restore();

    // 4 幕时间划分与进度条
    const act = t < 3.8 ? 0 : t < 7.6 ? 1 : t < 11.4 ? 2 : 3;
    const actLabels = ['01 年度 KPI', '02 项目进度', '03 毛利预警', '04 下季行动'];
    const barY = LAND ? 118 * u : 190 * u;
    const pillW = (W - padX * 2 - 36 * u) / 4;
    for (let i = 0; i < 4; i++) {
      const px = padX + i * (pillW + 12 * u);
      const on = i === act;
      ctx.save();
      ctx.fillStyle = on ? 'rgba(45,212,191,0.18)' : 'rgba(30,41,59,0.7)';
      rr(ctx, px, barY, pillW, 38 * u, 8 * u); ctx.fill();
      if (on) {
        ctx.strokeStyle = '#2DD4BF'; ctx.lineWidth = 1.5 * u; ctx.stroke();
      }
      ctx.fillStyle = on ? '#5EEAD4' : '#64748B';
      ctx.font = `700 ${(LAND ? 20 : 21) * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(actLabels[i], px + pillW / 2, barY + 19 * u);
      ctx.restore();
    }

    // 主舞台区域
    const sx = padX;
    const sy = barY + 62 * u;
    const sw = W - padX * 2;
    const sh = LAND ? H - sy - 135 * u : H - sy - 240 * u;

    const card = (x, y, w, h, stroke = 'rgba(148,163,184,0.18)') => {
      ctx.save();
      ctx.fillStyle = 'rgba(19,28,49,0.92)';
      rr(ctx, x, y, w, h, 16 * u); ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.5 * u; ctx.stroke();
      ctx.restore();
    };

    // ---------------- 第 1 幕：年度 KPI + Q1-Q4 营收柱状图 ----------------
    if (act === 0) {
      const p = eOutCubic(inv(0, 2.2, t));
      const kpis = [
        { lab: '全年营收 (万)', val: Math.round(totalRev * 100 * p).toLocaleString(), sub: '同比 +24.8%', col: '#F59E0B' },
        { lab: '平均毛利率', val: `${(avgMargin * p).toFixed(1)}%`, sub: 'Q4 回升至 36.5%', col: '#2DD4BF' },
        { lab: 'Q4 客户留存', val: `${(q4Ret * p).toFixed(1)}%`, sub: '全年净升 +2.9pp', col: '#38BDF8' },
      ];
      const kh = LAND ? 185 * u : 165 * u;
      const gap = 18 * u;
      if (LAND) {
        const kw = (sw - gap * 2) / 3;
        kpis.forEach((k, i) => {
          const kx = sx + i * (kw + gap);
          card(kx, sy, kw, kh);
          ctx.fillStyle = '#94A3B8'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
          ctx.textAlign = 'left'; ctx.fillText(k.lab, kx + 26 * u, sy + 42 * u);
          ctx.fillStyle = k.col; ctx.font = `700 ${54 * u}px 'JetBrains Mono'`;
          ctx.fillText(k.val, kx + 26 * u, sy + 108 * u);
          ctx.fillStyle = '#CBD5E1'; ctx.font = `400 ${20 * u}px 'Noto Sans SC'`;
          ctx.fillText(k.sub, kx + 26 * u, sy + 154 * u);
        });
      } else {
        kpis.forEach((k, i) => {
          const ky = sy + i * (kh + 16 * u);
          card(sx, ky, sw, kh);
          ctx.fillStyle = '#94A3B8'; ctx.font = `700 ${24 * u}px 'Noto Sans SC'`;
          ctx.textAlign = 'left'; ctx.fillText(k.lab, sx + 30 * u, ky + 44 * u);
          ctx.fillStyle = k.col; ctx.font = `700 ${54 * u}px 'JetBrains Mono'`;
          ctx.fillText(k.val, sx + 30 * u, ky + 108 * u);
          ctx.fillStyle = '#CBD5E1'; ctx.font = `400 ${22 * u}px 'Noto Sans SC'`;
          ctx.textAlign = 'right'; ctx.fillText(k.sub, sx + sw - 30 * u, ky + 108 * u);
        });
      }

      // 季度柱状图
      const cy = LAND ? sy + kh + 24 * u : sy + 3 * (kh + 16 * u) + 20 * u;
      const ch = LAND ? sh - kh - 24 * u : sy + sh - cy;
      card(sx, cy, sw, ch);
      ctx.fillStyle = '#E2E8F0'; ctx.font = `700 ${24 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('季度营收推进 (百万元)', sx + 28 * u, cy + 40 * u);

      const maxRev = 36;
      const baseY = cy + ch - 56 * u;
      const maxBarH = ch - 135 * u;
      const colW = (sw - 120 * u) / 4;
      rows.forEach((r, i) => {
        const bp = eOutCubic(inv(0.35 + i * 0.18, 1.3 + i * 0.18, t));
        const bw = Math.min(110 * u, colW * 0.56);
        const bx = sx + 60 * u + i * colW + (colW - bw) / 2;
        const bh = (r.revenue_m / maxRev) * maxBarH * bp;
        const g = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
        g.addColorStop(0, i === 3 ? '#F59E0B' : '#2DD4BF');
        g.addColorStop(1, i === 3 ? '#B45309' : '#0F766E');
        ctx.fillStyle = g;
        rr(ctx, bx, baseY - bh, bw, bh, 8 * u); ctx.fill();
        ctx.fillStyle = '#F8FAFC'; ctx.font = `700 ${24 * u}px 'JetBrains Mono'`;
        ctx.textAlign = 'center';
        ctx.fillText(r.revenue_m.toFixed(1), bx + bw / 2, baseY - bh - 16 * u);
        ctx.fillStyle = '#94A3B8'; ctx.font = `700 ${22 * u}px 'JetBrains Mono'`;
        ctx.fillText(r.quarter, bx + bw / 2, baseY + 28 * u);
      });
    }

    // ---------------- 第 2 幕：项目里程碑与交付仪表 ----------------
    if (act === 1) {
      const lt = t - 3.8;
      const leftW = LAND ? sw * 0.63 : sw;
      const leftH = LAND ? sh : sh * 0.61;
      card(sx, sy, leftW, leftH);
      ctx.fillStyle = '#E2E8F0'; ctx.font = `700 ${26 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('核心项目里程碑进度', sx + 28 * u, sy + 44 * u);

      const rowH = (leftH - 96 * u) / rows.length;
      rows.forEach((r, i) => {
        const ry = sy + 82 * u + i * rowH;
        const rp = eOutCubic(inv(0.15 * i, 0.9 + 0.15 * i, lt));
        ctx.fillStyle = '#F1F5F9'; ctx.font = `700 ${(LAND ? 23 : 24) * u}px 'Noto Sans SC'`;
        ctx.textAlign = 'left';
        ctx.fillText(`${r.quarter} · ${r.project}`, sx + 28 * u, ry + 20 * u);

        const stCol = r.risk === '正常' ? '#34D399' : r.risk === '成本偏高' ? '#FB7185' : '#FBBF24';
        ctx.fillStyle = stCol; ctx.font = `700 ${20 * u}px 'Noto Sans SC'`;
        ctx.textAlign = 'right';
        ctx.fillText(`${r.risk} · ${Math.round(r.progress_pct * rp)}%`, sx + leftW - 28 * u, ry + 20 * u);

        const bx = sx + 28 * u, by = ry + 42 * u, bw = leftW - 56 * u, bh = 18 * u;
        ctx.fillStyle = '#1E293B'; rr(ctx, bx, by, bw, bh, 9 * u); ctx.fill();
        ctx.fillStyle = stCol; rr(ctx, bx, by, bw * (r.progress_pct / 100) * rp, bh, 9 * u); ctx.fill();
      });

      // 右侧/下方：Q4 准时交付仪表
      const gx = LAND ? sx + leftW + 24 * u : sx;
      const gy = LAND ? sy : sy + leftH + 22 * u;
      const gw = LAND ? sw - leftW - 24 * u : sw;
      const gh = LAND ? sh : sh - leftH - 22 * u;
      card(gx, gy, gw, gh);
      const cx = gx + gw / 2, cy = gy + gh * 0.54;
      const rad = Math.min(gw, gh) * 0.34;
      const gp = eOutCubic(inv(0.2, 2.4, lt));
      ctx.save();
      ctx.lineWidth = 22 * u; ctx.lineCap = 'round';
      ctx.strokeStyle = '#1E293B';
      ctx.beginPath(); ctx.arc(cx, cy, rad, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
      ctx.strokeStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.arc(cx, cy, rad, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * (q4Del / 100) * gp));
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 ${54 * u}px 'JetBrains Mono'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${(q4Del * gp).toFixed(1)}%`, cx, cy - 8 * u);
      ctx.fillStyle = '#94A3B8'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
      ctx.fillText('Q4 准时交付率', cx, cy + 46 * u);
      ctx.restore();
    }

    // ---------------- 第 3 幕：Q3 毛利波动预警 ----------------
    if (act === 2) {
      const lt = t - 7.6;
      const chartH = LAND ? sh * 0.64 : sh * 0.56;
      card(sx, sy, sw, chartH, 'rgba(244,63,94,0.35)');
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 ${26 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.fillText('季度毛利率波动追踪 (%)', sx + 28 * u, sy + 44 * u);

      const x0 = sx + 80 * u, x1 = sx + sw - 70 * u;
      const y0 = sy + 95 * u, y1 = sy + chartH - 58 * u;
      const pts = rows.map((r, i) => [
        lerp(x0, x1, i / 3),
        lerp(y1, y0, inv(26, 39, r.margin_pct))
      ]);
      const lp = eOutCubic(inv(0, 1.3, lt));

      // 参考线
      [28, 32, 36].forEach(v => {
        const yy = lerp(y1, y0, inv(26, 39, v));
        ctx.strokeStyle = 'rgba(148,163,184,0.14)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
        ctx.fillStyle = '#64748B'; ctx.font = `400 ${18 * u}px 'JetBrains Mono'`;
        ctx.textAlign = 'right'; ctx.fillText(`${v}%`, x0 - 12 * u, yy + 6 * u);
      });

      // 折线
      ctx.save();
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      const segs = 3 * lp;
      pts.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt[0], pt[1]);
        else if (i <= segs) ctx.lineTo(pt[0], pt[1]);
        else if (i - 1 < segs) {
          const k = segs - (i - 1);
          ctx.lineTo(lerp(pts[i - 1][0], pt[0], k), lerp(pts[i - 1][1], pt[1], k));
        }
      });
      ctx.stroke();

      pts.forEach((pt, i) => {
        if (i > segs + 0.05) return;
        const isDip = i === 2;
        ctx.fillStyle = isDip ? '#F43F5E' : '#38BDF8';
        ctx.beginPath(); ctx.arc(pt[0], pt[1], (isDip ? 12 : 8) * u, 0, TAU); ctx.fill();
        if (isDip) {
          const pulse = 1 + 0.35 * Math.sin(t * 7);
          ctx.strokeStyle = 'rgba(244,63,94,0.45)'; ctx.lineWidth = 3 * u;
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 20 * pulse * u, 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = isDip ? '#FDA4AF' : '#E2E8F0';
        ctx.font = `700 ${22 * u}px 'JetBrains Mono'`; ctx.textAlign = 'center';
        ctx.fillText(`${rows[i].margin_pct}%`, pt[0], pt[1] + (isDip ? 36 : -22) * u);
        ctx.fillStyle = '#94A3B8'; ctx.fillText(rows[i].quarter, pt[0], y1 + 30 * u);
      });
      ctx.restore();

      // 下方预警说明卡
      const ay = sy + chartH + 22 * u;
      const ah = sh - chartH - 22 * u;
      card(sx, ay, sw, ah, 'rgba(244,63,94,0.6)');
      ctx.fillStyle = '#F43F5E';
      rr(ctx, sx + 26 * u, ay + 24 * u, 118 * u, 36 * u, 8 * u); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = `700 ${20 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'center'; ctx.fillText('瓶颈预警', sx + 85 * u, ay + 48 * u);
      ctx.fillStyle = '#FFE4E6'; ctx.font = `700 ${(LAND ? 28 : 26) * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left';
      ctx.fillText('Q3 毛利回落至 29.4%（环比 -6.4pp）', sx + 164 * u, ay + 48 * u);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `400 ${(LAND ? 22 : 22) * u}px 'Noto Sans SC'`;
      ctx.fillText('归因：多云调度引擎交付算力与现场支持成本偏高，Q4 已收窄至 36.5%', sx + 26 * u, ay + ah - 32 * u);
    }

    // ---------------- 第 4 幕：下季度三项行动路线图 ----------------
    if (act === 3) {
      const lt = t - 11.4;
      const items = [
        { no: '01', title: '降本增效', desc: '优化多云算力调度策略，压降交付边际成本 5%', tag: '毛利目标 ≥ 37%', col: '#F59E0B' },
        { no: '02', title: '闭环收尾', desc: '企业智算套件 94% → 100% 上线验收并完成复盘', tag: 'Q1 第 2 周完成', col: '#2DD4BF' },
        { no: '03', title: '稳固留存', desc: '建立高风险工单 24h 响应机制，守住 96% 留存红线', tag: '准时交付 ≥ 96%', col: '#38BDF8' },
      ];
      const gap = 20 * u;
      items.forEach((it, i) => {
        const ip = eOutCubic(inv(i * 0.3, 1.2 + i * 0.3, lt));
        const iy = sy + i * ((sh - gap * 2) / 3 + gap);
        const ih = (sh - gap * 2) / 3;
        ctx.save();
        ctx.globalAlpha = ip;
        ctx.translate(0, (1 - ip) * 24 * u);
        card(sx, iy, sw, ih, it.col);
        // 卡片底部实时动态进度光条
        const barFrac = clamp((lt - i * 0.25) / 2.2);
        ctx.fillStyle = it.col;
        ctx.globalAlpha = ip * (0.28 + 0.15 * Math.sin(t * 4 + i));
        rr(ctx, sx + 26 * u, iy + ih - 12 * u, (sw - 52 * u) * barFrac, 4 * u, 2 * u); ctx.fill();
        ctx.globalAlpha = ip;
        ctx.fillStyle = it.col; ctx.font = `700 ${42 * u}px 'JetBrains Mono'`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(it.no, sx + 32 * u, iy + ih / 2);
        ctx.fillStyle = '#F8FAFC'; ctx.font = `900 ${(LAND ? 30 : 28) * u}px 'Noto Sans SC'`;
        ctx.fillText(it.title, sx + 110 * u, iy + ih * 0.36);
        ctx.fillStyle = '#CBD5E1'; ctx.font = `400 ${(LAND ? 22 : 21) * u}px 'Noto Sans SC'`;
        const lines = wrapCJK(ctx, it.desc, sw - (LAND ? 380 : 150) * u);
        ctx.fillText(lines[0] || '', sx + 110 * u, iy + ih * 0.68);
        if (LAND) {
          ctx.fillStyle = it.col; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
          ctx.textAlign = 'right';
          ctx.fillText(it.tag, sx + sw - 32 * u, iy + ih / 2);
        }
        ctx.restore();
      });
    }

    // 字幕与署名
    const c = cueAt(s.A, t);
    if (c) caption(ctx, c.text, { size: LAND ? 32 : 38, y: LAND ? H - 30 * u : H - 72 * u, bg: 'rgba(9,15,29,0.85)' });
    ctx.save();
    ctx.font = `400 ${16 * u}px 'Noto Sans SC'`;
    ctx.fillStyle = 'rgba(203,213,225,0.55)';
    ctx.textAlign = 'right';
    ctx.fillText(credits(s.A), W - 24 * u, LAND ? 26 * u : H - 20 * u);
    ctx.restore();
  },
});
