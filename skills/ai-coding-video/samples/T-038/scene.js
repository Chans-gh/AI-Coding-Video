// T-038 新闻更正与持续事件追踪：NASA JPL 旅行者一号遥测故障（2023-11-14 初报 → 2024-04-20/06-13 官方修复更新）新闻编辑部更正卡、红色 UPDATE 盖章与来源差异对照表
// 素材：数据（voyager_updates.json 公开事实记录）；旁白（新闻女声公开音色）；配乐 CC0
scene({
  id: 'T-038',
  name: '新闻更正与持续事件追踪',
  dur: 15,
  still: 9.8,
  dom: true,
  fonts: ['Noto Sans SC', 'Noto Serif SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const data = JSON.parse(await loadText('voyager_updates.json'));
    const vo = A.items.find(it => it.kind === '旁白') || {};
    const voAt = Number(vo.at || 0.35);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    STAGE.innerHTML = '';
    STAGE.style.background = '#f4f1ea';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#0f172a';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 56 : 34) * sc;

    // 报刊顶部通栏（NYT / Economist 编审更正风）
    const mast = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 26 : 44) * sc}px`,
        paddingBottom: `${12 * sc}px`, borderBottom: `${3 * sc}px solid #0f172a`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
      },
    });
    const mLeft = el('div', {}, mast);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#dc2626', letterSpacing: '0.1em' } }, mLeft, 'NEWSROOM CORRECTION & TRACKING LOG');
    el('div', { style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 30 : 27) * sc}px`, fontWeight: '900', marginTop: `${3 * sc}px` } }, mLeft, data.event);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#475569', fontWeight: '700' } }, mast, 'SOURCE: NASA JPL');

    // 主区域（左/上：初报档案卡 + 红色 UPDATE 盖章；右/下：官方事实更正对照表 + 改片日志）
    const main = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 116 : 162) * sc}px`, bottom: `${(LAND ? 132 : 206) * sc}px`,
        display: 'grid',
        gridTemplateColumns: LAND ? '0.92fr 1.08fr' : '1fr',
        gridTemplateRows: LAND ? '1fr' : '0.92fr 1.08fr',
        gap: `${22 * sc}px`,
      },
    });

    // 左侧：v1.0 初报档案卡 + 旅行者一号极简 SVG 遥测示意 + 盖章
    const v1Card = el('div', {
      style: {
        position: 'relative', borderRadius: `${16 * sc}px`, background: '#ffffff',
        border: '1.5px solid #cbd5e1', padding: `${(LAND ? 24 : 18) * sc}px`,
        boxShadow: `0 ${16 * sc}px ${44 * sc}px rgba(15,23,42,0.08)`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden',
      },
    }, main);
    const v1Head = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, v1Card);
    el('div', {
      style: {
        padding: `${4 * sc}px ${10 * sc}px`, borderRadius: `${6 * sc}px`,
        background: '#1e293b', color: '#fff', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${13 * sc}px`, fontWeight: '800',
      },
    }, v1Head, `${data.v1_initial.tag} · ${data.v1_initial.date}`);
    const v1Status = el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${12 * sc}px`, fontWeight: '800', color: '#dc2626' } }, v1Head, 'SIGNAL GARBLED');

    const v1Title = el('div', {
      style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 25 : 22) * sc}px`, fontWeight: '900', lineHeight: '1.38', color: '#0f172a', marginTop: `${10 * sc}px` },
    }, v1Card, data.v1_initial.headline);
    const v1Desc = el('div', { style: { fontSize: `${15 * sc}px`, color: '#475569', lineHeight: '1.6' } }, v1Card, `初报状态：${data.v1_initial.status}。${data.v1_initial.risk}。`);

    // 极简深空遥测波形 SVG（初报乱码红波 -> 更正后恢复清晰青绿脉冲波）
    const waveSvg = el('svg:svg', { viewBox: '0 0 500 100', style: { width: '100%', height: `${(LAND ? 92 : 70) * sc}px`, background: '#0f172a', borderRadius: `${10 * sc}px` } }, v1Card);
    const wavePath = el('svg:path', { d: 'M 0 50 L 500 50', fill: 'none', stroke: '#f43f5e', 'stroke-width': '3' }, waveSvg);
    const waveLbl = el('svg:text', { x: '16', y: '24', fill: '#fda4af', 'font-size': '13', 'font-family': 'JetBrains Mono', 'font-weight': '800' }, waveSvg, 'TELEMETRY: 010110110110... [UNREADABLE]');

    // 红色编审更正印章（5.1s 重击盖下）
    const stamp = el('div', {
      style: {
        position: 'absolute', right: `${22 * sc}px`, top: `${64 * sc}px`,
        padding: `${8 * sc}px ${16 * sc}px`, borderRadius: `${8 * sc}px`,
        border: `${4 * sc}px solid #dc2626`, color: '#dc2626',
        background: 'rgba(255,255,255,0.92)', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${(LAND ? 20 : 18) * sc}px`, fontWeight: '900', letterSpacing: '0.08em',
        transform: 'rotate(-11deg) scale(2.2)', opacity: '0',
      },
    }, v1Card, 'UPDATED · 已更正');

    // 右侧容器：0-5.4s 显示“追踪核查等待态”卡片（平衡构图），5.4s 后 v2.0 官方更正卡平滑覆盖
    const rightSlot = el('div', { style: { position: 'relative' } }, main);
    const waitCard = el('div', {
      style: {
        position: 'absolute', inset: '0', borderRadius: `${16 * sc}px`,
        background: 'rgba(15,23,42,0.04)', border: '2px dashed #94a3b8',
        padding: `${(LAND ? 28 : 20) * sc}px`, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: `${14 * sc}px`,
      },
    }, rightSlot);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${14 * sc}px`, fontWeight: '800', color: '#64748b', letterSpacing: '0.1em' } }, waitCard, 'TRACKING MONITOR · 持续核查中');
    el('div', { style: { fontFamily: '"Noto Serif SC", serif', fontSize: `${(LAND ? 26 : 22) * sc}px`, fontWeight: '900', color: '#334155' } }, waitCard, '等待 NASA JPL 官方工程诊断与更正结论…');
    const scanTrack = el('div', { style: { width: '72%', height: `${8 * sc}px`, borderRadius: '999px', background: '#cbd5e1', overflow: 'hidden' } }, waitCard);
    const scanBar = el('div', { style: { width: '35%', height: '100%', background: '#dc2626', borderRadius: '999px' } }, scanTrack);

    // 右侧：v2.0 官方事实更正对照表
    const v2Card = el('div', {
      style: {
        position: 'absolute', inset: '0',
        borderRadius: `${16 * sc}px`, background: '#0f172a', color: '#f8fafc',
        padding: `${(LAND ? 24 : 18) * sc}px`,
        boxShadow: `0 ${18 * sc}px ${50 * sc}px rgba(15,23,42,0.22)`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', opacity: '0',
      },
    }, rightSlot);
    const v2Top = el('div', {}, v2Card);
    el('div', {
      style: {
        display: 'inline-block', padding: `${4 * sc}px ${12 * sc}px`, borderRadius: `${6 * sc}px`,
        background: '#10b981', color: '#052e16', fontFamily: '"JetBrains Mono", monospace',
        fontSize: `${13 * sc}px`, fontWeight: '900',
      },
    }, v2Top, `${data.v2_correction.tag} · ${data.v2_correction.date} → 06-13`);
    el('div', { style: { fontSize: `${(LAND ? 23 : 20) * sc}px`, fontWeight: '900', marginTop: `${10 * sc}px`, lineHeight: '1.38' } }, v2Top, data.v2_correction.headline);

    const diffList = el('div', { style: { display: 'flex', flexDirection: 'column', gap: `${10 * sc}px`, margin: `${10 * sc}px 0` } }, v2Card);
    const diffRows = data.v2_correction.diff_rows.map(r => {
      const row = el('div', {
        style: {
          padding: `${10 * sc}px ${14 * sc}px`, borderRadius: `${10 * sc}px`,
          background: 'rgba(30,41,59,0.85)', border: '1px solid rgba(148,163,184,0.22)',
          opacity: '0', transform: 'translateX(18px)',
        },
      }, diffList);
      el('div', { style: { fontSize: `${12 * sc}px`, fontWeight: '800', color: '#38bdf8', fontFamily: '"JetBrains Mono", monospace' } }, row, r.field);
      const cmp = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${10 * sc}px`, marginTop: `${4 * sc}px`, fontSize: `${15 * sc}px`, flexWrap: 'wrap' } }, row);
      el('span', { style: { color: '#fda4af', textDecoration: 'line-through' } }, cmp, r.old);
      el('span', { style: { color: '#fbbf24', fontWeight: '900' } }, cmp, '→');
      el('span', { style: { color: '#6ee7b7', fontWeight: '800' } }, cmp, r.new);
      return row;
    });

    el('div', {
      style: {
        padding: `${10 * sc}px ${14 * sc}px`, borderRadius: `${10 * sc}px`,
        background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.35)',
        fontSize: `${13 * sc}px`, color: '#bae6fd', fontWeight: '600',
      },
    }, v2Card, `✎ ${data.v2_correction.edit_log}`);

    // 底部高对比度字幕条
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: '#0f172a', color: '#f8fafc',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center',
        boxShadow: `0 ${12 * sc}px ${30 * sc}px rgba(15,23,42,0.22)`,
      },
    });

    this.ctx = { main, v1Card, v1Title, v1Status, wavePath, waveLbl, stamp, scanBar, v2Card, diffRows, capBar, voLines };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    const upd = t >= 5.1;
    // 连续微动镜头与等待态扫描条，确保每帧充满编辑室动感
    s.main.style.transform = `scale(${(1.0 + 0.015 * Math.sin(t * 0.52)).toFixed(4)}) translateX(${(Math.sin(t * 0.4) * 5).toFixed(1)}px)`;
    s.scanBar.style.marginLeft = `${(((t * 42) % 65)).toFixed(1)}%`;

    // 实时动态遥测波形（初报杂乱方波 -> 5.1s 后恢复平滑正弦健康遥测波）
    let d = '';
    for (let x = 0; x <= 500; x += 10) {
      const y = upd
        ? 50 + Math.sin((x * 0.05) - t * 6.5) * 24
        : 50 + (Math.sin(x * 0.4 + t * 18) > 0 ? 28 : -28) * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.13 + t * 7)));
      d += (x === 0 ? `M ${x} ${y.toFixed(1)}` : ` L ${x} ${y.toFixed(1)}`);
    }
    s.wavePath.setAttribute('d', d);
    s.wavePath.setAttribute('stroke', upd ? '#34d399' : '#f43f5e');
    s.waveLbl.setAttribute('fill', upd ? '#6ee7b7' : '#fda4af');
    s.waveLbl.textContent = upd ? 'TELEMETRY: ENGINEERING & 4 SCIENCE INSTRUMENTS NOMINAL ✓' : 'TELEMETRY: 010110110110... [UNREADABLE]';

    // 5.1s 红色盖章重击落地 + 划掉初报过期标题
    const sp = eOutCubic(clamp((t - 5.1) / 0.38, 0, 1));
    s.stamp.style.opacity = String(sp);
    s.stamp.style.transform = `rotate(-11deg) scale(${(2.1 - sp * 1.1).toFixed(3)})`;
    s.v1Title.style.textDecoration = sp > 0.5 ? 'line-through' : 'none';
    s.v1Title.style.opacity = String(1 - sp * 0.38);
    s.v1Status.textContent = sp > 0.5 ? 'SUPERSEDED BY v2.0' : 'SIGNAL GARBLED';

    // 右侧 v2.0 更正卡滑入
    const v2p = eInOutCubic(clamp((t - 5.4) / 0.65, 0, 1));
    s.v2Card.style.opacity = String(v2p);
    s.v2Card.style.transform = `translateY(${((1 - v2p) * 22).toFixed(1)}px)`;

    // 三条事实差异逐行弹出
    s.diffRows.forEach((row, i) => {
      const rp = eOutCubic(clamp((t - (6.4 + i * 1.1)) / 0.55, 0, 1));
      row.style.opacity = String(rp);
      row.style.transform = `translateX(${((1 - rp) * 18).toFixed(1)}px)`;
    });

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
