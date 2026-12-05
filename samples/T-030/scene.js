// T-030 代码运行与调试讲解：代码编辑器与真实终端分屏，读取可运行 Python 脚本与实跑捕获日志，演完函数逻辑 → 除零报错 → Git Diff 修复 → 复跑全部通过
// 素材：数据（真实代码与运行捕获日志）；旁白（Kokoro 公开音色）；配乐 CC0
scene({
  id: 'T-030',
  name: '代码运行与调试讲解',
  dur: 15,
  still: 8.8,
  fonts: [
    "900 44px 'Noto Sans SC'",
    "700 28px 'Noto Sans SC'",
    "400 22px 'Noto Sans SC'",
    "700 24px 'JetBrains Mono'",
    "400 20px 'JetBrains Mono'",
  ],
  text: '真实代码运行与调试讲解不伪造终端计算订单均价触发除零异常定位报错行第行单行保护补丁复跑全部测试用例通过真实输出与代码逐行对应',

  async init() {
    const A = await loadAssets();
    const [srcV1, srcV2, logTxt] = await Promise.all([
      loadText('demo_calc.py'),
      loadText('demo_calc_fixed.py'),
      loadText('run_log.json'),
    ]);
    const runLog = JSON.parse(logTxt);
    return {
      A,
      v1Lines: srcV1.trimEnd().split('\n'),
      v2Lines: srcV2.trimEnd().split('\n'),
      runLog,
    };
  },

  draw(ctx, t, s) {
    const u = SHORT / 1080;
    const { v1Lines, v2Lines, runLog } = s;

    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = 'rgba(88,166,255,0.07)';
    ctx.lineWidth = 1.5;
    const gstep = 56 * u;
    const gox = (t * 32 * u) % gstep;
    for (let x = gox; x < W; x += gstep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += gstep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    const bgGlow = ctx.createRadialGradient(W * (0.2 + 0.6 * (t / 15)), H * 0.28, 10, W * 0.5, H * 0.35, W * 0.6);
    bgGlow.addColorStop(0, 'rgba(88,166,255,0.18)');
    bgGlow.addColorStop(1, 'rgba(13,17,23,0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const padX = LAND ? 56 * u : 38 * u;
    const topY = LAND ? 46 * u : 68 * u;

    // 顶部标题与阶段状态胶囊
    const act = t < 3.6 ? 0 : t < 7.4 ? 1 : t < 11.2 ? 2 : 3;
    const badges = [
      { txt: 'STEP 1 · 阅读函数逻辑', fg: '#58A6FF', bg: 'rgba(88,166,255,0.16)' },
      { txt: 'STEP 2 · 捕获真实报错', fg: '#FF7B72', bg: 'rgba(255,123,114,0.18)' },
      { txt: 'STEP 3 · Diff 补丁修复', fg: '#D2A8FF', bg: 'rgba(210,168,255,0.18)' },
      { txt: 'STEP 4 · 复跑验证通过', fg: '#3FB950', bg: 'rgba(63,185,80,0.18)' },
    ];
    const b = badges[act];
    ctx.save();
    ctx.fillStyle = '#F0F6FC';
    ctx.font = `900 ${(LAND ? 32 : 34) * u}px 'Noto Sans SC'`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('代码运行与调试复验', padX, topY + 18 * u);

    ctx.font = `700 ${(LAND ? 20 : 21) * u}px 'Noto Sans SC'`;
    const bw = ctx.measureText(b.txt).width + 30 * u;
    const bx = LAND ? W - padX - bw : padX;
    const by = LAND ? topY : topY + 50 * u;
    ctx.fillStyle = b.bg;
    rr(ctx, bx, by, bw, 36 * u, 999); ctx.fill();
    ctx.strokeStyle = b.fg; ctx.lineWidth = 1.5 * u; ctx.stroke();
    ctx.fillStyle = b.fg; ctx.textAlign = 'center';
    ctx.fillText(b.txt, bx + bw / 2, by + 18 * u);
    ctx.restore();

    // 分屏几何：横屏左右，竖屏上下
    const areaY = LAND ? 108 * u : 172 * u;
    const areaW = W - padX * 2;
    const areaH = LAND ? H - areaY - 126 * u : H - areaY - 220 * u;
    const gap = 22 * u;

    const edX = padX, edY = areaY;
    const edW = LAND ? areaW * 0.52 : areaW;
    const edH = LAND ? areaH : areaH * 0.52;

    const tmX = LAND ? edX + edW + gap : padX;
    const tmY = LAND ? areaY : edY + edH + gap;
    const tmW = LAND ? areaW - edW - gap : areaW;
    const tmH = LAND ? areaH : areaH - edH - gap;

    const drawWin = (x, y, w, h, title, border = '#30363D') => {
      ctx.save();
      ctx.fillStyle = '#161B22';
      rr(ctx, x, y, w, h, 14 * u); ctx.fill();
      ctx.strokeStyle = border; ctx.lineWidth = 1.5 * u; ctx.stroke();
      ctx.fillStyle = '#1F242C';
      rr(ctx, x, y, w, 40 * u, 14 * u); ctx.fill();
      ctx.fillRect(x, y + 26 * u, w, 14 * u);
      ['#FF5F56', '#FFBD2E', '#27C93F'].forEach((c, i) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + (22 + i * 20) * u, y + 20 * u, 6 * u, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = '#8B949E'; ctx.font = `400 ${17 * u}px 'JetBrains Mono'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(title, x + w / 2, y + 20 * u);
      ctx.restore();
    };

    // ---------------- 左/上：代码编辑器 ----------------
    const edTitle = act === 2 ? 'git diff demo_calc.py' : act === 3 ? 'demo_calc_fixed.py' : 'demo_calc.py';
    drawWin(edX, edY, edW, edH, edTitle, act === 1 ? '#FF7B72' : act === 3 ? '#3FB950' : '#30363D');

    ctx.save();
    rr(ctx, edX, edY + 42 * u, edW, edH - 42 * u, 0);
    ctx.clip();
    const codeFs = (LAND ? 17.5 : 18.5) * u;
    const lineH = (LAND ? 29 : 27) * u;
    const codeTop = edY + 60 * u;

    if (act === 2) {
      // Git Diff 逐行敲入视图
      const dp = inv(7.5, 10.6, t);
      const diffRows = [
        { k: ' ', no: '1', txt: 'def calc_avg_price(orders):' },
        { k: ' ', no: '2', txt: '    total_amt = sum(o["price"]*o["qty"] for o in orders)' },
        { k: ' ', no: '3', txt: '    total_qty = sum(o["qty"] for o in orders)' },
        { k: '+', no: '4', txt: '    if total_qty == 0:' },
        { k: '+', no: '5', txt: '        return 0.0' },
        { k: ' ', no: '6', txt: '    return round(total_amt / total_qty, 2)' },
      ];
      diffRows.forEach((row, idx) => {
        const y = codeTop + idx * (lineH * 1.25);
        if (row.k === '+') {
          const reveal = clamp((dp - (idx - 3) * 0.42) / 0.52);
          ctx.fillStyle = `rgba(63,185,80,${0.22 * reveal})`;
          ctx.fillRect(edX + 4 * u, y - lineH * 0.55, edW - 8 * u, lineH * 1.1);
          ctx.fillStyle = '#3FB950';
          ctx.font = `700 ${codeFs}px 'JetBrains Mono'`;
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          const n = Math.floor(row.txt.length * reveal);
          const curCh = reveal > 0 && reveal < 1 ? '▌' : '';
          ctx.fillText(`+ ${row.txt.slice(0, n)}${curCh}`, edX + 20 * u, y);
        } else {
          ctx.fillStyle = '#C9D1D9';
          ctx.font = `400 ${codeFs}px 'JetBrains Mono'`;
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(`  ${row.txt}`, edX + 20 * u, y);
        }
      });
    } else {
      const lines = act === 3 ? v2Lines : v1Lines;
      const showMax = Math.min(lines.length, Math.floor((edH - 64 * u) / lineH));
      const appear = act === 0 ? eOutCubic(inv(0, 2.8, t)) : 1;
      for (let i = 0; i < showMax; i++) {
        if (i > lines.length * appear) break;
        const y = codeTop + i * lineH;
        const ln = i + 1;
        const isErrLine = act === 1 && ln === 4;
        const isFocus = (act === 0 && ln <= 4) || (act === 3 && (ln === 4 || ln === 5));
        if (isErrLine) {
          const pulse = 0.2 + 0.14 * Math.sin(t * 9);
          ctx.fillStyle = `rgba(255,123,114,${pulse})`;
          ctx.fillRect(edX + 4 * u, y - lineH * 0.45, edW - 8 * u, lineH * 0.92);
        } else if (isFocus) {
          ctx.fillStyle = act === 3 ? 'rgba(63,185,80,0.16)' : 'rgba(88,166,255,0.12)';
          ctx.fillRect(edX + 4 * u, y - lineH * 0.45, edW - 8 * u, lineH * 0.92);
        }
        ctx.fillStyle = isErrLine ? '#FF7B72' : '#484F58';
        ctx.font = `400 ${codeFs * 0.88}px 'JetBrains Mono'`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(String(ln), edX + 38 * u, y);

        const raw = lines[i];
        ctx.fillStyle = isErrLine ? '#FFA198' : raw.trimStart().startsWith('def ') ? '#D2A8FF' : raw.includes('return') || raw.includes('if ') ? '#FF7B72' : '#E6EDF3';
        ctx.font = `400 ${codeFs}px 'JetBrains Mono'`;
        ctx.textAlign = 'left';
        ctx.fillText(raw, edX + 52 * u, y);
      }
    }
    ctx.restore();

    // ---------------- 右/下：真实运行终端 ----------------
    drawWin(tmX, tmY, tmW, tmH, 'zsh · real execution log', act === 1 ? '#FF7B72' : act === 3 ? '#3FB950' : '#30363D');
    ctx.save();
    rr(ctx, tmX, tmY + 42 * u, tmW, tmH - 42 * u, 0);
    ctx.clip();

    const termFs = (LAND ? 17 : 18) * u;
    const termLH = (LAND ? 28 : 26) * u;
    const tx = tmX + 22 * u, ty0 = tmY + 68 * u;
    const termLines = [];

    if (act === 0) {
      const cmd = `$ ${runLog.v1.cmd}`;
      const n = Math.floor(cmd.length * clamp(inv(0.4, 2.4, t)));
      termLines.push({ c: '#79C0FF', s: cmd.slice(0, n) + (Math.floor(t * 4) % 2 ? '▌' : '') });
      if (t > 2.5) {
        termLines.push({ c: '#8B949E', s: 'Running 4 test cases...' });
      }
    } else if (act === 1 || act === 2) {
      termLines.push({ c: '#79C0FF', s: `$ ${runLog.v1.cmd}` });
      for (const l of runLog.v1.stdout.trim().split('\n')) {
        termLines.push({ c: '#3FB950', s: l });
      }
      const errLines = runLog.v1.stderr.trim().split('\n');
      const showN = act === 1 ? Math.ceil(errLines.length * clamp(inv(3.7, 6.2, t))) : errLines.length;
      for (let i = 0; i < showN; i++) {
        const line = errLines[i];
        termLines.push({ c: line.includes('ZeroDivisionError') ? '#FF7B72' : '#FFA198', s: line });
      }
      if (t > 6.3) {
        termLines.push({ c: '#F85149', s: `[exit ${runLog.v1.returncode}] Line 4: total_qty == 0` });
      }
    } else {
      termLines.push({ c: '#79C0FF', s: `$ ${runLog.v2.cmd}` });
      const outLines = runLog.v2.stdout.trim().split('\n');
      const showN = Math.ceil(outLines.length * clamp(inv(11.3, 14.0, t)));
      for (let i = 0; i < showN; i++) {
        const line = outLines[i];
        termLines.push({ c: line.includes('ALL') ? '#56D364' : '#7EE787', s: line, bold: line.includes('ALL') });
      }
      if (t > 13.6) {
        const badgeW = (tmW - 44 * u) * clamp((t - 13.6) / 1.2);
        ctx.fillStyle = 'rgba(63,185,80,0.16)';
        rr(ctx, tx, ty0 + termLines.length * termLH, badgeW, 32 * u, 6 * u); ctx.fill();
        termLines.push({ c: '#3FB950', s: `[exit ${runLog.v2.returncode}] 真实复跑全部通过` });
      }
    }

    termLines.forEach((item, i) => {
      ctx.fillStyle = item.c;
      ctx.font = `${item.bold ? 700 : 400} ${termFs}px 'JetBrains Mono'`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(item.s, tx, ty0 + i * termLH, tmW - 40 * u);
    });
    // 顶部进度条让编辑器状态始终连续响应时间 t
    ctx.fillStyle = act === 1 ? '#FF7B72' : act === 3 ? '#3FB950' : '#58A6FF';
    ctx.fillRect(tmX, tmY + 40 * u, tmW * (t / 15), 3 * u);
    ctx.restore();

    const c = cueAt(s.A, t);
    if (c) caption(ctx, c.text, { size: LAND ? 32 : 38, y: LAND ? H - 28 * u : H - 70 * u, bg: 'rgba(13,17,23,0.88)' });
    ctx.save();
    ctx.font = `400 ${16 * u}px 'Noto Sans SC'`;
    ctx.fillStyle = 'rgba(139,148,158,0.65)';
    ctx.textAlign = 'right';
    ctx.fillText(credits(s.A), W - 24 * u, LAND ? 24 * u : H - 18 * u);
    ctx.restore();
  },
});
