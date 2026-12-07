// G-044 企业综合宣传片（读取 hqwx.com 实采制作 · 环球青藤品牌升级 TVC，21.2s）
// 真实官网 UI 实采（品牌升级顶栏/五大战略入口/云私塾 7.0 矩阵/八大课程导航）× 4 段 1080p 商业大片 AI 影像
// 品牌 VI 视觉规范（翡翠绿 #00B578 / 科技蓝 #1677FF / 云私塾紫蓝 #6D5DFB）× 动态图文包装 × TVC 快切 × 行政旁白
scene({
  id: 'G-044',
  name: '企业综合宣传片',
  dur: 21.2,
  still: 7.4,
  fonts: ['Noto Sans SC', 'Noto Serif SC', 'JetBrains Mono'],

  async init() {
    let ctx = null;
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const vo = A.items.find(it => it.kind === '旁白') || {};
    const voAt = Number(vo.at || 0.8);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    const [
      imgBanner, imgPillars, imgYun, imgYunCard, imgMenu,
      vArch, vAi, vLearn, vFuture,
    ] = await Promise.all([
      loadImage('hqwx_banner.jpg'),
      loadImage('hqwx_pillars.jpg'),
      loadImage('hqwx_yun.jpg'),
      loadImage('hqwx_yun_card.jpg'),
      loadImage('hqwx_menu.jpg'),
      loadVideo('tvc_arch.mp4'),
      loadVideo('tvc_ai_tech.mp4'),
      loadVideo('tvc_learn.mp4'),
      loadVideo('tvc_future.mp4'),
    ]);

    const BRAND = {
      green: '#00C48C',
      greenDark: '#009E6B',
      blue: '#1677FF',
      purple: '#6D5DFB',
      bg: '#06111D',
    };

    // 绘制环球青藤双叶萌芽品牌标识（与 hqwx.com 官网实采标志保持一致）
    function drawBrandLeaf(cx, cy, size, prog = 1) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(prog, prog);
      // 左青翠叶
      const gL = ctx.createLinearGradient(-size * 0.6, -size * 0.5, 0, size * 0.6);
      gL.addColorStop(0, '#10E89E');
      gL.addColorStop(1, '#009E6B');
      ctx.fillStyle = gL;
      ctx.beginPath();
      ctx.moveTo(-size * 0.06, size * 0.56);
      ctx.quadraticCurveTo(-size * 0.68, size * 0.25, -size * 0.62, -size * 0.42);
      ctx.quadraticCurveTo(-size * 0.08, -size * 0.14, -size * 0.06, size * 0.56);
      ctx.fill();
      // 右科技蓝绿叶
      const gR = ctx.createLinearGradient(0, -size * 0.6, size * 0.6, size * 0.5);
      gR.addColorStop(0, '#22D3EE');
      gR.addColorStop(1, '#00B578');
      ctx.fillStyle = gR;
      ctx.beginPath();
      ctx.moveTo(size * 0.06, size * 0.56);
      ctx.quadraticCurveTo(size * 0.68, size * 0.22, size * 0.62, -size * 0.48);
      ctx.quadraticCurveTo(size * 0.08, -size * 0.16, size * 0.06, size * 0.56);
      ctx.fill();
      // 中央嫩芽高光
      ctx.fillStyle = '#5EEAD4';
      ctx.beginPath();
      ctx.moveTo(0, size * 0.15);
      ctx.quadraticCurveTo(-size * 0.22, -size * 0.28, 0, -size * 0.64);
      ctx.quadraticCurveTo(size * 0.22, -size * 0.28, 0, size * 0.15);
      ctx.fill();
      ctx.restore();
    }

    function drawCoverVideo(v, x, y, w, h, zoom = 1.0, panX = 0, panY = 0) {
      const vw = v.videoWidth || 1920, vh = v.videoHeight || 1080;
      const base = Math.max(w / vw, h / vh) * zoom;
      const dw = vw * base, dh = vh * base;
      const dx = x + (w - dw) * 0.5 + panX;
      const dy = y + (h - dh) * 0.5 + panY;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(v, dx, dy, dw, dh);
      ctx.restore();
    }

    function drawRoundedCard(x, y, w, h, r, fill, stroke, strokeW = 1.5) {
      ctx.save();
      rr(ctx, x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.stroke(); }
      ctx.restore();
    }

    function drawImageCard(img, x, y, w, h, r, glowCol = null, scanProg = -1) {
      ctx.save();
      if (glowCol) {
        ctx.shadowColor = glowCol;
        ctx.shadowBlur = 28 * sc;
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.48)';
        ctx.shadowBlur = 32 * sc;
        ctx.shadowOffsetY = 12 * sc;
      }
      rr(ctx, x, y, w, h, r);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      ctx.save();
      rr(ctx, x, y, w, h, r);
      ctx.clip();
      ctx.drawImage(img, x, y, w, h);
      // 品牌翡翠绿扫光特效
      if (scanProg >= 0 && scanProg <= 1) {
        const sx = x - w * 0.25 + (w * 1.5) * scanProg;
        const g = ctx.createLinearGradient(sx - 90 * sc, y, sx + 90 * sc, y + h * 0.4);
        g.addColorStop(0, 'rgba(0,196,140,0)');
        g.addColorStop(0.5, 'rgba(94,234,212,0.34)');
        g.addColorStop(1, 'rgba(0,196,140,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();

      ctx.save();
      rr(ctx, x, y, w, h, r);
      ctx.strokeStyle = glowCol || 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.6 * sc;
      ctx.stroke();
      ctx.restore();
    }

    function drawBrandHeader(t) {
      const a = eOutCubic(clamp((t - 0.35) / 0.55, 0, 1)) * (1 - clamp((t - 18.0) / 0.45, 0, 1));
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = a;
      const lx = (LAND ? 46 : 36) * sc;
      const ly = (LAND ? 34 : 56) * sc;
      drawRoundedCard(lx, ly, (LAND ? 268 : 254) * sc, 46 * sc, 23 * sc, 'rgba(6,17,29,0.72)', 'rgba(0,196,140,0.45)', 1.2 * sc);
      drawBrandLeaf(lx + 26 * sc, ly + 23 * sc, 18 * sc, 1);
      ctx.font = `900 ${17 * sc}px "Noto Sans SC", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText('环球青藤', lx + 48 * sc, ly + 23 * sc);
      ctx.font = `700 ${12 * sc}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#5EEAD4';
      ctx.fillText('HQWX.COM · 23周年', lx + 126 * sc, ly + 23.5 * sc);
      ctx.restore();
    }

    function drawSubtitle(t) {
      const cur = voLines.find(l => t >= l.t0 - 0.06 && t <= l.t1 + 0.14);
      if (!cur || t >= 18.45) return;
      const aIn = eOutCubic(clamp((t - (cur.t0 - 0.06)) / 0.16, 0, 1));
      const aOut = 1 - clamp((t - (cur.t1 - 0.04)) / 0.18, 0, 1);
      const alpha = aIn * aOut;
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      const fontSize = (LAND ? 26 : 30) * sc;
      ctx.font = `800 ${fontSize}px "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(cur.text).width;
      const bw = Math.min(W - 64 * sc, tw + 56 * sc);
      const bh = (LAND ? 52 : 60) * sc;
      const bx = (W - bw) / 2;
      const by = H - (LAND ? 82 : 126) * sc;
      drawRoundedCard(bx, by, bw, bh, 12 * sc, 'rgba(6,17,29,0.82)', 'rgba(0,196,140,0.42)', 1.3 * sc);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(cur.text, W / 2, by + bh / 2);
      ctx.restore();
    }

    // 4 大课程亮点卡片定义（Act 3 9.45 - 14.00s）
    const DOMAINS = [
      { no: '01', name: '建设工程', sub: '一建 · 二建 · 造价 · 建工AI前沿', col: '#00C48C', rowY: 0.085 },
      { no: '02', name: '财会经济', sub: '经济师 · 注会 CPA · 会计职称', col: '#1677FF', rowY: 0.228 },
      { no: '03', name: 'AI 科技',  sub: '大模型应用 · 数据分析 · 智能制造', col: '#6D5DFB', rowY: 0.372 },
      { no: '04', name: '医药健康', sub: '执业医师 · 执业药师 · 心理咨询', col: '#14B8A6', rowY: 0.622 },
    ];

    return {
      async render(_ctx, t) {
        ctx = _ctx;
      ctx.fillStyle = BRAND.bg;
      ctx.fillRect(0, 0, W, H);

      // ════════════════════════════════════════════════════════
      // ACT 1 (0.00 - 5.85s): 23 年深耕职教 × 真实 hqwx.com 品牌升级
      // ════════════════════════════════════════════════════════
      if (t < 5.85) {
        const elArch = await videoAt(vArch, Math.min(4.92, t * 0.84), { mode: 'clamp' });
        const zoom = lerp(1.02, 1.12, clamp(t / 5.85, 0, 1));
        drawCoverVideo(elArch, 0, 0, W, H, zoom, 0, 0);

        // 电影暗角 + 底部青黑过渡
        const vg = ctx.createLinearGradient(0, 0, 0, H);
        vg.addColorStop(0, 'rgba(6,17,29,0.42)');
        vg.addColorStop(0.55, 'rgba(6,17,29,0.22)');
        vg.addColorStop(1, 'rgba(6,17,29,0.82)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);

        // 0.0 - 2.40s: 23 周年开篇大片字效
        const openA = eOutCubic(clamp((t - 0.15) / 0.55, 0, 1)) * (1 - eInOutCubic(clamp((t - 2.05) / 0.45, 0, 1)));
        if (openA > 0.01) {
          ctx.save();
          ctx.globalAlpha = openA;
          const cy = H * (LAND ? 0.46 : 0.44);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `900 ${(LAND ? 18 : 22) * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#5EEAD4';
          ctx.fillText('2003 — 2026 · 23 YEARS OF VOCATIONAL EXCELLENCE', W / 2, cy - (LAND ? 68 : 78) * sc);

          ctx.font = `900 ${(LAND ? 82 : 74) * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 24 * sc;
          ctx.fillText('二十三年 · 深耕职教', W / 2, cy);

          // 翡翠绿能量光条
          const barW = (LAND ? 340 : 320) * sc * eOutCubic(clamp((t - 0.35) / 0.7, 0, 1));
          const bg = ctx.createLinearGradient(W / 2 - barW / 2, 0, W / 2 + barW / 2, 0);
          bg.addColorStop(0, '#00C48C');
          bg.addColorStop(1, '#1677FF');
          ctx.fillStyle = bg;
          ctx.fillRect(W / 2 - barW / 2, cy + (LAND ? 58 : 64) * sc, barW, 5 * sc);
          ctx.restore();
        }

        // 2.35 - 5.85s: 真实官网实采「品牌升级横幅 + 五大战略入口」优雅浮现
        const uiIn = eOutCubic(clamp((t - 2.35) / 0.65, 0, 1));
        if (uiIn > 0.01) {
          ctx.save();
          // 半透明高级玻璃暗底衬托白底官网真界面
          ctx.fillStyle = `rgba(6,17,29,${(0.62 * uiIn).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = uiIn;

          const cardW = LAND ? W * 0.84 : W * 0.92;
          const banH = cardW * (imgBanner.height / imgBanner.width);
          const pilH = cardW * (imgPillars.height / imgPillars.width);
          const cx = (W - cardW) / 2;
          const baseY = LAND ? H * 0.25 : H * 0.30;
          const slideY = (1 - uiIn) * 44 * sc;

          // 顶部来源标识标签
          ctx.font = `800 ${(LAND ? 15 : 17) * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#5EEAD4';
          ctx.textAlign = 'left';
          ctx.fillText('LIVE BRAND UPGRADE · WWW.HQWX.COM', cx, baseY - 22 * sc + slideY);

          // 真实官网顶栏横幅卡片
          const scanP = clamp((t - 2.85) / 1.35, 0, 1);
          drawImageCard(imgBanner, cx, baseY + slideY, cardW, banH, 14 * sc, 'rgba(0,196,140,0.48)', scanP);

          // 品牌升级连接说明条
          const midY = baseY + banH + (LAND ? 26 : 32) * sc + slideY;
          const midP = eOutCubic(clamp((t - 2.95) / 0.55, 0, 1));
          ctx.save();
          ctx.globalAlpha = uiIn * midP;
          const tagH = (LAND ? 68 : 84) * sc;
          drawRoundedCard(cx, midY, cardW, tagH, 14 * sc, 'rgba(11,26,44,0.88)', 'rgba(0,196,140,0.52)', 1.5 * sc);
          drawBrandLeaf(cx + 38 * sc, midY + tagH / 2, 22 * sc, 1);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `900 ${(LAND ? 26 : 25) * sc}px "Noto Sans SC", sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.fillText('环球网校  →  环球青藤', cx + 70 * sc, midY + tagH * (LAND ? 0.5 : 0.36));
          ctx.fillStyle = '#5EEAD4';
          ctx.font = `800 ${(LAND ? 18 : 17) * sc}px "Noto Sans SC", sans-serif`;
          if (LAND) {
            ctx.textAlign = 'right';
            ctx.fillText('23 周年品牌焕新 · AI 驱动终身职业成长', cx + cardW - 28 * sc, midY + tagH / 2);
          } else {
            ctx.textAlign = 'left';
            ctx.fillText('23 周年品牌焕新 · AI 驱动终身职业成长', cx + 70 * sc, midY + tagH * 0.72);
          }
          ctx.restore();

          // 真实官网五大战略入口卡片
          const pilP = eOutCubic(clamp((t - 3.35) / 0.55, 0, 1));
          if (pilP > 0.01) {
            ctx.save();
            ctx.globalAlpha = uiIn * pilP;
            const py = midY + tagH + (LAND ? 24 : 28) * sc + (1 - pilP) * 26 * sc;
            drawImageCard(imgPillars, cx, py, cardW, pilH, 12 * sc, 'rgba(22,119,255,0.38)', clamp((t - 3.7) / 1.1, 0, 1));
            ctx.restore();
          }
          ctx.restore();
        }
      }

      // ════════════════════════════════════════════════════════
      // ACT 2 (5.85 - 9.45s): 大模型时代 × 自研云私塾 7.0 智慧平台
      // ════════════════════════════════════════════════════════
      else if (t < 9.45) {
        const lt = t - 5.85;
        const elAi = await videoAt(vAi, Math.min(4.92, lt * 1.15), { mode: 'clamp' });
        if (LAND) {
          // 左侧 58% AI 科技实景大片，右侧深蓝紫科技玻璃区展示真实云私塾 7.0 UI
          drawCoverVideo(elAi, 0, 0, W * 0.64, H, lerp(1.03, 1.10, lt / 3.6), -30 * sc, 0);
          const fadeR = ctx.createLinearGradient(W * 0.42, 0, W * 0.64, 0);
          fadeR.addColorStop(0, 'rgba(6,17,29,0)');
          fadeR.addColorStop(1, 'rgba(6,17,29,1)');
          ctx.fillStyle = fadeR;
          ctx.fillRect(W * 0.40, 0, W * 0.25, H);
          ctx.fillStyle = '#06111D';
          ctx.fillRect(W * 0.63, 0, W * 0.37, H);
        } else {
          // 竖屏：上半 54% AI 科技实景，下半云私塾 7.0 产品矩阵
          drawCoverVideo(elAi, 0, 0, W, H * 0.56, lerp(1.04, 1.12, lt / 3.6), 0, -20 * sc);
          const fadeB = ctx.createLinearGradient(0, H * 0.40, 0, H * 0.56);
          fadeB.addColorStop(0, 'rgba(6,17,29,0)');
          fadeB.addColorStop(1, 'rgba(6,17,29,1)');
          ctx.fillStyle = fadeB;
          ctx.fillRect(0, H * 0.39, W, H * 0.18);
          ctx.fillStyle = '#06111D';
          ctx.fillRect(0, H * 0.55, W, H * 0.45);
        }

        const pIn = eOutCubic(clamp(lt / 0.55, 0, 1));
        const px = LAND ? W * 0.53 : 36 * sc;
        const pw = LAND ? W * 0.435 : W - 72 * sc;
        const py = LAND ? 116 * sc : H * 0.48;

        ctx.save();
        ctx.globalAlpha = pIn;
        const dx = (1 - pIn) * 38 * sc;

        // 标题卡头
        drawRoundedCard(px + dx, py, 248 * sc, 34 * sc, 17 * sc, 'rgba(109,93,251,0.24)', 'rgba(139,92,246,0.75)', 1.2 * sc);
        ctx.font = `900 ${13 * sc}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#C4B5FD';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('AI PLATFORM · 大模型驱动', px + dx + 16 * sc, py + 17 * sc);

        ctx.font = `900 ${(LAND ? 44 : 42) * sc}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('自研云私塾 7.0 智慧平台', px + dx, py + 72 * sc);

        // 真实官网「云私塾 7.0」核心产品特写大卡
        const cardY = py + 112 * sc;
        const cardW = pw;
        const cardH = Math.min(cardW * (imgYunCard.height / imgYunCard.width), (LAND ? 330 : 320) * sc);
        drawImageCard(imgYunCard, px + dx, cardY, cardW, cardH, 18 * sc, 'rgba(109,93,251,0.55)', clamp((lt - 0.5) / 1.2, 0, 1));

        // 4 项核心能力标签条（省时间 / 会做题 / 真智能 / 抗遗忘）
        const feats = ['省时间 · 智能规划', '会做题 · AI 精讲', '真智能 · 大模型伴学', '抗遗忘 · 记忆曲线'];
        const fY = cardY + cardH + 22 * sc;
        const gap = 12 * sc;
        const fw = (pw - gap) / 2;
        const fh = (LAND ? 52 : 54) * sc;
        feats.forEach((ft, i) => {
          const fp = eOutCubic(clamp((lt - (0.75 + i * 0.16)) / 0.35, 0, 1));
          const col = i % 2, row = Math.floor(i / 2);
          const fx = px + dx + col * (fw + gap);
          const fy = fY + row * (fh + 10 * sc) + (1 - fp) * 14 * sc;
          ctx.save();
          ctx.globalAlpha = pIn * fp;
          drawRoundedCard(fx, fy, fw, fh, 11 * sc, 'rgba(15,28,48,0.88)', i % 2 === 0 ? 'rgba(0,196,140,0.48)' : 'rgba(109,93,251,0.55)', 1.3 * sc);
          ctx.fillStyle = i % 2 === 0 ? '#00D68F' : '#A78BFA';
          ctx.beginPath();
          ctx.arc(fx + 20 * sc, fy + fh / 2, 5 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `800 ${(LAND ? 17 : 18) * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#F1F5F9';
          ctx.textBaseline = 'middle';
          ctx.fillText(ft, fx + 34 * sc, fy + fh / 2);
          ctx.restore();
        });

        // 底部完整 4 卡产品矩阵实采预览条
        const stripY = fY + 2 * fh + 28 * sc;
        const stripH = pw * (imgYun.height / imgYun.width);
        const sp = eOutCubic(clamp((lt - 1.35) / 0.45, 0, 1));
        if (sp > 0.01 && stripY + stripH < H - (LAND ? 105 : 150) * sc) {
          ctx.save();
          ctx.globalAlpha = pIn * sp;
          drawImageCard(imgYun, px + dx, stripY, pw, stripH, 12 * sc, 'rgba(56,189,248,0.35)', -1);
          ctx.restore();
        }
        ctx.restore();
      }

      // ════════════════════════════════════════════════════════
      // ACT 3 (9.45 - 14.00s): 全领域职教生态 × 真实 8 大课程导航联动
      // ════════════════════════════════════════════════════════
      else if (t < 14.00) {
        const lt = t - 9.45; // 0..4.55s
        // TVC 快切底图：前半建工实景，后半 AI 科技实景
        if (lt < 2.25) {
          const elA3 = await videoAt(vArch, Math.min(4.92, 1.8 + lt * 1.1), { mode: 'clamp' });
          drawCoverVideo(elA3, 0, 0, W, H, lerp(1.06, 1.15, lt / 2.25), 0, 0);
        } else {
          const elAi3 = await videoAt(vAi, Math.min(4.92, 2.2 + (lt - 2.25) * 1.1), { mode: 'clamp' });
          drawCoverVideo(elAi3, 0, 0, W, H, lerp(1.05, 1.13, (lt - 2.25) / 2.3), 0, 0);
        }
        ctx.fillStyle = 'rgba(6,17,29,0.68)';
        ctx.fillRect(0, 0, W, H);

        // 当前语音高亮哪个领域（0:建工 1:财会 2:AI科技 3:医药健康）
        const activeIdx = lt < 1.15 ? 0 : lt < 2.15 ? 1 : lt < 3.25 ? 2 : 3;

        // 左侧（竖屏上方）：真实官网 8 大类目完整导航卡 + 翡翠绿实时扫描框
        const menuW = (LAND ? 375 : 300) * sc;
        const menuH = menuW * (imgMenu.height / imgMenu.width);
        const mx = LAND ? 110 * sc : 36 * sc;
        const my = LAND ? (H - menuH) * 0.47 : 130 * sc;
        const mIn = eOutCubic(clamp(lt / 0.45, 0, 1));

        ctx.save();
        ctx.globalAlpha = mIn;
        drawImageCard(imgMenu, mx, my + (1 - mIn) * 30 * sc, menuW, menuH, 16 * sc, 'rgba(0,196,140,0.45)', -1);

        // 在真实官网导航图上精准叠加翡翠绿扫描高亮框
        const targetRowY = DOMAINS[activeIdx].rowY;
        const hiY = my + targetRowY * menuH;
        const hiH = menuH * 0.125;
        ctx.save();
        rr(ctx, mx - 6 * sc, hiY, menuW + 12 * sc, hiH, 10 * sc);
        ctx.fillStyle = 'rgba(0,196,140,0.18)';
        ctx.fill();
        ctx.strokeStyle = '#00E699';
        ctx.lineWidth = 3 * sc;
        ctx.shadowColor = 'rgba(0,230,153,0.65)';
        ctx.shadowBlur = 16 * sc;
        ctx.stroke();
        ctx.restore();
        ctx.restore();

        // 右侧（竖屏右侧/下方）：4 大核心领域高冲击动态图文卡片
        const rx = LAND ? mx + menuW + 58 * sc : mx + menuW + 24 * sc;
        const rw = LAND ? W - rx - 82 * sc : W - rx - 36 * sc;
        const ry0 = LAND ? my + 12 * sc : my;

        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        if (LAND) {
          ctx.font = `800 ${15 * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#5EEAD4';
          ctx.fillText('FULL-DOMAIN VOCATIONAL MATRIX · 8 PILLARS', rx, ry0 - 24 * sc);
          ctx.font = `900 ${42 * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('横跨全领域职业教育生态', rx, ry0 + 26 * sc);
        } else {
          // 竖屏中上右侧紧凑放标题，下方横排铺 4 卡
          ctx.font = `800 ${14 * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#5EEAD4';
          ctx.fillText('8大职业赛道', rx, ry0 + 24 * sc);
          ctx.font = `900 ${34 * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('全领域', rx, ry0 + 78 * sc);
          ctx.fillText('职业成长', rx, ry0 + 124 * sc);
          ctx.fillText('课程生态', rx, ry0 + 170 * sc);
          ctx.font = `700 ${18 * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#94A3B8';
          ctx.fillText('覆盖建工、财会、', rx, ry0 + 236 * sc);
          ctx.fillText('AI科技、消防、', rx, ry0 + 268 * sc);
          ctx.fillText('医药与学历考研', rx, ry0 + 300 * sc);
          ctx.fillText('等全周期认证', rx, ry0 + 332 * sc);
        }

        const listX = LAND ? rx : 36 * sc;
        const listW = LAND ? rw : W - 72 * sc;
        const listY = LAND ? ry0 + 78 * sc : my + menuH + 26 * sc;
        const itemH = (LAND ? 116 : 106) * sc;
        const itemGap = (LAND ? 16 : 12) * sc;

        DOMAINS.forEach((dm, i) => {
          const ip = eOutCubic(clamp((lt - i * 0.22) / 0.42, 0, 1));
          const isAct = i === activeIdx;
          const iy = listY + i * (itemH + itemGap);
          ctx.save();
          ctx.globalAlpha = ip;
          const slide = (1 - ip) * 32 * sc;
          drawRoundedCard(
            listX + slide, iy, listW, itemH, 16 * sc,
            isAct ? 'rgba(13,34,54,0.94)' : 'rgba(9,20,34,0.78)',
            isAct ? dm.col : 'rgba(148,163,184,0.22)',
            (isAct ? 2.4 : 1.2) * sc,
          );
          // 左侧色块编号
          drawRoundedCard(listX + slide + 18 * sc, iy + (itemH - 58 * sc) / 2, 58 * sc, 58 * sc, 13 * sc, `${dm.col}28`, dm.col, 1.5 * sc);
          ctx.font = `900 ${22 * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = dm.col;
          ctx.textAlign = 'center';
          ctx.fillText(dm.no, listX + slide + 47 * sc, iy + itemH / 2);

          ctx.textAlign = 'left';
          ctx.font = `900 ${(LAND ? 28 : 27) * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(dm.name, listX + slide + 96 * sc, iy + itemH * 0.36);

          ctx.font = `700 ${(LAND ? 17 : 18) * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = isAct ? '#E2E8F0' : '#94A3B8';
          ctx.fillText(dm.sub, listX + slide + 96 * sc, iy + itemH * 0.70);

          if (isAct) {
            drawRoundedCard(listX + slide + listW - 108 * sc, iy + (itemH - 32 * sc) / 2, 88 * sc, 32 * sc, 16 * sc, `${dm.col}33`, dm.col, 1.2 * sc);
            ctx.font = `900 ${13 * sc}px "JetBrains Mono", monospace`;
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.fillText('ACTIVE', listX + slide + listW - 64 * sc, iy + itemH / 2);
          }
          ctx.restore();
        });
        ctx.restore();
      }

      // ════════════════════════════════════════════════════════
      // ACT 4 (14.00 - 18.25s): 以科技赋能奋斗者 → 日出城市航拍 + 品牌口号
      // ════════════════════════════════════════════════════════
      else if (t < 18.25) {
        if (t < 16.05) {
          const lt = t - 14.00;
          const elLearn = await videoAt(vLearn, Math.min(4.92, 0.4 + lt * 1.45), { mode: 'clamp' });
          drawCoverVideo(elLearn, 0, 0, W, H, lerp(1.02, 1.11, lt / 2.05), 0, 0);
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, 'rgba(6,17,29,0.45)');
          g.addColorStop(0.5, 'rgba(6,17,29,0.12)');
          g.addColorStop(1, 'rgba(6,17,29,0.78)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);

          // 电影级轻盈金句标签
          const qIn = eOutCubic(clamp(lt / 0.55, 0, 1));
          ctx.save();
          ctx.globalAlpha = qIn;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `900 ${(LAND ? 46 : 44) * sc}px "Noto Serif SC", serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = 22 * sc;
          ctx.fillText('以科技赋能每一位奋斗者', W / 2, H * (LAND ? 0.22 : 0.24) + (1 - qIn) * 18 * sc);
          ctx.restore();
        } else {
          // 16.05 - 18.25s: 日出航拍 + 「AI 越强，越要成长」巨幕气势标语
          const lt = t - 16.05;
          const elFut1 = await videoAt(vFuture, Math.min(4.92, 0.5 + lt * 1.35), { mode: 'clamp' });
          drawCoverVideo(elFut1, 0, 0, W, H, lerp(1.04, 1.15, lt / 2.2), 0, 0);

          const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, Math.max(W, H) * 0.72);
          g.addColorStop(0, 'rgba(6,17,29,0.38)');
          g.addColorStop(1, 'rgba(6,17,29,0.78)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);

          const p1 = eOutCubic(clamp(lt / 0.42, 0, 1));
          const p2 = eOutCubic(clamp((lt - 0.95) / 0.45, 0, 1));

          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.55)';
          ctx.shadowBlur = 32 * sc;

          // AI 越强
          ctx.save();
          ctx.globalAlpha = p1;
          ctx.translate(W / 2, H * (LAND ? 0.41 : 0.42));
          ctx.scale(0.88 + 0.12 * p1, 0.88 + 0.12 * p1);
          ctx.font = `900 ${(LAND ? 98 : 88) * sc}px "Noto Sans SC", sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('AI 越强', 0, 0);
          ctx.restore();

          // 越要成长（翡翠青蓝品牌渐变巨字）
          if (p2 > 0.01) {
            ctx.save();
            ctx.globalAlpha = p2;
            ctx.translate(W / 2, H * (LAND ? 0.56 : 0.53));
            ctx.scale(0.86 + 0.14 * p2, 0.86 + 0.14 * p2);
            ctx.font = `900 ${(LAND ? 106 : 94) * sc}px "Noto Sans SC", sans-serif`;
            const tg = ctx.createLinearGradient(-260 * sc, 0, 260 * sc, 0);
            tg.addColorStop(0, '#34F5B5');
            tg.addColorStop(0.55, '#00D2FF');
            tg.addColorStop(1, '#60A5FA');
            ctx.fillStyle = tg;
            ctx.fillText('越要成长', 0, 0);
            ctx.restore();
          }
          ctx.restore();
        }
      }

      // ════════════════════════════════════════════════════════
      // ACT 5 (18.25 - 21.20s): 环球青藤品牌落版标版
      // ════════════════════════════════════════════════════════
      else {
        const lt = t - 18.25;
        const elFut2 = await videoAt(vFuture, Math.min(4.95, 3.45 + lt * 0.48), { mode: 'clamp' });
        drawCoverVideo(elFut2, 0, 0, W, H, lerp(1.15, 1.22, lt / 3.0), 0, 0);

        const bgA = lerp(0.74, 0.90, eOutCubic(clamp(lt / 0.8, 0, 1)));
        ctx.fillStyle = `rgba(5,14,25,${bgA.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);

        // 翡翠与科技蓝径向光晕
        const glow = ctx.createRadialGradient(W / 2, H * 0.44, 10, W / 2, H * 0.44, Math.min(W, H) * 0.56);
        glow.addColorStop(0, 'rgba(0,196,140,0.26)');
        glow.addColorStop(0.5, 'rgba(22,119,255,0.12)');
        glow.addColorStop(1, 'rgba(5,14,25,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        const logoP = eOutCubic(clamp(lt / 0.65, 0, 1));
        const txtP  = eOutCubic(clamp((lt - 0.35) / 0.60, 0, 1));
        const urlP  = eOutCubic(clamp((lt - 0.75) / 0.55, 0, 1));

        const cy = H * 0.42;
        drawBrandLeaf(W / 2, cy - (LAND ? 88 : 104) * sc, (LAND ? 72 : 82) * sc, logoP);

        ctx.save();
        ctx.globalAlpha = txtP;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${(LAND ? 74 : 78) * sc}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('环球青藤', W / 2, cy + 16 * sc);

        ctx.font = `700 ${(LAND ? 22 : 24) * sc}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = '#94A3B8';
        ctx.fillText('原环球网校  ·  二十三周年品牌焕新', W / 2, cy + (LAND ? 72 : 82) * sc);

        ctx.font = `900 ${(LAND ? 34 : 36) * sc}px "Noto Sans SC", sans-serif`;
        const sg = ctx.createLinearGradient(W / 2 - 220 * sc, 0, W / 2 + 220 * sc, 0);
        sg.addColorStop(0, '#34F5B5');
        sg.addColorStop(1, '#38BDF8');
        ctx.fillStyle = sg;
        ctx.fillText('AI 越强，越要成长', W / 2, cy + (LAND ? 132 : 148) * sc);
        ctx.restore();

        if (urlP > 0.01) {
          ctx.save();
          ctx.globalAlpha = urlP;
          const uw = (LAND ? 300 : 320) * sc;
          const uh = (LAND ? 46 : 52) * sc;
          const uy = cy + (LAND ? 178 : 204) * sc;
          drawRoundedCard((W - uw) / 2, uy, uw, uh, uh / 2, 'rgba(0,196,140,0.16)', 'rgba(0,214,143,0.68)', 1.5 * sc);
          ctx.font = `800 ${(LAND ? 21 : 23) * sc}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#E2FFF4';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('www.hqwx.com', W / 2, uy + uh / 2);
          ctx.restore();
        }
      }

      // 顶部轻盈品牌标识 + 底部精准同步旁白字幕
      drawBrandHeader(t);
      drawSubtitle(t);
      },
    };
  },

  async draw(ctx, t, s) {
    await s.render(ctx, t);
  },
});
