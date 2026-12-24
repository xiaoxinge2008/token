#!/usr/bin/env bun
/**
 * 每日报价核对脚本
 * - 拉取各厂商公开价目页，尝试用严格正则提取官方价；命中则更新 prices.json
 * - 未命中的保持上一次已核对值，并在 sources 里记录状态
 * - 无论是否提取到变化，都把 checkedAt 更新为当天（北京时间）
 *
 * 运行：bun scripts/check-prices.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "prices.json");
const data = JSON.parse(readFileSync(file, "utf8"));

const UA = "Mozilla/5.0 (compatible; TokenFlowPriceBot/1.0)";

async function getText(url) {
  const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const html = await res.text();
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");
}

const sources = [];
const setOfficial = (model, inP, outP, cur) => {
  const cur0 = data.official[model] || {};
  const next = { ...cur0, in: inP, out: outP, cur: cur || cur0.cur || "¥" };
  const changed = cur0.in !== next.in || cur0.out !== next.out;
  data.official[model] = next;
  return changed;
};

/* ---------- DeepSeek（静态文档站，可直接解析） ---------- */
async function checkDeepSeek() {
  const url = "https://api-docs.deepseek.com/zh-cn/quick_start/pricing/";
  const t = await getText(url);
  const inM = t.match(/缓存未命中）\s*空闲时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元\s*高峰时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元/);
  const outM = t.match(/百万tokens输出\s*空闲时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元\s*高峰时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元/);
  if (!inM || !outM) return { url, ok: false, reason: "未匹配到价格表" };
  let changed = false;
  changed = setOfficial("deepseek-v4.1-flash", Number(inM[3]), Number(outM[3])) || changed;
  changed = setOfficial("deepseek-v4.1-pro", Number(inM[4]), Number(outM[4])) || changed;
  return { url, ok: true, changed, parsed: { flashPeakIn: inM[3], flashPeakOut: outM[3], proPeakIn: inM[4], proPeakOut: outM[4] } };
}

/* ---------- 智谱 BigModel（页面为前端渲染，做关键词存在性校验） ---------- */
async function checkBigModel() {
  const url = "https://www.bigmodel.cn/pricing";
  const t = await getText(url);
  const ok = /GLM-5\.4/.test(t) || /BigModel|智谱/.test(t);
  // 仅当页面同时出现模型名与对应价格数字时才自动更新
  let changed = false;
  const m = t.match(/GLM-5\.4[\s\S]{0,160}?输入单价\s*([\d.]+)\s*元[\s\S]{0,60}?输出单价\s*([\d.]+)\s*元/);
  if (m) changed = setOfficial("glm-5.4", Number(m[1]), Number(m[2])) || changed;
  return { url, ok, changed: changed || undefined, reason: m ? undefined : "页面动态渲染，保留上次核对值" };
}

/* ---------- Kimi（Mintlify 文档，价格表按页面渲染，存在性校验） ---------- */
async function checkKimi() {
  const url = "https://platform.kimi.com/docs/pricing/chat";
  const t = await getText(url);
  const ok = /kimi-k3/.test(t);
  return { url, ok, reason: "价格表随页面动态渲染，保留上次核对值" };
}

/* ---------- 阿里云百炼 qwen3.8-max ---------- */
async function checkQwen() {
  const url = "https://help.aliyun.com/zh/model-studio/qwen3-8-max";
  const t = await getText(url);
  const m = t.match(/输入\s*\|\s*([\d.]+)\s*\|?\s*每百万\s*tokens[\s\S]{0,80}?输出\s*\|\s*([\d.]+)/);
  let changed = false;
  if (m) changed = setOfficial("qwen3.8-max", Number(m[1]), Number(m[2])) || changed;
  return { url, ok: /qwen3[.-]8[ -]max/i.test(t), changed: changed || undefined, reason: m ? undefined : "表格结构变化，保留上次核对值" };
}

const checks = [
  ["deepseek", checkDeepSeek],
  ["bigmodel", checkBigModel],
  ["kimi", checkKimi],
  ["qwen", checkQwen]
];

let anyChanged = false;
for (const [name, fn] of checks) {
  try {
    const r = await fn();
    if (r.changed) anyChanged = true;
    sources.push({ name, at: new Date().toISOString(), ...r });
    console.log(`[${name}] ok=${r.ok} changed=${!!r.changed}${r.reason ? " · " + r.reason : ""}`);
  } catch (e) {
    sources.push({ name, at: new Date().toISOString(), ok: false, reason: String(e && e.message || e) });
    console.log(`[${name}] failed: ${e && e.message}`);
  }
}

// 北京时间当天日期
const bj = new Date(Date.now() + 8 * 3600 * 1000);
data.checkedAt = bj.toISOString().slice(0, 10);
data.sources = sources;

writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
console.log("checkedAt ->", data.checkedAt, "| official changed:", anyChanged);
