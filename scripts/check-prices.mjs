#!/usr/bin/env bun
/**
 * 每日官方报价单 · 自动核对脚本
 *
 * 数据源（均为各厂商官方公开价目页）：
 *   - DeepSeek   https://api-docs.deepseek.com/zh-cn/quick_start/pricing/   （服务端渲染，直接解析价格表）
 *   - 智谱 GLM   https://docs.bigmodel.cn/cn/guide/start/pricing           （服务端渲染，解析「最新模型」表）
 *   - Kimi       https://platform.kimi.com/docs/pricing/chat               （价格表以 JS 行数据内嵌，按行正则解析）
 *   - 通义千问   https://help.aliyun.com/zh/model-studio/qwen3-8-max 等     （HTML 表格，按单元格解析）
 *
 * 行为：命中严格正则才更新 official；未命中保留上次已核对值并在 sources 里记明原因；
 *      只有官方价真的发生变化时才写 prices.json（并更新 checkedAt），否则文件保持不动，不产生提交。
 *
 * 运行：bun scripts/check-prices.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "prices.json");
const data = JSON.parse(readFileSync(file, "utf8"));

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function fetchRaw(url) {
  const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "zh-CN,zh;q=0.9" }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.text();
}
const toText = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ")
  .replace(/&yen;/gi, "¥")
  .replace(/\s+/g, " ");

const changes = [];
function setOfficial(model, inP, outP, cur) {
  if (!(inP > 0) || !(outP > 0)) return false;
  const prev = data.official[model] || {};
  const next = { ...prev, in: inP, out: outP, cur: cur || prev.cur || "¥" };
  const changed = prev.in !== inP || prev.out !== outP;
  if (changed) changes.push({ model, from: [prev.in, prev.out], to: [inP, outP] });
  data.official[model] = next;
  return changed;
}

/* ---------- DeepSeek ---------- */
async function checkDeepSeek() {
  const url = "https://api-docs.deepseek.com/zh-cn/quick_start/pricing/";
  const t = toText(await fetchRaw(url));
  const inM = t.match(/缓存未命中）\s*空闲时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元\s*高峰时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元/);
  const outM = t.match(/百万tokens输出\s*空闲时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元\s*高峰时段\s*([\d.]+)\s*元\s*([\d.]+)\s*元/);
  if (!inM || !outM) return { url, ok: false, reason: "未匹配到价格表" };
  let changed = false;
  changed = setOfficial("deepseek-v4.1-flash", Number(inM[3]), Number(outM[3])) || changed;
  changed = setOfficial("deepseek-v4.1-pro", Number(inM[4]), Number(outM[4])) || changed;
  return { url, ok: true, changed };
}

/* ---------- 智谱 BigModel 文档站 ---------- */
async function checkBigModel() {
  const url = "https://docs.bigmodel.cn/cn/guide/start/pricing";
  const t = toText(await fetchRaw(url));
  const grab = (name) => {
    const re = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+1M\\s+([\\d.]+)\\s+([\\d.]+)");
    const m = t.match(re);
    return m ? [Number(m[1]), Number(m[2])] : null;
  };
  const targets = [
    ["glm-5.4", "GLM-5.4"],
    ["glm-5.3-flash", "GLM-5.3-Flash"],
    ["glm-5.3-flashx", "GLM-5.3-FlashX"]
  ];
  let changed = false, hit = 0;
  for (const [id, name] of targets) {
    const v = grab(name);
    if (v) { hit++; changed = setOfficial(id, v[0], v[1]) || changed; }
  }
  return { url, ok: hit === targets.length, changed, hit, reason: hit === targets.length ? undefined : "部分模型未在价格表匹配到（" + hit + "/" + targets.length + "）" };
}

