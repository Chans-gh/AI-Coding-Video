// G-038 同脚本三画风独立对照演绎（K18 全新原创，不复用 packs/style-swap）：围绕同一事实脚本「城市雨水花园削减 65% 地表径流」，0-5s 纯矢量扁平信息图 → 5-10s 分层手绘纸艺微缩插画 → 10-15s 写实建筑生态影像 + 玻璃遥测 HUD，底部常驻三画风切换进度条
// 素材：生图（style_paper.jpg 分层纸艺）；生视频（style_cinema.mp4 写实生态雨水花园）；语音合成（温润男声公开音色）；配乐 CC0
scene({
  id: 'G-038',
  name: '同脚本三画风独立对照演绎',
  dur: 15,
  still: 7.4,
  dom: true,
  fonts: ['Noto Sans SC', 'Noto Serif SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const [imgPaper, vidCinema] = await Promise.all([
      loadImage('style_paper.jpg'),
      loadVideo('style_cinema.mp4'),
    ]);
    const vo = A.items.find(it => it.kind === '语音合成') || {};
    const voAt = Number(vo.at || 0.35);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    function drawCover(ctx, src, cw, ch, zoom, dx, dy) {
      const sw = src.videoWidth || src.naturalWidth || 1280;
      const sh = src.videoHeight || src.naturalHeight || 720;
      const scale = Math.max(cw / sw, ch / sh) * zoom;
      const dw = sw * scale, dh = sh * scale;
      ctx.drawImage(src, (cw - dw) / 2 + dx, (ch - dh) / 2 + dy, dw, dh);
    }

    STAGE.innerHTML = '';
    STAGE.style.background = '#081822';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 54 : 32) * sc;

    // 顶部三画风对照导航栏（常驻高亮当前画风 + 锁定“同事实脚本”徽标）
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 26 : 44) * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start',
        gap: `${10 * sc}px`, zIndex: '35',
      },
    });
    const styleTabs = el('div', {
      style: {
        display: 'flex', gap: `${8 * sc}px`, padding: `${5 * sc}px`, borderRadius: '999px',
        background: 'rgba(8, 16, 28, 0.84)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.18)',
      },
    }, topBar);
    const sMeta = [
      { id: '01 扁平信息图', col: '#0ea5e9' },
      { id: '02 分层纸艺', col: '#d97706' },
      { id: '03 写实影像', col: '#10b981' },
    ];
    const tabEls = sMeta.map(m => el('div', {
      style: {
        padding: `${5 * sc}px ${14 * sc}px`, borderRadius: '999px',
        fontSize: `${13 * sc}px`, fontWeight: '800', color: '#94a3b8',
      },
    }, styleTabs, m.id));

    el('div', {
      style: {
        padding: `${6 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(8, 16, 28, 0.82)', border: '1px solid rgba(56,189,248,0.45)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#7dd3fc',
      },
    }, topBar, 'SAME SCRIPT · 削减 65% 地表径流 · 仅换表现方法');

    // 主舞台容器（容纳 3 套完全独立的视觉风格层）
    const stageBox = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 92 : 152) * sc}px`, bottom: `${(LAND ? 128 : 204) * sc}px`,
        borderRadius: `${22 * sc}px`, overflow: 'hidden',
        boxShadow: `0 ${28 * sc}px ${76 * sc}px rgba(0,0,0,0.55)`,
        border: '1.5px solid rgba(255,255,255,0.2)',
      },
    });

    // ==================== STYLE 01 (0-5s)：纯矢量扁平信息图 ====================
    const layer1 = el('div', {
      style: {
        position: 'absolute', inset: '0',
        background: 'linear-gradient(155deg, #0b2434 0%, #091824 100%)',
        padding: `${(LAND ? 30 : 22) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      },
    }, stageBox);
    const l1Head = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } }, layer1);
    const l1T = el('div', {}, l1Head);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#38bdf8', fontWeight: '800' } }, l1T, 'STYLE 01 · FLAT VECTOR INFOGRAPHIC');
    el('div', { style: { fontSize: `${(LAND ? 34 : 28) * sc}px`, fontWeight: '900', marginTop: `${4 * sc}px` } }, l1T, '城市雨水花园：地表径流削减 65%');
    el('div', {
      style: {
        padding: `${10 * sc}px ${18 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(14,165,233,0.18)', border: '1.5px solid #38bdf8',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${(LAND ? 32 : 26) * sc}px`, fontWeight: '900', color: '#7dd3fc',
      },
    }, l1Head, '-65%');

    const infSvg = el('svg:svg', { viewBox: '0 0 960 360', style: { width: '100%', flex: '1', minHeight: '0' } }, layer1);
    // 左：剖面图（路面 -> 植被层 -> 砂砾过滤层 -> 地下水补给）
    el('svg:rect', { x: '30', y: '130', width: '160', height: '30', rx: '6', fill: '#475569' }, infSvg);
    el('svg:text', { x: '110', y: '150', fill: '#e2e8f0', 'font-size': '15', 'font-weight': '700', 'text-anchor': 'middle' }, infSvg, '硬质路面 100%');
    // 凹槽剖面三层
    el('svg:path', { d: 'M 190 130 Q 240 185 320 185 L 480 185 Q 540 185 570 130 L 570 215 L 190 215 Z', fill: '#15803d' }, infSvg);
    el('svg:rect', { x: '190', y: '215', width: '380', height: '48', fill: '#78350f' }, infSvg);
    el('svg:rect', { x: '190', y: '263', width: '380', height: '44', fill: '#b45309' }, infSvg);
    el('svg:rect', { x: '190', y: '307', width: '380', height: '36', rx: '8', fill: '#0369a1' }, infSvg);
    el('svg:text', { x: '380', y: '205', fill: '#dcfce7', 'font-size': '15', 'font-weight': '800', 'text-anchor': 'middle' }, infSvg, '① 乡土植被蓄水滞留层');
    el('svg:text', { x: '380', y: '245', fill: '#fef3c7', 'font-size': '15', 'font-weight': '800', 'text-anchor': 'middle' }, infSvg, '② 种植土有机过滤层');
    el('svg:text', { x: '380', y: '291', fill: '#ffedd5', 'font-size': '15', 'font-weight': '800', 'text-anchor': 'middle' }, infSvg, '③ 级配砾石渗透储水层');
    el('svg:text', { x: '380', y: '330', fill: '#e0f2fe', 'font-size': '15', 'font-weight': '800', 'text-anchor': 'middle' }, infSvg, '④ 净化下渗补给地下水');

    // 动态下落雨滴与下渗水珠
    const rainDots = Array.from({ length: 16 }, (_, i) => {
      const cx = 215 + (i % 8) * 44;
      const y0 = 26 + Math.floor(i / 8) * 65;
      const c = el('svg:circle', { cx: String(cx), cy: String(y0), r: '5', fill: '#38bdf8' }, infSvg);
      return { c, cx, y0, sp: 110 + (i % 3) * 35 };
    });

    // 右：对比柱状图（传统硬质路面 vs 雨水花园）
    el('svg:rect', { x: '620', y: '60', width: '310', height: '280', rx: '16', fill: 'rgba(15,23,42,0.72)', stroke: 'rgba(56,189,248,0.35)', 'stroke-width': '1.5' }, infSvg);
    el('svg:text', { x: '775', y: '96', fill: '#bae6fd', 'font-size': '16', 'font-weight': '800', 'text-anchor': 'middle' }, infSvg, '地表径流对比（同降雨量）');
    el('svg:rect', { x: '675', y: '130', width: '74', height: '150', rx: '8', fill: '#f43f5e' }, infSvg);
    el('svg:text', { x: '712', y: '120', fill: '#fda4af', 'font-size': '18', 'font-weight': '900', 'font-family': 'JetBrains Mono', 'text-anchor': 'middle' }, infSvg, '100%');
    el('svg:text', { x: '712', y: '306', fill: '#cbd5e1', 'font-size': '15', 'font-weight': '700', 'text-anchor': 'middle' }, infSvg, '传统硬质路面');
    const barGarden = el('svg:rect', { x: '805', y: '227', width: '74', height: '53', rx: '8', fill: '#10b981' }, infSvg);
    el('svg:text', { x: '842', y: '215', fill: '#6ee7b7', 'font-size': '18', 'font-weight': '900', 'font-family': 'JetBrains Mono', 'text-anchor': 'middle' }, infSvg, '35%');
    el('svg:text', { x: '842', y: '306', fill: '#cbd5e1', 'font-size': '15', 'font-weight': '700', 'text-anchor': 'middle' }, infSvg, '雨水花园');

    const l1Footer = el('div', {
      style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: `${12 * sc}px` },
    }, layer1);
    [['01 植被滞留', '减缓暴雨冲刷速度'], ['02 砾石过滤', '截留泥沙净化雨水'], ['03 下渗减排', '地表径流削减 65%']].forEach(([a, b]) => {
      const box = el('div', {
        style: {
          padding: `${10 * sc}px ${14 * sc}px`, borderRadius: `${10 * sc}px`,
          background: 'rgba(15,23,42,0.72)', border: '1px solid rgba(56,189,248,0.28)',
        },
      }, l1Footer);
      el('div', { style: { fontSize: `${15 * sc}px`, fontWeight: '900', color: '#7dd3fc' } }, box, a);
      el('div', { style: { fontSize: `${13 * sc}px`, color: '#cbd5e1', marginTop: `${2 * sc}px` } }, box, b);
    });

    // ==================== STYLE 02 (5-10s)：手工分层纸艺微缩插画 ====================
    const layer2 = el('div', {
      style: {
        position: 'absolute', inset: '0', background: '#f5ede0', opacity: '0',
        display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      },
    }, stageBox);
    const pcan = el('canvas', { width: '1280', height: '720', style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }, layer2);
    const pctx = pcan.getContext('2d');
    const paperCard = el('div', {
      style: {
        position: 'absolute', left: `${(LAND ? 34 : 20) * sc}px`, bottom: `${(LAND ? 30 : 22) * sc}px`,
        padding: `${16 * sc}px ${22 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(255, 251, 244, 0.92)', border: '2px solid #d97706',
        boxShadow: `0 ${14 * sc}px ${36 * sc}px rgba(120,53,15,0.28)`, color: '#451a03',
        maxWidth: LAND ? '54%' : '90%',
      },
    }, layer2);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${12 * sc}px`, fontWeight: '900', color: '#b45309' } }, paperCard, 'STYLE 02 · LAYERED PAPER-CRAFT DIORAMA');
    el('div', { style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 26 : 22) * sc}px`, fontWeight: '900', marginTop: `${4 * sc}px` } }, paperCard, '纸艺手绘版：植被与砾石层过滤下渗 · 削减 65% 径流');

    // ==================== STYLE 03 (10-15s)：写实建筑生态影像 + HUD ====================
    const layer3 = el('div', {
      style: { position: 'absolute', inset: '0', background: '#071412', opacity: '0', overflow: 'hidden' },
    }, stageBox);
    const ccan = el('canvas', { width: '1280', height: '720', style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }, layer3);
    const cctx = ccan.getContext('2d');
    const hudCard = el('div', {
      style: {
        position: 'absolute', right: `${(LAND ? 34 : 20) * sc}px`, bottom: `${(LAND ? 30 : 22) * sc}px`,
        padding: `${16 * sc}px ${22 * sc}px`, borderRadius: `${16 * sc}px`,
        background: 'rgba(6, 20, 18, 0.78)', backdropFilter: 'blur(12px)',
        border: '1.5px solid rgba(52, 211, 153, 0.55)', color: '#ecfdf5',
        maxWidth: LAND ? '52%' : '90%',
      },
    }, layer3);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${12 * sc}px`, fontWeight: '800', color: '#34d399' } }, hudCard, 'STYLE 03 · PHOTOREAL ARCHITECTURAL FILM');
    el('div', { style: { fontSize: `${(LAND ? 26 : 22) * sc}px`, fontWeight: '900', marginTop: `${4 * sc}px` } }, hudCard, '写实影像版：同一核心事实，削减 65% 地表径流');
    el('div', { style: { fontSize: `${13 * sc}px`, color: '#a7f3d0', marginTop: `${4 * sc}px` } }, hudCard, '对照结论：数据与科学事实零改写，视觉风格按受众自由切换');

    // 底部字幕
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(8,16,28,0.9)', border: '1px solid rgba(148,163,184,0.26)',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc', zIndex: '35',
      },
    });

    this.ctx = { imgPaper, vidCinema, pctx, cctx, drawCover, tabEls, sMeta, layer1, layer2, layer3, rainDots, barGarden, capBar, voLines };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    // 对齐旁白节拍：0-6.2s 扁平信息图 -> 6.2-10.3s 分层纸艺 -> 10.3-15.0s 写实影像
    const cut2 = 6.2, cut3 = 10.3;
    const idx = t < cut2 ? 0 : (t < cut3 ? 1 : 2);
    s.tabEls.forEach((elTab, i) => {
      const on = i === idx;
      elTab.style.background = on ? s.sMeta[i].col : 'transparent';
      elTab.style.color = on ? '#ffffff' : '#94a3b8';
    });

    const p2 = eInOutCubic(clamp((t - (cut2 - 0.25)) / 0.5, 0, 1));
    const p3 = eInOutCubic(clamp((t - (cut3 - 0.25)) / 0.5, 0, 1));
    s.layer1.style.opacity = String(1 - p2);
    s.layer2.style.opacity = String(p2 * (1 - p3));
    s.layer3.style.opacity = String(p3);

    // Style 1 雨滴持续下落 + 柱状图平滑落位
    if (t < cut2 + 0.3) {
      for (const rd of s.rainDots) {
        const y = 20 + ((rd.y0 + t * rd.sp) % 305);
        rd.c.setAttribute('cy', y.toFixed(1));
      }
      const bp = eOutCubic(clamp((t - 0.6) / 1.4, 0, 1));
      const h = 150 - 97 * bp;
      s.barGarden.setAttribute('y', (280 - h).toFixed(1));
      s.barGarden.setAttribute('height', h.toFixed(1));
    }

    // Style 2 分层纸艺缓慢推镜
    if (p2 > 0.01 && p3 < 0.99) {
      const lt = clamp((t - cut2) / (cut3 - cut2), 0, 1);
      s.pctx.clearRect(0, 0, 1280, 720);
      s.drawCover(s.pctx, s.imgPaper, 1280, 720, 1.02 + lt * 0.09, -lt * 20, 0);
    }

    // Style 3 写实生态雨水花园视频 1:1 播放
    if (p3 > 0.01) {
      const lt = Math.max(0, t - cut3);
      const f = await videoAt(s.vidCinema, lt, { mode: 'clamp' });
      s.cctx.clearRect(0, 0, 1280, 720);
      s.drawCover(s.cctx, f, 1280, 720, 1.01 + clamp(lt / 4.7, 0, 1) * 0.04, 0, 0);
    }

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
