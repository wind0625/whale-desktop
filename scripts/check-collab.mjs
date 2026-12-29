#!/usr/bin/env node
/**
 * 小鲸鱼协作卫生检查器（纯 Node，零依赖，只读）
 *
 * 把原来靠文字反复叮嘱的客观项交给脚本：
 * 1. 外部会话回执：JSON 格式 / 必填字段 / 枚举 / done 必须有真实内容 evidence；
 * 2. 任务卡：frontmatter 必填项、ID/日期/枚举格式；
 * 3. 当前 Markdown 文档里的本地相对链接是否存在。
 *
 * 用法：
 *   node tools/check-collab.mjs --project . --station "%USERPROFILE%\.whale-desktop\station"
 * 选项：--json 输出机器可读结果；--no-links 跳过死链扫描；--help 查看帮助。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const MAX_INBOX_BYTES = 64 * 1024;
const RECEIPT_STATES = new Set(['running', 'waiting', 'blocked', 'done']);
const RECEIPT_MODES = new Set(['light', 'team']);
const TASK_TYPES = new Set(['S', 'M', 'L', 'ops', 'research']);
const TASK_STATES = new Set(['intake', 'ready', 'running', 'review', 'done', 'blocked', 'cancelled']);
const PRIORITIES = new Set(['P0', 'P1', 'P2', 'P3']);
const EVIDENCE_PLACEHOLDERS = new Set([
  '无', '暂无', '没有', '无实证', '暂无实证', '没有实证', '待补', '待补充', '待完善',
  '未验证', '未实证', '口头', '口头完成', '已完成', '完成', 'done', 'n/a', 'na', 'none', 'null', '略',
  '见附件', '见截图', '有截图', '已截图', '截图', '有图',
]);
// “已完成优化 / 测试通过 / 已修复”等纯口头结论，即使填进 evidence 也不算实证。
const EVIDENCE_CLAIM_RE = /^(?:(?:已经?|全部|都)*(?:完成|做完|搞定|交付|修复|解决|优化|处理|验证|自测|测试|检查|确认|实测)(?:了|好|完毕|已?通过|已?成功|完成|优化|交付|修复|实测)?|(?:已经?|全部|都)*(?:通过|成功|没问题|ok|pass|passed|success|good|great|lgtm))$/i;
const TEMPLATE_PLACEHOLDER_RE = /\{\{[^}]+\}\}|<[^>]+>|YYYY-MM-DD|YYYYMMDD|\.\.\.|…/i;

/** 与 hub.cjs 保持同一口径：空值和“无 / 已完成 / n/a”等口头占位不算实证。 */
export function normalizeEvidence(value) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!text) return '';
  const compact = text.replace(/[\s。.;；,，:：!！?？'"“”‘’]+/g, '').toLowerCase();
  if (!compact || EVIDENCE_PLACEHOLDERS.has(compact) || EVIDENCE_CLAIM_RE.test(compact)) return '';
  return text;
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function pushIssue(issues, area, file, message, level = 'error') {
  issues.push({ level, area, file, message });
}

function checkStation(stationDir, issues) {
  const inbox = path.join(stationDir, 'inbox');
  const stats = { dir: stationDir, exists: fs.existsSync(inbox), files: 0, valid: 0 };
  if (!stats.exists) return stats;

  let names = [];
  try {
    names = fs.readdirSync(inbox).filter((name) => name.toLowerCase().endsWith('.json')).sort();
  } catch (err) {
    pushIssue(issues, '回执', inbox, `无法读取收件箱：${err instanceof Error ? err.message : String(err)}`);
    return stats;
  }

  for (const name of names) {
    const file = path.join(inbox, name);
    const shown = `inbox/${name}`;
    stats.files += 1;
    let st;
    try {
      st = fs.statSync(file);
    } catch (err) {
      pushIssue(issues, '回执', shown, `无法读取文件：${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (!st.isFile()) {
      pushIssue(issues, '回执', shown, '不是普通文件，小鲸鱼会忽略');
      continue;
    }
    if (st.size > MAX_INBOX_BYTES) {
      pushIssue(issues, '回执', shown, `文件 ${st.size} 字节，超过小鲸鱼 64KB 上限，会被忽略；请精简摘要、长文只留路径`);
      continue;
    }

    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    } catch (err) {
      pushIssue(issues, '回执', shown, `JSON 格式错误：${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      pushIssue(issues, '回执', shown, 'JSON 顶层必须是对象');
      continue;
    }

    const before = issues.length;
    for (const field of ['sessionId', 'workspace', 'agent', 'title', 'state', 'mode', 'summary', 'updatedAt']) {
      if (!nonEmptyString(raw[field])) {
        pushIssue(issues, '回执', shown, `缺少必填字段 ${field}（须为非空字符串）`);
      }
    }
    if (nonEmptyString(raw.state) && !RECEIPT_STATES.has(raw.state.trim().toLowerCase())) {
      pushIssue(issues, '回执', shown, `state 只能是 running/waiting/blocked/done，当前为 ${JSON.stringify(raw.state)}`);
    }
    if (nonEmptyString(raw.mode) && !RECEIPT_MODES.has(raw.mode.trim().toLowerCase())) {
      pushIssue(issues, '回执', shown, `mode 只能是 light/team，当前为 ${JSON.stringify(raw.mode)}`);
    }
    if (raw.activeRoles !== undefined && !Array.isArray(raw.activeRoles)) {
      pushIssue(issues, '回执', shown, 'activeRoles 必须是数组');
    }
    if (String(raw.mode || '').trim().toLowerCase() === 'team'
      && (!Array.isArray(raw.activeRoles) || raw.activeRoles.filter(nonEmptyString).length === 0)) {
      pushIssue(issues, '回执', shown, 'mode=team 时 activeRoles 必须填 1~2 位实际装配的角色名');
    }
    if (nonEmptyString(raw.updatedAt) && !Number.isFinite(Date.parse(raw.updatedAt))) {
      pushIssue(issues, '回执', shown, `updatedAt 不是可解析的日期/ISO 时间：${JSON.stringify(raw.updatedAt)}`);
    }
    if (raw.evidence !== undefined && raw.evidence !== null && typeof raw.evidence !== 'string') {
      pushIssue(issues, '回执', shown, 'evidence 必须是字符串（实测结果 / 截图位置 / 关键改动 / 来源依据）');
    }
    if (String(raw.state || '').trim().toLowerCase() === 'done' && !normalizeEvidence(raw.evidence)) {
      pushIssue(issues, '回执', shown, 'state=done 但缺少有效 evidence：实测结果 / 截图位置 / 关键改动 / 来源依据至少给一项，口头摘要不算完工');
    }
    if (issues.length === before) stats.valid += 1;
  }
  return stats;
}

function parseFrontmatter(text) {
  const normalized = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return { error: '文件开头缺少 frontmatter（须以 --- 开始）' };
  const close = normalized.indexOf('\n---', 4);
  if (close === -1) return { error: 'frontmatter 未闭合（缺少结束的 ---）' };
  const after = normalized.slice(close + 4);
  if (after && !after.startsWith('\n')) return { error: 'frontmatter 结束行格式不对（--- 后应换行）' };
  const fields = {};
  for (const rawLine of normalized.slice(4, close).split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const kv = rawLine.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) return { error: `frontmatter 行格式不是 key: value：${line.slice(0, 80)}` };
    let value = kv[2].trim();
    if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    fields[kv[1].toLowerCase()] = value;
  }
  return { fields, body: after.replace(/^\n/, '') };
}

function isValidDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function checkTaskCards(projectDir, issues) {
  const dir = path.join(projectDir, 'docs', '任务卡');
  const stats = { dir, exists: fs.existsSync(dir), files: 0, valid: 0 };
  if (!stats.exists) return stats;

  let files = [];
  try {
    files = fs.readdirSync(dir, { withFileTypes: true })
      .filter((ent) => ent.isFile() && ent.name.toLowerCase().endsWith('.md') && ent.name.toLowerCase() !== 'readme.md')
      .map((ent) => ent.name)
      .sort();
  } catch (err) {
    pushIssue(issues, '任务卡', 'docs/任务卡', `无法读取任务卡目录：${err instanceof Error ? err.message : String(err)}`);
    return stats;
  }

  for (const name of files) {
    const shown = `docs/任务卡/${name}`;
    stats.files += 1;
    const before = issues.length;
    let parsed;
    try {
      parsed = parseFrontmatter(fs.readFileSync(path.join(dir, name), 'utf8'));
    } catch (err) {
      pushIssue(issues, '任务卡', shown, `无法读取：${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (parsed.error) {
      pushIssue(issues, '任务卡', shown, parsed.error);
      continue;
    }
    const { fields: fm, body } = parsed;
    const type = fm.type || '';
    const isSmall = type === 'S';
    const baseRequired = ['id', 'title', 'type', 'state', 'priority', 'owner', 'executor', 'acceptance', 'updated'];
    const fullRequired = [
      ...baseRequired, 'worktree', 'branch', 'spec', 'prototype', 'user_checklist',
      'gate', 'approval', 'created', 'next_check',
    ];
    const required = isSmall ? baseRequired : fullRequired;
    for (const field of required) {
      if (!nonEmptyString(fm[field])) {
        // S 轻卡允许把验收命令写进正文的「## 验收命令」章节。
        if (isSmall && field === 'acceptance' && /^##\s*验收(?:命令|\s*\/)/m.test(body)) continue;
        pushIssue(issues, '任务卡', shown, `缺少必填 frontmatter 字段 ${field}`);
        continue;
      }
      if (TEMPLATE_PLACEHOLDER_RE.test(fm[field])) {
        pushIssue(issues, '任务卡', shown, `字段 ${field} 仍为模板占位值：${fm[field].slice(0, 80)}`);
      }
    }
    if (!body.trim()) pushIssue(issues, '任务卡', shown, 'frontmatter 后的正文为空');
    if (fm.id && !/^T-\d{8}-\d{2,}$/.test(fm.id)) {
      pushIssue(issues, '任务卡', shown, `id 格式应为 T-YYYYMMDD-NN，当前为 ${JSON.stringify(fm.id)}`);
    }
    if (type && !TASK_TYPES.has(type)) {
      pushIssue(issues, '任务卡', shown, `type 只能是 S/M/L/ops/research，当前为 ${JSON.stringify(type)}`);
    }
    if (fm.state && !TASK_STATES.has(fm.state)) {
      pushIssue(issues, '任务卡', shown, `state 只能是 ${[...TASK_STATES].join('/')}，当前为 ${JSON.stringify(fm.state)}`);
    }
    if (fm.priority && !PRIORITIES.has(fm.priority)) {
      pushIssue(issues, '任务卡', shown, `priority 只能是 P0/P1/P2/P3，当前为 ${JSON.stringify(fm.priority)}`);
    }
    for (const field of ['created', 'updated', 'next_check']) {
      if (nonEmptyString(fm[field]) && !isValidDate(fm[field])) {
        pushIssue(issues, '任务卡', shown, `${field} 必须是有效日期 YYYY-MM-DD，当前为 ${JSON.stringify(fm[field])}`);
      }
    }
    if (issues.length === before) stats.valid += 1;
  }
  return stats;
}

const SKIP_DOC_DIRS = new Set(['node_modules', '.git', '.agents', 'archive']);

function collectMarkdownFiles(projectDir) {
  const out = [];
  for (const name of ['README.md', 'AGENTS.md']) {
    const full = path.join(projectDir, name);
    try {
      if (fs.statSync(full).isFile()) out.push(full);
    } catch {}
  }
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return;
    }
    for (const ent of entries) {
      if (out.length >= 600) return;
      if (ent.isSymbolicLink()) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!SKIP_DOC_DIRS.has(ent.name)) walk(full);
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.md')) {
        try {
          if (fs.statSync(full).size <= 1024 * 1024) out.push(full);
        } catch {}
      }
    }
  };
  const docs = path.join(projectDir, 'docs');
  try {
    if (fs.statSync(docs).isDirectory()) walk(docs);
  } catch {}
  return out;
}

function stripCode(text) {
  let fence = null;
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    const marker = line.trimStart().match(/^(```+|~~~+)/);
    if (marker) {
      if (!fence) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
      out.push('');
      continue;
    }
    out.push(fence ? '' : line.replace(/`[^`\n]*`/g, ''));
  }
  return out;
}

const MARKDOWN_LINK_RE = /!?\[[^\]]*\]\(\s*(<[^>]+>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;

export function checkMarkdownLinks(projectDir, issues) {
  const stats = { files: 0, links: 0 };
  for (const file of collectMarkdownFiles(projectDir)) {
    stats.files += 1;
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const rel = path.relative(projectDir, file).split(path.sep).join('/');
    const lines = stripCode(text);
    for (let i = 0; i < lines.length; i += 1) {
      MARKDOWN_LINK_RE.lastIndex = 0;
      let m;
      while ((m = MARKDOWN_LINK_RE.exec(lines[i])) !== null) {
        let target = m[1].trim();
        if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1).trim();
        if (!target || target.startsWith('#') || target.startsWith('/') || target.startsWith('//')) continue;
        if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(target)) continue;
        if (/[{}<>]/.test(target)) continue;
        const hash = target.indexOf('#');
        let clean = hash === -1 ? target : target.slice(0, hash);
        const query = clean.indexOf('?');
        if (query !== -1) clean = clean.slice(0, query);
        if (!clean) continue;
        try {
          clean = decodeURIComponent(clean);
        } catch {}
        stats.links += 1;
        const dest = path.resolve(path.dirname(file), clean);
        if (!fs.existsSync(dest)) {
          pushIssue(issues, '死链', `${rel}:${i + 1}`, `本地链接目标不存在：${m[1]}`);
        }
      }
    }
  }
  return stats;
}

export function runChecks(opts = {}) {
  const projectDir = path.resolve(opts.projectDir || process.cwd());
  const stationDir = path.resolve(opts.stationDir || process.env.WHALE_STATION_DIR || path.join(os.homedir(), '.whale-desktop', 'station'));
  const issues = [];
  const projectExists = fs.existsSync(projectDir) && fs.statSync(projectDir).isDirectory();
  let receipts = { dir: stationDir, exists: false, files: 0, valid: 0 };
  let tasks = { dir: path.join(projectDir, 'docs', '任务卡'), exists: false, files: 0, valid: 0 };
  let docs = { files: 0, links: 0 };

  if (!projectExists) {
    pushIssue(issues, '项目', projectDir, '项目目录不存在或不是目录');
  } else {
    receipts = checkStation(stationDir, issues);
    tasks = checkTaskCards(projectDir, issues);
    if (opts.links !== false) docs = checkMarkdownLinks(projectDir, issues);
  }

  const errors = issues.filter((issue) => issue.level === 'error').length;
  const warnings = issues.length - errors;
  return {
    ok: errors === 0,
    projectDir,
    stationDir,
    receipts,
    tasks,
    docs,
    errors,
    warnings,
    issues,
  };
}

function usage() {
  return [
    '小鲸鱼协作卫生检查器（只读，零依赖）',
    '用法：node tools/check-collab.mjs [选项]',
    '  --project <目录>   项目目录（读取 docs/任务卡 与 docs 下 Markdown），默认当前目录',
    '  --station <目录>   小鲸鱼通讯站目录（读取 inbox），默认 WHALE_STATION_DIR 或 ~/.whale-desktop/station',
    '  --json             输出 JSON',
    '  --no-links         跳过本地 Markdown 死链扫描',
    '  --help             查看本帮助',
    '退出码：0=通过；1=发现错误；2=参数错误。',
  ].join('\n');
}

function parseArgs(argv) {
  const out = { projectDir: process.cwd(), stationDir: '', json: false, links: true, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') out.json = true;
    else if (arg === '--no-links') out.links = false;
    else if (arg === '--help' || arg === '-h') out.help = true;
    else if (arg === '--project' || arg === '--station') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) return { error: `${arg} 缺少目录参数` };
      if (arg === '--project') out.projectDir = value;
      else out.stationDir = value;
      i += 1;
    } else if (arg.startsWith('--project=')) out.projectDir = arg.slice('--project='.length);
    else if (arg.startsWith('--station=')) out.stationDir = arg.slice('--station='.length);
    else return { error: `未知参数：${arg}` };
  }
  return out;
}

function formatReport(report) {
  const lines = [
    `小鲸鱼协作卫生检查：${report.ok ? '通过' : '未通过'}`,
    `- 项目：${report.projectDir}`,
    `- 任务卡：${report.tasks.exists ? `${report.tasks.valid}/${report.tasks.files} 张有效` : '未发现 docs/任务卡，跳过'}`,
    `- 回执：${report.receipts.exists ? `${report.receipts.valid}/${report.receipts.files} 条有效` : '未发现 inbox，跳过'}`,
    `- 本地链接：${report.docs.links} 条，扫描 ${report.docs.files} 个 Markdown`,
    `结果：${report.errors} 个错误，${report.warnings} 个提醒`,
  ];
  if (report.issues.length) {
    lines.push('');
    for (const issue of report.issues) {
      lines.push(`[${issue.level === 'error' ? '错误' : '提醒'}][${issue.area}] ${issue.file}：${issue.message}`);
    }
  }
  return lines.join('\n');
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.error) {
    console.error(args.error + '\n\n' + usage());
    return 2;
  }
  if (args.help) {
    console.log(usage());
    return 0;
  }
  const report = runChecks({
    projectDir: args.projectDir,
    stationDir: args.stationDir || undefined,
    links: args.links,
  });
  console.log(args.json ? JSON.stringify(report, null, 2) : formatReport(report));
  return report.ok ? 0 : 1;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath && invokedPath.toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  process.exitCode = await main();
}
