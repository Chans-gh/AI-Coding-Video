# 样片资产库

从[图册](gallery.md)按外观挑选，或从仓库根目录运行以下命令。检索、裁切和直接取图都在本地完成，无需登录课程仓库。

```bash
python3 samples/tools/library.py find                  # 列出全部资产
python3 samples/tools/library.py find 林微澜            # 也可搜角色、场景、道具、服装、产品、样片号
python3 samples/tools/library.py find 写实 白西装
python3 samples/tools/library.py show character/real-female-b2
python3 samples/tools/library.py path 'character/real-female-b2#upper'
python3 samples/tools/library.py check
```

## 选用顺序

1. 先看本片指定的人、产品、品牌和事实要求。列出需要的角色、造型、道具与场景，逐项查库，阅读卡片的 `prompt`、`avoid` 和可选的 `negative_prompt`。选了谁、穿哪套、由哪张图负责什么，记在分镜和素材清单里。没有合适资产时才补拍、生成或请用户提供。
2. 同一角色跨镜头沿用 `identity`。A1/A2 是林微澜的通勤和运动装，B1/B2 是沈清晏的黑礼服和白西装。旧工作图的字母与库内编号相反，按角色名查。服装图只管款式，换装时从角色描述中去掉原服装及禁止换装的要求。多角色时写明每个角色的位置。
3. 场景主图为低写实 3D 动画风格。写实项目可借布局、光线和机位，先检查画风。产品标签保持空白，文字后期叠加。多视图用于生图，给视频模型只传选好的单镜头关键帧，避免出现分身或拼图。
4. 仓库 C 类保持纯代码。T 类优先查有记录的真实素材，遵守公共领域和 CC0 规则。这批母版按生成或虚构素材管理，适合 G 类。不能替代实拍凭证、实测数据或客户指定的商品图。T-033 的历史裁图仅作为定位线索。

## 动画角色和场景怎么搭配

先用 `find` 搜中文名。用 `show` 查看 `base` 对应的主图、`role` 标明的用途和可选的 `crops`。下表的后缀加在主图 ID 后。表格图从左上角开始按行编号，从 1 起算。带井号的参数在命令行用引号包住。

| 需要的镜头 | 优先选用 | 调用注意事项 |
|---|---|---|
| 连续剧情 | 林夏、苏小满、沈棠、许念念依次是 `character/female-a` 至 `character/female-d` | 用八视图核对转身，常规镜头用 `/full-body`，半身头像用 `/bust`。按 `identity` 区分同一字母的写实人物 |
| 表情和说话近景 | `/head-turn`、`/expressions#2`、`/mouth-shapes#1` | 先看表格，再选所需的一格。近景用头部转面锁脸，表情或口型只管局部 |
| 动作、道具和换装 | `/poses`、`/hands-accessories`、`/acting`、`/lighting`、`/outfit-home` | 只带当前动作需要的参考。换居家服时移除日常服装约束 |
| 动物剧情 | `character/cat`、`raccoon`、`elephant`、`tiger`（均用 `character/` 前缀） | 四脚本体与加 `-anthro` 的直立拟人版是不同角色，不跨镜头互换 |
| 换时间、走位和切机位 | 场景主图加 `/night`、`/plan`、`/angles#5` | 夜景只管光线，俯视图辅助走位，九宫格选一格辅助构图。工作室用 `/dusk`。街道俯视图的店铺结构有偏差。小格只作参考，出片前核对清晰度 |
| 录课与产品 | `scene/lecture-studio/strip`、`scene/product-stage/angle-45` | 演播室使用带状屏版，产品台可用右前方视角 |
| 瑜伽 | `character/xiaonuan` 与 `scene/yoga-studio` | 瑜伽室图里已有小暖，仅取空间和光线，避免重复人物 |

```bash
python3 samples/tools/library.py find 林夏 表情
python3 samples/tools/library.py show scene/cafe/angles
python3 samples/tools/library.py path 'scene/cafe/angles#5'
```

例如林夏在咖啡馆的中景，生图时按顺序使用 `["library:character/female-a/full-body", "library:scene/cafe", "library:scene/cafe/angles#5"]`。明确图一负责人物，图二负责空间，图三只负责机位。若指定写实风格，优先查写实人物资产。

## 接入样片

**直接使用已有画面**时，在 G 类样片 `assets.json` 的 `items` 中放以下条目。省略井号后缀会取完整母版。具体裁切名见 `show` 输出的 `crops`，坐标单位为原图像素，依次为左、上、宽、高。裁图保留背景，透明抠图须另做并记录。

```json
{"file":"assets/host.png","library":"character/real-female-b2#upper"}
```

**制作新镜头**时，按顺序填写生图参考列表。可以混用库内 ID 与本片已准备好的图片。把示例中的模型、许可和提示词换成本片实际值。只有执行生成步骤才会把所选参考图交给配置的适配器。

```json
{
  "file": "assets/keyframe.jpg",
  "kind": "生图",
  "model": "填写所用模型",
  "references": ["library:character/real-female-b2#upper", "library:prop/laptop", "library:scene/studio"],
  "prompt": "单幅写实中景。图一锁定讲师面部和白西装，图二只负责笔记本外观，图三只参考工作室布局。讲师坐在桌边打开电脑，左侧留白。无字、无标志。",
  "license": "填写实际许可"
}
```

在 `samples/` 下用实际编号执行 `python3 tools/assets.py G-编号` 和 `python3 tools/assets.py G-编号 --check`。直接取图不调用生成服务。工具把结果存入本片 `assets/`，向清单写回 `library_sources`，保留 ID、版本、校验值和裁切坐标。多张参考图的顺序以 `references` 为准。视频用 `ref` 指向本片关键帧，按需用 `last` 指定尾帧。旧文件默认保留，改引用后确认需要重做时加 `--only assets/host.png --force`。只渲染已备好的样片不需要母版库。

## 维护与范围

- [catalog.json](catalog.json) 是卡片正本。上游固定在其中的 `revision`，原路径为课程仓库 `library/<file>`，保留上游 Git 对象 ID 和文件 SHA-256。卡片提示词用于描述外观，未记录的原始生成参数不要推测。改图或裁切时保留旧 ID，给新版独立 ID 和版本。新增后更新图册，运行 `library.py check` 和 `python3 scripts/test_asset_library.py`。
- 工具随 Skill 代码同步，母版只在仓库根目录保留一份。单独安装 Skill 或拷贝样片工具时，可将 `AICV_LIBRARY` 指向含 `catalog.json` 的库目录。裁图输出到被忽略的 `samples/out/library/`，不要在清单写绝对路径。
- 前两批母版由维护者自行生成，已确认可随本仓库公开收录并用于样片制作。使用本地副本无需访问上游私有课程库。后续新增素材按各自来源记录许可，代码的 MIT 许可不自动适用于素材。不要提交生成服务的上传记录、临时链接或密钥。
- 场景扩展文件沿用上游的 `gen/` 路径。使用时按资产 ID 引用，不用记文件名。格图的 `grid` 依次存内部竖线的横坐标与横线的纵坐标，裁切每边向内留 3 像素避开格线。
