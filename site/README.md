# 介绍页

纯静态页面：相对路径，字体、样式、脚本都在本地，不用 CDN，整个文件夹拷到任意服务器都能打开。中英双语，右上角切换。

| 文件 | 是什么 | 怎么对待 |
|---|---|---|
| `src/index.html` | 页面模板，`{{…}}` 是占位符 | 改文案改这里 |
| `assets/site.css`、`assets/site.js` | 样式和交互 | 直接改 |
| `build.py` | 填模板、拷样片、裁字体；`--page` 只出页面和字体 | 本地预览时跑；发布时由 CI 跑 |
| `small.py` | 从 `media/` 原版增量生成网页派生文件：`media/s/`（卡片长边 768、风格包 1280，CRF 27）、`media/w/`（风格包样帧墙）、`media/m/`（首页轮播 `HERO` 与 Lightbox 弹窗共用的流畅播放版，长边 1280、CRF 27 + 80k AAC，原版 ≤ 500 KB 直接复用）；按原版 `sha256` 比对，没变就不重出；在 CI 里生成后自动清理 `media/` 根目录冗余原版副本 | `build.py` 和发布时自动调用 |
| `src/llms.txt` | 给 AI 检索用的简介和文档链接（[llms.txt 约定](https://llmstxt.org/)），页面 `<head>` 里另有 canonical、Open Graph 分享卡片 | 改这里，风格数量用 `{{…}}` 占位符，`build.py` 填好写成 `llms.txt`；README 改了定位或入口时一起改 |
| `index.html`、`llms.txt` | 生成物 | 不进仓库，发布时生成 |
| `fonts/` | 按页面用到的字裁出来的字体（思源黑体、思源宋体、JetBrains Mono，均为 OFL） | 生成物，不进仓库，发布时生成 |
| `media/` | 样片媒体目录：`media/s/` 是卡片缩略版，`media/m/` 是首页轮播与放大弹窗共用的 1280px 网页流畅播放版（确保 Safari/iOS 全端秒开）；真正无妥协的 CRF 18 1080p 原版留在 GitHub Release「media」，在弹窗和案例区提供「下载 1080p 原片」直链，线上 Pages 打包前由 `small.py` 自动清理冗余原版副本，稳控整站体积在 1 GB 以内 | 生成物，不进仓库 |

```bash
cd samples && npm install && cd ..   # 字体来源（@fontsource）
pip install fonttools brotli
python3 site/build.py
cd site && python3 -m http.server   # 本地预览 http://localhost:8000
```

「真实应用」一节由 `build.py` 的 `cases_html()` 从 `cases/<名字>/case.json` 生成（设计见 [cases/README.md](../cases/README.md#介绍页模块)）：`status` 是「完成」、成片和封面登记在 `media.json`、每段有实际起止的案例放播放器，其余只出一张「制作中」的卡片。卡片只加载封面 `media/case-<名字>.jpg`，点开才加载中版 `case-<名字>-mid.mp4`；「下载原版 1080p」直接链接到 GitHub Release「media」里的 `case-<名字>.mp4`。案例的成片不出小版。整支汇总里的「用时和用量」读 `log.md` 末尾「## 汇总」下的表。

「手上有材料，想做成什么样的视频？」一节由 `build.py` 的 `material_html()` 从 Skill 的 `data/by-material.json` 生成（和 Skill 的 `index.md` 同一份正本），改对应关系只改那个文件。每种材料一块，里面是它能做成的几种视频（1–4 支，各带一句可以这么说）。点画面在放大弹窗里播，只在这种材料的几支里翻，不动样片区的分类；点「看适合做什么和提示词」才跳到样片区对应的卡片；点「看同类 N 支」跳到样片区，只看这一类。

「风格包」一节由 `packs_html()` 从 `packs/<名字>/meta.json` 生成：上面标签切换包，每个包从上到下是来源样片、样帧墙、完整演示片。样帧由 `small.py` 的 `walls()` 从横屏演示片里截（时间按 `demo/segments.json` 累加），每种切换一套，存成 `media/w/<包>-<键>-<部件>-320.jpg`（墙上）和 `-960.jpg`（放大时才加载），不进仓库；改上墙名单、先后、取样时刻只改 `meta.json` 的 `shots`，写法见 [packs/README.md](../packs/README.md#一个风格包里有什么)。本地要看样帧和跳播，先 `python3 scripts/media.py pull dark-keynote news-brief style-swap` 再跑 `build.py`；`python3 -m http.server` 不支持从中间开始放，跳播要换支持分段请求的服务器看。

样片区按用途分类：由 `build.py` 的 `gallery()`、`card()` 从 Skill 的 `data/by-use.json` 生成（6 组 17 类，改归类、先后、通俗名只改那个文件）。每类里按文件里的先后排，「全部」是每类轮流各出一支。卡片只有类名、名字、「适合」和收起的风格提示词；`show_name`、`show_fit` 是页面专用的通俗说法，没写就用样片原来的名字和「适合」；英文「适合」取 `en_fit`，每支都要有，漏了 `build_index.py --check` 报错。选中一类时，按钮下面露出这一类「先准备什么」（`prep_html()`，读 `by-use.json` 的 `prep`）：默认只有两行，例句和「没有怎么办」收在「怎么跟 AI 说」里；材料名跳到「手上有材料」一节对应的那块；选「全部」时不显示。页面正文不写「C 类、T 类、G 类」，统一说「代码画的、真实素材、AI 生成」（`KIND`）；案例文字上页面时由 `CASE_WORDS` 换成这套说法，`case.json` 不动。

版本号和日期由 `build.py` 从 Skill 的 `CHANGELOG.md` 第一行自动取，不用手改。推到 `main` 后由 `.github/workflows/pages.yml` 发布到 GitHub Pages（仓库设置里 Pages 的来源选 GitHub Actions）：先 `build.py --page` 按最新的 Skill 数据和样片生成页面和字体，再拷静帧并从 Release「media」下载视频，缓存并运行 `small.py` 增量生成 `media/s/` 与 `media/m/`，且在 CI 中自动清理 `media/` 根目录冗余原版副本（仅保留 `s/`、`m/`、案例中版/封面与 `og:image`），原版 1080p 母带由 Release 直链提供下载。需要 ffmpeg（本地没有时 `small.py` 用 imageio-ffmpeg 自带的）。
