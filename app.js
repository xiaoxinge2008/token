/* =========================================================
   聚流 TokenFlow — 前端交互与模型数据
   ========================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     1. 模型数据（示例口径，实际以控制台报价为准）
     --------------------------------------------------------- */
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
      tags: ["长上下文", "代码", "推理"],
      short: "长上下文与代码能力的代表，指令遵循稳定，适合复杂推理与文档密集任务。",
      desc: "Opus / Sonnet / Haiku 三档覆盖从深度推理到高并发轻任务的完整区间，200K 上下文适合长文档与大型代码库理解。",
      intro:
        "Claude 以稳定的指令遵循与长上下文理解见长，在代码生成、重构与多轮工具调用中表现突出。平台接入 Opus、Sonnet、Haiku 三档：Opus 面向最难的分析与推理任务，Sonnet 是通用主力，Haiku 承接高频轻量请求。三档共享同一套提示与工具协议，便于在同一条业务链路上按环节降档控成本。",
      models: [
        { n: "claude-opus-4-5", t: "深度推理", ctx: "200K", pin: "¥72", pout: "¥360" },
        { n: "claude-sonnet-4-5", t: "通用主力", ctx: "200K", pin: "¥21.8", pout: "¥108" },
        { n: "claude-haiku-4-5", t: "高速轻量", ctx: "200K", pin: "¥7.2", pout: "¥36" }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["5 万", "RPM 请求速率"], ["1 万", "并发请求"]],
      scenes: ["长文档理解", "代码审查与重构", "多轮 Agent 工具调用", "合同与研报摘要"],
      pin: "¥21.8 起",
      pout: "¥108 起",
      ctx: "200K",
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
      tags: ["通用", "多模态", "生态"],
      short: "生态最完整的一档，文本、图像、语音与向量化接口共用一套密钥与计费。",
      desc: "GPT-5.1 承担复杂推理，mini 系列承接高并发场景；同平台可直接调用图像生成、语音转写与 Embedding。",
      intro:
        "OpenAI 的模型族覆盖文本推理、多模态理解、图像生成、语音转写与向量化，是构建业务闭环时最省心的选择。平台提供 GPT-5.1 与 mini / nano 档位，配合 o 系列推理模型处理数学与代码难题。由于接口结构与主流 SDK 完全一致，现有基于 OpenAI 开发的应用迁移时只需替换 base_url。",
      models: [
        { n: "gpt-5.1", t: "旗舰通用", ctx: "400K", pin: "¥14.5", pout: "¥116" },
        { n: "gpt-5-mini", t: "性价比", ctx: "400K", pin: "¥2.9", pout: "¥23.2" },
        { n: "o4-mini", t: "推理专精", ctx: "200K", pin: "¥8", pout: "¥32" },
        { n: "text-embedding-3-large", t: "向量化", ctx: "8K", pin: "¥0.9", pout: "—" }
      ],
      cap: [["3,000 万", "日请求容量"], ["3 亿", "TPM 吞吐"], ["8 万", "RPM 请求速率"], ["2 万", "并发请求"]],
      scenes: ["通用助手", "结构化抽取", "图像生成与理解", "语音转写", "知识库向量化"],
      pin: "¥2.9 起",
      pout: "¥23.2 起",
      ctx: "400K",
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
      tags: ["百万上下文", "多模态", "高吞吐"],
      short: "百万级上下文与原生多模态，视频、音频、PDF 可直读，长任务吞吐优势明显。",
      desc: "Gemini 2.5 Pro 支持 100 万 Token 上下文，Flash 档位在保证质量的前提下把单价与延迟压到最低。",
      intro:
        "Gemini 的原生多模态能力让它可以直接处理视频、音频与整本 PDF，而不必先做一次格式转换。2.5 Pro 提供百万级上下文窗口，适合整库代码分析、长会议记录与跨文档比对；Flash 与 Flash-Lite 则以极高吞吐承接线上高频调用，是价格敏感型场景的常用选择。",
      models: [
        { n: "gemini-2.5-pro", t: "长上下文旗舰", ctx: "1M", pin: "¥9.4", pout: "¥75" },
        { n: "gemini-2.5-flash", t: "高吞吐", ctx: "1M", pin: "¥2.2", pout: "¥18.7" },
        { n: "gemini-2.5-flash-lite", t: "超低成本", ctx: "1M", pin: "¥0.6", pout: "¥2.5" },
        { n: "imagen-4", t: "图像生成", ctx: "—", pin: "按张计费", pout: "—" }
      ],
      cap: [["4,000 万", "日请求容量"], ["4 亿", "TPM 吞吐"], ["10 万", "RPM 请求速率"], ["2.5 万", "并发请求"]],
      scenes: ["整库代码分析", "视频与音频理解", "长文档问答", "批量内容审核"],
      pin: "¥0.6 起",
      pout: "¥2.5 起",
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
      tags: ["中文最强", "Agent", "国产化"],
      short: "中文语义与工具调用表现扎实，GLM-4.6 在编码与 Agent 任务上性价比极高。",
      desc: "文本、视觉、图像与视频全栈覆盖，支持国产芯片部署，是政企信创场景的高频选择。",
      intro:
        "智谱是国内最早投入通用大模型研发的团队之一，GLM 系列在中文理解、代码生成与函数调用上表现稳定。GLM-4.6 面向 Agent 与编码场景优化，配合 GLM-4.5V 可处理图文混排的票据与表单。全栈产品覆盖文本、视觉、图像与视频生成，并支持在国产算力上部署，适合有信创要求的项目。",
      models: [
        { n: "glm-4.6", t: "通用主力", ctx: "200K", pin: "¥3.5", pout: "¥14" },
        { n: "glm-4.5-air", t: "轻量高并发", ctx: "128K", pin: "¥0.8", pout: "¥2" },
        { n: "glm-4.5v", t: "视觉理解", ctx: "64K", pin: "¥4", pout: "¥12" },
        { n: "cogvideox-3", t: "视频生成", ctx: "—", pin: "按秒计费", pout: "—" }
      ],
      cap: [["1,500 万", "日请求容量"], ["1.2 亿", "TPM 吞吐"], ["4 万", "RPM 请求速率"], ["1 万", "并发请求"]],
      scenes: ["中文客服与工单", "表单票据识别", "国产化替代", "Agent 工作流", "教学与政务问答"],
      pin: "¥0.8 起",
      pout: "¥2 起",
      ctx: "200K",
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
      tags: ["长文本", "深度推理", "开源"],
      short: "以超长上下文起家，K2 Thinking 在复杂推理与工具使用上接近国际第一梯队。",
      desc: "256K 上下文稳定承载长文档与代码库，K2 开源版本便于私有化与二次微调。",
      intro:
        "Kimi 以长上下文能力切入市场，在研报、合同、标书这类超长文本的理解与对比上积累了大量实践。Kimi K2 采用 MoE 架构并开放权重，K2 Thinking 在此基础上强化了多步推理与工具调用，适合需要连续思考链的分析型任务。对需要私有化部署的团队，开源权重也降低了落地门槛。",
      models: [
        { n: "kimi-k2-thinking", t: "深度推理", ctx: "256K", pin: "¥4", pout: "¥16" },
        { n: "kimi-k2", t: "通用 Agent", ctx: "256K", pin: "¥4", pout: "¥16" },
        { n: "kimi-latest", t: "长文本", ctx: "200K", pin: "¥2", pout: "¥8" },
        { n: "moonshot-v1-128k", t: "经典长文", ctx: "128K", pin: "¥12", pout: "¥12" }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["5 万", "RPM 请求速率"], ["1.2 万", "并发请求"]],
      scenes: ["研报与标书分析", "长文档比对", "法律条款检索", "复杂问题拆解"],
      pin: "¥2 起",
      pout: "¥8 起",
      ctx: "256K",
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
      tags: ["语音", "视频", "高并发"],
      short: "语音合成与克隆能力国内领先，M2 模型在编码与 Agent 场景成本优势明显。",
      desc: "文本、语音、音乐与视频四条产品线齐全，适合需要“一套账号打通多模态”的内容型业务。",
      intro:
        "MiniMax 的差异化在音频与视频：语音合成支持音色克隆与情绪控制，海螺视频模型可承接营销素材批量生产。文本侧 MiniMax-M2 针对编码与 Agent 任务优化，单价低、并发高，适合作为高频调用的主力模型。对内容型业务，一套密钥打通文本、语音、音乐与视频，能省掉不少对接工作。",
      models: [
        { n: "minimax-m2", t: "Agent 与编码", ctx: "204K", pin: "¥2.1", pout: "¥8.4" },
        { n: "abab6.5s-chat", t: "通用对话", ctx: "245K", pin: "¥1", pout: "¥1" },
        { n: "speech-2.6", t: "语音合成", ctx: "—", pin: "按字符计费", pout: "—" },
        { n: "hailuo-02", t: "视频生成", ctx: "—", pin: "按秒计费", pout: "—" }
      ],
      cap: [["1,200 万", "日请求容量"], ["1 亿", "TPM 吞吐"], ["3 万", "RPM 请求速率"], ["8,000", "并发请求"]],
      scenes: ["有声内容与配音", "智能客服外呼", "短视频批量生成", "角色对话应用"],
      pin: "¥1 起",
      pout: "¥1 起",
      ctx: "245K",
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
      tags: ["多模态", "端侧", "语音"],
      short: "多模态与端侧布局最积极的一家，Step-3 在图文推理与语音交互上均衡。",
      desc: "Step-3 原生支持图文与语音输入，Step-Audio 系列适合实时语音对话场景。",
      intro:
        "阶跃星辰以多模态为主线，Step-3 在同一套模型内处理文本、图像与语音输入，减少了多模型串联带来的信息损失。Step-Audio 与 Step-Video 分别面向实时语音交互和视频生成，配合端侧小模型可做低延迟的本地预处理。适合智能硬件、车载与实时对话类产品。",
      models: [
        { n: "step-3", t: "多模态推理", ctx: "128K", pin: "¥2", pout: "¥8" },
        { n: "step-2-mini", t: "轻量对话", ctx: "32K", pin: "¥0.5", pout: "¥2" },
        { n: "step-audio-2", t: "实时语音", ctx: "—", pin: "按秒计费", pout: "—" },
        { n: "step-video-t2v", t: "视频生成", ctx: "—", pin: "按秒计费", pout: "—" }
      ],
      cap: [["1,000 万", "日请求容量"], ["8,000 万", "TPM 吞吐"], ["2.5 万", "RPM 请求速率"], ["6,000", "并发请求"]],
      scenes: ["智能硬件语音交互", "车载助手", "图文混合问答", "短视频素材生成"],
      pin: "¥0.5 起",
      pout: "¥2 起",
      ctx: "128K",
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
      tags: ["医疗", "垂直行业", "私有化"],
      short: "押注医疗与行业垂直场景，Baichuan-M2 在医学问答与病历结构化上有专门优化。",
      desc: "通用模型之外提供医疗增强版本，适合医院、保险与健康管理类项目落地。",
      intro:
        "百川智能把重心放在医疗健康这一垂直领域，Baichuan-M2 在医学术语、临床路径与病历结构化上做了专门训练，通用版本则覆盖日常对话与知识问答。对医疗机构与健康管理类业务，垂直模型的准确率往往比通用旗舰更关键；平台同时支持私有化部署，满足院内数据不出网的要求。",
      models: [
        { n: "baichuan4-turbo", t: "通用主力", ctx: "32K", pin: "¥2", pout: "¥6" },
        { n: "baichuan4-air", t: "轻量高并发", ctx: "32K", pin: "¥0.6", pout: "¥1.2" },
        { n: "baichuan-m2", t: "医疗增强", ctx: "32K", pin: "¥2", pout: "¥6" }
      ],
      cap: [["800 万", "日请求容量"], ["6,000 万", "TPM 吞吐"], ["2 万", "RPM 请求速率"], ["5,000", "并发请求"]],
      scenes: ["病历结构化", "医学知识问答", "健康管理助手", "保险理赔辅助"],
      pin: "¥0.6 起",
      pout: "¥1.2 起",
      ctx: "32K",
      daily: "800 万 / 日"
    },
    {
      id: "yi",
      name: "零一万物 Yi",
      org: "零一万物 01.AI · 国产六小龙",
      group: "tiger",
      mark: "Yi",
      c1: "#6366f1",
      c2: "#ec4899",
      tags: ["极速", "低成本", "开源"],
      short: "Yi-Lightning 以极低单价和高速响应著称，适合大规模批量推理。",
      desc: "在保持可用质量的前提下把每百万 Token 成本压到行业低位，适合数据清洗与批量生成。",
      intro:
        "零一万物由 Yi 系列开源模型起步，Yi-Lightning 通过架构与推理优化把单价和延迟同时压低，是批量数据处理场景里性价比很高的一档。质量上它能胜任摘要、分类、改写、结构化抽取这类高频但不需要深度推理的任务；遇到复杂问题可交由网关按策略升级到旗舰模型。",
      models: [
        { n: "yi-lightning", t: "极速批量", ctx: "16K", pin: "¥0.99", pout: "¥0.99" },
        { n: "yi-large", t: "通用主力", ctx: "32K", pin: "¥6", pout: "¥6" },
        { n: "yi-vision-v2", t: "视觉理解", ctx: "16K", pin: "¥6", pout: "¥6" }
      ],
      cap: [["600 万", "日请求容量"], ["5,000 万", "TPM 吞吐"], ["1.8 万", "RPM 请求速率"], ["4,000", "并发请求"]],
      scenes: ["批量文本清洗", "评论情感分类", "内容改写与扩写", "低成本数据标注"],
      pin: "¥0.99 起",
      pout: "¥0.99 起",
      ctx: "32K",
      daily: "600 万 / 日"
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
      tags: ["推理", "高吞吐", "低成本"],
      short: "R 系列把长链推理的成本打到极低，V3 系列是中文高并发场景的默认选项之一。",
      desc: "推理与通用双线并进，缓存命中价格极低，适合大批量、重复上下文的任务。",
      intro:
        "DeepSeek 的 V3 与 R 系列重新定义了推理类模型的价格区间：R1 在数学、代码与逻辑题上接近国际旗舰水平，而单价仅为后者的零头。V3 系列适合通用问答与内容生成，上下文缓存命中时的计费更低。平台侧已做好高并发承载，单系列日请求容量可达 5,000 万次。",
      models: [
        { n: "deepseek-chat", t: "通用对话（V3.2）", ctx: "128K", pin: "¥2", pout: "¥3" },
        { n: "deepseek-reasoner", t: "长链推理（R1）", ctx: "128K", pin: "¥4", pout: "¥16" },
        { n: "deepseek-coder", t: "代码补全", ctx: "128K", pin: "¥2", pout: "¥3" }
      ],
      cap: [["5,000 万", "日请求容量"], ["5 亿", "TPM 吞吐"], ["12 万", "RPM 请求速率"], ["3 万", "并发请求"]],
      scenes: ["批量内容生成", "数学与逻辑推理", "代码补全", "数据清洗与抽取"],
      pin: "¥2 起",
      pout: "¥3 起",
      ctx: "128K",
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
      tags: ["开源生态", "代码", "全模态"],
      short: "开源生态最活跃的国产系列，尺寸齐全，从端侧小模型到旗舰均有覆盖。",
      desc: "Qwen3 系列从 0.6B 到旗舰全尺寸开放，Coder 与 VL 变体在垂直任务上表现稳定。",
      intro:
        "Qwen 是国内开源生态里尺寸最齐全的一档，从端侧小模型到旗舰都有对应版本，方便在同一技术栈内做云端与本地混合部署。Qwen3-Max 面向复杂任务，Coder 系列专攻代码补全与仓库级理解，VL 系列处理图文混合输入。对需要自主可控的团队，开源权重可以自行微调后放回平台统一调用。",
      models: [
        { n: "qwen3-max", t: "旗舰通用", ctx: "256K", pin: "¥6", pout: "¥24" },
        { n: "qwen3-235b-a22b", t: "开源旗舰", ctx: "256K", pin: "¥2", pout: "¥8" },
        { n: "qwen3-coder-plus", t: "代码专精", ctx: "1M", pin: "¥4", pout: "¥16" },
        { n: "qwen-vl-max", t: "视觉理解", ctx: "128K", pin: "¥3", pout: "¥9" }
      ],
      cap: [["3,000 万", "日请求容量"], ["3.5 亿", "TPM 吞吐"], ["9 万", "RPM 请求速率"], ["2 万", "并发请求"]],
      scenes: ["仓库级代码理解", "电商商品理解", "多语言翻译", "端云混合部署"],
      pin: "¥2 起",
      pout: "¥8 起",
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
      tags: ["超大规模", "视频", "低价"],
      short: "Seed 系列峰值吞吐达 8 亿 TPM，图像与视频生成能力是国内的产能标杆。",
      desc: "Seed 2.1 单系列日请求容量 8,000 万次、并发 5 万，Seedance 视频模型支撑批量生产。",
      intro:
        "豆包 Seed 系列的优势在于规模：Seed 2.1 单系列日请求容量达 8,000 万次、并发 5 万，峰值 Token 吞吐 8 亿 TPM，适合承接全站级的高频调用。价格上 flash 档位把成本压到极低，适合作为默认模型。多模态侧，Seedream 负责图像、Seedance 负责视频，配合平台的任务队列可以稳定跑批量生成。",
      models: [
        { n: "doubao-seed-2.1-pro", t: "旗舰通用", ctx: "256K", pin: "¥0.8", pout: "¥8" },
        { n: "doubao-seed-1.6-flash", t: "极速低价", ctx: "256K", pin: "¥0.15", pout: "¥1.5" },
        { n: "seedream-4", t: "图像生成", ctx: "—", pin: "按张计费", pout: "—" },
        { n: "seedance-1.5-pro", t: "视频生成", ctx: "—", pin: "按秒计费", pout: "—" }
      ],
      cap: [["8,000 万", "日请求容量"], ["8 亿", "TPM 吞吐"], ["20 万", "RPM 请求速率"], ["5 万", "并发请求"]],
      scenes: ["全站默认模型", "营销素材批量生成", "短视频与短剧制作", "直播话术辅助"],
      pin: "¥0.15 起",
      pout: "¥1.5 起",
      ctx: "256K",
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
      tags: ["3D 生成", "生态", "多模态"],
      short: "与腾讯云生态衔接紧密，3D 与图像生成是少见的差异化能力。",
      desc: "Hunyuan3D 可从单图生成带纹理的三维资产，适合游戏、电商与工业展示场景。",
      intro:
        "腾讯混元的特色在三维与图像生成：Hunyuan3D 支持从单张图片生成带纹理的 3D 模型，在游戏美术、商品展示与工业仿真中能显著缩短素材准备时间。文本侧 T1 与 Turbos 覆盖推理与通用对话，并与腾讯云、企业微信等生态衔接，已在使用腾讯云的企业接入成本较低。",
      models: [
        { n: "hunyuan-t1", t: "推理", ctx: "256K", pin: "¥1", pout: "¥4" },
        { n: "hunyuan-turbos", t: "通用对话", ctx: "32K", pin: "¥0.8", pout: "¥2" },
        { n: "hunyuan3d-3.0", t: "3D 生成", ctx: "—", pin: "按模型计费", pout: "—" },
        { n: "hunyuan-image-3.0", t: "图像生成", ctx: "—", pin: "按张计费", pout: "—" }
      ],
      cap: [["2,000 万", "日请求容量"], ["2 亿", "TPM 吞吐"], ["6 万", "RPM 请求速率"], ["1.5 万", "并发请求"]],
      scenes: ["游戏美术资产", "电商商品 3D 展示", "企业微信智能助手", "工业仿真建模"],
      pin: "¥0.8 起",
      pout: "¥2 起",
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
      tags: ["语音", "教育", "国产化"],
      short: "语音识别与合成的传统强项，配合教育行业积累，适合口语与听写类产品。",
      desc: "星火 X1.5 兼顾推理与中文表达，语音侧提供实时转写、方言识别与情感合成。",
      intro:
        "科大讯飞在语音领域积累深厚，星火平台把语音识别、合成与文本大模型打通，适合做口语陪练、会议转写与方言识别的产品。文本侧 X1.5 强化了推理与中文表达的自然度，教育行业的题库与批改经验也可通过定制接口复用。对政务、教育与硬件厂商，国产化适配是它的加分项。",
      models: [
        { n: "spark-x1.5", t: "推理", ctx: "128K", pin: "¥1.5", pout: "¥6" },
        { n: "spark-4.0-ultra", t: "通用对话", ctx: "128K", pin: "¥2", pout: "¥8" },
        { n: "spark-tts", t: "语音合成", ctx: "—", pin: "按字符计费", pout: "—" },
        { n: "spark-asr", t: "语音识别", ctx: "—", pin: "按小时计费", pout: "—" }
      ],
      cap: [["1,000 万", "日请求容量"], ["9,000 万", "TPM 吞吐"], ["3 万", "RPM 请求速率"], ["8,000", "并发请求"]],
      scenes: ["口语陪练与评测", "会议实时转写", "方言识别", "教育题库与批改"],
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
      tags: ["AI 音乐", "视频", "Agent"],
      short: "音乐与视频生成是主要差异点，SkyReels 在短剧与口播素材上产能充足。",
      desc: "文本、视觉推理与音乐视频生成并行推进，适合内容型团队做多模态批量生产。",
      intro:
        "昆仑万维在 AI 音乐与视频生成上投入较早，SkyReels 面向短剧与口播素材的批量生产，音乐模型可生成带人声的完整曲目。文本侧的 Skywork 系列覆盖推理与视觉理解，能承担剧本拆解、分镜描述这类需要结构化输出的环节。对内容工厂型的团队，这套组合可以覆盖从脚本到成片的多个环节。",
      models: [
        { n: "skywork-o3", t: "推理", ctx: "128K", pin: "¥1.5", pout: "¥6" },
        { n: "skywork-r1v", t: "视觉推理", ctx: "64K", pin: "¥2", pout: "¥8" },
        { n: "skyreels-v2", t: "视频生成", ctx: "—", pin: "按秒计费", pout: "—" },
        { n: "mureka-v7", t: "AI 音乐", ctx: "—", pin: "按首计费", pout: "—" }
      ],
      cap: [["800 万", "日请求容量"], ["7,000 万", "TPM 吞吐"], ["2 万", "RPM 请求速率"], ["5,000", "并发请求"]],
      scenes: ["短剧与口播素材", "AI 音乐创作", "分镜脚本生成", "社媒内容批量生产"],
      pin: "¥1.5 起",
      pout: "¥6 起",
      ctx: "128K",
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
      tags: ["视觉", "行业方案", "私有化"],
      short: "从视觉起家，图文理解与视频结构化在安防、零售与工业场景落得较深。",
      desc: "V6 系列原生多模态，配合商汤的行业方案可做视频结构化与视觉质检。",
      intro:
        "商汤的底子是计算机视觉，日日新 V6 系列原生支持图文与视频输入，在视频结构化、行为识别与工业质检这类场景中，视觉侧的前处理与模型侧的理解可以打通。对需要整体方案而不只是 API 的企业，商汤的行业交付能力是主要价值。平台侧提供标准接口，也支持私有化与专有云部署。",
      models: [
        { n: "sensenova-v6-pro", t: "原生多模态", ctx: "128K", pin: "¥3", pout: "¥12" },
        { n: "sensenova-v6-lite", t: "轻量多模态", ctx: "128K", pin: "¥0.8", pout: "¥2" },
        { n: "秒画", t: "图像生成", ctx: "—", pin: "按张计费", pout: "—" },
        { n: "如影", t: "数字人视频", ctx: "—", pin: "按秒计费", pout: "—" }
      ],
      cap: [["700 万", "日请求容量"], ["6,000 万", "TPM 吞吐"], ["1.8 万", "RPM 请求速率"], ["4,000", "并发请求"]],
      scenes: ["视频结构化", "工业视觉质检", "零售客流分析", "数字人播报"],
      pin: "¥0.8 起",
      pout: "¥2 起",
      ctx: "128K",
      daily: "700 万 / 日"
    }
  ];

  /* ---------------------------------------------------------
     2. 工具函数
     --------------------------------------------------------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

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
  var HERO_MODELS = ["claude-sonnet-4-5", "gpt-5.1", "gemini-2.5-pro", "glm-4.6", "kimi-k2-thinking", "deepseek-chat"];
  var heroModel = HERO_MODELS[0];

  function heroSource(model) {
    return [
      "# 一个端点，调用全部模型",
      "curl https://api.tokenflow.cn/v1/chat/completions \\",
      '  -H "Authorization: Bearer $TOKENFLOW_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      "  -d '{",
      '        "model": "' + model + '",',
      '        "messages": [{"role": "user", "content": "你好，介绍一下自己"}],',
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
          '<div class="mcard-title"><h3>' + esc(p.name) + "</h3><p>" + esc(p.org) + "</p></div>" +
        "</div>" +
        '<p class="mcard-desc">' + esc(p.desc) + "</p>" +
        '<div class="chips">' + models + "</div>" +
        '<dl class="mcard-stats">' +
          "<div><dt>输入价 / 百万</dt><dd>" + esc(p.pin) + "</dd></div>" +
          "<div><dt>输出价 / 百万</dt><dd>" + esc(p.pout) + "</dd></div>" +
          "<div><dt>上下文</dt><dd>" + esc(p.ctx) + "</dd></div>" +
          "<div><dt>日请求容量</dt><dd>" + esc(p.daily) + "</dd></div>" +
        "</dl>" +
        '<button class="mcard-more" data-open="' + p.id + '">查看详解 <span aria-hidden="true">→</span></button>' +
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
    var tags = p.tags.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("");

    var rows = p.models.map(function (m) {
      return (
        "<tr><td>" + esc(m.n) + "</td><td>" + esc(m.t) + "</td><td>" + esc(m.ctx) +
        "</td><td>" + esc(m.pin) + "</td><td>" + esc(m.pout) + "</td></tr>"
      );
    }).join("");

    var caps = p.cap.map(function (c) {
      return "<div><b>" + esc(c[0]) + "</b><span>" + esc(c[1]) + "</span></div>";
    }).join("");

    var scenes = p.scenes.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");

    return (
      '<div class="m-head">' +
        '<span class="mono-mark" style="--c1:' + p.c1 + ";--c2:" + p.c2 + '">' + esc(p.mark) + "</span>" +
        "<div><h2 id=\"modalTitle\">" + esc(p.name) + "</h2><p>" + esc(p.org) + "</p></div>" +
      "</div>" +
      '<div class="m-tags">' + tags + "</div>" +
      '<p class="m-intro">' + esc(p.intro) + "</p>" +

      '<p class="m-sec-title">代表模型</p>' +
      '<table class="m-table"><thead><tr><th>模型 ID</th><th>定位</th><th>上下文</th><th>输入 / 百万</th><th>输出 / 百万</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table>" +

      '<p class="m-sec-title">服务容量</p>' +
      '<div class="m-cap">' + caps + "</div>" +

      '<p class="m-sec-title">适用场景</p>' +
      '<div class="m-scenes">' + scenes + "</div>" +

      '<div class="m-foot">' +
        '<a class="btn btn-primary" href="#cta">用该模型创建密钥</a>' +
        '<a class="btn btn-outline" href="#dev">查看接入文档</a>' +
      "</div>" +
      '<p class="m-note">容量为独立口径、非同时叠加；价格随版本与区域调整，实际以控制台实时报价与合同为准。模型名称与商标归各自权利人所有。</p>'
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
     6. 开发者代码面板
     --------------------------------------------------------- */
  var SNIPPETS = {
    python: [
      "# 与官方 OpenAI SDK 完全兼容，只改 base_url",
      "from openai import OpenAI",
      "",
      "client = OpenAI(",
      '    base_url="https://api.tokenflow.cn/v1",',
      '    api_key="sk-tokenflow-xxxxxxxx",',
      ")",
      "",
      "resp = client.chat.completions.create(",
      '    model="claude-sonnet-4-5",        # 换成 glm-4.6 / kimi-k2 即可',
      '    messages=[{"role": "user", "content": "用三句话解释模型路由"}],',
      "    temperature=0.7,",
      ")",
      "",
      "print(resp.choices[0].message.content)",
      "print(resp.usage)   # 输入 / 输出 / 缓存 Token 分项"
    ].join("\n"),

    node: [
      "// Node 18+，无需额外依赖",
      'import OpenAI from "openai";',
      "",
      "const client = new OpenAI({",
      '  baseURL: "https://api.tokenflow.cn/v1",',
      "  apiKey: process.env.TOKENFLOW_KEY,",
      "});",
      "",
      "const res = await client.chat.completions.create({",
      '  model: "gpt-5.1",',
      '  messages: [{ role: "user", content: "写一个 SQL 慢查询排查清单" }],',
      "  // 主模型不可用时，由网关按顺序兜底",
      '  extra_body: { fallback_models: ["glm-4.6", "deepseek-chat"] },',
      "});",
      "",
      "console.log(res.choices[0].message.content);"
    ].join("\n"),

    curl: [
      'curl https://api.tokenflow.cn/v1/chat/completions \\',
      '  -H "Authorization: Bearer $TOKENFLOW_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      "  -d '{",
      '        "model": "kimi-k2-thinking",',
      '        "messages": [{"role": "user", "content": "对比三家模型的上下文成本"}],',
      '        "max_tokens": 2048',
      "      }'"
    ].join("\n"),

    stream: [
      "# SSE 流式返回，首 Token 时延写入响应头 X-First-Token-Ms",
      "from openai import OpenAI",
      "",
      'client = OpenAI(base_url="https://api.tokenflow.cn/v1", api_key="sk-tokenflow-xxx")',
      "",
      "stream = client.chat.completions.create(",
      '    model="gemini-2.5-flash",',
      '    messages=[{"role": "user", "content": "给这段产品文案写 3 个标题"}],',
      "    stream=True,",
      '    extra_headers={"X-TokenFlow-Route": "auto"},   # 路由策略',
      ")",
      "",
      "for chunk in stream:",
      "    if chunk.choices[0].delta.content:",
      '        print(chunk.choices[0].delta.content, end="", flush=True)'
    ].join("\n")
  };

  var curLang = "python";

  function renderDevCode() {
    var code = $("#devCode code");
    if (code) code.innerHTML = highlight(SNIPPETS[curLang]);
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
  function initLogos() {
    var track = $("#logoTrack");
    if (!track) return;
    track.innerHTML = PROVIDERS.map(function (p) {
      return (
        '<span><i style="background:linear-gradient(140deg,' + p.c1 + "," + p.c2 + ')"></i>' +
        esc(p.name.split(" ")[0]) +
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
     11. 初始化
     --------------------------------------------------------- */
  function boot() {
    initLogos();
    initHeroModels();
    initModelTabs();
    renderCards();
    initModal();
    initDevPanel();
    initCopy();
    initReveal();
    initCounters();
    initBars();
    initNav();

    // 卡片进场的轻微错峰
    var grid = $("#modelGrid");
    if (grid) {
      grid.addEventListener("mouseover", function () {}, { passive: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
