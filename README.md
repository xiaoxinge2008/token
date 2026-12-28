# 聚流 TokenFlow · 大模型 Token 聚合分发平台（演示站）

一套零依赖的静态官网，用于展示「大模型 Token 聚合分发」类平台的产品叙事、模型矩阵、网关架构与计费方式。
内容结构参考《心智无限 · 企业 AI 基础设施与定制服务》公司介绍（模型供应与调度 / 用量与成本管理 / 数据与模型定制三条主线），
并按聚合分发平台的需要补齐了模型清单、价格与接入文档模块。

## 目录结构

```
tokenflow/
├── index.html    页面结构与全部中文文案（源语言）
├── styles.css    设计系统与响应式样式
├── app.js        模型数据 + 交互 + 多语言运行时（筛选、搜索、弹窗、代码切换、动画）
├── i18n-en.js    英文语言包（界面文案 + 16 家厂商介绍）
├── i18n-es.js    西班牙语语言包
├── i18n-ja.js    日语语言包
└── README.md
```

## 节日主题（2027 新年）

- 视觉：午夜靛蓝底 + 暖金/浆果红主渐变；顶栏金紫渐变边、Logo 右上「2027」徽标、Hero 右侧巨型 2027 水印、金色粒子 + 周期烟花 canvas（尊重 `prefers-reduced-motion`）
- Hero 新增 2027 元旦倒计时（北京时间 2027-01-01 00:00，四语，跨年后自动变为「2027 新年快乐」）
- 主题覆盖集中在 `styles.css` 末尾「2027 New Year theme」；2026 圣诞层保留在上方，如需回滚删除新块即可

## 官方报价单 · 每日更新

- `prices.json`：各模型**官方价**、折扣率与最后核对日期（`checkedAt`）；页面启动时 `fetch('prices.json', {cache:'no-store'})` 实时拉取并合并（`app.js` 的 `loadLivePrices / applyLivePrices`），拉不到时回退到内嵌数据
- `scripts/check-prices.mjs`：**四家官网都有真实解析器**，命中即自动改价——DeepSeek（服务端渲染价格表）、智谱 `docs.bigmodel.cn`（「最新模型」表）、Kimi（价格表内嵌 JS 行，按行正则）、通义千问（阿里云帮助中心 HTML 表格，两种形态）；未命中保留上次值并在 `sources` 记录原因
- `.github/workflows/update-prices.yml`：每天 08:30（北京时间）自动跑一次核对脚本；**只有官方价真的变了才写 `prices.json` 并提交**（无变化时文件不动、不产生 commit），`checkedAt` 即最近一次变价日期
- 展示：卡片同时给出「官网价」与「最低折扣价（含折扣标签）」，详情弹窗为「官网价 | 折扣 | 对外价」三列
- 角标双日期同步：**最近核价** = 读取 GitHub Actions `update-prices` 最近一次成功运行的时间（页面直连公开 API，10 分钟会话缓存，失败回退当天）；**价格更新于** = `prices.json.checkedAt`（最近一次真实变价日，变价当天两者同日）
- Kimi 官方价按官网人民币口径：K3.1 Pro ¥13/¥68、Highspeed ¥26/¥136、K3 ¥20/¥100（7 折对外 ¥14/¥70）

## 多语言

- 源语言是中文，直接写在 `index.html` 与 `app.js` 的 `PROVIDERS` 里；其他语言放在 `i18n-*.js`：`ui`（按中文原文索引的界面词典）、`html`（含标签块的整段替换）、`p`（各厂商的 org / desc / intro / tags / scenes / roles）、`counts`、`ph`。
- 切换时 `applyLanguage()` 会翻译 DOM 文本节点、重渲染卡片/热力图/代码示例，并写入 `localStorage.tf_lang`；切回中文从 `node.__tf` 还原，不丢原文。
- 新增界面文案：在 HTML 里照常写中文，到三个 `i18n-*.js` 的 `ui` 里补同键翻译即可；缺译时自动回退中文。
- 新增厂商：在 `PROVIDERS` 加条目后，在三个语言包的 `p.<id>` 补 `org / desc / intro / tags / scenes / roles`。

直接双击 `index.html` 即可预览，无需构建、无需联网（不依赖任何 CDN 与外部字体）。

## 页面模块

