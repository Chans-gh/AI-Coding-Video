// G-041 双人多机位专业访谈（22s 演播室问答实拍感样片，横竖双画幅独立构图）
// 核心示范：双人实拍多机位切换（CAM-A 全景 / CAM-B 主持人 / CAM-C 嘉宾 / 双机位交锋分屏）
// × 真实音频 RMS 说话人识别（Active Speaker Detection）
// × Apple Vision 逐帧人脸追踪自动裁切（9:16 Auto Reframing）
// × 双色 Q&A 问答字幕与关键词高亮。

const SHOW = {
  brand: 'DEPTH TALK · 专业人物访谈',
  topic: 'AI 时代团队协作与个人杠杆',
  host: { name: '林语', role: '主持人', tag: 'HOST', color: '#F5B754' },
  guest: { name: '沈清', role: 'AI 架构专家', tag: 'GUEST', color: '#4ED6E8' },
};

// 严格对齐 4 段音画同生原声检测到的语句时间窗（秒）
const QA_CUES = [
  { t0: 1.80, t1: 3.88, spk: 'host',  badge: 'Q1', text: 'AI 工具越来越强，', hi: ['AI 工具'] },
  { t0: 3.92, t1: 6.35, spk: 'host',  badge: 'Q1', text: '团队更容易踩的坑是什么？', hi: ['踩的坑'] },
  { t0: 6.45, t1: 8.60, spk: 'guest', badge: 'A1', text: '把旧流程直接套上 AI。', hi: ['旧流程'] },
  { t0: 8.72, t1: 10.90, spk: 'guest', badge: 'A1', text: '真正提效的团队，会先重写分工，', hi: ['重写分工'] },
  { t0: 10.92, t1: 13.38, spk: 'guest', badge: 'A1', text: '把重复交付彻底自动化。', hi: ['彻底自动化'] },
  { t0: 13.48, t1: 16.45, spk: 'host',  badge: 'Q2', text: '那普通人现在最该先练哪一项？', hi: ['最该先练'] },
  { t0: 16.55, t1: 18.45, spk: 'guest', badge: 'A2', text: '练拆解问题的能力。', hi: ['拆解问题'] },
  { t0: 18.58, t1: 21.85, spk: 'guest', badge: 'A2', text: '谁能把需求讲清楚，谁就能指挥十倍算力。', hi: ['十倍算力'] },
];

// 多机位导播时间轴：严格 1:1 对齐 sound.py 对白起点（1.80 / 6.45 / 13.45 / 16.55）
const SHOTS = [
  { t0: 0.00, t1: 1.80, mode: 'wide',  cam: 'CAM A · 双人全景',   vid: 'cam_a', offset: 0.00, spk: 'both',  audio: null,       reframe: 'pan_to_host' },
  { t0: 1.80, t1: 6.45, mode: 'host',  cam: 'CAM B · 主持人机位', vid: 'cam_b1', offset: 0.00, spk: 'host',  audio: 'cam_b_q1', reframe: 'track_single' },
  { t0: 6.45, t1: 8.85, mode: 'guest', cam: 'CAM C · 嘉宾机位',   vid: 'cam_c1', offset: 0.00, spk: 'guest', audio: 'cam_c_a1', reframe: 'track_single' },
  { t0: 8.85, t1: 10.65, mode: 'wide', cam: 'CAM A · 双人反应切镜', vid: 'cam_a', offset: 1.80, spk: 'guest', audio: 'cam_c_a1', reframe: 'pan_host_to_guest', audioShift: 2.40 },
  { t0: 10.65, t1: 13.45, mode: 'guest', cam: 'CAM C · 嘉宾机位', vid: 'cam_c1', offset: 4.20, spk: 'guest', audio: 'cam_c_a1', reframe: 'track_single', audioShift: 4.20 },
  { t0: 13.45, t1: 16.55, mode: 'split', cam: 'DUAL · 双机位交锋', vid: 'cam_b2', offset: 0.20, spk: 'host',  audio: 'cam_b_q2', reframe: 'split_dual', audioShift: 0.20 },
  { t0: 16.55, t1: 20.95, mode: 'guest', cam: 'CAM C · 嘉宾金句', vid: 'cam_c2', offset: 0.00, spk: 'guest', audio: 'cam_c_a2', reframe: 'track_single' },
  { t0: 20.95, t1: 22.00, mode: 'wide',  cam: 'CAM A · 双人收尾', vid: 'cam_a', offset: 3.85, spk: 'both',  audio: null,       reframe: 'center_wide' },
];

