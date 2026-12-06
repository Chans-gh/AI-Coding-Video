// T-039 企业岗位 SOP 操作与纠错培训：真实录制的 ReleaseGate 控制台操作画面 + 四步标准核查清单 + 红绿正反操作对照（严禁跳过 Diff 校验 --force 推送）
// 素材：录屏（sop_console.mp4 真实 Playwright 交互录制）；数据（sop_steps.json）；旁白（公开音色）；配乐 CC0
scene({
  id: 'T-039',
  name: '企业岗位 SOP 操作与纠错培训',
  dur: 15,
  still: 9.8,
  dom: true,
  fonts: ['Noto Sans SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const [sopTxt, vid] = await Promise.all([
      loadText('sop_steps.json'),
      loadVideo('sop_console.mp4'),
    ]);
    const sop = JSON.parse(sopTxt);
    const vo = A.items.find(it => it.kind === '旁白') || {};
    const voAt = Number(vo.at || 0.35);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    STAGE.innerHTML = '';
    STAGE.style.background = 'radial-gradient(circle at 18% 15%, #162442 0%, #090e1a 56%, #050811 100%)';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 50 : 32) * sc;
    // 顶部 SOP 标识栏
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 26 : 44) * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start',
        gap: `${8 * sc}px`, zIndex: '25',
      },
    });
    const tl = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${12 * sc}px` } }, topBar);
    el('div', {
      style: {
        padding: `${5 * sc}px ${12 * sc}px`, borderRadius: `${7 * sc}px`,
        background: '#10b981', color: '#052e16', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${14 * sc}px`, fontWeight: '900',
      },
    }, tl, `${sop.sop_id} · ${sop.version}`);
    el('div', { style: { fontSize: `${(LAND ? 24 : 23) * sc}px`, fontWeight: '900' } }, tl, sop.title);
    el('div', {
      style: {
        padding: `${5 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(56,189,248,0.14)', border: '1px solid rgba(56,189,248,0.4)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#7dd3fc', fontWeight: '700',
      },
    }, topBar, 'CONFIG-DRIVEN SOP · 可按制度更新重渲');

    // 主工作台：左/上 真实录屏窗口；右/下 步骤清单 & 红绿正反对照
    const main = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 92 : 152) * sc}px`, bottom: `${(LAND ? 128 : 202) * sc}px`,
        display: 'grid',
        gridTemplateColumns: LAND ? '1.22fr 0.78fr' : '1fr',
        gridTemplateRows: LAND ? '1fr' : '0.96fr 1.04fr',
        gap: `${20 * sc}px`,
      },
    });

    // 真实录屏卡片
    const scrCard = el('div', {
      style: {
        position: 'relative', borderRadius: `${18 * sc}px`, overflow: 'hidden',
        background: '#070b14', border: '1.5px solid rgba(148,163,184,0.3)',
        boxShadow: `0 ${24 * sc}px ${64 * sc}px rgba(0,0,0,0.58)`,
      },
    }, main);
    const vcan = el('canvas', {
      width: '960', height: '540',
      style: { width: '100%', height: '100%', objectFit: 'contain', background: '#0a0f1d', display: 'block', transformOrigin: 'center center' },
    }, scrCard);
    const vctx = vcan.getContext('2d');
    const modeTag = el('div', {
      style: {
        position: 'absolute', right: `${16 * sc}px`, top: `${14 * sc}px`,
        padding: `${5 * sc}px ${12 * sc}px`, borderRadius: '999px',
        background: 'rgba(16,185,129,0.22)', border: '1px solid #10b981',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#6ee7b7',
      },
    }, scrCard, '● LIVE SCREEN RECORDING');

    // 右/下：步骤清单 + 正反对照卡
    const side = el('div', {
      style: {
        borderRadius: `${18 * sc}px`,
        background: 'linear-gradient(160deg, rgba(16,25,46,0.95), rgba(9,14,26,0.96))',
        border: '1.5px solid rgba(148,163,184,0.25)', padding: `${(LAND ? 20 : 16) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: `${10 * sc}px`,
        position: 'relative', overflow: 'hidden',
      },
    }, main);

    // 视图 A (0-8.2s)：四步标准清单
    const listView = el('div', { style: { display: 'flex', flexDirection: 'column', gap: `${10 * sc}px`, flex: '1', justifyContent: 'center' } }, side);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#38bdf8', fontWeight: '800' } }, listView, '4-STEP VERIFICATION CHECKLIST');
    const stepCards = sop.steps.map(st => {
      const c = el('div', {
        style: {
          padding: `${11 * sc}px ${14 * sc}px`, borderRadius: `${12 * sc}px`,
          background: 'rgba(15,23,42,0.8)', border: '1.5px solid rgba(148,163,184,0.22)',
          display: 'flex', alignItems: 'center', gap: `${12 * sc}px`,
        },
      }, listView);
      const badge = el('div', {
        style: {
          width: `${34 * sc}px`, height: `${34 * sc}px`, borderRadius: `${8 * sc}px`,
          background: '#1e293b', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: '"JetBrains Mono", monospace', fontSize: `${14 * sc}px`, fontWeight: '900', flexShrink: '0',
        },
      }, c, st.n);
      const tx = el('div', {}, c);
      el('div', { style: { fontSize: `${17 * sc}px`, fontWeight: '800', color: '#f8fafc' } }, tx, st.name);
      el('div', { style: { fontSize: `${12 * sc}px`, color: '#94a3b8', marginTop: `${2 * sc}px`, fontFamily: '"JetBrains Mono", monospace' } }, tx, `✓ ${st.check}`);
      return { c, badge };
    });

    // 视图 B (8.2-15.0s)：红绿正反操作对照
    const cmpView = el('div', {
      style: {
        position: 'absolute', inset: `${(LAND ? 20 : 16) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: `${14 * sc}px`,
        opacity: '0', pointerEvents: 'none',
      },
    }, side);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#fbbf24', fontWeight: '800' } }, cmpView, 'ANTI-PATTERN VS STANDARD SOP');
    const wrongBox = el('div', {
      style: {
        padding: `${16 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(244,63,94,0.16)', border: '1.5px solid #f43f5e',
      },
    }, cmpView);
    el('div', { style: { fontSize: `${15 * sc}px`, fontWeight: '900', color: '#fda4af' } }, wrongBox, '✗ 错误示范（严禁操作）');
    el('div', { style: { fontSize: `${18 * sc}px`, fontWeight: '800', color: '#fff', marginTop: `${6 * sc}px` } }, wrongBox, sop.wrong_case.action);
    el('div', { style: { fontSize: `${14 * sc}px`, color: '#fecdd3', marginTop: `${4 * sc}px` } }, wrongBox, `后果：${sop.wrong_case.result}`);

    const rightBox = el('div', {
      style: {
        padding: `${16 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(16,185,129,0.16)', border: '1.5px solid #10b981',
      },
    }, cmpView);
    el('div', { style: { fontSize: `${15 * sc}px`, fontWeight: '900', color: '#6ee7b7' } }, rightBox, '✓ 合规标准动作');
    el('div', { style: { fontSize: `${18 * sc}px`, fontWeight: '800', color: '#fff', marginTop: `${6 * sc}px` } }, rightBox, sop.right_case.action);
    el('div', { style: { fontSize: `${14 * sc}px`, color: '#a7f3d0', marginTop: `${4 * sc}px` } }, rightBox, `结果：${sop.right_case.result}`);

    // 底部字幕
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(9,14,28,0.9)', border: '1px solid rgba(148,163,184,0.25)',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc',
      },
    });

    this.ctx = { main, vid, vcan, vctx, modeTag, listView, stepCards, cmpView, scrCard, capBar, voLines };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    s.main.style.transform = `scale(${(1.0 + 0.018 * Math.sin(t * 0.58)).toFixed(4)}) translateY(${(Math.cos(t * 0.45) * 4).toFixed(1)}px)`;
    // 将 10s 录屏优雅映射到 15s 节奏（0-8.2s 演示步骤 1-4，8.2-15s 聚焦违规拦截与合规对照）
    const vt = t < 8.2 ? (t / 8.2) * 7.6 : 7.6 + ((t - 8.2) / 6.8) * 2.3;
    const f = await videoAt(s.vid, vt, { mode: 'clamp' });
    s.vctx.clearRect(0, 0, 960, 540);
    s.vctx.drawImage(f, 0, 0, 960, 540);
    s.vcan.style.transform = `scale(${(1.0 + 0.03 * Math.sin(t * 0.6)).toFixed(4)})`;

    const isErr = t >= 8.2;
    s.scrCard.style.borderColor = isErr ? 'rgba(244,63,94,0.7)' : 'rgba(56,189,248,0.45)';
    s.modeTag.textContent = isErr ? '⚠ VIOLATION BLOCKED · 502 DRIFT' : '● LIVE SOP RECORDING';
    s.modeTag.style.background = isErr ? 'rgba(244,63,94,0.25)' : 'rgba(16,185,129,0.22)';
    s.modeTag.style.borderColor = isErr ? '#f43f5e' : '#10b981';
    s.modeTag.style.color = isErr ? '#fda4af' : '#6ee7b7';

    const sw = eInOutCubic(clamp((t - 8.1) / 0.55, 0, 1));
    s.listView.style.opacity = String(1 - sw);
    s.cmpView.style.opacity = String(sw);

    // 步骤 1-4 依次点亮完成
    s.stepCards.forEach((scard, idx) => {
      const done = t >= (1.5 + idx * 1.55);
      scard.c.style.borderColor = done ? '#10b981' : 'rgba(148,163,184,0.22)';
      scard.c.style.background = done ? 'rgba(16,185,129,0.14)' : 'rgba(15,23,42,0.8)';
      scard.badge.style.background = done ? '#10b981' : '#1e293b';
      scard.badge.style.color = done ? '#052e16' : '#94a3b8';
      scard.badge.textContent = done ? '✓' : `0${idx + 1}`;
    });

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
