/* =========================================================
   聚流 TokenFlow — 前端交互与模型数据
   ========================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     1. 模型数据（示例口径，实际以控制台报价为准）
     --------------------------------------------------------- */
  /* 报价单日期：每日按各厂商官网公示价核对后更新此日期 */
  /* 报价日期 = 当天（北京时间 UTC+8），每次加载实时计算 */
  function todayBJ() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    var m = String(d.getUTCMonth() + 1).padStart(2, "0");
    var day = String(d.getUTCDate()).padStart(2, "0");
    return d.getUTCFullYear() + "-" + m + "-" + day;
  }
  function fmtBJ(iso) {
    var d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000);
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate()) + " " + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes());
  }
  /* 价格更新日期 = 最近一次官方价发生变动的日期（prices.json 的 checkedAt，变价时由定时任务写入） */
  var PRICE_DATE = "2026-12-25";
  /* 最近一次 08:30 核价任务的实际运行时间（GitHub Actions 运行记录） */
  var CHECK_TIME = "";

  /* 各厂商官方价目页 */
  var PRICE_SRC = {
    claude: "https://platform.claude.com/docs/en/about-claude/pricing",
    gpt: "https://developers.openai.com/api/docs/pricing",
    gemini: "https://ai.google.dev/gemini-api/docs/pricing",
    glm: "https://www.bigmodel.cn/pricing",
    kimi: "https://platform.kimi.com/docs/pricing/chat",
    minimax: "https://platform.minimax.cn/docs/pricing/overview",
    stepfun: "https://platform.stepfun.com/docs/zh/guides/pricing/details",
    baichuan: "https://platform.baichuan-ai.com/prices",
    ernie: "https://cloud.baidu.com/doc/qianfan/s/wmh4sv6ya",
    deepseek: "https://api-docs.deepseek.com/zh-cn/quick_start/pricing/",
    qwen: "https://help.aliyun.com/zh/model-studio/qwen4-max",
    seed: "https://ai.volcengine.com/model",
    hunyuan: "https://cloud.tencent.com/document/product/1823/130055",
    spark: "https://www.xfyun.cn/activities/promotion",
    skywork: "https://www.tiangong.cn/",
    sensenova: "https://www.sensecore.cn/help/docs/model-as-a-service/nova/pricing"
  };

  var PROVIDERS = [
    /* ---------------- 国际模型 ---------------- */
    {
      id: "claude",
      name: "Claude",
      org: "Anthropic · 美国",
      group: "intl",
      mark: "Cl",
      c1: "#e07a52",
      c2: "#f5b98f",
      tags: ["1M 上下文", "Agent", "深度推理"],
      desc: "Fable 5.2 负责最难的长程推理，Opus 5.6 是长程编码主力，Sonnet 5.6 兼顾速度与智能，Haiku 5.5 承接高并发轻任务。四档统一 1M 上下文、128K 输出。",
      intro: "Claude 当前为 Fable、Opus、Sonnet、Haiku 四档产品线，全部支持 1M Token 上下文与 128K 单次输出，文本与图像输入、工具调用为标配。Fable 5.2 面向需要长程自主规划的高难度任务（$8/$40 每百万 Token）；Opus 5.6 是长程 Agentic 编码与知识工作的默认选择（$4/$20）；Sonnet 5.6 在速度与智能之间取平衡（$2/$10），适合线上主力；Haiku 5.5 面向分类、抽取、路由等高频低延迟场景，100K 以内提示词输入仅 $0.10。同一套提示与工具协议在四档之间通用，便于按环节降档控成本。",
      models: [
        { n: "claude-fable-5-2", t: "长程推理旗舰", ctx: "1M", pin: "$8", pout: "$40" },
        { n: "claude-opus-5-6", t: "长程编码与知识工作", ctx: "1M", pin: "$4", pout: "$20" },
        { n: "claude-sonnet-5-6", t: "速度与智能平衡", ctx: "1M", pin: "$2", pout: "$10" },
        { n: "claude-haiku-5-5", t: "高并发轻任务", ctx: "1M", pin: "$0.10", pout: "$0.50" }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["5 万", "RPM 请求速率"], ["1 万", "并发请求"]],
      scenes: ["长程 Agent 与工具调用", "仓库级代码重构", "长文档与研报分析", "合同条款比对"],
      pin: "$2 起",
      pout: "$10 起",
      ctx: "1M",
      daily: "2,000 万 / 日"
    },
    {
      id: "gpt",
      name: "GPT / OpenAI",
      org: "OpenAI · 美国",
      group: "intl",
      mark: "GP",
      c1: "#10a37f",
      c2: "#5ee0bd",
      tags: ["1M 上下文", "Coding", "Computer Use"],
      desc: "Astra 支持 105 万 Token 上下文、128K 输出，主打编码、操作电脑与文档编辑；Sol 沿用 $2/$10 的低价，可开 Ultrafast 加速档。",
      intro: "OpenAI 当前主力是 GPT-6.2 的双档结构：Astra 面向编码、Computer Use 与文档编辑，105 万 Token 上下文、128K 输出，标准价 $8 输入 / $40 输出，缓存输入低至 $0.40；Sol 保持 $2/MTok 输入、$10/MTok 输出、$0.10 缓存输入的价格，是通用高频调用的首选。两个模型都支持 Ultrafast 加速档与多智能体委派（Responses API 的 Multi-agent beta），并且兼容 Chat Completions 与 Responses 两套端点。",
      models: [
        { n: "gpt-6.2-astra", t: "深度推理 / Computer Use", ctx: "1.05M", pin: "$8", pout: "$40" },
        { n: "gpt-6.2-sol", t: "通用主力", ctx: "1M", pin: "$2", pout: "$10" }
      ],
      cap: [["3,000 万", "日请求容量"], ["3 亿", "TPM 吞吐"], ["8 万", "RPM 请求速率"], ["2 万", "并发请求"]],
      scenes: ["通用助手", "Computer Use 自动化", "文档编辑与批注", "结构化抽取"],
      pin: "$2 起",
      pout: "$10 起",
      ctx: "1.05M",
      daily: "3,000 万 / 日"
    },
    {
      id: "gemini",
      name: "Gemini",
      org: "Google DeepMind · 美国",
      group: "intl",
      mark: "Ge",
      c1: "#4285f4",
      c2: "#a78bfa",
      tags: ["Gemini 4", "原生多模态", "百万上下文"],
      desc: "Carbon 负责前沿深度推理，Neon 均衡，Hydrogen 走快速档；全部原生支持文本、图像、音频、视频与 PDF 直读。",
      intro: "Gemini 4 系列分出三种运行档位：Carbon（$4/$20）偏审慎的深度推理，Neon（$3/$15）在速度与推理深度之间取中，Hydrogen（$1.50/$7.50）主打快速与高吞吐。三档均为 1M 统一上下文、64K 默认输出（可长解码至 1M），原生接受文本、图像、音频、视频与 PDF，并支持搜索接地、代码执行、函数调用与 Computer Use。上一代 Gemini 3.5 Flash-Lite 仍在售，$0.30/$2.50，适合海量低成本任务。",
      models: [
        { n: "gemini-4-carbon", t: "前沿深度推理", ctx: "1M", pin: "$4", pout: "$20" },
        { n: "gemini-4-neon", t: "均衡档", ctx: "1M", pin: "$3", pout: "$15" },
        { n: "gemini-4-hydrogen", t: "快速档", ctx: "1M", pin: "$1.50", pout: "$7.50" },
        { n: "gemini-3.5-flash-lite", t: "最低成本", ctx: "1M", pin: "$0.30", pout: "$2.50" }
      ],
      cap: [["4,000 万", "日请求容量"], ["4 亿", "TPM 吞吐"], ["10 万", "RPM 请求速率"], ["2.5 万", "并发请求"]],
      scenes: ["整库代码分析", "视频与音频理解", "长 PDF 抽取", "批量内容审核"],
      pin: "$0.30 起",
      pout: "$2.50 起",
      ctx: "1M",
      daily: "4,000 万 / 日"
    },

    /* ---------------- 国产六小龙 ---------------- */
    {
      id: "glm",
      name: "智谱 GLM",
      org: "智谱 AI · 国产六小龙",
      group: "tiger",
      mark: "GLM",
      c1: "#1e6fff",
      c2: "#38bdf8",
      tags: ["1M 上下文", "Loop Transformer", "国产化"],
      desc: "旗舰 GLM-5.4 擅长复杂编程与长程推理，可用代码生成视频与 3D 模型；5.3-Flash 把单价压到 1/10 并把多模态能力下放。",
      intro: "智谱当前旗舰是 GLM-5.4：Loop Transformer 架构，1M 上下文，输入 ¥8 / 输出 ¥28 每百万 Token，缓存命中 ¥2，擅长复杂编程、长程推理，并能用代码生成视频与 3D 模型，原生接受图片、视频、文件与文本。GLM-5.3-Flash 是原生多模态的轻量档，输入 ¥0.8 / 输出 ¥2.8、缓存命中 ¥0.23，官方称部分能力对齐 Claude Opus 4.8，价格约为其 1/40，适合把多模态能力铺到全量业务。",
      models: [
        { n: "glm-5.4", t: "旗舰", ctx: "1M", pin: "¥8", pout: "¥28", rate: 0.45 },
        { n: "glm-5.3-flash", t: "多模态轻量", ctx: "1M", pin: "¥0.8", pout: "¥2.8", rate: 0.45 },
        { n: "glm-5.3-flashx", t: "多模态", ctx: "1M", pin: "¥2", pout: "¥7" }
      ],
      cap: [["1,500 万", "日请求容量"], ["1.2 亿", "TPM 吞吐"], ["4 万", "RPM 请求速率"], ["1 万", "并发请求"]],
      scenes: ["中文客服与工单", "代码生成视频 / 3D", "表单票据识别", "信创国产化替代"],
      pin: "¥0.8 起",
      pout: "¥2.8 起",
      ctx: "1M",
      daily: "1,500 万 / 日"
    },
    {
      id: "kimi",
      name: "Kimi",
      org: "月之暗面 Moonshot · 国产六小龙",
      group: "tiger",
      mark: "Ki",
      c1: "#6d3ff5",
      c2: "#b18bff",
      tags: ["3 万亿参数", "1M 上下文", "原生视觉"],
      desc: "K3.1 Pro 主打代码、3D 创作与金融建模；Highspeed 版约 3 倍速、价格翻倍；K2 系列将于 12 月底下线。",
      intro: "Kimi 当前旗舰是 K3.1 Pro：3 万亿级参数、原生支持视觉理解、104 万 Token 上下文，在代码、3D 创作、金融研究与建模上提升明显，价格 ¥13 输入 / ¥68 输出每百万 Token，缓存命中 ¥1.30。需要更低延迟时可选 K3.1 Pro Highspeed（约 3 倍速，¥26/¥136）。上一代 K3 是 2.8 万亿参数的开源旗舰，仍以 ¥20/¥100 提供服务。K2 系列自 2026 年 10 月起停止向新用户开放，12 月底全线下线，建议提前迁移。12 月新公布的 K3.2 Flash（输入 ¥2 / 输出 ¥8、缓存命中 ¥0.04、1M 上下文、原生图片与视频输入）暂未上线 API 开放平台，需联系销售采购。",
      models: [
        { n: "kimi-k3.1-pro", t: "3 万亿参数旗舰", ctx: "1M", pin: "¥13", pout: "¥68" },
        { n: "kimi-k3.1-pro-highspeed", t: "高速版（约 3×）", ctx: "1M", pin: "¥26", pout: "¥136" },
        { n: "kimi-k3", t: "开源旗舰", ctx: "1M", pin: "¥20", pout: "¥100", rate: 0.7 }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["5 万", "RPM 请求速率"], ["1.2 万", "并发请求"]],
      scenes: ["长文档与研报分析", "3D 创作与建模", "金融研究与建模", "复杂问题拆解"],
      pin: "¥13 起",
      pout: "¥68 起",
      ctx: "1M",
      daily: "2,000 万 / 日"
    },
    {
      id: "minimax",
      name: "MiniMax",
      org: "MiniMax · 国产六小龙",
      group: "tiger",
      mark: "Mm",
      c1: "#ff5c38",
      c2: "#ffb03a",
      tags: ["2.74T 参数", "原生多模态", "第一梯队"],
      desc: "1M 上下文原生多模态，覆盖编程、芯片设计、金融与 Computer Use；语音、音乐、视频产品线一并在售。",
      intro: "MiniMax-M4 是当前旗舰：2.74 万亿总参数、单 Token 激活 66B，1M 上下文，原生多模态，覆盖编程、专业知识、芯片设计、金融商业、3D/游戏/视频设计与 Computer Use，在 12 月的国产评测中与 Kimi K3.1 Pro 并列第一梯队，而每题成本约为其一半。价格 ¥5 输入 / ¥20 输出每百万 Token，缓存读取 ¥0.30，可用 effort 参数调思考深度。轻量档 M3.1-Flash（¥1/¥4）承接高频编码与抽取任务，语音、音乐、视频模型按各自产品线计费。",
      models: [
        { n: "MiniMax-M4", t: "原生多模态旗舰", ctx: "1M", pin: "¥5", pout: "¥20" },
        { n: "MiniMax-M4-Highspeed", t: "高速版", ctx: "1M", pin: "¥10", pout: "¥40" },
        { n: "MiniMax-M3.1-Flash", t: "编码 / 抽取 Flash", ctx: "1M", pin: "¥1", pout: "¥4" }
      ],
      cap: [["1,200 万", "日请求容量"], ["1 亿", "TPM 吞吐"], ["3 万", "RPM 请求速率"], ["8,000", "并发请求"]],
      scenes: ["长程编码", "芯片与工业设计", "金融与商业分析", "有声内容与配音"],
      pin: "¥1 起",
      pout: "¥4 起",
      ctx: "1M",
      daily: "1,200 万 / 日"
    },
    {
      id: "stepfun",
      name: "阶跃星辰 StepFun",
      org: "阶跃星辰 · 国产六小龙",
      group: "tiger",
      mark: "St",
      c1: "#2f6bff",
      c2: "#7dd3fc",
      tags: ["Agentic Work", "1M 上下文", "原生视频理解"],
      desc: "Step 5 以更低 Token 消耗完成复杂工作，原生支持文本、图片与视频输入；Flash 档把多模态推理拉到 ¥0.7 起。",
      intro: "阶跃星辰的旗舰 Step 5 定位 Agentic Work：1M 上下文，原生接受文本、图片与视频，用更低的 Token 消耗完成多步骤任务，输入 ¥7 / 输出 ¥20 每百万 Token（缓存命中 ¥0.70）。Step 3.7 Flash 是多模态推理档，256K 上下文，¥1.35/¥8.1；再往下 Step 3.5 Flash 以 ¥0.7/¥2.1 承接高频调用。语音与视频模型（StepAudio 3、Step-Video）按各自计费方式单独结算。",
      models: [
        { n: "step-5", t: "Agentic Work 旗舰", ctx: "1M", pin: "¥7", pout: "¥20" },
        { n: "step-3.7-flash", t: "多模态推理", ctx: "256K", pin: "¥1.35", pout: "¥8.1" },
        { n: "step-3.5-flash", t: "轻量高并发", ctx: "256K", pin: "¥0.7", pout: "¥2.1" },
        { n: "step-1o-turbo-vision", t: "视觉理解", ctx: "128K", pin: "¥2.5", pout: "¥8" }
      ],
      cap: [["1,000 万", "日请求容量"], ["8,000 万", "TPM 吞吐"], ["2.5 万", "RPM 请求速率"], ["6,000", "并发请求"]],
      scenes: ["多步骤 Agent 任务", "图片与视频理解", "智能硬件语音交互", "办公与网页设计"],
      pin: "¥0.7 起",
      pout: "¥2.1 起",
      ctx: "1M",
      daily: "1,000 万 / 日"
    },
    {
      id: "baichuan",
      name: "百川智能 Baichuan",
      org: "百川智能 · 国产六小龙",
      group: "tiger",
      mark: "Bc",
      c1: "#0ea5e9",
      c2: "#14b8a6",
      tags: ["医疗垂直", "32K", "私有化"],
      desc: "Baichuan-M3-Plus 面向病历与临床场景，M3 保留更强的医疗增强，通用档与私有化部署同步在售。",
      intro: "百川的重心在医疗健康。当前主力 Baichuan-M3-Plus：32K 上下文，输入 ¥5 / 输出 ¥9 每百万 Token（按 0.005 / 0.009 元每千 Token 折算），调用过程会自动触发医疗搜索并按独立价目另计。Baichuan-M3 保留更强的医疗增强能力，¥10/¥30。对医院、保险与健康管理类项目，垂直模型的准确率通常比通用旗舰更关键；平台同时支持私有化部署，满足院内数据不出网的要求。",
      models: [
        { n: "Baichuan-M3-Plus", t: "医疗主力", ctx: "32K", pin: "¥5", pout: "¥9" },
        { n: "Baichuan-M3", t: "医疗增强", ctx: "32K", pin: "¥10", pout: "¥30" }
      ],
      cap: [["800 万", "日请求容量"], ["6,000 万", "TPM 吞吐"], ["2 万", "RPM 请求速率"], ["5,000", "并发请求"]],
      scenes: ["病历结构化", "临床路径辅助", "健康管理问答", "保险理赔辅助"],
      pin: "¥5 起",
      pout: "¥9 起",
      ctx: "32K",
      daily: "800 万 / 日"
    },
    {
      id: "ernie",
      name: "文心 ERNIE",
      org: "百度 · 国产",
      group: "tiger",
      mark: "EB",
      c1: "#2932e1",
      c2: "#6b8cff",
      tags: ["MoE 280B", "1M 上下文", "峰谷定价"],
      desc: "280B 总参数、14B 激活，编程、3D 建模与知识工作为重点方向；支持峰谷分时计费，夜间成本更低。",
      intro: "文心当前基础模型是 ERNIE-5.5-Flash：280B 总参数、单 Token 激活 14B 的 MoE 架构，1M 上下文，重点优化编程、智能体、知识工作与深度研究，解码速度快。计费采用峰谷分时：08:00–22:00 为高峰，输入 ¥2 / 输出 ¥8；22:00–次日 08:00 为空闲，输入 ¥1 / 输出 ¥4，缓存命中 ¥0.2（空闲 ¥0.1）。对可延迟的批量任务，把调度放到夜间能直接省一半。",
      models: [
        { n: "ernie-5.5-flash", t: "旗舰基础模型", ctx: "1M", pin: "¥2", pout: "¥8" }
      ],
      cap: [["1,200 万", "日请求容量"], ["1 亿", "TPM 吞吐"], ["3 万", "RPM 请求速率"], ["8,000", "并发请求"]],
      scenes: ["编程与 3D 建模", "知识工作与深度研究", "夜间批量推理", "联网搜索问答"],
      pin: "¥2 起",
      pout: "¥8 起",
      ctx: "1M",
      daily: "1,200 万 / 日"
    },

    /* ---------------- 国产其他 ---------------- */
    {
      id: "deepseek",
      name: "DeepSeek 深度求索",
      org: "深度求索 · 国产",
      group: "cn",
      mark: "DS",
      c1: "#4d6bfe",
      c2: "#8ba0ff",
      tags: ["1M 上下文", "峰谷计费", "高吞吐"],
      desc: "deepseek-flash 与 deepseek-v4-pro 均为 1M 上下文、384K 输出，空闲时段价格是高峰的一半。",
      intro: "DeepSeek 当前两条线：deepseek-flash（V4.1-Flash-1214）是这套新架构里最小的尺寸，原生多模态视觉理解，1M 上下文、384K 输出，高峰 ¥2 输入 / ¥8 输出，空闲时段降至 ¥1/¥4，缓存命中低至 ¥0.02；deepseek-v4-pro 面向更难的任务，高峰 ¥9/¥27、空闲 ¥4.5/¥13.5。峰谷按北京时间判定：工作日 9–12 点、14–18 点为高峰，其余时段与周末全天按空闲计费，把批量任务挪到夜间是直接的降本手段。",
      models: [
        { n: "deepseek-v4.1-flash", t: "原生多模态主力", ctx: "1M", pin: "¥2", pout: "¥8", rate: 0.45 },
        { n: "deepseek-v4.1-pro", t: "复杂任务", ctx: "1M", pin: "¥9", pout: "¥27", rate: 0.45 }
      ],
      cap: [["5,000 万", "日请求容量"], ["5 亿", "TPM 吞吐"], ["12 万", "RPM 请求速率"], ["3 万", "并发请求"]],
      scenes: ["批量内容生成", "夜间批处理", "代码补全", "数据清洗与抽取"],
      pin: "¥2 起",
      pout: "¥8 起",
      ctx: "1M",
      daily: "5,000 万 / 日"
    },
    {
      id: "qwen",
      name: "通义千问 Qwen",
      org: "阿里云 · 国产",
      group: "cn",
      mark: "Qw",
      c1: "#7c3aed",
      c2: "#c084fc",
      tags: ["Qwen4-Max", "MoE", "多模态"],
      desc: "融合文本生成、图片与视频理解及深度思考，兼容 OpenAI 与 Anthropic 两套协议，可开显式缓存。",
      intro: "Qwen4-Max 是通义千问新一代旗舰：MoE 架构，融合文本生成、图片与视频理解与深度思考能力，擅长编程开发、办公、前端设计与复杂智能体任务，单次请求支持 1M 输入。价格 ¥10 输入 / ¥30 输出每百万 Token，缓存命中 ¥0.5，批量推理再打五折；同时兼容 OpenAI Chat Completions、Responses、Anthropic Messages 与 DashScope 四套协议，迁移时不必改写调用层。预览版 qwen4-max-preview 已下线，请求会自动路由到正式版。",
      models: [
        { n: "qwen4-max", t: "旗舰多模态", ctx: "1M", pin: "¥10", pout: "¥30" },
        { n: "qwen3.8-max", t: "上一代旗舰", ctx: "1M", pin: "¥12", pout: "¥36", rate: 0.85 }
      ],
      cap: [["3,000 万", "日请求容量"], ["3.5 亿", "TPM 吞吐"], ["9 万", "RPM 请求速率"], ["2 万", "并发请求"]],
      scenes: ["前端与全栈开发", "视频内容理解", "复杂 Agent 任务", "办公文档处理"],
      pin: "¥10 起",
      pout: "¥30 起",
      ctx: "1M",
      daily: "3,000 万 / 日"
    },
    {
      id: "seed",
      name: "豆包 Seed",
      org: "字节跳动 · 国产",
      group: "cn",
      mark: "Sd",
      c1: "#2563eb",
      c2: "#06b6d4",
      tags: ["1024K 上下文", "全模态", "超大规模"],
      desc: "主模型改为持续升级的 Doubao-Seed-Evolving，12 月 24 日已降价到 ¥3/¥15；2.2-turbo 同价，2.0-lite 统一音视图文理解只要 ¥0.6 起。",
      intro: "豆包 Seed 用「持续升级」的方式维护主模型：doubao-seed-evolving 是当前 Coding & Agent 主力，1024K 上下文、最大 256K 输出，12 月 24 日调价后输入 ¥3 / 输出 ¥15 每百万 Token（原 ¥6/¥30），缓存命中 ¥0.15。同代还有 Seed-2.2-turbo（效果与成本均衡，¥3/¥15，音频输入另计）。Seed-2.0-lite 是首款全模态理解模型，音视图文统一理解，按输入长度分档计费（¥0.6–1.8 / ¥3.6–10.8）。多模态侧 Seedream 负责图像、Seedance 负责视频，按张或按秒单独计费。",
      models: [
        { n: "doubao-seed-evolving", t: "Coding & Agent", ctx: "1024K", pin: "¥3", pout: "¥15" },
        { n: "doubao-seed-2.2-turbo", t: "均衡款", ctx: "256K", pin: "¥3", pout: "¥15" },
        { n: "doubao-seed-2.0-lite", t: "全模态理解", ctx: "256K", pin: "¥0.6", pout: "¥3.6" }
      ],
      cap: [["8,000 万", "日请求容量"], ["8 亿", "TPM 吞吐"], ["20 万", "RPM 请求速率"], ["5 万", "并发请求"]],
      scenes: ["全站默认模型", "营销素材批量生成", "短视频与短剧制作", "音视图文统一理解"],
      pin: "¥0.6 起",
      pout: "¥3.6 起",
      ctx: "1024K",
      daily: "8,000 万 / 日"
    },
    {
      id: "hunyuan",
      name: "腾讯混元 Hunyuan",
      org: "腾讯 · 国产",
      group: "cn",
      mark: "Hy",
      c1: "#0ea5e9",
      c2: "#6366f1",
      tags: ["Hy4", "限时五折", "3D 生成"],
      desc: "Hy4 目录价 ¥6/¥18，12 月 31 日前按五折结算；配合混元 3D 与图像生成，做游戏美术与工业展示比较顺手。",
      intro: "混元当前主力是 2026 年 11 月发布的 Hy4 系列：目录价 ¥6 输入 / ¥18 输出每百万 Token，自发布起至 12 月 31 日 23:59 按 50% 结算，实际单价 ¥3/¥9（折扣到期后恢复目录价）。腾讯云侧的 TokenHub 还接入了 DeepSeek 等模型并按峰谷计费。混元 3D 与图像生成是差异化能力，适合游戏美术、电商商品展示与工业仿真。",
      models: [
        { n: "hy4", t: "旗舰", ctx: "256K", pin: "¥6", pout: "¥18" }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["6 万", "RPM 请求速率"], ["1.5 万", "并发请求"]],
      scenes: ["游戏美术资产", "电商商品 3D 展示", "企业微信智能助手", "工业仿真建模"],
      pin: "¥6 起",
      pout: "¥18 起",
      ctx: "256K",
      daily: "2,000 万 / 日"
    },
    {
      id: "spark",
      name: "讯飞星火 Spark",
      org: "科大讯飞 · 国产",
      group: "cn",
      mark: "Sp",
      c1: "#1d4ed8",
      c2: "#38bdf8",
      tags: ["X2.6", "语音", "国产化"],
      desc: "新一代通用旗舰，支持对话、长文本与多模态推理；语音识别与合成仍是讯飞的传统强项。",
      intro: "星火当前旗舰是 Spark-X2.6：支持对话、长文本与多模态推理，官方标价为输入 ¥1.5 / 输出 ¥6 每百万 Token。讯飞的活动力度较大——截至 12 月 31 日按六折结算（¥0.9/¥3.6），叠加预存卡抵扣后相当于四点二折（¥0.63/¥2.52）。语音识别、合成与方言识别是讯飞的传统强项，适合口语陪练、会议转写与硬件语音交互，按字符或时长单独计费。",
      models: [
        { n: "spark-x2.6", t: "通用旗舰", ctx: "128K", pin: "¥1.5", pout: "¥6" }
      ],
      cap: [["1,000 万", "日请求容量"], ["9,000 万", "TPM 吞吐"], ["3 万", "RPM 请求速率"], ["8,000", "并发请求"]],
      scenes: ["口语陪练与评测", "会议实时转写", "方言识别", "硬件语音交互"],
      pin: "¥1.5 起",
      pout: "¥6 起",
      ctx: "128K",
      daily: "1,000 万 / 日"
    },
    {
      id: "skywork",
      name: "昆仑万维 Skywork",
      org: "昆仑万维 · 国产",
      group: "cn",
      mark: "Sk",
      c1: "#8b5cf6",
      c2: "#f472b6",
      tags: ["1M 上下文", "Agent", "超低价"],
      desc: "面向 Agent 工作流优化，1M 上下文承载长会话与长文档；音乐与视频生成产品线仍在并行迭代。",
      intro: "昆仑万维的天工平台当前主推 SkyClaw-v1.0：Agent 旗舰，1M 上下文，输入 ¥0.50 / 输出 ¥4.00 每百万 Token，官方定位是「主打真实工作流、定价约为同类一半」，适合长时间运行的 Agent 会话与长文档处理。多模态侧有 Skywork R1V4-Lite 等视觉智能体模型，音乐与视频生成产品线仍在并行迭代。对成本敏感又要长上下文的场景，这是目前单价最低的一档之一。",
      models: [
        { n: "SkyClaw-v1.0", t: "Agent 旗舰", ctx: "1M", pin: "¥0.50", pout: "¥4.00" },
        { n: "Skywork-R1V4-Lite", t: "多模态智能体", ctx: "128K", pin: "见官网", pout: "见官网" }
      ],
      cap: [["800 万", "日请求容量"], ["7,000 万", "TPM 吞吐"], ["2 万", "RPM 请求速率"], ["5,000", "并发请求"]],
      scenes: ["长会话 Agent", "长文档处理", "内容批量生产", "多模态智能体"],
      pin: "¥0.50 起",
      pout: "¥4 起",
      ctx: "1M",
      daily: "800 万 / 日"
    },
    {
      id: "sensenova",
      name: "商汤日日新 SenseNova",
      org: "商汤科技 · 国产",
      group: "cn",
      mark: "Sn",
      c1: "#0891b2",
      c2: "#22d3ee",
      tags: ["原生多模态", "256K", "私有化"],
      desc: "融合模态架构，图文视频原生统一；Reasoner 档 ¥4/¥16 承担推理类任务，支持私有化与专有云。",
      intro: "商汤日日新采用端到端的融合模态架构，视觉理解不是「CLIP + LLM」两段拼接。当前在售的 V6.5-Pro 输入 ¥3 / 输出 ¥9 每百万 Token，V6.5-Turbo 为 ¥1.5/¥4.5，V6-Reasoner 面向推理任务为 ¥4/¥16，上下文上限 256K（输入 252K / 输出 64K）。视觉、语音与拟人对话模型分别按千 Token、分钟或字符计费。对需要整体方案的企业，商汤的行业交付与私有化能力是主要价值。",
      models: [
        { n: "SenseNova-V6.5-Pro", t: "原生多模态", ctx: "256K", pin: "¥3", pout: "¥9" },
        { n: "SenseNova-V6.5-Turbo", t: "轻量多模态", ctx: "256K", pin: "¥1.5", pout: "¥4.5" },
        { n: "SenseNova-V6-Reasoner", t: "推理档", ctx: "256K", pin: "¥4", pout: "¥16" }
      ],
      cap: [["700 万", "日请求容量"], ["6,000 万", "TPM 吞吐"], ["1.8 万", "RPM 请求速率"], ["4,000", "并发请求"]],
      scenes: ["视频结构化", "工业视觉质检", "零售客流分析", "数字人播报"],
      pin: "¥1.5 起",
      pout: "¥4.5 起",
      ctx: "256K",
      daily: "700 万 / 日"
    }
  ];

  /* ---------------------------------------------------------
     2. 工具函数
     --------------------------------------------------------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     0. 多语言运行时（zh 为源语言，en / es / ja 来自 i18n-*.js）
     --------------------------------------------------------- */
  var LANGS = ["zh", "en", "es", "ja"];
  var TITLE_ZH = document.title;
  var META_ZH = (function () { var m = document.querySelector('meta[name="description"]'); return m ? m.getAttribute("content") : ""; })();

  /* 默认中文；仅当用户在下拉列表里主动选择过，才读取本地记忆 */
  var LANG = (function () {
    try {
      var saved = localStorage.getItem("tf_lang");
      if (saved && LANGS.indexOf(saved) > -1) return saved;
    } catch (e) {}
    return "zh";
  })();

  /* 仅 JS 用到的少量补充文案 */
  var EXTRA_UI = {
    en: {
      "输入 / 输出，元每百万 Token": "input / output, CNY per million tokens",
      "# 一个端点，调用全部模型": "# One endpoint, every model",
      "# 与官方 OpenAI SDK 完全兼容，只改 base_url": "# Drop-in with the official OpenAI SDK — only base_url changes",
      "# 换成 glm-5.4 / kimi-k3.1-pro 即可": "# swap for glm-5.4 / kimi-k3.1-pro",
      "// Node 18+，无需额外依赖": "// Node 18+, no extra dependencies",
      "// 主模型不可用时，由网关按顺序兜底": "// if the primary model is unavailable, the gateway falls back in order",
      "# SSE 流式返回，首 Token 时延写入响应头 X-First-Token-Ms": "# SSE streaming; first-token latency is in the X-First-Token-Ms header",
      "# 路由策略": "# routing policy",
    },
    es: {
      "输入 / 输出，元每百万 Token": "entrada / salida, CNY por millón de tokens",
      "# 一个端点，调用全部模型": "# Un solo endpoint, todos los modelos",
      "# 与官方 OpenAI SDK 完全兼容，只改 base_url": "# Idéntico al SDK oficial de OpenAI: solo cambia base_url",
      "# 换成 glm-5.4 / kimi-k3.1-pro 即可": "# cambia a glm-5.4 / kimi-k3.1-pro",
      "// Node 18+，无需额外依赖": "// Node 18+, sin dependencias extra",
      "// 主模型不可用时，由网关按顺序兜底": "// si el modelo principal falla, la pasarela conmuta en orden",
      "# SSE 流式返回，首 Token 时延写入响应头 X-First-Token-Ms": "# Streaming SSE; la latencia del primer token va en la cabecera X-First-Token-Ms",
      "# 路由策略": "# política de enrutado"
    },
    ja: {
      "输入 / 输出，元每百万 Token": "入力 / 出力、100 万トークンあたり人民元",
      "# 一个端点，调用全部模型": "# 1 つのエンドポイントで、すべてのモデルへ",
      "# 与官方 OpenAI SDK 完全兼容，只改 base_url": "# 公式 OpenAI SDK とそのまま互換 — base_url だけ変更",
      "# 换成 glm-5.4 / kimi-k3.1-pro 即可": "# glm-5.4 / kimi-k3.1-pro に差し替え可能",
      "// Node 18+，无需额外依赖": "// Node 18+、追加依存なし",
      "// 主模型不可用时，由网关按顺序兜底": "// 主力モデルが使えない場合、ゲートウェイが順にフォールバック",
      "# SSE 流式返回，首 Token 时延写入响应头 X-First-Token-Ms": "# SSE ストリーミング。初回トークン遅延は X-First-Token-Ms ヘッダーに記載",
      "# 路由策略": "# ルーティングポリシー"
    }
  };

  var SNIP_MSG = {
    en: {
      "用三句话解释模型路由": "Explain model routing in three sentences",
      "写一个 SQL 慢查询排查清单": "Write a checklist for debugging slow SQL queries",
      "对比三家模型的上下文成本": "Compare the context cost of three models",
      "给这段产品文案写 3 个标题": "Write 3 headlines for this product copy",
      "# 输入 / 输出 / 缓存 Token 分项": "# input / output / cached tokens, itemised"
    },
    es: {
      "用三句话解释模型路由": "Explica el enrutado de modelos en tres frases",
      "写一个 SQL 慢查询排查清单": "Escribe una lista para depurar consultas SQL lentas",
      "对比三家模型的上下文成本": "Compara el coste de contexto de tres modelos",
      "给这段产品文案写 3 个标题": "Escribe 3 titulares para este texto de producto",
      "# 输入 / 输出 / 缓存 Token 分项": "# tokens de entrada / salida / caché, desglosados"
    },
    ja: {
      "用三句话解释模型路由": "モデルルーティングを 3 文で説明して",
      "写一个 SQL 慢查询排查清单": "SQL の遅いクエリを調べるチェックリストを書いて",
      "对比三家模型的上下文成本": "3 モデルのコンテキストコストを比較して",
      "给这段产品文案写 3 个标题": "この商品コピーに 3 つの見出しを付けて",
      "# 输入 / 输出 / 缓存 Token 分项": "# 入力 / 出力 / キャッシュのトークン内訳"
    }
  };
  Object.keys(SNIP_MSG).forEach(function (k) { Object.keys(SNIP_MSG[k]).forEach(function (m) { EXTRA_UI[k][m] = SNIP_MSG[k][m]; }); });

  function D() { return (window.TF_I18N && window.TF_I18N[LANG]) || null; }

  function normWs(s) { return String(s).replace(/\s+/g, " ").trim(); }

  function L(zh) {
    if (LANG === "zh") return zh;
    var d = D();
    var dict = (d && d.ui) || {};
    var t = dict[zh];
    if (t == null) t = dict[normWs(zh)];
    if (t != null) return t;
    var ex = EXTRA_UI[LANG];
    if (ex) { if (ex[zh] != null) return ex[zh]; if (ex[normWs(zh)] != null) return ex[normWs(zh)]; }
    return zh;
  }

  /* 品牌拉丁名（非中文界面用） */
  var BRAND = {
    glm: "Zhipu GLM", stepfun: "StepFun", baichuan: "Baichuan", ernie: "ERNIE",
    deepseek: "DeepSeek", qwen: "Qwen", seed: "Doubao Seed", hunyuan: "Tencent Hunyuan",
    spark: "iFLYTEK Spark", skywork: "Skywork", sensenova: "SenseNova"
  };
  function displayName(p) {
    return LANG === "zh" ? p.name : (BRAND[p.id] || p.name);
  }

  /* “2,000 万 / 日” → “20M / day”（非中文/日文界面） */
  function trimNum(v) { return (Math.round(v * 100) / 100).toString(); }
  function shortNum(v) {
    if (v >= 1e9) return trimNum(v / 1e9) + "B";
    if (v >= 1e6) return trimNum(v / 1e6) + "M";
    if (v >= 1e3) return trimNum(v / 1e3) + "K";
    return String(v);
  }
  function locNum(s) {
    if (LANG === "zh") return s;
    if (LANG === "ja") return String(s).replace(/亿/g, "億");
    var day = LANG === "es" ? "/ día" : "/ day";
    return String(s)
      .replace(/(\d[\d,]*(?:\.\d+)?)\s*亿/g, function (m, v) { return shortNum(parseFloat(v.replace(/,/g, "")) * 1e8); })
      .replace(/(\d[\d,]*(?:\.\d+)?)\s*万/g, function (m, v) { return shortNum(parseFloat(v.replace(/,/g, "")) * 1e4); })
      .replace(/\/ 日/g, day);
  }

  function PT(p, field) {
    if (LANG === "zh") return p[field];
    var d = D();
    var e = d && d.p && d.p[p.id];
    var v = e && e[field];
    return v != null ? v : p[field];
  }

  function PR(p, zhRole) {
    if (LANG === "zh") return zhRole;
    var d = D();
    var e = d && d.p && d.p[p.id] && d.p[p.id].roles;
    return (e && e[zhRole]) || zhRole;
  }

  /* 卡片上的“¥2 起”：中文保留“起”，其他语言用 “+” */
  function priceTag(s) {
    if (LANG === "zh") return s;
    return String(s).replace(/\s*起\s*$/, "+");
  }

  /* 对外价 = 官网价 × 报价单折扣率（rate 缺省则按官网价） */
  function pubPrice(str, rate) {
    var s = String(str);
    if (!rate) return s;
    var m = s.match(/^([¥$])(\d+(?:\.\d+)?)(.*)$/);
    if (!m) return s;
    var v = Math.round(parseFloat(m[2]) * rate * 1000) / 1000;
    return m[1] + String(v) + m[3];
  }

  function rateLabel(rate) {
    if (!rate) return "—";
    return LANG === "zh" ? (Math.round(rate * 100) / 10) + " 折" : Math.round(rate * 100) + "%";
  }

  function stripQi(s) { return String(s).replace(/\s*起\s*$/, ""); }

  /* 某厂商的最低对外价（无折扣的模型按官网价参与比较） */
  function pubMin(p) {
    var best = null;
    p.models.forEach(function (m) {
      var r = m.rate || 1;
      var mm = String(m.pin).match(/^([¥$])(\d+(?:\.\d+)?)/);
      var om = String(m.pout).match(/^([¥$])(\d+(?:\.\d+)?)/);
      if (!mm) return;
      var pinP = Math.round(parseFloat(mm[2]) * r * 1000) / 1000;
      var poutP = om ? Math.round(parseFloat(om[2]) * r * 1000) / 1000 : null;
      if (!best || pinP < best.in) best = { cur: mm[1], in: pinP, out: poutP, rate: m.rate || 0 };
    });
    return best;
  }

  /* 该厂商最大的折扣力度（用于角标） */
  function bestRate(p) {
    var r = 0;
    p.models.forEach(function (m) { if (m.rate && (!r || m.rate < r)) r = m.rate; });
    return r;
  }

  function discHTML(p) {
    var d = pubMin(p);
    if (!d || !bestRate(p)) return '<span class="dd-same">' + L("同官网价") + "</span>";
    return esc(d.cur + d.in + " / " + d.cur + d.out) + (d.rate ? " <em>" + rateLabel(d.rate) + "</em>" : "");
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* 逐字符语法高亮：注释、字符串、JSON key、指定高亮值 */
  function highlight(src, highlightWord) {
    var out = "";
    var i = 0;
    var n = src.length;
    var atLineStart = function (k) { return k === 0 || src.charAt(k - 1) === "\n"; };

    while (i < n) {
      var ch = src.charAt(i);

      /* 字符串 */
      if (ch === '"' || ch === "'") {
        var q = ch;
        var j = i + 1;
        while (j < n && src.charAt(j) !== q) {
          if (src.charAt(j) === "\\") j++;
          j++;
        }
        j = Math.min(j + 1, n);
        var str = src.slice(i, j);
        var k = j;
        while (k < n && /\s/.test(src.charAt(k))) k++;
        var isKey = src.charAt(k) === ":";
        var inner = str.slice(1, -1);
        var cls = isKey ? "k" : highlightWord && inner === highlightWord ? "hl" : "s";
        out += '<span class="' + cls + '">' + esc(str) + "</span>";
        i = j;
        continue;
      }

      /* 行注释 # （需在行首或空白后） */
      if (ch === "#" && (atLineStart(i) || /\s/.test(src.charAt(i - 1)))) {
        var e1 = src.indexOf("\n", i);
        if (e1 === -1) e1 = n;
        out += '<span class="c">' + esc(src.slice(i, e1)) + "</span>";
        i = e1;
        continue;
      }

      /* 行注释 // （排除 URL 中的 ://） */
      if (ch === "/" && src.charAt(i + 1) === "/" && src.charAt(i - 1) !== ":") {
        var e2 = src.indexOf("\n", i);
        if (e2 === -1) e2 = n;
        out += '<span class="c">' + esc(src.slice(i, e2)) + "</span>";
        i = e2;
        continue;
      }

      out += esc(ch);
      i++;
    }
    return out;
  }

  /* ---------------------------------------------------------
     3. Hero 代码块
     --------------------------------------------------------- */
  var HERO_MODELS = ["claude-sonnet-5-6", "gpt-6.2-astra", "gemini-4-carbon", "glm-5.4", "kimi-k3.1-pro", "deepseek-flash"];
  var heroModel = HERO_MODELS[0];

  function heroSource(model) {
    return [
      L("# 一个端点，调用全部模型"),
      "curl https://api.tokenflow.cn/v1/chat/completions \\",
      '  -H "Authorization: Bearer $TOKENFLOW_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      "  -d '{",
      '        "model": "' + model + '",',
      '        "messages": [{"role": "user", "content": "' + L("你好，介绍一下自己") + '"}],',
      '        "stream": true',
      "      }'"
    ].join("\n");
  }

  function renderHeroCode() {
    var pre = $("#heroCode code");
    if (!pre) return;
    pre.innerHTML = highlight(heroSource(heroModel), heroModel);
  }

  function initHeroModels() {
    var box = $("#heroModels");
    if (!box) return;
    box.innerHTML = HERO_MODELS.map(function (m) {
      return '<button data-model="' + m + '" class="' + (m === heroModel ? "is-active" : "") + '">' + m + "</button>";
    }).join("");
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-model]");
      if (!btn) return;
      heroModel = btn.dataset.model;
      $$("button", box).forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      renderHeroCode();
    });
    renderHeroCode();
  }

  /* ---------------------------------------------------------
     4. 模型卡片
     --------------------------------------------------------- */
  var state = { filter: "all", q: "" };

  function cardHTML(p) {
    var models = p.models.slice(0, 3).map(function (m) {
      return '<span class="chip">' + esc(m.n) + "</span>";
    }).join("");

    return (
      '<article class="mcard" data-id="' + p.id + '">' +
        '<div class="mcard-top">' +
          '<span class="mono-mark" style="--c1:' + p.c1 + ";--c2:" + p.c2 + '">' + esc(p.mark) + "</span>" +
          '<div class="mcard-title"><h3>' + esc(displayName(p)) + "</h3><p>" + esc(PT(p, "org")) + "</p></div>" +
          (bestRate(p) ? '<span class="mcard-off">' + L("低至") + " " + rateLabel(bestRate(p)) + "</span>" : "") +
        "</div>" +
        '<p class="mcard-desc">' + esc(PT(p, "desc")) + "</p>" +
        '<div class="chips">' + models + "</div>" +
        '<dl class="mcard-stats">' +
          "<div><dt>" + L("官网价 / 百万") + "</dt><dd>" + esc(stripQi(p.pin)) + " / " + esc(stripQi(p.pout)) + "</dd></div>" +
          "<div><dt>" + L("最低折扣价") + "</dt><dd class=\"dd-disc\">" + discHTML(p) + "</dd></div>" +
          "<div><dt>" + L("上下文") + "</dt><dd>" + esc(p.ctx) + "</dd></div>" +
          "<div><dt>" + L("日请求容量") + "</dt><dd>" + esc(locNum(p.daily)) + "</dd></div>" +
        "</dl>" +
        '<div class="mcard-foot">' +
          '<button class="mcard-more" data-open="' + p.id + '">' + L("查看详解") + ' <span aria-hidden="true">→</span></button>' +
          '<span class="mcard-date">' + PRICE_DATE.slice(5) + L(" 报价") + "</span>" +
        "</div>" +
      "</article>"
    );
  }

  function renderCards() {
    var grid = $("#modelGrid");
    if (!grid) return;
    var q = state.q.trim().toLowerCase();
    var list = PROVIDERS.filter(function (p) {
      var okGroup = state.filter === "all" || p.group === state.filter;
      if (!okGroup) return false;
      if (!q) return true;
      var hay = [p.name, p.org, p.desc, p.intro].concat(p.models.map(function (m) { return m.n + " " + m.t; })).join(" ").toLowerCase();
      return hay.indexOf(q) > -1;
    });

    grid.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : '<div class="empty">没有匹配「' + esc(state.q) + '」的模型，试试搜索 kimi、claude 或 deepseek。</div>';
  }

  function initModelTabs() {
    var tabs = $("#modelTabs");
    if (!tabs) return;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest(".tab");
      if (!btn) return;
      state.filter = btn.dataset.filter;
      $$(".tab", tabs).forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderCards();
    });

    var search = $("#modelSearch");
    if (search) {
      var timer;
      search.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.q = search.value;
          renderCards();
        }, 160);
      });
    }
  }

  /* ---------------------------------------------------------
     5. 详情弹窗
     --------------------------------------------------------- */
  function modalHTML(p) {
    var tags = PT(p, "tags").map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("");

    var rows = p.models.map(function (m) {
      return (
        "<tr><td>" + esc(m.n) + "</td><td>" + esc(PR(p, m.t)) + "</td><td>" + esc(m.ctx) +
        "</td><td>" + esc(L(m.pin)) + " / " + esc(L(m.pout)) +
        '</td><td class="m-rate">' + rateLabel(m.rate) + '</td><td class="m-pub">' + esc(pubPrice(m.pin, m.rate)) + " / " + esc(pubPrice(m.pout, m.rate)) + "</td></tr>"
      );
    }).join("");

    var caps = p.cap.map(function (c) {
      return "<div><b>" + esc(locNum(c[0])) + "</b><span>" + esc(L(c[1])) + "</span></div>";
    }).join("");

    var scenes = PT(p, "scenes").map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");

    return (
      '<div class="m-head">' +
        '<span class="mono-mark" style="--c1:' + p.c1 + ";--c2:" + p.c2 + '">' + esc(p.mark) + "</span>" +
        "<div><h2 id=\"modalTitle\">" + esc(displayName(p)) + "</h2><p>" + esc(PT(p, "org")) + "</p></div>" +
      "</div>" +
      '<div class="m-tags">' + tags + "</div>" +
      '<p class="m-intro">' + esc(PT(p, "intro")) + "</p>" +

      '<p class="m-sec-title">' + L("代表模型") + "</p>" +
      '<p class="m-quote-note">' + L("对外价 = 官网价 × 报价单折扣率（2026-12-15）；未标折扣的模型按官网价执行。") + "</p>" +
      '<div class="m-table-wrap"><table class="m-table"><thead><tr><th>' + L("模型 ID") + "</th><th>" + L("定位") + "</th><th>" + L("上下文") + "</th><th>" + L("官网价") + "</th><th>" + L("折扣") + "</th><th>" + L("对外价") + "</th></tr></thead>" +
      "<tbody>" + rows + "</tbody></table></div>" +

      '<p class="m-sec-title">' + L("服务容量") + "</p>" +
      '<div class="m-cap">' + caps + "</div>" +

      '<p class="m-sec-title">' + L("适用场景") + "</p>" +
      '<div class="m-scenes">' + scenes + "</div>" +

      '<div class="m-foot">' +
        '<a class="btn btn-primary" href="#cta">' + L("用该模型创建密钥") + "</a>" +
        '<a class="btn btn-outline" href="#dev">' + L("查看接入文档") + "</a>" +
      "</div>" +
      '<p class="m-src-line">' + L("报价单日期") + " <b>" + PRICE_DATE + '</b> · <a href="' + (PRICE_SRC[p.id] || "#") + '" target="_blank" rel="noopener">' + L("核对官方价目页 ↗") + "</a></p>" +
      '<p class="m-note">' + L("价格取自各厂商官方公开价目（") + PRICE_DATE + L(" 核对于官网）：国际模型以 USD、国产模型以 CNY 计，均为每百万 Token 单价；含峰谷或阶梯定价的取标价 / 高峰价。容量为独立口径、非同时叠加，实际以控制台实时报价与合同为准。模型名称与商标归各自权利人所有。") + "</p>"
    );
  }

  function initModal() {
    var modal = $("#modal");
    var body = $("#modalBody");
    if (!modal || !body) return;

    document.addEventListener("click", function (e) {
      var opener = e.target.closest("[data-open]");
      if (!opener) return;
      var p = PROVIDERS.filter(function (x) { return x.id === opener.dataset.open; })[0];
      if (!p) return;
      body.innerHTML = modalHTML(p);
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
    });

    $("#modalClose").addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.close();
    });
    body.addEventListener("click", function (e) {
      if (e.target.closest("a")) modal.close();
    });
  }

  /* ---------------------------------------------------------
     5.5 峰谷调度
     --------------------------------------------------------- */
  var OFFPEAK = [
    {
      id: "deepseek-flash",
      name: "DeepSeek V4.1-Flash",
      inPeak: 0.9,
      inOff: 0.45,
      outPeak: 3.6,
      outOff: 1.8,
      rule: "工作日 9:00–12:00、14:00–18:00 为高峰（北京时间）；其余时段、周末与中国法定节假日全天按空闲计费。",
      peak: function (d, h) { return d < 5 && ((h >= 9 && h < 12) || (h >= 14 && h < 18)); }
    },
    {
      id: "deepseek-v4-pro",
      name: "DeepSeek V4-Pro",
      inPeak: 4.05,
      inOff: 2.025,
      outPeak: 12.15,
      outOff: 6.075,
      rule: "与 V4.1-Flash 共用峰谷规则，空闲时段单价为高峰的一半。",
      peak: function (d, h) { return d < 5 && ((h >= 9 && h < 12) || (h >= 14 && h < 18)); }
    },
    {
      id: "ernie-5.5-flash",
      name: "文心 ERNIE-5.5-Flash",
      inPeak: 2,
      inOff: 1,
      outPeak: 8,
      outOff: 4,
      rule: "每日 08:00–22:00 为高峰，22:00–次日 08:00 为空闲；周末不单独区分。",
      peak: function (d, h) { return h >= 8 && h < 22; }
    }
  ];

  var PEAK_RULES = {
    en: {
      ds: "Weekdays 09:00–12:00 and 14:00–18:00 are peak (Beijing time); all other hours, weekends and Chinese public holidays are off-peak.",
      dspro: "Shares the V4.1-Flash peak/off-peak schedule; off-peak prices are half of peak.",
      ernie: "Every day 08:00–22:00 is peak and 22:00–08:00 is off-peak; weekends are not treated separately."
    },
    es: {
      ds: "Laborables de 09:00 a 12:00 y de 14:00 a 18:00 son punta (hora de Pekín); el resto de horas, fines de semana y festivos chinos son valle.",
      dspro: "Comparte el calendario de V4.1-Flash; el valle cuesta la mitad que la punta.",
      ernie: "Cada día 08:00–22:00 es punta y 22:00–08:00 es valle; los fines de semana no se distinguen."
    },
    ja: {
      ds: "平日 9:00–12:00 と 14:00–18:00 がピーク（北京時間）。それ以外の時間帯・週末・中国の法定休日は終日オフピークです。",
      dspro: "V4.1-Flash と同じピーク／オフピーク規則。オフピークはピークの半額です。",
      ernie: "毎日 08:00–22:00 がピーク、22:00–翌 08:00 がオフピーク。週末は区別しません。"
    }
  };

  var peakModel = OFFPEAK[0];

  function money(v) {
    if (LANG === "zh" || LANG === "ja") {
      if (v >= 1e8) return "¥" + (v / 1e8).toFixed(2) + (LANG === "ja" ? " 億" : " 亿");
      if (v >= 1e4) return "¥" + (v / 1e4).toFixed(1) + " 万";
    }
    var loc = LANG === "es" ? "es-ES" : "en-US";
    return "¥" + Math.round(v).toLocaleString(loc);
  }

  function renderPeakTabs() {
    var box = $("#peakTabs");
    if (!box) return;
    box.innerHTML = OFFPEAK.map(function (m) {
      var nm = LANG === "zh" ? m.name : m.name.replace("文心", "ERNIE").replace("  ", " ").trim();
      return '<button type="button" class="peak-tab' + (m.id === peakModel.id ? " is-active" : "") + '" data-peak="' + m.id + '">' + esc(nm) + "</button>";
    }).join("");
  }

  function renderHeat() {
    var box = $("#peakHeat");
    if (!box) return;
    var days = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    var html = "";
    for (var d = 0; d < 7; d++) {
      html += '<div class="heat-row"><b>' + L(days[d]) + "</b>";
      for (var h = 0; h < 24; h++) {
        var on = peakModel.peak(d, h);
        html += '<i class="' + (on ? "is-peak" : "") + '" title="' + L(days[d]) + " " + h + ':00 · ' + (on ? L("高峰") : L("空闲")) + '"></i>';
      }
      html += "</div>";
    }
    box.innerHTML = html;

    var rule = $("#peakRule");
    if (rule) {
      var rk = peakModel.id === "ernie-5.5-flash" ? "ernie" : (peakModel.id === "deepseek-v4-pro" ? "dspro" : "ds");
      var base = LANG === "zh" ? peakModel.rule : ((PEAK_RULES[LANG] && PEAK_RULES[LANG][rk]) || peakModel.rule);
      var tail = LANG === "zh"
        ? "高峰 ¥" + peakModel.inPeak + " / ¥" + peakModel.outPeak + "，空闲 ¥" + peakModel.inOff + " / ¥" + peakModel.outOff + "（输入 / 输出，元每百万 Token）。"
        : L("高峰") + " ¥" + peakModel.inPeak + " / ¥" + peakModel.outPeak + " · " + L("空闲") + " ¥" + peakModel.inOff + " / ¥" + peakModel.outOff + " (" + L("输入 / 输出，元每百万 Token") + ")";
      rule.textContent = base + "\n" + tail;
      rule.style.whiteSpace = "pre-line";
    }
  }

  function calcPeak() {
    var volEl = $("#volSlider"), shiftEl = $("#shiftSlider");
    if (!volEl || !shiftEl) return;

    var vol = Number(volEl.value);
    var shift = Number(shiftEl.value) / 100;
    var perDay = (vol * 1e8) / 1e6; // 百万 tokens / 天
    var inShare = 0.75, outShare = 0.25;

    var dcPeak = perDay * (inShare * peakModel.inPeak + outShare * peakModel.outPeak);
    var dcOff = perDay * (inShare * peakModel.inOff + outShare * peakModel.outOff);
    var dcMix = dcPeak * (1 - shift) + dcOff * shift;

    var mPeak = dcPeak * 30, mMix = dcMix * 30, save = mPeak - mMix;
    var pct = mPeak > 0 ? (save / mPeak) * 100 : 0;

    var VOL_TPL = { zh: " 亿 tokens", en: " × 100M tokens", es: " × 100 M tokens", ja: " 億 tokens" };
    var SAVE_TPL = { zh: "（↓{p}%）", en: " (↓{p}%)", es: " (↓{p} %)", ja: "（↓{p}%）" };
    $("#volOut").textContent = vol.toFixed(1) + (VOL_TPL[LANG] || VOL_TPL.zh);
    $("#shiftOut").textContent = Math.round(shift * 100) + "%";
    $("#costPeak").textContent = money(mPeak);
    $("#costMix").textContent = money(mMix);
    $("#costSave").textContent = save > 0.5 ? money(save) + (SAVE_TPL[LANG] || SAVE_TPL.zh).replace("{p}", Math.round(pct)) : "—";
  }

  function initPeak() {
    var tabs = $("#peakTabs");
    if (!tabs) return;

    renderPeakTabs();

    var hours = $("#heatHours");
    if (hours) {
      var hh = "<span></span>";
      for (var i = 0; i < 24; i++) hh += "<span>" + (i % 6 === 0 ? i : "") + "</span>";
      hours.innerHTML = hh;
    }

    renderHeat();
    calcPeak();

    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-peak]");
      if (!btn) return;
      peakModel = OFFPEAK.filter(function (m) { return m.id === btn.dataset.peak; })[0] || OFFPEAK[0];
      renderPeakTabs();
      renderHeat();
      calcPeak();
    });

    $("#volSlider").addEventListener("input", calcPeak);
    $("#shiftSlider").addEventListener("input", calcPeak);
  }

  /* ---------------------------------------------------------
     5.6 每日实时报价（prices.json 由 GitHub Actions 每日核对更新）
     --------------------------------------------------------- */
  function applyLivePrices(j) {
    if (!j || !j.official) return;
    var changed = false;
    PROVIDERS.forEach(function (p) {
      p.models.forEach(function (m) {
        var o = j.official[m.n];
        if (o && typeof o.in === "number" && typeof o.out === "number") {
          m.pin = (o.cur || "¥") + o.in;
          m.pout = (o.cur || "¥") + o.out;
          changed = true;
        }
        if (j.rates && typeof j.rates[m.n] === "number") m.rate = j.rates[m.n];
      });
    });
    var f = j.official["deepseek-v4.1-flash"], pr = j.official["deepseek-v4.1-pro"];
    var rf = (j.rates || {})["deepseek-v4.1-flash"] || 1, rp = (j.rates || {})["deepseek-v4.1-pro"] || 1;
    if (f && pr) {
      OFFPEAK[0].inPeak = f.in * rf; OFFPEAK[0].outPeak = f.out * rf;
      OFFPEAK[0].inOff = f.in * rf / 2; OFFPEAK[0].outOff = f.out * rf / 2;
      OFFPEAK[1].inPeak = pr.in * rp; OFFPEAK[1].outPeak = pr.out * rp;
      OFFPEAK[1].inOff = pr.in * rp / 2; OFFPEAK[1].outOff = pr.out * rp / 2;
    }
    if (j.checkedAt) PRICE_DATE = j.checkedAt;
    var pd = $("#priceDate");
    if (pd) pd.textContent = PRICE_DATE;
    if (changed) { renderCards(); renderHeat(); calcPeak(); }
  }

  function renderCheckDate() {
    var el = $("#checkDate");
    if (!el) return;
    if (CHECK_TIME) { el.textContent = CHECK_TIME; return; }
    /* 拿不到 Actions 记录（如 API 限流/离线）时，按定时任务推算：北京时间 10:00 前视为昨日已核价 */
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    if (d.getUTCHours() < 10) d = new Date(d.getTime() - 24 * 3600 * 1000);
    el.textContent = d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }

  /* 读取定时任务最近一次成功运行的时间，让「最近核价」与 08:30 任务真实同步（10 分钟会话缓存，避免频繁请求） */
  function loadLastCheck() {
    renderCheckDate();
    if (typeof fetch !== "function" || location.protocol === "file:") return;
    try {
      var cached = JSON.parse(sessionStorage.getItem("tf_lastcheck") || "null");
      if (cached && cached.v && Date.now() - cached.t < 600000) { CHECK_TIME = cached.v; renderCheckDate(); return; }
    } catch (e) {}
    fetch("https://api.github.com/repos/xiaoxinge2008/token/actions/workflows/update-prices.yml/runs?per_page=1&status=success", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var list = j && j.workflow_runs;
        if (list && list.length) {
          CHECK_TIME = fmtBJ(list[0].run_started_at || list[0].updated_at || list[0].created_at);
          try { sessionStorage.setItem("tf_lastcheck", JSON.stringify({ t: Date.now(), v: CHECK_TIME })); } catch (e) {}
        }
        renderCheckDate();
      })
      .catch(function () { renderCheckDate(); });
  }

  function loadLivePrices() {
    if (typeof fetch !== "function" || location.protocol === "file:") return;
    fetch("prices.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) applyLivePrices(j); })
      .catch(function () {});
  }

  /* ---------------------------------------------------------
     6. 开发者代码面板
     --------------------------------------------------------- */
  function buildSnippets() {
    return {
    python: [
      L("# 与官方 OpenAI SDK 完全兼容，只改 base_url"),
      "from openai import OpenAI",
      "",
      "client = OpenAI(",
      '    base_url="https://api.tokenflow.cn/v1",',
      '    api_key="sk-tokenflow-xxxxxxxx",',
      ")",
      "",
      "resp = client.chat.completions.create(",
      '    model="claude-sonnet-5-6",        ' + L("# 换成 glm-5.4 / kimi-k3.1-pro 即可"),
      '    messages=[{"role": "user", "content": "' + L("用三句话解释模型路由") + '"}],',
      "    temperature=0.7,",
      ")",
      "",
      "print(resp.choices[0].message.content)",
      "print(resp.usage)   " + L("# 输入 / 输出 / 缓存 Token 分项")
    ].join("\n"),

    node: [
      L("// Node 18+，无需额外依赖"),
      'import OpenAI from "openai";',
      "",
      "const client = new OpenAI({",
      '  baseURL: "https://api.tokenflow.cn/v1",',
      "  apiKey: process.env.TOKENFLOW_KEY,",
      "});",
      "",
      "const res = await client.chat.completions.create({",
      '  model: "gpt-6.2-sol",',
      '  messages: [{ role: "user", content: "' + L("写一个 SQL 慢查询排查清单") + '" }],',
      "  " + L("// 主模型不可用时，由网关按顺序兜底"),
      '  extra_body: { fallback_models: ["glm-5.4", "deepseek-flash"] },',
      "});",
      "",
      "console.log(res.choices[0].message.content);"
    ].join("\n"),

    curl: [
      'curl https://api.tokenflow.cn/v1/chat/completions \\',
      '  -H "Authorization: Bearer $TOKENFLOW_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      "  -d '{",
      '        "model": "kimi-k3.1-pro",',
      '        "messages": [{"role": "user", "content": "' + L("对比三家模型的上下文成本") + '"}],',
      '        "max_tokens": 2048',
      "      }'"
    ].join("\n"),

    stream: [
      L("# SSE 流式返回，首 Token 时延写入响应头 X-First-Token-Ms"),
      "from openai import OpenAI",
      "",
      'client = OpenAI(base_url="https://api.tokenflow.cn/v1", api_key="sk-tokenflow-xxx")',
      "",
      "stream = client.chat.completions.create(",
      '    model="gemini-4-hydrogen",',
      '    messages=[{"role": "user", "content": "' + L("给这段产品文案写 3 个标题") + '"}],',
      "    stream=True,",
      '    extra_headers={"X-TokenFlow-Route": "auto"},   ' + L("# 路由策略"),
      ")",
      "",
      "for chunk in stream:",
      "    if chunk.choices[0].delta.content:",
      '        print(chunk.choices[0].delta.content, end="", flush=True)'
    ].join("\n")
  };
  }

  var curLang = "python";

  function renderDevCode() {
    var code = $("#devCode code");
    if (code) code.innerHTML = highlight(buildSnippets()[curLang]);
  }

  function initDevPanel() {
    var tabs = $(".dev-tabs");
    if (!tabs) return;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest(".dev-tab");
      if (!btn) return;
      curLang = btn.dataset.lang;
      $$(".dev-tab", tabs).forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderDevCode();
    });
    renderDevCode();
  }

  /* ---------------------------------------------------------
     7. 复制按钮
     --------------------------------------------------------- */
  function initCopy() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy]");
      if (!btn) return;
      var scope = btn.closest(".code-card, .dev-panel") || document;
      var pre = $("pre", scope);
      var text = pre ? pre.innerText : "";
      var done = function () {
        var old = btn.textContent;
        btn.textContent = "已复制";
        btn.classList.add("is-done");
        setTimeout(function () {
          btn.textContent = old === "已复制" ? "复制" : old;
          btn.classList.remove("is-done");
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (err) {}
        document.body.removeChild(ta);
        done();
      }
    });
  }

  /* ---------------------------------------------------------
     8. logo 条
     --------------------------------------------------------- */
  function renderLogos() {
    var track = $("#logoTrack");
    if (!track) return;
    track.innerHTML = PROVIDERS.map(function (p) {
      return (
        '<span><i style="background:linear-gradient(140deg,' + p.c1 + "," + p.c2 + ')"></i>' +
        esc(displayName(p).split(" ")[0]) +
        "</span>"
      );
    }).join("");
  }

  /* ---------------------------------------------------------
     9. 滚动动画与数字
     --------------------------------------------------------- */
  function initReveal() {
    var items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          var idx = Number(el.dataset.delay || 0);
          el.style.transitionDelay = idx * 70 + "ms";
          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px" }
    );
    items.forEach(function (el) { io.observe(el); });
  }

  function initCounters() {
    var nums = $$("[data-count]");
    if (!nums.length) return;
    if (LANG !== "zh") { refreshCounters(); return; }
    var run = function (el) {
      var target = Number(el.dataset.count);
      var suffix = el.dataset.suffix || "";
      var start = performance.now();
      var dur = 1300;
      var tick = function (now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString("zh-CN") + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) {
      nums.forEach(function (el) { el.textContent = Number(el.dataset.count).toLocaleString("zh-CN") + (el.dataset.suffix || ""); });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          run(en.target);
          io.unobserve(en.target);
        });
      },
      { threshold: 0.4 }
    );
    nums.forEach(function (el) { io.observe(el); });
  }

  function initBars() {
    var bars = $(".bars");
    if (!bars || !("IntersectionObserver" in window)) {
      if (bars) bars.classList.add("is-in");
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            bars.classList.add("is-in");
            io.unobserve(bars);
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(bars);
  }

  /* ---------------------------------------------------------
     10. 导航
     --------------------------------------------------------- */
  function initNav() {
    var nav = $("#nav");
    var burger = $("#burger");
    if (!nav) return;

    var onScroll = function () {
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (burger) {
      burger.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", open ? "true" : "false");
      });
      $$("#navLinks a").forEach(function (a) {
        a.addEventListener("click", function () {
          nav.classList.remove("is-open");
          burger.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  /* ---------------------------------------------------------
     10.5 多语言：DOM 翻译与切换
     --------------------------------------------------------- */
  var SKIP_SEL = "#modelGrid,#modalBody,#peakHeat,#peakTabs,#devCode,#heroCode,#heatHours,#peakRule,.cap b,#langSwitch,#nyCount";

  function translateDom() {
    var d = D();
    var map = LANG === "zh" ? null : ((d && d.ui) || {});
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        var tag = p.nodeName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest(SKIP_SEL)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      if (node.__tf === undefined) node.__tf = node.nodeValue;
      var raw = node.__tf;
      if (LANG === "zh") { node.nodeValue = raw; return; }
      var m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
      var core = m[2];
      if (!core) { node.nodeValue = raw; return; }
      var tr = map[core];
      if (tr == null) tr = map[normWs(core)];
      if (tr == null) { var ex = EXTRA_UI[LANG]; if (ex) tr = ex[core] != null ? ex[core] : ex[normWs(core)]; }
      node.nodeValue = tr == null ? raw : m[1] + tr + m[3];
    });

    var htmls = d && d.html;
    $$("[data-i18n-html]").forEach(function (el) {
      if (el.__tfHtml === undefined) el.__tfHtml = el.innerHTML;
      el.innerHTML = LANG === "zh" ? el.__tfHtml : ((htmls && htmls[el.dataset.i18nHtml]) || el.__tfHtml);
    });

    var search = $("#modelSearch");
    if (search) {
      if (search.__tfPh === undefined) search.__tfPh = search.getAttribute("placeholder") || "";
      search.setAttribute("placeholder", LANG === "zh" ? search.__tfPh : ((d && d.ph && d.ph.search) || search.__tfPh));
    }
  }

  function refreshCounters() {
    var ZH = ["8 亿", "4,000 万", "50 万", "3,000"];
    var keys = ["seedTpm", "gemini", "rpm", "video"];
    var d = D();
    $$("[data-count]").forEach(function (el, i) {
      var vals = LANG === "zh" ? ZH : (d && d.counts ? keys.map(function (k) { return d.counts[k]; }) : ZH);
      el.textContent = vals[i] || "";
    });
  }

  function updateSwitcher() {
    var sel = $("#langSwitch");
    if (sel && sel.value !== LANG) sel.value = LANG;
  }

  function applyLanguage(lang, opts) {
    if (LANGS.indexOf(lang) < 0) lang = "zh";
    LANG = lang;
    try { localStorage.setItem("tf_lang", lang); } catch (e) {}
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    var d = D();
    document.title = lang === "zh" ? TITLE_ZH : ((d && d.title) || TITLE_ZH);
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", lang === "zh" ? META_ZH : ((d && d.desc) || META_ZH));

    translateDom();
    updateSwitcher();
    if (!(opts && opts.initial)) refreshCounters();
    renderLogos();
    renderHeroCode();
    renderCards();
    renderPeakTabs();
    renderHeat();
    calcPeak();
    renderDevCode();
  }

  function initLangSwitch() {
    var sel = $("#langSwitch");
    if (!sel) return;
    sel.value = LANG;
    sel.addEventListener("change", function () {
      if (sel.value !== LANG) applyLanguage(sel.value);
    });
  }

  /* ---------------------------------------------------------
     10.6 圣诞飘雪（轻量 canvas，尊重 prefers-reduced-motion）
     --------------------------------------------------------- */
  function initNYFx() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var c = document.getElementById("fx");
    if (!c) { c = document.createElement("canvas"); c.id = "fx"; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c); }
    var ctx = c.getContext("2d");
    if (!ctx) return;
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var dust = [], sparks = [], nextBurst = 0;
    var COLORS = ["#ffd76e", "#f6b73c", "#ff8a5c", "#ef5a4c", "#9db4ff", "#c4a2ff", "#ffffff"];
    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dust = [];
      var n = Math.max(26, Math.round(W / 36));
      for (var i = 0; i < n; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 1.7, vy: 0.15 + Math.random() * 0.5, a: 0.18 + Math.random() * 0.42, p: Math.random() * 6.28 });
    }
    window.addEventListener("resize", resize);
    resize();
    function burst(x, y) {
      var col = COLORS[(Math.random() * COLORS.length) | 0];
      var k = 26 + ((Math.random() * 18) | 0);
      for (var i = 0; i < k; i++) {
        var ang = (Math.PI * 2 * i) / k + Math.random() * 0.3;
        var sp = 0.6 + Math.random() * 2.4;
        sparks.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, decay: 0.012 + Math.random() * 0.012, r: 1 + Math.random() * 1.6, c: Math.random() < 0.25 ? COLORS[(Math.random() * COLORS.length) | 0] : col });
      }
    }
    var last = 0;
    function tick(ts) {
      var dt = Math.min(32, ts - (last || ts)); last = ts;
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < dust.length; i++) {
          var f = dust[i];
          f.y -= (f.vy * dt) / 16; f.x += Math.sin(f.p + ts / 2600) * 0.25; f.p += 0.01;
          if (f.y < -6) { f.y = H + 6; f.x = Math.random() * W; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832);
          ctx.fillStyle = "rgba(255, 215, 110," + f.a + ")"; ctx.fill();
        }
        if (H > 0 && ts > nextBurst && sparks.length < 170) {
          burst(W * (0.1 + Math.random() * 0.8), H * (0.06 + Math.random() * 0.32));
          nextBurst = ts + 1900 + Math.random() * 1700;
        }
        for (var j = sparks.length - 1; j >= 0; j--) {
          var sp = sparks[j];
          sp.x += (sp.vx * dt) / 16; sp.y += (sp.vy * dt) / 16;
          sp.vy += (0.028 * dt) / 16; sp.vx *= 0.992; sp.vy *= 0.992;
          sp.life -= (sp.decay * dt) / 16;
          if (sp.life <= 0) { sparks.splice(j, 1); continue; }
          ctx.globalAlpha = Math.max(0, sp.life);
          ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 6.2832); ctx.fillStyle = sp.c; ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* 2027 元旦倒计时（北京时间 2027-01-01 00:00 = UTC 2026-12-31 16:00） */
  var NY_TARGET = Date.UTC(2026, 11, 31, 16, 0, 0);
  var NY_TXT = {
    zh: { fmt: function (d, hm) { return "距 2027 元旦还有 " + d + " 天 " + hm; }, done: "🎆 2027 新年快乐" },
    en: { fmt: function (d, hm) { return d + "d " + hm + " to New Year 2027"; }, done: "🎆 Happy New Year 2027" },
    es: { fmt: function (d, hm) { return d + " d " + hm + " para el Año Nuevo 2027"; }, done: "🎆 Feliz Año Nuevo 2027" },
    ja: { fmt: function (d, hm) { return "2027 年元日まで " + d + " 日 " + hm; }, done: "🎆 あけましておめでとう 2027" }
  };
  function initCountdown() {
    var el = $("#nyCount");
    if (!el) return;
    var pad = function (n) { return String(n).padStart(2, "0"); };
    function tick() {
      var t = NY_TXT[LANG] || NY_TXT.zh;
      var diff = NY_TARGET - Date.now();
      if (diff <= 0) { el.textContent = t.done; return; }
      var s = Math.floor(diff / 1000);
      var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      el.textContent = t.fmt(d, pad(h) + ":" + pad(m) + ":" + pad(sec));
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------------------------------------------------
     11. 初始化
     --------------------------------------------------------- */
  function boot() {
    var pd = $("#priceDate");
    if (pd) pd.textContent = PRICE_DATE;
    renderLogos();
    initHeroModels();
    initModelTabs();
    renderCards();
    initModal();
    initDevPanel();
    initPeak();
    initCopy();
    initReveal();
    initCounters();
    initBars();
    initNav();
    initLangSwitch();
    applyLanguage(LANG, { initial: true });
    loadLivePrices();
    loadLastCheck();
    initNYFx();
    initCountdown();

  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
