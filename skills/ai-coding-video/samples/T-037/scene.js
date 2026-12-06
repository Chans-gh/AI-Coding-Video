// T-037 研究报告与制度文档转视频：真实多页开放研究简报（p.1 摘要结论 + p.2 表 3-1 依据）三维纸面运镜，演示原文修订 v1.0 (-28%) → v1.1 (-34%) 后画面标注与结论卡自动同步刷新
// 素材：照片（简报第 1/2 页渲染扫描图）；数据（report_meta.json 坐标与修订元数据）；旁白（公开音色）；配乐 CC0
scene({
  id: 'T-037',
  name: '研究报告与制度文档转视频',
  dur: 15,
  still: 10.2,
  dom: true,
  fonts: ['Noto Sans SC', 'Noto Serif SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const [metaTxt] = await Promise.all([
      loadText('report_meta.json'),
      loadImage('report_p1.jpg'),
      loadImage('report_p2.jpg'),
    ]);
    const meta = JSON.parse(metaTxt);
    const vo = A.items.find(it => it.kind === '旁白') || {};
    const voAt = Number(vo.at || 0.35);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    STAGE.innerHTML = '';
    STAGE.style.background = 'radial-gradient(circle at 20% 20%, #1c273d 0%, #0d1322 58%, #070b14 100%)';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 54 : 34) * sc;
    // 顶部文档溯源条
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 28 : 44) * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start',
        gap: `${10 * sc}px`, zIndex: '25',
      },
    });
    const tl = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${12 * sc}px` } }, topBar);
    const pgBadge = el('div', {
      style: {
        padding: `${5 * sc}px ${14 * sc}px`, borderRadius: `${8 * sc}px`,
        background: '#2563eb', color: '#fff', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${14 * sc}px`, fontWeight: '800',
      },
    }, tl, 'DOC · PAGE 1 / 2');
    el('div', { style: { fontSize: `${(LAND ? 22 : 21) * sc}px`, fontWeight: '900' } }, tl, meta.title);
    const verBadge = el('div', {
      style: {
        padding: `${5 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(15,23,42,0.86)', border: '1px solid rgba(148,163,184,0.35)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#cbd5e1',
      },
    }, topBar, 'REVISION v1.0 · BASELINE');

    // 主舞台：左/上为真实文档纸面 3D 视窗，右/下为结构化摘录与修订同步侧栏
    const mainWrap = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 94 : 156) * sc}px`, bottom: `${(LAND ? 130 : 206) * sc}px`,
        display: 'grid',
        gridTemplateColumns: LAND ? '1.08fr 0.92fr' : '1fr',
        gridTemplateRows: LAND ? '1fr' : '1.15fr 0.85fr',
        gap: `${22 * sc}px`,
      },
    });

    // 文档三维纸面盒
    const docStage = el('div', {
      style: {
        position: 'relative', borderRadius: `${20 * sc}px`, overflow: 'hidden',
        background: 'linear-gradient(145deg, #162033, #0b1120)',
        border: '1.5px solid rgba(148,163,184,0.25)', perspective: '1300px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      },
    }, mainWrap);

    const paper = el('div', {
      style: {
        position: 'relative',
        height: LAND ? '92%' : '92%',
        aspectRatio: '3 / 4',
        borderRadius: `${8 * sc}px`, overflow: 'hidden',
        boxShadow: `0 ${26 * sc}px ${64 * sc}px rgba(0,0,0,0.65)`,
        background: '#fffdf9',
      },
    }, docStage);

    const imgP1 = el('img', {
      src: asset('report_p1.jpg'),
      style: { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover' },
    }, paper);
    const imgP2 = el('img', {
      src: asset('report_p2.jpg'),
      style: { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', opacity: '0' },
    }, paper);

    // 真实坐标荧光高亮框（对齐 report_meta.json 提取的精确坐标）
    function makeHL(b, color) {
      return el('div', {
        style: {
          position: 'absolute',
          left: `${b.x * 100}%`, top: `${b.y * 100}%`,
          width: `${b.w * 100}%`, height: `${b.h * 100}%`,
          background: color, border: '3px solid #f59e0b', borderRadius: '6px',
          boxShadow: '0 0 24px rgba(245,158,11,0.55)',
          transformOrigin: 'left center', transform: 'scaleX(0)', opacity: '0',
        },
      }, paper);
    }
    const hlP1 = makeHL(meta.boxes.p1_key, 'rgba(250, 204, 21, 0.24)');
    const hlP2 = makeHL(meta.boxes.p2_row, 'rgba(56, 189, 248, 0.28)');

    // 右/下 结构化摘要与修订同步卡片区
    const side = el('div', {
      style: {
        borderRadius: `${20 * sc}px`,
        background: 'linear-gradient(160deg, rgba(16,25,46,0.95), rgba(9,14,26,0.96))',
        border: '1.5px solid rgba(56,189,248,0.3)',
        padding: `${(LAND ? 26 : 18) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: `${12 * sc}px`,
      },
    }, mainWrap);

    const card1 = el('div', {
      style: {
        padding: `${16 * sc}px ${18 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(30,41,59,0.72)', border: '1px solid rgba(148,163,184,0.22)',
      },
    }, side);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${12 * sc}px`, color: '#38bdf8', fontWeight: '800' } }, card1, 'CITATION · P.1 §1.1 核心结论');
    el('div', { style: { fontSize: `${(LAND ? 20 : 18) * sc}px`, fontWeight: '800', marginTop: `${6 * sc}px`, lineHeight: '1.45' } }, card1, '引入自动化 Diff 门禁与 5% 灰度后，生产变更回滚率显著下降，MTTR 缩短至 11 分钟。');

    // 修订同步对照卡（8.8s 触发 v1.0 -28% -> v1.1 -34% 动画）
    const diffCard = el('div', {
      style: {
        padding: `${16 * sc}px ${18 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(15,23,42,0.88)', border: '1.5px solid rgba(245,158,11,0.45)',
      },
    }, side);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${12 * sc}px`, color: '#fbbf24', fontWeight: '800' } }, diffCard, 'SYNC DIFF · P.2 表 3-1 原文修订联动');
    const diffRow = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${14 * sc}px`, marginTop: `${10 * sc}px` } }, diffCard);
    const oldVal = el('div', {
      style: {
        padding: `${8 * sc}px ${14 * sc}px`, borderRadius: `${10 * sc}px`,
        background: 'rgba(244,63,94,0.16)', border: '1px solid rgba(244,63,94,0.45)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${(LAND ? 22 : 19) * sc}px`, fontWeight: '900', color: '#fda4af',
      },
    }, diffRow, 'v1.0: -28%');
    el('div', { style: { fontSize: `${22 * sc}px`, color: '#fbbf24', fontWeight: '900' } }, diffRow, '→');
    const newVal = el('div', {
      style: {
        padding: `${8 * sc}px ${14 * sc}px`, borderRadius: `${10 * sc}px`,
        background: 'rgba(16,185,129,0.2)', border: '1.5px solid #10b981',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${(LAND ? 24 : 21) * sc}px`, fontWeight: '900', color: '#6ee7b7',
        opacity: '0.25',
      },
    }, diffRow, 'v1.1: -34% ✓');
    const diffNote = el('div', { style: { fontSize: `${13 * sc}px`, color: '#cbd5e1', marginTop: `${8 * sc}px` } }, diffCard, '补全大促样本口径后，文档坐标高亮与视频数字自动同步刷新');

    // 边界声明卡
    const boundCard = el('div', {
      style: {
        padding: `${12 * sc}px ${16 * sc}px`, borderRadius: `${12 * sc}px`,
        background: 'rgba(15,23,42,0.65)', border: '1px dashed rgba(148,163,184,0.35)',
        fontSize: `${13 * sc}px`, color: '#94a3b8', lineHeight: '1.5',
      },
    }, side, '适用边界：脱敏模拟基线数据（ORB-2026-012），高合规生产发布仍需人工双签审批。');

    // 底部字幕
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(9,14,28,0.9)', border: '1px solid rgba(148,163,184,0.25)',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc',
      },
    });

    this.ctx = { pgBadge, verBadge, paper, imgP1, imgP2, hlP1, hlP2, oldVal, newVal, diffCard, capBar, voLines };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    const isP2 = t >= 5.5;
    const flipP = eInOutCubic(clamp((t - 5.1) / 0.8, 0, 1));
    const camZoom = isP2 ? (1.03 + clamp((t - 5.5) / 9.5, 0, 1) * 0.08) : (1.0 + clamp(t / 5.5, 0, 1) * 0.09);
    const ry = -6 + Math.sin(t * 0.55) * 3.5 + Math.sin(flipP * Math.PI) * 26;
    const rx = 2.5 + Math.cos(t * 0.4) * 1.6;
    s.paper.style.transform = `scale(${camZoom.toFixed(4)}) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;

    s.imgP1.style.opacity = String(1 - flipP);
    s.imgP2.style.opacity = String(flipP);
    s.pgBadge.textContent = isP2 ? 'DOC · PAGE 2 / 2 · 表 3-1' : 'DOC · PAGE 1 / 2 · §1.1';

    // p.1 高亮框（1.8-5.1s）
    const h1 = eOutCubic(clamp((t - 1.8) / 0.55, 0, 1)) * (1 - flipP);
    s.hlP1.style.opacity = String(h1 > 0.02 ? 1 : 0);
    s.hlP1.style.transform = `scaleX(${h1.toFixed(3)})`;

    // p.2 表格行高亮（6.2s 起）
    const h2 = eOutCubic(clamp((t - 6.2) / 0.55, 0, 1)) * flipP;
    s.hlP2.style.opacity = String(h2 > 0.02 ? 1 : 0);
    s.hlP2.style.transform = `scaleX(${h2.toFixed(3)})`;

    // v1.0 -> v1.1 修订同步（9.0s 触发）
    const rev = eInOutCubic(clamp((t - 8.9) / 0.6, 0, 1));
    s.oldVal.style.textDecoration = rev > 0.3 ? 'line-through' : 'none';
    s.oldVal.style.opacity = String(1 - rev * 0.45);
    s.newVal.style.opacity = String(0.25 + rev * 0.75);
    s.newVal.style.transform = `scale(${(0.95 + rev * 0.08).toFixed(3)})`;
    s.verBadge.textContent = rev > 0.4 ? 'REVISION v1.1 · SYNCED ✓' : 'REVISION v1.0 · BASELINE';
    s.verBadge.style.borderColor = rev > 0.4 ? '#10b981' : 'rgba(148,163,184,0.35)';
    s.verBadge.style.color = rev > 0.4 ? '#6ee7b7' : '#cbd5e1';

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