| 模块 | 说明 |
| --- | --- |
| 顶部公告 + 导航 | 新模型上线与赠额提示，滚动吸顶，移动端汉堡菜单 |
| Hero | 主标题、四个关键指标、可切换模型的 cURL 示例卡 |
| 模型矩阵 | 16 家厂商，版本与价格为 **2026-12-24** 官网口径（每日核价，`app.js` 顶部 `PRICE_DATE` 控制日期；每张卡带报价日角标，弹窗带官方价目页链接）。**支持中文 / English / Español / 日本語 四语切换**（导航栏右侧下拉列表，默认中文，选择记入 localStorage）：国际 3（Claude Fable 5.2/Opus 5.6/Sonnet 5.6、GPT‑6.2 Astra/Sol、Gemini 4 Carbon/Neon/Hydrogen）、国产六小龙 6（智谱 GLM‑5.4 / 5.3‑FlashX、Kimi K3.1 Pro、MiniMax M4 / M4‑Highspeed、阶跃 Step 5、百川 M3‑Plus、文心 ERNIE‑5.5 Flash）、国产其他 7（DeepSeek V4.1 Flash、通义 Qwen4‑Max、豆包 Seed Evolving / 2.2‑turbo、混元 Hy4、星火 X2.6、天工 SkyClaw v1.0、商汤 V6.5）。支持分组筛选 + 关键词搜索，可打开详情弹窗查看简介、代表模型表、服务容量与适用场景 |
| 平台架构 | 三层示意：调用方 → 聚流网关（鉴权 / 路由 / 限流 / 缓存 / 计量 / 追踪）→ 供应渠道 |
| 核心能力 | 协议兼容、路由与故障切换、用量核算、密钥额度、可观测性、数据合规 |
| 服务容量 | 数字计数动画 + 代表模型 TPM 对比条形图 |
| 峰谷调度 | 7×24 峰谷热力图 + 测算器：选模型、拖调用量与可延迟比例，实时给出每月节省（DeepSeek 工作日 12–18 点双峰、文心 08–22 点日峰） |
| 接入方式 | 三步流程 + Python / Node.js / cURL / 流式 四套代码示例，支持复制 |
| 价格 | 按量付费 / 企业包量 / 专有云三档 + 用量阶梯折扣表 |
| 应用场景 | 研发知识工作、业务流程客服、营销多模态、数据与模型研发 |
| FAQ | 六个常见问题的折叠说明 |
| CTA / 页脚 | 转化入口、栏目导航与免责声明 |

## 修改指引

- **换品牌**：全局替换「聚流」与「TokenFlow」，以及 `index.html` 中的 favicon、`app.js` 中的域名 `api.tokenflow.cn`。
- **改模型**：编辑 `app.js` 顶部的 `PROVIDERS` 数组。每个条目的字段：
  `id / name / org / group(intl|tiger|cn) / mark / c1,c2(色值) / tags / short / desc / intro / models[{n,t,ctx,pin,pout}] / cap[[值,标签]] / scenes / pin / pout / ctx / daily`。
  卡片和详情弹窗都由这份数据自动渲染，新增厂商只需追加一条。
- **改价格与容量**：同上的 `models`、`cap`、`pin/pout` 字段，以及 `index.html` 容量区的手写条形图（`--w` 控制长度）。
- **改配色**：`styles.css` 顶部 `:root` 中的 `--brand / --brand-2 / --grad` 等变量。

## 说明

- 官网价取自各厂商官方公开价目页（2026 年 12 月）；**对外价 = 官网价 × 报价单折扣率**（2026-12-15《枫清模型报价》：DeepSeek、GLM 0.45，Kimi K3 0.7，Qwen3.8-Max 0.85），在 `app.js` 的 `PROVIDERS[].models[].rate` 里维护，页面运行时计算
- 模型版本与输入/输出单价均取自各厂商官方公开价目页（2026 年 12 月），国际模型以 USD、国产模型以 CNY 计，均按每百万 Token 计；含峰谷或阶梯定价的取标价 / 高峰价。
- 原「六小虎」中的零一万物已于 2026 年 9 月停止公开 API 服务，故以文心（ERNIE）补位；如不需要可自行调整 `PROVIDERS` 中的 `group` 字段。
- 站内的容量、SLA、域名与邮箱为**演示口径**，不代表真实报价或承诺，页脚已标注。
- 架构能力不等同于无中断保证；正式对外发布前，请以实际接入方案与合同条款替换相关表述。
- 模型名称与商标归各自权利人所有，本站与上述厂商不存在隶属或代理关系。