/* ---------- Kimi（价格表内嵌为 JS 行数据） ---------- */
async function checkKimi() {
  const url = "https://platform.kimi.com/docs/pricing/chat";
  const html = await fetchRaw(url);
  const rows = {};
  const rowRe = /children:`(kimi-[\w.\-]+)`\}\)((?:,`[^`]*`)+)\]/g;
  let m;
  while ((m = rowRe.exec(html))) {
    const name = m[1];
    const cells = [...m[2].matchAll(/`([^`]*)`/g)].map(x => x[1]);
    const nums = cells.map(c => {
      const mm = String(c).match(/¥\s*([\d.]+)\s*\/\s*MTok/);
      return mm ? Number(mm[1]) : null;
    }).filter(v => v !== null);
    if (nums.length >= 2 && rows[name] === undefined) rows[name] = [nums[0], nums[1]];
  }
  const targets = ["kimi-k3.1-pro", "kimi-k3.1-pro-highspeed", "kimi-k3"];
  let changed = false, hit = 0;
  for (const name of targets) {
    if (rows[name]) { hit++; changed = setOfficial(name, rows[name][0], rows[name][1]) || changed; }
  }
  return { url, ok: hit === targets.length, changed, hit, reason: hit === targets.length ? undefined : "页面结构变化，匹配到 " + hit + "/" + targets.length + "，保留上次核对值" };
}

/* ---------- 通义千问（阿里云帮助中心 HTML 表格） ---------- */
function parseQwenPage(html) {
  // 形态 A：纯数字单元格  <td><p>输入</p></td><td><p>12</p></td>
  let m = html.match(/<td><p>输入<\/p><\/td>\s*<td><p>([\d.]+)<\/p><\/td>[\s\S]{0,500}?<td><p>输出<\/p><\/td>\s*<td><p>([\d.]+)<\/p><\/td>/);
  if (m) return [Number(m[1]), Number(m[2])];
  const t = toText(html);
  // 形态 B：带“元”后缀的文本表  …0<Token≤1M 10 元 30 元
  m = t.match(/(?:0&lt;|<)Token≤1M\s+([\d.]+)\s*元\s+([\d.]+)\s*元/);
  if (m) return [Number(m[1]), Number(m[2])];
  // 形态 C：文本顺序为 输入 N 每百万 tokens 输出 M
  m = t.match(/输入\s+([\d.]+)\s+每百万\s*tokens\s+输出\s+([\d.]+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  return null;
}

async function checkQwen() {
  const pages = [
    ["qwen3.8-max", "https://help.aliyun.com/zh/model-studio/qwen3-8-max"],
    ["qwen4-max", "https://help.aliyun.com/zh/model-studio/qwen4-max"]
  ];
  let changed = false, hit = 0;
  const reasons = [];
  for (const [id, url] of pages) {
    try {
      const html = await fetchRaw(url);
      const v = parseQwenPage(html);
      if (v) { hit++; changed = setOfficial(id, v[0], v[1]) || changed; }
      else reasons.push(id + ": 未匹配到价格");
    } catch (e) {
      reasons.push(id + ": " + (e && e.message || e));
    }
  }
  return { url: pages.map(p => p[1]).join(" , "), ok: hit === pages.length, changed, hit, reason: reasons.length ? reasons.join("; ") : undefined };
}

const checks = [
  ["deepseek", checkDeepSeek],
  ["bigmodel", checkBigModel],
  ["kimi", checkKimi],
  ["qwen", checkQwen]
];

const sources = [];
for (const [name, fn] of checks) {
  try {
    const r = await fn();
    sources.push({ name, url: r.url, ok: !!r.ok, changed: !!r.changed, ...(r.reason ? { reason: r.reason } : {}) });
    console.log(`[${name}] ok=${r.ok} changed=${!!r.changed}${r.reason ? " · " + r.reason : ""}`);
  } catch (e) {
    sources.push({ name, ok: false, changed: false, reason: String(e && e.message || e) });
    console.log(`[${name}] failed: ${e && e.message}`);
  }
}

/* 只有官方价真的发生变化时才写文件、更新 checkedAt；否则保持 prices.json 不动，
   工作流里的 git diff 为空 → 不会产生提交（避免每天为时间戳产生一条机器人提交）。 */
if (!changes.length) {
  console.log("no official price change — prices.json untouched");
  process.exit(0);
}

const bj = new Date(Date.now() + 8 * 3600 * 1000);
data.checkedAt = bj.toISOString().slice(0, 10);
data.sources = sources;

writeFileSync(file, JSON.stringify(data, null, 2) + String.fromCharCode(10), "utf8");
console.log("prices changed ->", JSON.stringify(changes), "| checkedAt ->", data.checkedAt);
