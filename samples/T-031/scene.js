// T-031 软件功能发布录屏：以版本发布卡片开场，将 Playwright 真实操作 PulseBoard v2.4 的录屏放进浏览器窗口，按光标轨迹重画指针与点击涟漪并自动推近 1.65 倍聚焦，最后呈现真实结果与功能边界声明
// 素材：录屏（Playwright 真实操作自建演示页）；数据（版本边界清单）；旁白（Kokoro 公开音色）；配乐 CC0
scene({
  id: 'T-031',
  name: '软件功能发布录屏',
  dur: 15,
  still: 6.8,
  fonts: [
    "900 44px 'Noto Sans SC'",
    "700 30px 'Noto Sans SC'",
    "400 22px 'Noto Sans SC'",
    "700 24px 'JetBrains Mono'",
  ],
  text: '脉冲看板版本发布延迟诊断与本地快照导出切换延迟诊断页一键执行巡检导出诊断快照真实运行结果扫描条记录正常处慢查询预警能力边界与限制仅支持本地离线日志单次上限十万条不含实时告警推送不编造压测指标',

  async init() {
    const A = await loadAssets();
    const rec = A.items.find(i => i.kind === '录屏');
    const clicks = rec.cursor.filter(p => p[3]).map(p => p[0]);
    const [notesTxt, v] = await Promise.all([
      loadText('release_notes.json'),
      loadVideo('screen.mp4'),
    ]);
    const notes = JSON.parse(notesTxt);
    return { A, cur: rec.cursor, clicks, notes, v };
  },

  async draw(ctx, t, s) {
    const u = SHORT / 1080;
    const { cur, clicks, notes, v } = s;

    // 渐变暗调发布舞台背景 + 微弱光晕动画
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#091020');
    bg.addColorStop(1, '#131D36');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const gx = W * (0.35 + 0.15 * Math.sin(t * 0.4));
    const gy = H * (0.28 + 0.08 * Math.cos(t * 0.5));
    const rad = ctx.createRadialGradient(gx, gy, 10, gx, gy, W * 0.55);
    rad.addColorStop(0, 'rgba(37,99,235,0.22)');
    rad.addColorStop(1, 'rgba(9,16,32,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const rt = clamp(t - 1.7, 0, v.dur - 0.05);
    await v.at(rt);

    // ---------------- 第 1 幕 (0.0-1.9s)：版本发布开场卡 ----------------
    if (t < 2.0) {
      const fade = 1 - smooth(1.6, 2.0, t);
      const enter = eOutCubic(inv(0, 0.6, t));
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(0, (1 - enter) * 28 * u);
      const cw = LAND ? 980 * u : 920 * u;
      const ch = LAND ? 430 * u : 560 * u;
      const cx = (W - cw) / 2, cy = (H - ch) / 2 - 20 * u;
      ctx.fillStyle = 'rgba(18,25,43,0.94)';
      rr(ctx, cx, cy, cw, ch, 22 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(59,130,246,0.5)'; ctx.lineWidth = 2 * u; ctx.stroke();

      ctx.fillStyle = '#173A34';
      rr(ctx, cx + 44 * u, cy + 44 * u, 148 * u, 36 * u, 999); ctx.fill();
      ctx.fillStyle = '#34D399'; ctx.font = `700 ${20 * u}px 'JetBrains Mono'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(notes.version, cx + 118 * u, cy + 62 * u);

      ctx.fillStyle = '#F8FAFC'; ctx.font = `900 ${(LAND ? 46 : 42) * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left';
      ctx.fillText(`${notes.product} 功能发布演示`, cx + 44 * u, cy + 126 * u);

      notes.tasks.forEach((task, i) => {
        const tp = eOutCubic(inv(0.18 * i, 0.55 + 0.18 * i, t));
        ctx.save();
        ctx.globalAlpha = fade * tp;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(cx + 56 * u, cy + (198 + i * 64) * u, 6 * u, 0, TAU); ctx.fill();
        ctx.fillStyle = '#CBD5E1'; ctx.font = `400 ${(LAND ? 25 : 24) * u}px 'Noto Sans SC'`;
        ctx.fillText(task, cx + 80 * u, cy + (198 + i * 64) * u);
        ctx.restore();
      });
      ctx.restore();
    }

    // ---------------- 第 2 幕 (1.6-12.4s)：浏览器真实录屏 + 鼠标轨迹 + 1.65x 聚焦 ----------------
    if (t >= 1.6) {
      const winIn = eOutCubic(inv(1.6, 2.2, t));
      const dimOut = t >= 12.0 ? 1 - 0.72 * smooth(12.0, 12.5, t) : 1;
      ctx.save();
      ctx.globalAlpha = winIn * dimOut;

      // 鼠标插值
      let i = cur.findIndex(p => p[0] > rt);
      if (i < 1) i = i < 0 ? cur.length - 1 : 1;
      const a = cur[i - 1], b = cur[i];
      const k = clamp((rt - a[0]) / Math.max(1e-3, b[0] - a[0]));
      const mx = lerp(a[1], b[1], k), my = lerp(a[2], b[2], k);

      // 离点击 ±1.0s 内平滑放大 1.65 倍
      const near = Math.max(0, ...clicks.map(c => 1 - smooth(0.25, 1.15, Math.abs(rt - c))));
      const z = 1 + 0.65 * near;

      const ww = LAND ? W * 0.86 : W * 0.94;
      const wh = ww * 9 / 16;
      const bar = 44 * u;
      const wx = (W - ww) / 2;
      const wy = LAND ? (H - wh - bar) / 2 + 12 * u : H * 0.29;

      // 步骤胶囊
      const STEPS = ['切换「延迟诊断」视图', '一键扫描本地样本日志', '定位异常并导出诊断快照'];
      const doneCnt = clicks.filter(c => rt >= c - 0.6).length;
      const step = Math.min(STEPS.length - 1, doneCnt);
      if (t < 12.2) {
        const sx = LAND ? wx : 36 * u, sy = LAND ? wy - 62 * u : wy - 92 * u;
        ctx.save();
        ctx.fillStyle = '#2563EB';
        ctx.beginPath(); ctx.arc(sx + 22 * u, sy + 22 * u, 22 * u, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFF'; ctx.font = `900 ${24 * u}px 'Noto Sans SC'`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(step + 1), sx + 22 * u, sy + 23 * u);
        ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'left';
        ctx.font = `900 ${(LAND ? 32 : 34) * u}px 'Noto Sans SC'`;
        ctx.fillText(STEPS[step], sx + 56 * u, sy + 22 * u);
        ctx.restore();
      }

      // 浏览器窗口投影与边框
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 44 * u; ctx.shadowOffsetY = 18 * u;
      ctx.fillStyle = '#182238'; rr(ctx, wx, wy, ww, wh + bar, 14 * u); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1E293B'; rr(ctx, wx, wy, ww, bar + 12 * u, 14 * u); ctx.fill();
      ctx.fillStyle = '#0B101B'; ctx.fillRect(wx, wy + bar, ww, wh);
      ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, j) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + (22 + j * 20) * u, wy + bar / 2, 6.5 * u, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = '#0F172A'; rr(ctx, wx + ww * 0.25, wy + 8 * u, ww * 0.5, bar - 16 * u, 7 * u); ctx.fill();
      ctx.fillStyle = '#94A3B8'; ctx.font = `400 ${15 * u}px 'JetBrains Mono'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('localhost · PulseBoard v2.4.0', wx + ww / 2, wy + bar / 2);

      // 录屏画面与局部聚焦裁切
      const vx = wx, vy = wy + bar, vw = ww, vh = wh;
      const cx = clamp(mx, 0.5 / z, 1 - 0.5 / z);
      const cy = clamp(my, 0.5 / z, 1 - 0.5 / z);
      ctx.save();
      ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
      const sw = v.w / z, sh = v.h / z;
      ctx.drawImage(v.el, (cx - 0.5 / z) * v.w, (cy - 0.5 / z) * v.h, sw, sh, vx, vy, vw, vh);

      // 光标与点击涟漪
      const px = vx + ((mx - cx) * z + 0.5) * vw;
      const py = vy + ((my - cy) * z + 0.5) * vh;
      for (const c of clicks) {
        const d = rt - c;
        if (d >= 0 && d < 0.7) {
          ctx.strokeStyle = `rgba(56,189,248,${1 - d / 0.7})`;
          ctx.lineWidth = 4 * u;
          ctx.beginPath(); ctx.arc(px, py, (12 + 64 * d) * u, 0, TAU); ctx.stroke();
        }
      }
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1.5 * u, 1.5 * u);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(6, 17); ctx.lineTo(10, 26);
      ctx.lineTo(14, 24); ctx.lineTo(10, 16); ctx.lineTo(17, 16); ctx.closePath();
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#0F172A'; ctx.stroke();
      ctx.restore();
      ctx.restore();
      ctx.restore();
    }

    // ---------------- 第 3 幕 (12.0-15.0s)：真实产出结果与能力边界声明 ----------------
    if (t >= 12.0) {
      const bp = eOutCubic(inv(12.0, 12.6, t));
      const bw = LAND ? 1040 * u : 940 * u;
      const bh = LAND ? 420 * u : 540 * u;
      const bx = (W - bw) / 2, by = (H - bh) / 2 - 20 * u;
      ctx.save();
      ctx.globalAlpha = bp;
      ctx.translate(0, (1 - bp) * 26 * u);
      ctx.fillStyle = 'rgba(15,23,42,0.96)';
      rr(ctx, bx, by, bw, bh, 20 * u); ctx.fill();
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2 * u; ctx.stroke();

      ctx.fillStyle = '#34D399'; ctx.font = `700 ${22 * u}px 'Noto Sans SC'`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('真实运行结果：24,800 条日志 · 3 正常 · 1 处慢查询预警 (142 ms)', bx + 38 * u, by + 56 * u);

      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1.5 * u;
      ctx.beginPath(); ctx.moveTo(bx + 38 * u, by + 96 * u); ctx.lineTo(bx + bw - 38 * u, by + 96 * u); ctx.stroke();

      ctx.fillStyle = '#FBBF24'; ctx.font = `900 ${28 * u}px 'Noto Sans SC'`;
      ctx.fillText('明确能力边界（不编造压测指标）', bx + 38 * u, by + 146 * u);

      notes.boundaries.forEach((bd, idx) => {
        ctx.fillStyle = '#F8FAFC'; ctx.font = `400 ${(LAND ? 25 : 24) * u}px 'Noto Sans SC'`;
        ctx.fillText(`• ${bd}`, bx + 44 * u, by + (212 + idx * 62) * u);
      });
      ctx.restore();
    }

    const c = cueAt(s.A, t);
    if (c) caption(ctx, c.text, { size: LAND ? 32 : 38, y: LAND ? H - 24 * u : H - 68 * u, bg: 'rgba(9,16,32,0.88)' });
    ctx.save();
    ctx.font = `400 ${16 * u}px 'Noto Sans SC'`;
    ctx.fillStyle = 'rgba(203,213,225,0.55)';
    ctx.textAlign = 'right';
    ctx.fillText(credits(s.A), W - 24 * u, LAND ? 24 * u : H - 18 * u);
    ctx.restore();
  },
});
