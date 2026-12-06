// G-037 活动宣传与会后回顾双版联展：前半段（0-7.5s）会前报名宣传版（动态日程卡、三轨议程、时间地点）；后半段（7.5-15s）会后回顾版（三张统一影调活动示意画面 + 成果数据），全程明确标注「AI 示意画面 · 非真实拍摄现场」
// 素材：生图（会场 / 工作坊 / 展台三张示意画面）；语音合成（活力少女公开音色）；配乐 CC0
scene({
  id: 'G-037',
  name: '活动宣传与会后回顾双版联展',
  dur: 15,
  still: 9.8,
  dom: true,
  fonts: ['Noto Sans SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const [imgStage, imgWork, imgDemo] = await Promise.all([
      loadImage('recap_stage.jpg'),
      loadImage('recap_workshop.jpg'),
      loadImage('recap_demo.jpg'),
    ]);
    const vo = A.items.find(it => it.kind === '语音合成') || {};
    const voAt = Number(vo.at || 0.35);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    function drawCover(ctx, src, cw, ch, zoom, dx, dy) {
      const sw = src.naturalWidth || 1280, sh = src.naturalHeight || 720;
      const scale = Math.max(cw / sw, ch / sh) * zoom;
      const dw = sw * scale, dh = sh * scale;
      ctx.drawImage(src, (cw - dw) / 2 + dx, (ch - dh) / 2 + dy, dw, dh);
    }

    STAGE.innerHTML = '';
    STAGE.style.background = 'radial-gradient(circle at 80% 15%, #2b1d5e 0%, #0e1024 55%, #070814 100%)';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 56 : 34) * sc;

    // 顶部双阶段切换标
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 28 : 46) * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start',
        gap: `${10 * sc}px`, zIndex: '30',
      },
    });
    const phaseTabs = el('div', { style: { display: 'flex', gap: `${10 * sc}px` } }, topBar);
    const tabA = el('div', {
      style: {
        padding: `${6 * sc}px ${16 * sc}px`, borderRadius: '999px',
        background: '#7c3aed', color: '#fff', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${14 * sc}px`, fontWeight: '800',
      },
    }, phaseTabs, 'PART A · 会前报名宣传');
    const tabB = el('div', {
      style: {
        padding: `${6 * sc}px ${16 * sc}px`, borderRadius: '999px',
        background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(148,163,184,0.3)',
        color: '#94a3b8', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${14 * sc}px`, fontWeight: '800',
      },
    }, phaseTabs, 'PART B · 会后现场回顾');

    const aiBadge = el('div', {
      style: {
        padding: `${5 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(245,158,11,0.18)', border: '1px solid rgba(245,158,11,0.55)',
        fontSize: `${13 * sc}px`, fontWeight: '800', color: '#fde68a',
      },
    }, topBar, 'AI 示意画面 · 非真实拍摄现场');

    // ---- PART A (0-7.5s)：会前报名宣传动效海报 ----
    const partA = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 98 : 158) * sc}px`, bottom: `${(LAND ? 130 : 206) * sc}px`,
        display: 'grid',
        gridTemplateColumns: LAND ? '1.05fr 0.95fr' : '1fr',
        gap: `${24 * sc}px`, alignItems: 'center', zIndex: '15',
      },
    });
    const promoLeft = el('div', {}, partA);
    el('div', {
      style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${15 * sc}px`, fontWeight: '800', color: '#a78bfa', letterSpacing: '0.12em' },
    }, promoLeft, '2026.10.18 · SHANGHAI · OPEN REGISTRATION');
    el('div', {
      style: { fontSize: `${(LAND ? 46 : 38) * sc}px`, fontWeight: '900', lineHeight: '1.22', marginTop: `${10 * sc}px`, whiteSpace: 'pre-line', background: 'linear-gradient(90deg, #fff, #c4b5fd, #38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
    }, promoLeft, '开放代码影像日\nOpen Code Video Day');
    el('div', {
      style: { fontSize: `${18 * sc}px`, color: '#cbd5e1', marginTop: `${14 * sc}px`, lineHeight: '1.6' },
    }, promoLeft, '用代码与生成模型重构视频生产管线 · 全天 3 轨议程 + 实战工作坊 + 开源作品展');
    el('div', {
      style: {
        display: 'inline-flex', alignItems: 'center', gap: `${12 * sc}px`, marginTop: `${22 * sc}px`,
        padding: `${12 * sc}px ${22 * sc}px`, borderRadius: `${12 * sc}px`,
        background: 'linear-gradient(90deg, #7c3aed, #2563eb)', color: '#fff',
        fontSize: `${18 * sc}px`, fontWeight: '900', boxShadow: '0 14px 36px rgba(124,58,237,0.45)',
      },
    }, promoLeft, '立即锁定免费席位 → 10 月 18 日 09:30');

    const agendaCol = el('div', { style: { display: 'flex', flexDirection: 'column', gap: `${14 * sc}px` } }, partA);
    const tracks = [
      { tm: '09:30', t: '主会场 Keynote · 代码驱动视频工作流', d: '模板工程、确定性渲染与多画幅自适应架构' },
      { tm: '13:30', t: '实战工作坊 · 15 分钟写出可复验数据片', d: 'CSV / JSON 热更新与自动化质检实操' },
      { tm: '16:00', t: '开源展台 · 40+ 创作者作品现场体验', d: '短剧、动漫、科学动画与三维引擎联合演示' },
    ];
    const trackCards = tracks.map(tr => {
      const c = el('div', {
        style: {
          padding: `${16 * sc}px ${20 * sc}px`, borderRadius: `${16 * sc}px`,
          background: 'rgba(15,23,42,0.85)', border: '1.5px solid rgba(167,139,250,0.35)',
          opacity: '0', transform: 'translateX(26px)',
        },
      }, agendaCol);
      el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#38bdf8' } }, c, tr.tm);
      el('div', { style: { fontSize: `${19 * sc}px`, fontWeight: '800', color: '#fff', marginTop: `${4 * sc}px` } }, c, tr.t);
      el('div', { style: { fontSize: `${14 * sc}px`, color: '#94a3b8', marginTop: `${4 * sc}px` } }, c, tr.d);
      return c;
    });

    // ---- PART B (7.5-15.0s)：会后现场回顾画廊（清晰标注 AI 示意画面） ----
    const partB = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 94 : 156) * sc}px`, bottom: `${(LAND ? 128 : 204) * sc}px`,
        borderRadius: `${22 * sc}px`, overflow: 'hidden',
        border: '1.5px solid rgba(56,189,248,0.45)',
        boxShadow: `0 ${26 * sc}px ${70 * sc}px rgba(0,0,0,0.6)`,
        opacity: '0', zIndex: '20',
      },
    });
    const cw = LAND ? 1280 : 720, ch = LAND ? 680 : 940;
    const rcan = el('canvas', { width: String(cw), height: String(ch), style: { width: '100%', height: '100%', display: 'block' } }, partB);
    const rctx = rcan.getContext('2d');
    el('div', {
      style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg, rgba(7,8,20,0.2) 0%, rgba(7,8,20,0.84) 100%)' },
    }, partB);

    const recapInfo = el('div', {
      style: {
        position: 'absolute', left: `${28 * sc}px`, right: `${28 * sc}px`, bottom: `${24 * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'flex-end' : 'flex-start', gap: `${14 * sc}px`,
      },
    }, partB);
    const rText = el('div', {}, recapInfo);
    const rSubTag = el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#38bdf8' } }, rText, 'RECAP 01 / 03 · MAIN KEYNOTE');
    const rTitle = el('div', { style: { fontSize: `${(LAND ? 34 : 28) * sc}px`, fontWeight: '900', marginTop: `${4 * sc}px` } }, rText, '主会场主题分享 · 满座开讲');

    const statRow = el('div', { style: { display: 'flex', gap: `${12 * sc}px` } }, recapInfo);
    [['520+', '现场创作者（模拟）'], ['46 件', '开源影像作品'], ['98%', '满意度反馈']].forEach(([v, k]) => {
      const b = el('div', {
        style: {
          padding: `${10 * sc}px ${16 * sc}px`, borderRadius: `${12 * sc}px`,
          background: 'rgba(9,14,26,0.82)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.18)',
        },
      }, statRow);
      el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${(LAND ? 24 : 20) * sc}px`, fontWeight: '900', color: '#fde047' } }, b, v);
      el('div', { style: { fontSize: `${12 * sc}px`, color: '#cbd5e1' } }, b, k);
    });

    // 底部字幕
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(9,14,28,0.9)', border: '1px solid rgba(148,163,184,0.26)',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc', zIndex: '30',
      },
    });

    this.ctx = {
      imgStage, imgWork, imgDemo, rctx, cw, ch, drawCover,
      tabA, tabB, partA, partB, promoLeft, trackCards, rSubTag, rTitle, capBar, voLines,
    };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    const isB = t >= 7.5;
    const sw = eInOutCubic(clamp((t - 7.25) / 0.5, 0, 1));

    s.tabA.style.background = isB ? 'rgba(15,23,42,0.75)' : '#7c3aed';
    s.tabA.style.color = isB ? '#94a3b8' : '#ffffff';
    s.tabB.style.background = isB ? '#0284c7' : 'rgba(15,23,42,0.75)';
    s.tabB.style.color = isB ? '#ffffff' : '#94a3b8';

    s.partA.style.opacity = String(1 - sw);
    s.partB.style.opacity = String(sw);

    // Part A 动效：左侧呼吸微缩放 + 右侧三条日程依次弹入
    s.promoLeft.style.transform = `translateY(${(Math.sin(t * 1.1) * 4).toFixed(1)}px)`;
    s.trackCards.forEach((c, idx) => {
      const p = eOutCubic(clamp((t - (0.7 + idx * 0.65)) / 0.55, 0, 1));
      c.style.opacity = String(p);
      c.style.transform = `translateX(${((1 - p) * 26).toFixed(1)}px)`;
    });

    // Part B 动效：三张统一影调活动示意画面每 2.5s 平滑接力推进
    if (sw > 0.01) {
      const lt = Math.max(0, t - 7.5);
      const idx = lt < 2.5 ? 0 : (lt < 5.0 ? 1 : 2);
      const localP = clamp((lt - idx * 2.5) / 2.5, 0, 1);
      const imgs = [s.imgStage, s.imgWork, s.imgDemo];
      const meta = [
        ['RECAP 01 / 03 · MAIN KEYNOTE', '主会场主题分享 · 520 位开发者齐聚'],
        ['RECAP 02 / 03 · HANDS-ON WORKSHOP', '实战工作坊 · 现场跑通自动化数据短片'],
        ['RECAP 03 / 03 · CREATOR DEMO GALLERY', '开源展台 · 46 件生成影像作品互动体验'],
      ];
      s.rctx.clearRect(0, 0, s.cw, s.ch);
      s.drawCover(s.rctx, imgs[idx], s.cw, s.ch, 1.02 + localP * 0.09, (idx % 2 === 0 ? -1 : 1) * localP * 20, 0);
      s.rSubTag.textContent = meta[idx][0];
      s.rTitle.textContent = meta[idx][1];
    }

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
