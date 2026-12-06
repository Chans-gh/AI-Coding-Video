// T-036 个性化年度报告批量生成：同一套参数化模板驱动两组匿名模拟个人数据（林微 · 晨光读者 vs 陈默 · 代码夜行者），实时重绘 52 周×7 天热力图、指标卡与成就徽章，并标注匿名脱敏与隐私边界
// 素材：数据（users_annual.json 模拟个人行为集）；旁白（公开音色）；配乐 CC0
scene({
  id: 'T-036',
  name: '个性化年度报告批量生成',
  dur: 15,
  still: 9.8,
  dom: true,
  fonts: ['Noto Sans SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const A = await loadAssets();
    const data = JSON.parse(await loadText('users_annual.json'));
    const vo = A.items.find(it => it.kind === '旁白') || {};
    const voAt = Number(vo.at || 0.4);
    const voLines = (vo.lines || []).map(l => ({ t0: voAt + l.t0, t1: voAt + l.t1, text: l.text }));

    STAGE.innerHTML = '';
    STAGE.style.background = '#090e1a';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const bgGlow = el('div', {
      style: {
        position: 'absolute', inset: '0', pointerEvents: 'none',
        background: 'radial-gradient(circle at 22% 18%, rgba(249,115,22,0.22), transparent 55%), radial-gradient(circle at 80% 82%, rgba(16,185,129,0.18), transparent 55%)',
      },
    });

    const padX = (LAND ? 56 : 34) * sc;
    // 顶部批量管线状态栏
    const topBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 30 : 46) * sc}px`,
        display: 'flex', flexDirection: LAND ? 'row' : 'column',
        justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start',
        gap: `${10 * sc}px`, zIndex: '20',
      },
    });
    const tLeft = el('div', { style: { display: 'flex', alignItems: 'center', gap: `${12 * sc}px` } }, topBar);
    el('div', {
      style: {
        padding: `${6 * sc}px ${14 * sc}px`, borderRadius: `${8 * sc}px`,
        background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${14 * sc}px`, fontWeight: '800', color: '#f8fafc',
      },
    }, tLeft, 'BATCH TEMPLATE · 1 → N');
    el('div', { style: { fontSize: `${(LAND ? 24 : 23) * sc}px`, fontWeight: '900' } }, tLeft, '个性化年度报告批量生成');

    const userTabs = el('div', { style: { display: 'flex', gap: `${10 * sc}px`, alignItems: 'center' } }, topBar);
    const tabEls = data.profiles.map(p => el('div', {
      style: {
        padding: `${6 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(148,163,184,0.3)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#94a3b8',
      },
    }, userTabs, `${p.id} · ${p.alias.split(' · ')[0]}`));

    // 主三维舞台容器
    const stage3d = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 104 : 162) * sc}px`, bottom: `${(LAND ? 136 : 210) * sc}px`,
        perspective: '1400px',
      },
    });

    const card = el('div', {
      style: {
        position: 'absolute', inset: '0', borderRadius: `${24 * sc}px`,
        background: 'linear-gradient(155deg, rgba(19, 27, 46, 0.94), rgba(9, 14, 26, 0.96))',
        border: '1.5px solid rgba(249,115,22,0.45)',
        boxShadow: `0 ${28 * sc}px ${80 * sc}px rgba(0,0,0,0.6)`,
        padding: `${(LAND ? 30 : 24) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        transformStyle: 'preserve-3d',
      },
    }, stage3d);

    // 卡片头部：用户身份 + 徽章规则
    const cHead = el('div', {
      style: { display: 'flex', flexDirection: LAND ? 'row' : 'column', justifyContent: 'space-between', alignItems: LAND ? 'center' : 'flex-start', gap: `${12 * sc}px` },
    }, card);
    const uMeta = el('div', {}, cHead);
    const uTag = el('div', {
      style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${14 * sc}px`, fontWeight: '800', color: '#fb923c', letterSpacing: '0.08em' },
    }, uMeta, 'PROFILE 01 / 02 · ANNUAL WRAP');
    const uName = el('div', { style: { fontSize: `${(LAND ? 40 : 34) * sc}px`, fontWeight: '900', marginTop: `${4 * sc}px` } }, uMeta, '');

    const badgeCard = el('div', {
      style: {
        padding: `${12 * sc}px ${20 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(249,115,22,0.16)', border: '1.5px solid rgba(249,115,22,0.55)',
        display: 'flex', flexDirection: 'column', alignItems: LAND ? 'flex-end' : 'flex-start',
      },
    }, cHead);
    const badgeTitle = el('div', { style: { fontSize: `${22 * sc}px`, fontWeight: '900', color: '#fde68a' } }, badgeCard, '');
    const badgeRule = el('div', { style: { fontSize: `${13 * sc}px`, color: '#cbd5e1', marginTop: `${3 * sc}px` } }, badgeCard, '');

    // 三张核心个人指标卡
    const kpiGrid = el('div', {
      style: { display: 'grid', gridTemplateColumns: LAND ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: `${16 * sc}px` },
    }, card);
    function mkKpi() {
      const box = el('div', {
        style: {
          padding: `${16 * sc}px ${20 * sc}px`, borderRadius: `${14 * sc}px`,
          background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(148,163,184,0.2)',
        },
      }, kpiGrid);
      const lbl = el('div', { style: { fontSize: `${14 * sc}px`, color: '#94a3b8', fontWeight: '700' } }, box, '');
      const val = el('div', { style: { fontSize: `${(LAND ? 36 : 30) * sc}px`, fontWeight: '900', fontFamily: '"JetBrains Mono", monospace', marginTop: `${6 * sc}px`, color: '#fff' } }, box, '');
      const sub = el('div', { style: { fontSize: `${13 * sc}px`, color: '#cbd5e1', marginTop: `${4 * sc}px` } }, box, '');
      return { box, lbl, val, sub };
    }
    const kpi1 = mkKpi(), kpi2 = mkKpi(), kpi3 = mkKpi();
    if (!LAND) kpi3.box.style.gridColumn = 'span 2';

    // 52 周 × 7 天真实热力图 SVG
    const hmWrap = el('div', {
      style: {
        padding: `${16 * sc}px ${20 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(7,11,22,0.76)', border: '1px solid rgba(148,163,184,0.18)',
      },
    }, card);
    const hmHead = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: `${10 * sc}px` } }, hmWrap);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, color: '#94a3b8', fontWeight: '700' } }, hmHead, '52 WEEKS × 7 DAYS ACTIVITY MATRIX');
    const peakTag = el('div', { style: { fontSize: `${14 * sc}px`, fontWeight: '800', color: '#fbbf24' } }, hmHead, '');

    const hmSvg = el('svg:svg', { viewBox: '0 0 832 118', style: { width: '100%', height: 'auto', display: 'block' } }, hmWrap);
    const cells = [];
    for (let w = 0; w < 52; w++) {
      for (let d = 0; d < 7; d++) {
        const rect = el('svg:rect', {
          x: String(w * 16 + 1), y: String(d * 16 + 2), width: '13', height: '13', rx: '3',
          fill: 'rgba(51,65,85,0.45)',
        }, hmSvg);
        cells.push({ rect, w, d, idx: w * 7 + d });
      }
    }

    // 隐私边界底栏
    const privRow = el('div', {
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: `${13 * sc}px`, color: '#94a3b8' },
    }, card);
    el('div', {}, privRow, '🔒 匿名脱敏模拟数据 · 本地参数渲染 · 隐私明文不落库');
    const tplTag = el('div', { style: { fontFamily: '"JetBrains Mono", monospace', color: '#7dd3fc', fontWeight: '700' } }, privRow, `TEMPLATE ${data.template_version}`);

    // 底部字幕条
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 26 : 54) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(9,14,28,0.88)', border: '1px solid rgba(148,163,184,0.25)',
        fontSize: `${(LAND ? 26 : 28) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc',
      },
    });

    this.ctx = {
      data, bgGlow, card, tabEls, uTag, uName, badgeCard, badgeTitle, badgeRule,
      kpi1, kpi2, kpi3, peakTag, cells, capBar, voLines,
    };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    // 0-7.0s 展示 USER-A（林微 · 晨光读者）；7.0-15.0s 同一模板切换渲染 USER-B（陈默 · 代码夜行者）
    const isB = t >= 7.0;
    const p = s.data.profiles[isB ? 1 : 0];
    const lt = isB ? (t - 7.0) : t;
    const flipDist = Math.abs(t - 7.0);
    const flipP = flipDist < 0.42 ? (1 - flipDist / 0.42) : 0;

    // 连续微动 3D 镜头 + 7.0s 切换翻转动画
    const ry = Math.sin(t * 0.45) * 2.2 + (t >= 6.58 && t <= 7.42 ? Math.sin(((t - 6.58) / 0.84) * Math.PI) * 18 : 0);
    const rx = Math.cos(t * 0.35) * 1.4;
    const scCard = 1.0 - flipP * 0.04;
    s.card.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${scCard.toFixed(4)})`;
    s.card.style.borderColor = `${p.theme.accent}77`;

    s.bgGlow.style.background = isB
      ? 'radial-gradient(circle at 75% 22%, rgba(16,185,129,0.26), transparent 55%), radial-gradient(circle at 20% 80%, rgba(56,189,248,0.20), transparent 55%)'
      : 'radial-gradient(circle at 22% 18%, rgba(249,115,22,0.26), transparent 55%), radial-gradient(circle at 80% 82%, rgba(251,191,36,0.18), transparent 55%)';

    s.tabEls.forEach((tb, idx) => {
      const on = (idx === (isB ? 1 : 0));
      tb.style.background = on ? p.theme.accent : 'rgba(15,23,42,0.8)';
      tb.style.color = on ? '#090e1a' : '#94a3b8';
      tb.style.borderColor = on ? p.theme.accent : 'rgba(148,163,184,0.3)';
    });

    s.uTag.textContent = `PROFILE 0${isB ? 2 : 1} / 02 · ${p.id} · SAME CODE TEMPLATE`;
    s.uTag.style.color = p.theme.accent;
    s.uName.textContent = p.alias;
    s.badgeCard.style.background = `${p.theme.accent}24`;
    s.badgeCard.style.borderColor = `${p.theme.accent}99`;
    s.badgeTitle.textContent = `★ 徽章：${p.badge}`;
    s.badgeRule.textContent = `规则：${p.badge_rule}`;

    const countP = eOutCubic(clamp(lt / 1.4, 0, 1));
    s.kpi1.lbl.textContent = '全年活跃天数';
    s.kpi1.val.textContent = `${Math.round(p.active_days * countP)} 天`;
    s.kpi1.val.style.color = p.theme.accent2;
    s.kpi1.sub.textContent = `日历覆盖率 ${Math.round((p.active_days / 365) * 100)}%`;

    s.kpi2.lbl.textContent = p.primary_metric.label;
    s.kpi2.val.textContent = p.primary_metric.value;
    s.kpi2.val.style.color = '#ffffff';
    s.kpi2.sub.textContent = p.primary_metric.sub;

    s.kpi3.lbl.textContent = p.secondary_metric.label;
    s.kpi3.val.textContent = p.secondary_metric.value;
    s.kpi3.val.style.color = p.theme.accent;
    s.kpi3.sub.textContent = p.secondary_metric.sub;

    s.peakTag.textContent = `峰值：${p.peak_month}`;
    s.peakTag.style.color = p.theme.accent2;

    // 按周波浪式点亮 52×7 真实热力图
    const waveW = clamp(lt / 2.2, 0, 1) * 56;
    const palette = isB
      ? ['rgba(30,41,59,0.55)', '#064e3b', '#047857', '#10b981', '#38bdf8']
      : ['rgba(30,41,59,0.55)', '#431407', '#9a3412', '#f97316', '#fbbf24'];
    for (const c of s.cells) {
      const lvl = p.weekly_heatmap[c.idx] || 0;
      const on = c.w <= waveW;
      c.rect.setAttribute('fill', on ? palette[lvl] : 'rgba(30,41,59,0.35)');
    }

    const cur = s.voLines.find(l => t >= l.t0 - 0.1 && t <= l.t1 + 0.3) || s.voLines[s.voLines.length - 1];
    s.capBar.textContent = cur ? cur.text : '';
  },
});
