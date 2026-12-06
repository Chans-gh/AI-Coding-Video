// G-036 虚构品牌定位与场景宣传片：《青澜储能 · QINGLAN ENERGY》——定位开场（风光微电网航拍视频）→ 研发与城市场景背书（固态储能实验室 & 零碳充电枢纽）→ 指标矩阵与完整品牌落版
// 素材：生视频（风光微电网航拍）；生图（实验室 + 零碳城市枢纽）；语音合成（沉稳男声公开音色）；配乐 CC0
scene({
  id: 'G-036',
  name: '虚构品牌定位与场景宣传片',
  dur: 15,
  still: 12.6,
  dom: true,
  fonts: ['Noto Sans SC', 'Noto Serif SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const [vidGrid, imgLab, imgCity] = await Promise.all([
      loadVideo('brand_grid.mp4'),
      loadImage('brand_lab.jpg'),
      loadImage('brand_city.jpg'),
    ]);
    const vo = A.items.find(it => it.kind === '语音合成') || {};
    const voAt = Number(vo.at || 0.4);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    function drawCover(ctx, src, cw, ch, zoom, dx, dy) {
      const sw = src.videoWidth || src.naturalWidth || 1280;
      const sh = src.videoHeight || src.naturalHeight || 720;
      const scale = Math.max(cw / sw, ch / sh) * zoom;
      const dw = sw * scale, dh = sh * scale;
      ctx.drawImage(src, (cw - dw) / 2 + dx, (ch - dh) / 2 + dy, dw, dh);
    }

    STAGE.innerHTML = '';
    STAGE.style.background = '#050911';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const cw = LAND ? 1280 : 720, ch = LAND ? 720 : 1280;
    const can = el('canvas', { width: String(cw), height: String(ch), style: { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' } });
    const ctx = can.getContext('2d');

    // 电影渐变暗场遮罩（保证瑞士编辑排版超高对比度）
    el('div', {
      style: {
        position: 'absolute', inset: '0', pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(4,9,18,0.68) 0%, rgba(4,9,18,0.18) 42%, rgba(4,9,18,0.82) 100%)',
      },
    });

    const padX = (LAND ? 66 : 42) * sc;
    // 顶部品牌极简瑞士条 + 常驻虚构声明
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 36 : 56) * sc}px`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: '20',
      },
    });
    const logo = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${12 * sc}px` } }, topBar);
    el('div', {
      style: {
        width: `${14 * sc}px`, height: `${14 * sc}px`, borderRadius: '3px',
        background: 'linear-gradient(135deg, #10b981, #38bdf8)', transform: 'rotate(45deg)',
      },
    }, logo);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${16 * sc}px`, fontWeight: '800', letterSpacing: '0.16em' } }, logo, 'QINGLAN ENERGY');

    el('div', {
      style: {
        padding: `${5 * sc}px ${13 * sc}px`, borderRadius: '999px',
        background: 'rgba(15,23,42,0.72)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)',
        fontSize: `${12 * sc}px`, fontWeight: '700', color: '#cbd5e1',
      },
    }, topBar, '原创虚构品牌 · AI 生成视觉');

    // 中景章节文字叠层（随 0-5s / 5-9.4s / 9.4-12.5s 切换）
    const heroBox = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        bottom: `${(LAND ? 144 : 240) * sc}px`, zIndex: '20',
      },
    });
    const chapTag = el('div', {
      style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${14 * sc}px`, fontWeight: '800', color: '#34d399', letterSpacing: '0.12em' },
    }, heroBox, '01 · BRAND POSITIONING');
    const heroTitle = el('div', {
      style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 52 : 44) * sc}px`, fontWeight: '900', lineHeight: '1.22', marginTop: `${8 * sc}px`, textShadow: '0 6px 28px rgba(0,0,0,0.6)' },
    }, heroBox, '让每一度清洁电力，稳稳落地。');
    const heroSub = el('div', {
      style: { fontSize: `${(LAND ? 21 : 20) * sc}px`, color: '#e2e8f0', marginTop: `${10 * sc}px`, maxWidth: LAND ? '62%' : '95%', lineHeight: '1.5' },
    }, heroBox, '风光储一体化微电网 · 城市级清洁能源调度底座');

    // 指标证明条（9.4-12.5s 显现）
    const proofBar = el('div', {
      style: {
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: `${14 * sc}px`,
        marginTop: `${18 * sc}px`, maxWidth: LAND ? '680px' : '100%', opacity: '0',
      },
    }, heroBox);
    [['< 12 ms', '微电网毫秒调度'], ['94.6%', '系统往返效率（示例）'], ['24/7', '零碳枢纽全时守护']].forEach(([v, k]) => {
      const c = el('div', {
        style: {
          padding: `${12 * sc}px ${14 * sc}px`, borderRadius: `${12 * sc}px`,
          background: 'rgba(9,14,26,0.78)', backdropFilter: 'blur(10px)', border: '1px solid rgba(52,211,153,0.4)',
        },
      }, proofBar);
      el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${(LAND ? 26 : 22) * sc}px`, fontWeight: '900', color: '#34d399' } }, c, v);
      el('div', { style: { fontSize: `${13 * sc}px`, color: '#cbd5e1', marginTop: `${3 * sc}px` } }, c, k);
    });

    // 品牌落版大幕（12.4-15.0s 居中显现）
    const endCard = el('div', {
      style: {
        position: 'absolute', inset: '0', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'rgba(5, 10, 20, 0.72)', backdropFilter: 'blur(14px)',
        opacity: '0', pointerEvents: 'none', zIndex: '25', padding: `0 ${padX}px`,
      },
    });
    el('div', {
      style: {
        width: `${56 * sc}px`, height: `${56 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'linear-gradient(135deg, #10b981, #38bdf8)', transform: 'rotate(45deg)',
        boxShadow: '0 0 42px rgba(16,185,129,0.5)', marginBottom: `${26 * sc}px`,
      },
    }, endCard);
    el('div', { style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 60 : 52) * sc}px`, fontWeight: '900', letterSpacing: '0.16em' } }, endCard, '青澜储能');
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${18 * sc}px`, color: '#34d399', letterSpacing: '0.26em', marginTop: `${10 * sc}px` } }, endCard, 'QINGLAN ENERGY · CLEAN GRID');
    el('div', { style: { fontSize: `${16 * sc}px`, color: '#cbd5e1', marginTop: `${18 * sc}px` } }, endCard, '原创虚构清洁能源品牌 · AI 生成场景宣传片示例');

    // 底部字幕
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 34 : 74) * sc}px`,
        fontSize: `${(LAND ? 25 : 27) * sc}px`, fontWeight: '700', textAlign: 'center',
        color: '#f8fafc', textShadow: '0 2px 14px rgba(0,0,0,0.9)', zIndex: '30',
      },
    });

    this.ctx = { vidGrid, imgLab, imgCity, ctx, cw, ch, drawCover, heroBox, chapTag, heroTitle, heroSub, proofBar, endCard, capBar, voLines };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    s.ctx.clearRect(0, 0, s.cw, s.ch);

    if (t < 5.0) {
      const p = clamp(t / 5.0, 0, 1);
      const f = await videoAt(s.vidGrid, t, { mode: 'clamp' });
      s.drawCover(s.ctx, f, s.cw, s.ch, 1.02 + p * 0.05, 0, 0);
      s.chapTag.textContent = '01 · BRAND POSITIONING · 风光储微电网';
      s.heroTitle.textContent = '让每一度清洁电力，稳稳落地。';
      s.heroSub.textContent = '从高原风光基地到模块化电网级储能，构建全天候绿色能源底座';
      s.proofBar.style.opacity = '0';
    } else if (t < 9.4) {
      const lt = t - 5.0;
      const p = clamp(lt / 4.4, 0, 1);
      s.drawCover(s.ctx, s.imgLab, s.cw, s.ch, 1.02 + p * 0.09, -p * 24, 0);
      s.chapTag.textContent = '02 · R&D & PRODUCT · 固态电芯研发中心';
      s.heroTitle.textContent = '自研固态储能模组，安全长循环';
      s.heroSub.textContent = '高精度热管理与全生命周期监测，让每座储能站可追溯、可演进';
      s.proofBar.style.opacity = '0';
    } else {
      const lt = t - 9.4;
      const p = clamp(lt / 5.6, 0, 1);
      s.drawCover(s.ctx, s.imgCity, s.cw, s.ch, 1.02 + p * 0.09, p * 20, -p * 10);
      s.chapTag.textContent = '03 · ZERO-CARBON CITY · 城市零碳充电枢纽';
      s.heroTitle.textContent = '毫秒级调度，点亮零碳海岸';
      s.heroSub.textContent = '连接城市交通、园区微网与家庭储能，让清洁能源触手可及';
      s.proofBar.style.opacity = String(eOutCubic(clamp((t - 9.7) / 0.6, 0, 1)));
    }

    const endP = eInOutCubic(clamp((t - 12.3) / 0.7, 0, 1));
    s.endCard.style.opacity = String(endP);
    s.heroBox.style.opacity = String(1 - endP);

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