function sampleFace(trackClip, lt, key = 'box') {
  if (!trackClip || !trackClip.frames || !trackClip.frames.length) {
    return key === 'left' ? [0.26, 0.26, 0.09, 0.14] : key === 'right' ? [0.75, 0.24, 0.09, 0.14] : [0.5, 0.35, 0.18, 0.30];
  }
  const fTarget = Math.max(0, lt * (trackClip.fps || 30));
  const step = trackClip.step || 3;
  const idxF = fTarget / step;
  const i0 = clamp(Math.floor(idxF), 0, trackClip.frames.length - 1);
  const i1 = clamp(i0 + 1, 0, trackClip.frames.length - 1);
  const frac = clamp(idxF - i0, 0, 1);
  const b0 = trackClip.frames[i0][key];
  const b1 = trackClip.frames[i1][key];
  return [
    lerp(b0[0], b1[0], frac),
    lerp(b0[1], b1[1], frac),
    lerp(b0[2], b1[2], frac),
    lerp(b0[3], b1[3], frac),
  ];
}

function sampleRMS(trackData, audioKey, lt) {
  if (!audioKey || !trackData || !trackData.audio_rms || !trackData.audio_rms[audioKey]) return 0;
  const arr = trackData.audio_rms[audioKey].rms || [];
  if (!arr.length) return 0;
  const idx = clamp(Math.floor(lt * (trackData.audio_rms[audioKey].fps || 10)), 0, arr.length - 1);
  return arr[idx] || 0;
}

// 绘制轻盈精准的人脸追踪框（四角 L 型取景标，避免生硬整框遮脸）
function drawTrackBrackets(ctx, x, y, w, h, color, label, alpha, sc) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, 2.6 * sc);
  ctx.lineCap = 'round';
  const L = Math.min(w, h) * 0.24;
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + L); ctx.lineTo(x, y); ctx.lineTo(x + L, y);
  // TR
  ctx.moveTo(x + w - L, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + L);
  // BL
  ctx.moveTo(x, y + h - L); ctx.lineTo(x, y + h); ctx.lineTo(x + L, y + h);
  // BR
  ctx.moveTo(x + w - L, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - L);
  ctx.stroke();

  if (label) {
    const fs = Math.round(14 * sc);
    ctx.font = `700 ${fs}px "JetBrains Mono", "Noto Sans SC", monospace`;
    const tw = ctx.measureText(label).width;
    const pw = tw + 16 * sc, ph = 24 * sc;
    const lx = x, ly = Math.max(12 * sc, y - ph - 6 * sc);
    ctx.fillStyle = 'rgba(10,12,18,0.78)';
    rr(ctx, lx, ly, pw, ph, 5 * sc); ctx.fill();
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + 8 * sc, ly + ph / 2 + 0.5 * sc);
  }
  ctx.restore();
}

