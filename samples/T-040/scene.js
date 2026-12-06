// T-040 长访谈多主题切片短视频：基于 54 秒 NASA 宇航员访谈长素材，顶部全景波形条标注 3 段完整保留上下文的主题切片（0-4.85s / 5.0-10.35s / 45.2-50.0s），下方 1:1 实时同步播放原声画面、人脸追踪竖屏构图与双语金句字幕
// 素材：录像（NASA 54s 访谈原片）；原声（同片三段精确切片）；数据（clips.json 逐字稿与人脸轨迹）；配乐 CC0
scene({
  id: 'T-040',
  name: '长访谈多主题切片短视频',
  dur: 15,
  still: 7.4,
  dom: true,
  fonts: ['Noto Sans SC', 'JetBrains Mono'],

  async init() {
    const sc = SHORT / 1080;
    const [clipTxt, vid] = await Promise.all([
      loadText('clips.json'),
      loadVideo('talk.mp4'),
    ]);
    const data = JSON.parse(clipTxt);

    STAGE.innerHTML = '';
    STAGE.style.background = 'radial-gradient(circle at 75% 15%, #1d2744 0%, #0a0f1e 56%, #050811 100%)';
    STAGE.style.fontFamily = '"Noto Sans SC", sans-serif';
    STAGE.style.color = '#f8fafc';
    STAGE.style.overflow = 'hidden';

    const padX = (LAND ? 54 : 32) * sc;

    // 顶部：54 秒长访谈全景波形切片地图（直观呈现从长素材按主题拆出 3 条不断章取义的短片）
    const topBox = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, top: `${(LAND ? 26 : 44) * sc}px`,
        padding: `${12 * sc}px ${18 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(15, 23, 42, 0.86)', border: '1px solid rgba(148,163,184,0.26)',
        zIndex: '25',
      },
    });
    const tHead = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: `${8 * sc}px` } }, topBox);
    el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#38bdf8' } }, tHead, 'LONG INTERVIEW (54.0s) → 3 CONTEXT-SAFE SHORTS');
    el('div', {
      style: {
        padding: `${3 * sc}px ${10 * sc}px`, borderRadius: '999px',
        background: 'rgba(16,185,129,0.18)', border: '1px solid rgba(16,185,129,0.5)',
        fontSize: `${12 * sc}px`, fontWeight: '800', color: '#6ee7b7',
      },
    }, tHead, '✓ 保留完整句义 · 不断章取义');

    // 全景波形 SVG + 3 段彩色切片区间 + 实时播放头
    const wfSvg = el('svg:svg', { viewBox: '0 0 1000 42', style: { width: '100%', height: `${36 * sc}px`, display: 'block' } }, topBox);
    for (let i = 0; i < 96; i++) {
      const h = 8 + Math.round(24 * Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.17)));
      el('svg:rect', {
        x: String(i * 10.4 + 2), y: String(21 - h / 2), width: '6', height: String(h), rx: '2',
        fill: 'rgba(100,116,139,0.45)',
      }, wfSvg);
    }
    const colors = ['#38bdf8', '#fbbf24', '#a78bfa'];
    const segRects = data.clips.map((c, idx) => {
      const x = (c.src_t0 / data.total_dur) * 1000;
      const w = ((c.src_t1 - c.src_t0) / data.total_dur) * 1000;
      const r = el('svg:rect', {
        x: x.toFixed(1), y: '2', width: w.toFixed(1), height: '38', rx: '5',
        fill: `${colors[idx]}33`, stroke: colors[idx], 'stroke-width': '2',
      }, wfSvg);
      el('svg:text', {
        x: (x + w / 2).toFixed(1), y: '25', fill: '#fff', 'font-size': '11',
        'font-family': 'JetBrains Mono', 'font-weight': '800', 'text-anchor': 'middle',
      }, wfSvg, `#0${idx + 1}`);
      return r;
    });
    const playhead = el('svg:line', { x1: '0', y1: '0', x2: '0', y2: '42', stroke: '#ffffff', 'stroke-width': '3' }, wfSvg);

    // 主舞台：访谈实拍画面（竖屏启用 OpenCV 人脸轨迹居中裁切）+ 右/下 切片主题卡与双语字幕
    const mainWrap = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`,
        top: `${(LAND ? 124 : 162) * sc}px`, bottom: `${(LAND ? 128 : 206) * sc}px`,
        display: 'grid',
        gridTemplateColumns: LAND ? '1.15fr 0.85fr' : '1fr',
        gridTemplateRows: LAND ? '1fr' : '1.08fr 0.92fr',
        gap: `${22 * sc}px`,
      },
    });

    const vidBox = el('div', {
      style: {
        position: 'relative', borderRadius: `${20 * sc}px`, overflow: 'hidden',
        background: '#050811', border: '1.5px solid rgba(56,189,248,0.4)',
        boxShadow: `0 ${26 * sc}px ${70 * sc}px rgba(0,0,0,0.6)`,
      },
    }, mainWrap);
    const cw = LAND ? 1120 : 720, ch = LAND ? 680 : 760;
    const vcan = el('canvas', { width: String(cw), height: String(ch), style: { width: '100%', height: '100%', display: 'block' } }, vidBox);
    const vctx = vcan.getContext('2d');

    const tcPill = el('div', {
      style: {
        position: 'absolute', left: `${18 * sc}px`, top: `${16 * sc}px`,
        padding: `${6 * sc}px ${14 * sc}px`, borderRadius: '999px',
        background: 'rgba(5,8,17,0.8)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)',
        fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '800', color: '#f8fafc',
      },
    }, vidBox, 'SRC 00:00.0 / 00:54.0');

    // 右/下：3 条切片目录 + 当前切片英文原句与中文精译
    const rightCol = el('div', {
      style: {
        borderRadius: `${20 * sc}px`,
        background: 'linear-gradient(155deg, rgba(16,25,46,0.95), rgba(9,14,26,0.96))',
        border: '1.5px solid rgba(148,163,184,0.26)', padding: `${(LAND ? 24 : 18) * sc}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: `${12 * sc}px`,
      },
    }, mainWrap);

    const clipCards = data.clips.map((c, idx) => {
      const card = el('div', {
        style: {
          padding: `${12 * sc}px ${16 * sc}px`, borderRadius: `${12 * sc}px`,
          background: 'rgba(15,23,42,0.75)', border: '1.5px solid rgba(148,163,184,0.2)',
        },
      }, rightCol);
      const row = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, card);
      el('div', { style: { fontFamily: '"JetBrains Mono", monospace', fontSize: `${13 * sc}px`, fontWeight: '900', color: colors[idx] } }, row, `${c.id} · ${c.src_t0.toFixed(1)}s–${c.src_t1.toFixed(1)}s`);
      el('div', { style: { fontSize: `${12 * sc}px`, color: '#94a3b8' } }, row, `${(c.src_t1 - c.src_t0).toFixed(1)}s`);
      el('div', { style: { fontSize: `${(LAND ? 19 : 17) * sc}px`, fontWeight: '800', color: '#ffffff', marginTop: `${4 * sc}px` } }, card, c.topic);
      return card;
    });

    const quoteBox = el('div', {
      style: {
        padding: `${14 * sc}px ${16 * sc}px`, borderRadius: `${12 * sc}px`,
        background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.35)',
      },
    }, rightCol);
    const enEl = el('div', { style: { fontSize: `${14 * sc}px`, color: '#94a3b8', fontStyle: 'italic', lineHeight: '1.45' } }, quoteBox, '');
    const zhEl = el('div', { style: { fontSize: `${(LAND ? 21 : 19) * sc}px`, fontWeight: '900', color: '#fef08a', marginTop: `${6 * sc}px`, lineHeight: '1.4' } }, quoteBox, '');

    // 底部字幕条
    const capBar = el('div', {
      style: {
        position: 'absolute', left: `${padX}px`, right: `${padX}px`, bottom: `${(LAND ? 24 : 52) * sc}px`,
        padding: `${14 * sc}px ${24 * sc}px`, borderRadius: `${14 * sc}px`,
        background: 'rgba(9,14,28,0.9)', border: '1px solid rgba(148,163,184,0.26)',
        fontSize: `${(LAND ? 26 : 27) * sc}px`, fontWeight: '800', textAlign: 'center', color: '#f8fafc',
      },
    });

    this.ctx = { data, vid, vctx, cw, ch, playhead, segRects, tcPill, clipCards, enEl, zhEl, capBar, colors };
  },

  async draw(ctx, t) {
    const s = this.ctx;
    const idx = t < 4.85 ? 0 : (t < 10.2 ? 1 : 2);
    const clip = s.data.clips[idx];
    const srcT = clip.src_t0 + (t - clip.out_t0);

    // 使用真实人脸轨迹 face.x 居中构图，1:1 实时匹配原声
    const f = await videoAt(s.vid, srcT, { mode: 'clamp' });
    const fIdx = Math.min(s.data.face.x.length - 1, Math.max(0, Math.floor(srcT / s.data.face.hop)));
    const fx = s.data.face.x[fIdx] || 0.5;
    const sw = f.videoWidth || 1280, sh = f.videoHeight || 720;
    const zoom = 1.04 + 0.03 * Math.sin(t * 0.8);
    const scale = Math.max(s.cw / sw, s.ch / sh) * zoom;
    const dw = sw * scale, dh = sh * scale;
    const dx = clamp(s.cw / 2 - fx * dw, s.cw - dw, 0);
    const dy = (s.ch - dh) * 0.22;
    s.vctx.clearRect(0, 0, s.cw, s.ch);
    s.vctx.drawImage(f, dx, dy, dw, dh);

    // 顶部全景播放头位置
    const px = clamp(srcT / s.data.total_dur, 0, 1) * 1000;
    s.playhead.setAttribute('x1', px.toFixed(1));
    s.playhead.setAttribute('x2', px.toFixed(1));
    s.tcPill.textContent = `${clip.id} · SRC 00:${srcT.toFixed(1).padStart(4, '0')} / 00:54.0`;

    s.clipCards.forEach((c, i) => {
      const on = i === idx;
      c.style.borderColor = on ? s.colors[i] : 'rgba(148,163,184,0.2)';
      c.style.background = on ? `${s.colors[i]}22` : 'rgba(15,23,42,0.75)';
      c.style.opacity = on ? '1' : '0.55';
    });

    s.enEl.textContent = `“${clip.en}”`;
    s.zhEl.textContent = clip.zh;
    s.capBar.textContent = `${clip.id}｜${clip.zh}`;
  },
});