// 渲染带关键词高亮的 Q&A 问答字幕条
function drawQASubtitle(ctx, cue, t, sc) {
  if (!cue) return;
  const enter = eOutCubic(inv(cue.t0, cue.t0 + 0.18, t));
  const exit = 1 - smooth(cue.t1 - 0.14, cue.t1, t);
  const alpha = enter * exit;
  if (alpha <= 0.01) return;

  const isHost = cue.spk === 'host';
  const accent = isHost ? SHOW.host.color : SHOW.guest.color;
  const spkMeta = isHost ? SHOW.host : SHOW.guest;

  const fs = Math.round((LAND ? 40 : 38) * sc);
  const badgeFs = Math.round((LAND ? 22 : 22) * sc);
  const subFs = Math.round((LAND ? 17 : 18) * sc);
  const maxTextW = LAND ? W * 0.70 : W * 0.74;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${fs}px "Noto Sans SC", sans-serif`;
  const lines = wrapCJK(ctx, cue.text, maxTextW);
  const lineH = fs * 1.32;

  // 计算文字实际最大宽度，做紧凑精致的毛玻璃胶囊底板
  let maxLineW = 0;
  for (const ln of lines) maxLineW = Math.max(maxLineW, ctx.measureText(ln).width);

  const badgeW = 54 * sc;
  const padX = (LAND ? 26 : 24) * sc;
  const padY = (LAND ? 16 : 18) * sc;
  const headerH = 26 * sc;
  const boxW = Math.min(W - 48 * sc, Math.max(maxLineW + badgeW + padX * 2 + 16 * sc, (LAND ? 440 : 520) * sc));
  const boxH = padY * 2 + headerH + lines.length * lineH + 4 * sc;
  const bx = (W - boxW) / 2;
  const baseY = LAND ? H - boxH - 46 * sc : H - boxH - 120 * sc;
  const by = baseY + (1 - enter) * 18 * sc;

  // 柔和深色毛玻璃底 + 左侧发言人色条
  ctx.fillStyle = 'rgba(11, 14, 21, 0.82)';
  rr(ctx, bx, by, boxW, boxH, 16 * sc);
  ctx.fill();
  ctx.strokeStyle = isHost ? 'rgba(245,183,84,0.42)' : 'rgba(78,214,232,0.42)';
  ctx.lineWidth = Math.max(1.5, 1.8 * sc);
  rr(ctx, bx, by, boxW, boxH, 16 * sc);
  ctx.stroke();

  // 左侧垂直强调条
  ctx.fillStyle = accent;
  rr(ctx, bx + 8 * sc, by + 12 * sc, 5 * sc, boxH - 24 * sc, 3 * sc);
  ctx.fill();

  // 顶部行：Q1/A1 胶囊 + 说话人身份
  const tx = bx + padX + 8 * sc;
  const hy = by + padY;
  ctx.fillStyle = accent;
  rr(ctx, tx, hy, badgeW, 24 * sc, 6 * sc);
  ctx.fill();
  ctx.fillStyle = '#0B0E15';
  ctx.font = `800 ${badgeFs * 0.78}px "JetBrains Mono", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cue.badge, tx + badgeW / 2, hy + 12.5 * sc);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(240,244,250,0.84)';
  ctx.font = `600 ${subFs}px "Noto Sans SC", sans-serif`;
  ctx.fillText(`${spkMeta.name} · ${spkMeta.role}`, tx + badgeW + 12 * sc, hy + 12.5 * sc);

  // 正文逐行绘制 + 关键词高亮色
  ctx.font = `700 ${fs}px "Noto Sans SC", sans-serif`;
  ctx.textBaseline = 'top';
  const hiWords = cue.hi || [];
  lines.forEach((ln, li) => {
    const ly = hy + headerH + 6 * sc + li * lineH;
    // 找该行中所有关键词范围
    const ranges = [];
    for (const kw of hiWords) {
      let idx = ln.indexOf(kw);
      while (idx >= 0) {
        ranges.push([idx, idx + kw.length]);
        idx = ln.indexOf(kw, idx + kw.length);
      }
    }
    ranges.sort((a, b) => a[0] - b[0]);

    let cx = tx;
    let cursor = 0;
    const drawSpan = (seg, isHi) => {
      if (!seg) return;
      ctx.fillStyle = isHi ? accent : '#F7F9FC';
      ctx.fillText(seg, cx, ly);
      cx += ctx.measureText(seg).width;
    };
    for (const [s, e] of ranges) {
      if (s > cursor) drawSpan(ln.slice(cursor, s), false);
      drawSpan(ln.slice(s, e), true);
      cursor = e;
    }
    if (cursor < ln.length) drawSpan(ln.slice(cursor), false);
  });
  ctx.restore();
}

// 顶部导播机位标 + 说话人实时声纹识别 HUD
function drawBroadcastHUD(ctx, shot, hostRMS, guestRMS, t, sc) {
  const pad = (LAND ? 36 : 30) * sc;
  const topY = (LAND ? 28 : 48) * sc;

  ctx.save();
  // 左上：机位切换 & 追踪模式标签
  const camFs = Math.round((LAND ? 17 : 18) * sc);
  ctx.font = `700 ${camFs}px "JetBrains Mono", "Noto Sans SC", monospace`;
  const camLabel = (!LAND && (shot.reframe === 'pan_host_to_guest' || shot.reframe === 'pan_to_host' || shot.reframe === 'track_single'))
    ? `${shot.cam}  |  AUTO REFRAME`
    : shot.cam;
  const cw = ctx.measureText(camLabel).width + 44 * sc;
  const ch = 36 * sc;

  ctx.fillStyle = 'rgba(10, 13, 20, 0.72)';
  rr(ctx, pad, topY, cw, ch, 18 * sc);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1, 1.2 * sc);
  rr(ctx, pad, topY, cw, ch, 18 * sc);
  ctx.stroke();

  // 脉冲导播指示灯
  const pulse = 0.65 + 0.35 * Math.sin(t * 7.5);
  const dotCol = shot.spk === 'host' ? SHOW.host.color : shot.spk === 'guest' ? SHOW.guest.color : '#E74C3C';
  ctx.fillStyle = dotCol;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(pad + 18 * sc, topY + ch / 2, 5.2 * sc, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#F2F5FA';
  ctx.textBaseline = 'middle';
  ctx.fillText(camLabel, pad + 31 * sc, topY + ch / 2 + 0.5 * sc);

  // 说话人识别（Active Speaker Detection）双声纹胶囊
  const pillW = (LAND ? 192 : 210) * sc;
  const pillH = 38 * sc;
  const gap = 10 * sc;
  const spkX0 = LAND ? (W - pad - pillW * 2 - gap) : pad;
  const spkY = LAND ? topY : (topY + ch + 12 * sc);

  const drawSpeakerPill = (x, y, meta, rms, active) => {
    ctx.save();
    ctx.fillStyle = active ? 'rgba(14, 18, 28, 0.86)' : 'rgba(14, 18, 28, 0.48)';
    rr(ctx, x, y, pillW, pillH, 10 * sc);
    ctx.fill();
    ctx.strokeStyle = active ? meta.color : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = Math.max(1.2, (active ? 2.0 : 1.0) * sc);
    rr(ctx, x, y, pillW, pillH, 10 * sc);
    ctx.stroke();

    // 状态灯
    ctx.fillStyle = active ? meta.color : 'rgba(180,190,205,0.35)';
    ctx.beginPath();
    ctx.arc(x + 15 * sc, y + pillH / 2, 4.2 * sc, 0, TAU);
    ctx.fill();

    // 姓名与身份
    ctx.fillStyle = active ? '#FFFFFF' : 'rgba(210,218,230,0.55)';
    ctx.font = `700 ${Math.round(16 * sc)}px "Noto Sans SC", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`${meta.name} ${meta.tag}`, x + 26 * sc, y + pillH / 2 + 0.5 * sc);

    // 5 根真实音频 RMS 驱动动态声纹柱
    const bx0 = x + pillW - 44 * sc;
    const barW = 4.2 * sc;
    const barGap = 3.2 * sc;
    for (let k = 0; k < 5; k++) {
      const wave = active ? clamp(0.18 + rms * (0.65 + 0.45 * Math.sin(t * 16 + k * 1.4)), 0.14, 1.0) : 0.14;
      const bh = (6 + wave * 17) * sc;
      ctx.fillStyle = active ? meta.color : 'rgba(180,190,205,0.28)';
      rr(ctx, bx0 + k * (barW + barGap), y + pillH / 2 - bh / 2, barW, bh, 2 * sc);
      ctx.fill();
    }
    ctx.restore();
  };

  drawSpeakerPill(spkX0, spkY, SHOW.host, hostRMS, shot.spk === 'host');
  drawSpeakerPill(spkX0 + pillW + gap, spkY, SHOW.guest, guestRMS, shot.spk === 'guest');
  ctx.restore();
}

// 16:9 / 9:16 精确人脸中心裁切辅助：按原视频坐标 [fx, fy] 铺满 (dx, dy, dw, dh)
function drawTrackedCover(ctx, vidEl, dx, dy, dw, dh, fx, fy, zoom = 1.0) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  drawCover(ctx, vidEl, dx, dy, dw, dh, { fx: clamp(fx, 0.08, 0.92), fy: clamp(fy, 0.08, 0.92), zoom });
  ctx.restore();
}

scene({
  id: 'G-041',
  name: '双人多机位专业访谈',
  dur: 22.0,
  still: 14.6,
  fonts: ['Noto Serif SC', 'Noto Sans SC', 'JetBrains Mono'],

  async init() {
    const [cam_a, cam_b1, cam_c1, cam_b2, cam_c2, trackTxt] = await Promise.all([
      loadVideo('cam_a_open.mp4'),
      loadVideo('cam_b_q1.mp4'),
      loadVideo('cam_c_a1.mp4'),
      loadVideo('cam_b_q2.mp4'),
      loadVideo('cam_c_a2.mp4'),
      loadText('tracking.json'),
    ]);
    const track = JSON.parse(trackTxt);
    return {
      vids: { cam_a, cam_b1, cam_c1, cam_b2, cam_c2 },
      track,
    };
  },

  async draw(ctx, t, s, f) {
    const sc = SHORT / 1080;
    ctx.fillStyle = '#0A0C12';
    ctx.fillRect(0, 0, W, H);

    // 1. 定位当前多机位镜头
    let shot = SHOTS[SHOTS.length - 1];
    for (const sh of SHOTS) {
      if (t >= sh.t0 && t < sh.t1) { shot = sh; break; }
    }
    const lt = Math.max(0, t - shot.t0);
    const shotDur = shot.t1 - shot.t0;
    const p = clamp(lt / Math.max(0.01, shotDur), 0, 1);

    // 2. 读取当前说话人真实音频 RMS 能量（驱动声纹识别）
    const audioLt = lt + (shot.audioShift || 0);
    const liveRMS = sampleRMS(s.track, shot.audio, audioLt);
    const hostRMS = shot.spk === 'host' ? liveRMS : 0;
    const guestRMS = shot.spk === 'guest' ? liveRMS : 0;

    // 3. 渲染画面（横屏广播导播台 vs 竖屏智能人脸追踪裁切 / 上下双分屏）
    if (shot.mode === 'split') {
      // Act 4: 双机位交锋分屏（Host 说话高亮 vs Guest 倾听微压暗）
      const vHost = await videoAt(s.vids.cam_b2, shot.offset + lt, { mode: 'clamp' });
      const vGuest = await videoAt(s.vids.cam_c2, 0.08 + lt * 0.14, { mode: 'pingpong' });
      const bHost = sampleFace(s.track.cam_b_q2, shot.offset + lt, 'box');
      const bGuest = sampleFace(s.track.cam_c_a2, 0.08, 'box');
      const gap = Math.round(4 * sc);

      if (LAND) {
        const halfW = (W - gap) / 2;
        drawTrackedCover(ctx, vHost, 0, 0, halfW, H, bHost[0], 0.36, 1.04 + p * 0.03);
        drawTrackedCover(ctx, vGuest, halfW + gap, 0, halfW, H, bGuest[0], 0.36, 1.02);
        // 压暗非说话人侧突出焦点
        ctx.fillStyle = 'rgba(8, 10, 16, 0.28)';
        ctx.fillRect(halfW + gap, 0, halfW, H);
        // 发言人侧琥珀金高亮内描边 + 中央呼吸分割线
        ctx.fillStyle = SHOW.host.color;
        ctx.fillRect(halfW, 0, gap, H);
        ctx.strokeStyle = 'rgba(245,183,84,0.85)';
        ctx.lineWidth = 4 * sc;
        ctx.strokeRect(2 * sc, 2 * sc, halfW - 4 * sc, H - 4 * sc);

        // 双屏身份标签
        const drawPanelTag = (px, py, txt, col, active) => {
          ctx.save();
          ctx.font = `700 ${Math.round(16 * sc)}px "JetBrains Mono", "Noto Sans SC", sans-serif`;
          const tw = ctx.measureText(txt).width + 22 * sc;
          ctx.fillStyle = active ? 'rgba(12,15,22,0.84)' : 'rgba(12,15,22,0.58)';
          rr(ctx, px, py, tw, 30 * sc, 6 * sc); ctx.fill();
          ctx.fillStyle = active ? col : 'rgba(210,218,230,0.68)';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, px + 11 * sc, py + 15.5 * sc);
          ctx.restore();
        };
        drawPanelTag(34 * sc, H - 220 * sc, 'CAM B · 林语 SPEAKING', SHOW.host.color, true);
        drawPanelTag(halfW + gap + 30 * sc, H - 220 * sc, 'CAM C · 沈清 LISTENING', SHOW.guest.color, false);
      } else {
        // 9:16 上下双机位同框（零裁切失真，视觉密度极高）
        const halfH = (H - gap) / 2;
        drawTrackedCover(ctx, vHost, 0, 0, W, halfH, bHost[0], 0.34, 1.04 + p * 0.03);
        drawTrackedCover(ctx, vGuest, 0, halfH + gap, W, halfH, bGuest[0], 0.34, 1.02);
        ctx.fillStyle = 'rgba(8, 10, 16, 0.28)';
        ctx.fillRect(0, halfH + gap, W, halfH);
        ctx.fillStyle = SHOW.host.color;
        ctx.fillRect(0, halfH, W, gap);
        ctx.strokeStyle = 'rgba(245,183,84,0.85)';
        ctx.lineWidth = 5 * sc;
        ctx.strokeRect(2.5 * sc, 2.5 * sc, W - 5 * sc, halfH - 5 * sc);
      }
    } else {
      // 单机位（CAM-A 全景 / CAM-B 主持人 / CAM-C 嘉宾）
      const vidObj = s.vids[shot.vid];
      const vTime = shot.offset + lt;
      const vEl = await videoAt(vidObj, vTime, { mode: 'clamp' });
      const zoom = shot.mode === 'wide' ? (1.0 + p * 0.03) : (1.02 + p * 0.04);

      if (LAND) {
        drawTrackedCover(ctx, vEl, 0, 0, W, H, 0.5, 0.45, zoom);
        // 开场 0.30-1.55s 在 16:9 全景叠极克制的双人人脸追踪锁框
        if (shot.t0 === 0 && t >= 0.25 && t <= 1.60) {
          const lockA = eOutCubic(inv(0.25, 0.55, t)) * (1 - smooth(1.25, 1.60, t));
          const bL = sampleFace(s.track.cam_a_open, vTime, 'left');
          const bR = sampleFace(s.track.cam_a_open, vTime, 'right');
          // 换算 cover 映射坐标（1728x1152 -> 1920x1080 宽度撑满、上下轻裁）
          const srcAR = vidObj.w / vidObj.h, dstAR = W / H;
          const dw = W * zoom, dh = (dw / srcAR);
          const ox = (W - dw) * 0.5, oy = (H - dh) * 0.45;
          const padB = 1.45;
          drawTrackBrackets(ctx, ox + (bL[0] - bL[2] * padB / 2) * dw, oy + (bL[1] - bL[3] * padB / 2) * dh,
            bL[2] * padB * dw, bL[3] * padB * dh, SHOW.host.color, 'ID-01 HOST', lockA * 0.9, sc);
          drawTrackBrackets(ctx, ox + (bR[0] - bR[2] * padB / 2) * dw, oy + (bR[1] - bR[3] * padB / 2) * dh,
            bR[2] * padB * dw, bR[3] * padB * dh, SHOW.guest.color, 'ID-02 GUEST', lockA * 0.9, sc);
        }
      } else {
        // 9:16 竖屏：真实 Vision 坐标驱动智能人物追踪裁切（Auto Reframing）
        let fx = 0.50, fy = 0.34, rZoom = 1.02;
        let showReticle = false, retCol = SHOW.host.color, retLabel = '';

        if (shot.reframe === 'pan_to_host') {
          const bL = sampleFace(s.track.cam_a_open, vTime, 'left');
          const bR = sampleFace(s.track.cam_a_open, vTime, 'right');
          // 前 0.9s 展示双人上下同框全景，0.9-1.8s 丝滑推进锁定主持人
          const panP = eInOutCubic(inv(0.55, 1.65, t));
          fx = lerp(0.50, bL[0] + 0.03, panP);
          fy = lerp(0.32, bL[1] + 0.06, panP);
          rZoom = lerp(1.0, 1.18, panP);
          showReticle = t >= 0.65 && t <= 1.65;
          retCol = SHOW.host.color;
          retLabel = 'TRACKING · HOST';
        } else if (shot.reframe === 'pan_host_to_guest') {
          // 经典 9:16 Auto-Reframe 示范：从倾听中的左侧主持人平滑跟焦滑向发言中的右侧嘉宾！
          const bL = sampleFace(s.track.cam_a_open, vTime, 'left');
          const bR = sampleFace(s.track.cam_a_open, vTime, 'right');
          const panP = eInOutCubic(inv(0.18, 1.35, lt));
          fx = lerp(bL[0] + 0.02, bR[0] - 0.02, panP);
          fy = lerp(bL[1] + 0.05, bR[1] + 0.05, panP);
          rZoom = 1.16;
          showReticle = true;
          retCol = SHOW.guest.color;
          retLabel = 'AUTO REFRAME → GUEST';
        } else if (shot.reframe === 'track_single') {
          const tKey = shot.vid === 'cam_b1' ? 'cam_b_q1' : shot.vid === 'cam_c1' ? 'cam_c_a1' : 'cam_c_a2';
          const b = sampleFace(s.track[tKey], vTime, 'box');
          fx = b[0];
          fy = clamp(b[1] + 0.05, 0.25, 0.48);
          rZoom = 1.0 + p * 0.04;
        } else {
          // 结尾优雅展示双人上下同框微笑收束
          const bL = sampleFace(s.track.cam_a_open, vTime, 'left');
          const bR = sampleFace(s.track.cam_a_open, vTime, 'right');
          const halfH = H / 2 - 2 * sc;
          drawTrackedCover(ctx, vEl, 0, 0, W, halfH, bL[0] + 0.03, bL[1] + 0.06, 1.14);
          drawTrackedCover(ctx, vEl, 0, halfH + 4 * sc, W, halfH, bR[0] - 0.03, bR[1] + 0.06, 1.14);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(0, halfH, W, 4 * sc);
          fx = -1;
        }

        if (fx >= 0) {
          drawTrackedCover(ctx, vEl, 0, 0, W, H, fx, fy, rZoom);
          if (showReticle) {
            const boxS = 260 * sc;
            const retA = 0.78 * (1 - smooth(shotDur - 0.2, shotDur, lt));
            drawTrackBrackets(ctx, W * 0.5 - boxS / 2, H * 0.27 - boxS * 0.45, boxS, boxS * 1.18, retCol, retLabel, retA, sc);
          }
        }
      }
    }

    // 4. 电影级轻微上下渐变遮罩（仅用于托底 HUD 与字幕，画面主体完全纯净）
    const topGrad = ctx.createLinearGradient(0, 0, 0, 170 * sc);
    topGrad.addColorStop(0, 'rgba(7, 9, 14, 0.58)');
    topGrad.addColorStop(1, 'rgba(7, 9, 14, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 170 * sc);

    const botGrad = ctx.createLinearGradient(0, H - 300 * sc, 0, H);
    botGrad.addColorStop(0, 'rgba(7, 9, 14, 0)');
    botGrad.addColorStop(1, 'rgba(7, 9, 14, 0.68)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 300 * sc, W, 300 * sc);

    // 5. 开场 0.15-1.75s 访谈专题名牌
    if (t >= 0.12 && t <= 1.78) {
      const a = eOutCubic(inv(0.12, 0.45, t)) * (1 - smooth(1.42, 1.78, t));
      ctx.save();
      ctx.globalAlpha = a;
      const cx = W / 2;
      const cy = LAND ? H * 0.77 : H * 0.72;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = SHOW.host.color;
      ctx.font = `700 ${Math.round(18 * sc)}px "JetBrains Mono", "Noto Sans SC", sans-serif`;
      ctx.fillText(SHOW.brand, cx, cy - 30 * sc);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round((LAND ? 46 : 44) * sc)}px "Noto Serif SC", serif`;
      ctx.fillText(SHOW.topic, cx, cy + 16 * sc);
      ctx.restore();
    }

    // 6. 顶部广电导播机位 + 说话人实时声纹识别 HUD
    drawBroadcastHUD(ctx, shot, hostRMS, guestRMS, t, sc);

    // 7. 底部 Q&A 双色问答字幕
    const activeCue = QA_CUES.find(c => t >= c.t0 && t <= c.t1) || null;
    drawQASubtitle(ctx, activeCue, t, sc);

    // 8. 极细底部全片进度条
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, H - 5 * sc, W, 5 * sc);
    ctx.fillStyle = shot.spk === 'host' ? SHOW.host.color : SHOW.guest.color;
    ctx.fillRect(0, H - 5 * sc, W * clamp(t / 22.0, 0, 1), 5 * sc);
  },
});
