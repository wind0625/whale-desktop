'use strict';

/**
 * hub.cjs — 小鲸鱼本机通讯站、电话卡/接力卡、多工作区聚合与彻底定制提示词生成
 *
 * 安全设计：
 * - 纯本机只读消费（inbox/<sessionId>.json 一会话一文件，零并发覆盖风险）
 * - 严格字段白名单与长度截断，绝不执行任何外部指令或未转义 HTML
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const usage = require('./usage.cjs');

const DEFAULT_STATION_DIR = path.join(os.homedir(), '.whale-desktop', 'station');
const WORKSPACE_COLORS = ['#2563eb', '#7c3aed', '#0d9488', '#d97706', '#db2777', '#ea580c'];
const VALID_STATES = new Set(['running', 'waiting', 'done', 'blocked', 'stale']);
const MAX_INBOX_FILE_BYTES = 64 * 1024;
const AUTO_PRUNE_AGE_MS = 7 * 24 * 3600 * 1000;
const RUNNING_STALE_MS = 45 * 60 * 1000;

function clip(val, max = 140) {
  return String(val == null ? '' : val).replace(/\s+/g, ' ').trim().slice(0, max);
}

function getStationDir(opts = {}) {
  const cfg = opts.localConfig || usage.readLocalConfig(opts.configPath);
  const raw = opts.stationDir || process.env.WHALE_STATION_DIR || cfg.stationDir || DEFAULT_STATION_DIR;
  return path.resolve(raw);
}

function getInboxDir(opts = {}) {
  return path.join(getStationDir(opts), 'inbox');
}

function ensureStationInbox(opts = {}) {
  const inbox = getInboxDir(opts);
  try {
    fs.mkdirSync(inbox, { recursive: true });
  } catch {}
  return inbox;
}

/**
 * 读取多工作区列表（兼容传统单 worktreeRoot/projectDir 配置）
 */
function listWorkspaces(opts = {}) {
  const cfg = opts.localConfig || usage.readLocalConfig(opts.configPath);
  const out = [];
  if (Array.isArray(cfg.workspaces) && cfg.workspaces.length) {
    cfg.workspaces.forEach((ws, idx) => {
      if (!ws || typeof ws !== 'object' || ws.enabled === false) return;
      const worktreeRoot = ws.worktreeRoot ? path.resolve(ws.worktreeRoot) : (ws.projectDir ? path.dirname(path.resolve(ws.projectDir)) : '');
      const projectDir = ws.projectDir ? path.resolve(ws.projectDir) : (worktreeRoot ? path.join(worktreeRoot, 'lead') : '');
      if (!projectDir && !worktreeRoot) return;
      const id = clip(ws.id || `ws-${idx + 1}`, 32).replace(/[^a-zA-Z0-9_-]/g, '') || `ws-${idx + 1}`;
      const name = clip(ws.name || path.basename(projectDir || worktreeRoot) || id, 20);
      out.push({
        id,
        name,
        color: clip(ws.color || WORKSPACE_COLORS[idx % WORKSPACE_COLORS.length], 16),
        worktreeRoot: worktreeRoot || path.dirname(projectDir),
        projectDir: projectDir || worktreeRoot,
      });
    });
  }
  if (!out.length) {
    const projectDir = process.env.WHALE_PROJECT_DIR || cfg.projectDir || usage.DEFAULT_PROJECT_DIR;
    const worktreeRoot = process.env.WHALE_WORKTREE_ROOT || cfg.worktreeRoot || path.dirname(projectDir);
    out.push({
      id: 'default',
      name: clip(cfg.workspaceName || path.basename(worktreeRoot) || '默认工作区', 20),
      color: WORKSPACE_COLORS[0],
      worktreeRoot,
      projectDir,
    });
  }
  return out;
}

function fmtAgeZh(tsMs, nowMs) {
  if (!Number.isFinite(tsMs) || tsMs <= 0) return '';
  const diff = Math.max(0, nowMs - tsMs);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}小时前`;
  const days = Math.floor(hrs / 24);
  return `${days}天前`;
}

/**
 * 读取通讯站收件箱中所有领卡小会话（按状态优先级 + 更新时间排序）
 */
function readStationSessions(opts = {}) {
  const inbox = getInboxDir(opts);
  const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
  const maxAgeMs = Number.isFinite(opts.maxAgeMs) ? opts.maxAgeMs : 72 * 3600 * 1000;
  const staleRunMs = Number.isFinite(opts.staleRunMs) ? opts.staleRunMs : RUNNING_STALE_MS;
  const items = [];
  try {
    if (!fs.existsSync(inbox)) return [];
    const files = fs.readdirSync(inbox).filter((f) => f.endsWith('.json'));
    for (const file of files.slice(0, 80)) {
      const full = path.join(inbox, file);
      let st;
      try {
        st = fs.statSync(full);
      } catch {
        continue;
      }
      if (!st.isFile() || st.size > MAX_INBOX_FILE_BYTES) continue;
      if (nowMs - st.mtimeMs > AUTO_PRUNE_AGE_MS && opts.disableAutoPrune !== true) {
        try { fs.unlinkSync(full); } catch {}
        continue;
      }
      let raw;
      try {
        raw = JSON.parse(usage.stripBom(fs.readFileSync(full, 'utf8')));
      } catch {
        continue;
      }
      if (!raw || typeof raw !== 'object') continue;
      if (raw.dismissed === true) continue;
      const updatedMs = raw.updatedAt ? (Date.parse(raw.updatedAt) || st.mtimeMs) : st.mtimeMs;
      if (maxAgeMs > 0 && nowMs - updatedMs > maxAgeMs) continue;

      const rawState = String(raw.state || 'running').toLowerCase().trim();
      let state = VALID_STATES.has(rawState) ? rawState : 'running';
      if (state === 'running' && staleRunMs > 0 && nowMs - updatedMs >= staleRunMs) {
        state = 'stale';
      }
      const id = clip(raw.sessionId || file.replace(/\.json$/i, ''), 48);
      const workspace = clip(raw.workspace || raw.project || '零散会话', 24);
      items.push({
        id,
        file,
        workspace,
        workspaceId: clip(raw.workspaceId || workspace, 32),
        agent: clip(raw.agent || raw.tool || 'AI 会话', 24),
        title: clip(raw.title || raw.task || id, 60),
        state,
        mode: raw.mode === 'team' ? 'team' : (Array.isArray(raw.activeRoles) && raw.activeRoles.length ? 'team' : 'light'),
        activeRoles: Array.isArray(raw.activeRoles)
          ? raw.activeRoles.map((r) => clip(r, 16)).filter(Boolean).slice(0, 8)
          : [],
        summary: clip(raw.summary || raw.statusText || '', 160),
        ruledOut: clip(raw.ruledOut || '', 160),
        assumptions: clip(raw.assumptions || '', 140),
        nextAction: clip(raw.nextAction || '', 120),
        artifactPath: clip(raw.artifactPath || raw.cwd || '', 220),
        updatedAt: new Date(updatedMs).toISOString(),
        updatedMs,
        ageText: fmtAgeZh(updatedMs, nowMs),
      });
    }
  } catch {}

  const order = { blocked: 0, waiting: 1, running: 2, stale: 3, done: 4 };
  items.sort((a, b) => {
    const oa = order[a.state] ?? 9;
    const ob = order[b.state] ?? 9;
    if (oa !== ob) return oa - ob;
    return b.updatedMs - a.updatedMs;
  });
  return items;
}

/**
 * 归档/移除单条外部会话，或批量清理已完工/已中断会话（仅操作 inbox 目录内的合法 .json 文件）
 */
function dismissStationSessions(target = {}, opts = {}) {
  const inbox = getInboxDir(opts);
  if (!fs.existsSync(inbox)) return { ok: true, removed: 0 };
  let removed = 0;
  try {
    if (target && target.mode === 'done_or_stale') {
      const sessions = readStationSessions({ ...opts, maxAgeMs: 0 });
      for (const s of sessions) {
        if (s.state === 'done' || s.state === 'stale') {
          const safeFile = path.basename(String(s.file || ''));
          if (!safeFile.endsWith('.json')) continue;
          try {
            fs.unlinkSync(path.join(inbox, safeFile));
            removed += 1;
          } catch {}
        }
      }
      return { ok: true, removed };
    }
    const rawName = String((target && (target.file || target.id)) || '').trim();
    if (!rawName) return { ok: false, removed: 0 };
    const safeFile = path.basename(rawName.endsWith('.json') ? rawName : `${rawName}.json`);
    const full = path.join(inbox, safeFile);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
      removed = 1;
    }
    return { ok: true, removed };
  } catch (err) {
    return { ok: false, removed, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * 从 whale-config.json 移除指定工作区（仅移除总台挂载记录，绝不删除用户磁盘上的项目文件；至少保留 1 个工作区）
 */
function removeWorkspaceFromConfig(workspaceId, opts = {}) {
  const id = String(workspaceId || '').trim();
  if (!id) return { ok: false, error: '无效工作区 ID' };
  const cfgPath = opts.configPath || path.join(__dirname, 'whale-config.json');
  const cfg = usage.readLocalConfig(cfgPath);
  const current = listWorkspaces({ localConfig: cfg, configPath: cfgPath });
  if (current.length <= 1) {
    return { ok: false, error: '至少需保留 1 个工作区' };
  }
  const remain = current.filter((w) => w.id !== id);
  if (remain.length === current.length) return { ok: false, error: '未找到该工作区' };
  cfg.workspaces = remain.map((w) => ({
    id: w.id,
    name: w.name,
    color: w.color,
    worktreeRoot: w.worktreeRoot,
    projectDir: w.projectDir,
    enabled: true,
  }));
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  return { ok: true, workspaces: remain };
}

/**
 * 聚合启用工作区的工位忙闲状态（支持 workspaceId 精确过滤）
 */
function readMultiWorkstationState(opts = {}) {
  const allWs = listWorkspaces(opts);
  const workspaces = opts.workspaceId && opts.workspaceId !== 'all'
    ? allWs.filter((w) => w.id === opts.workspaceId)
    : allWs;
  const occupied = [];
  let maxSlots = 6;
  let anyOk = false;
  for (const ws of (workspaces.length ? workspaces : allWs)) {
    const statePath = path.join(ws.worktreeRoot, '_wt-state.json');
    const st = usage.readWorkstationState(statePath, opts);
    if (!st) continue;
    if (st.ok) anyOk = true;
    if (st.slotCount > maxSlots) maxSlots = st.slotCount;
    for (const occ of Array.isArray(st.occupied) ? st.occupied : []) {
      occupied.push({
        ...occ,
        workspaceId: ws.id,
        workspaceName: ws.name,
        workspaceColor: ws.color,
      });
    }
  }
  const activeCount = occupied.length;
  return {
    ok: anyOk,
    slotCount: maxSlots,
    activeCount,
    idleCount: Math.max(0, maxSlots - activeCount),
    occupied,
  };
}

/**
 * 聚合所有启用工作区的最新工作流冒泡事件（_whale-events.json），按时间取最新一条并附带项目名
 */
function readMultiLatestEvent(opts = {}) {
  const workspaces = listWorkspaces(opts);
  let latest = null;
  for (const ws of workspaces) {
    const eventsPath = path.join(ws.worktreeRoot, '_whale-events.json');
    const evt = usage.readLatestEvent(eventsPath, opts);
    if (!evt) continue;
    const tagged = {
      ...evt,
      id: `${ws.id}:${evt.id}`,
      workspaceId: ws.id,
      workspaceName: ws.name,
      workspaceColor: ws.color,
    };
    if (!latest || (Number(tagged.at) || 0) >= (Number(latest.at) || 0)) {
      latest = tagged;
    }
  }
  return latest;
}

/**
 * 聚合启用工作区的交付统计（支持 workspaceId 精确过滤）
 */
function readMultiWorkerStatsFull(opts = {}) {
  const allWs = listWorkspaces(opts);
  const workspaces = opts.workspaceId && opts.workspaceId !== 'all'
    ? allWs.filter((w) => w.id === opts.workspaceId)
    : allWs;
  const mergedLead = { name: '', done: 0, lastTask: '', items: [] };
  const mergedWorkers = {};
  let hasLead = false;

  for (const ws of (workspaces.length ? workspaces : allWs)) {
    const statsPath = path.join(ws.worktreeRoot, '_worker-stats.json');
    const full = usage.readWorkerStatsFull(statsPath, opts);
    if (!full) continue;
    if (full.lead && typeof full.lead === 'object') {
      hasLead = true;
      if (!mergedLead.name && full.lead.name) mergedLead.name = full.lead.name;
      mergedLead.done += Number(full.lead.done || 0);
      if (full.lead.lastTask) mergedLead.lastTask = full.lead.lastTask;
      for (const it of Array.isArray(full.lead.items) ? full.lead.items : []) {
        const obj = typeof it === 'string' ? { text: it } : { ...it };
        mergedLead.items.push({ ...obj, workspaceId: ws.id, workspaceName: ws.name });
      }
    }
    const wk = full.workers && typeof full.workers === 'object' ? full.workers : {};
    for (const [slot, entry] of Object.entries(wk)) {
      if (!entry || typeof entry !== 'object') continue;
      if (!mergedWorkers[slot]) mergedWorkers[slot] = { done: 0, lastTask: '', items: [] };
      mergedWorkers[slot].done += Number(entry.done || 0);
      if (entry.lastTask) mergedWorkers[slot].lastTask = entry.lastTask;
      for (const it of Array.isArray(entry.items) ? entry.items : []) {
        const obj = typeof it === 'string' ? { text: it } : { ...it };
        mergedWorkers[slot].items.push({ ...obj, workspaceId: ws.id, workspaceName: ws.name });
      }
    }
  }

  return {
    lead: hasLead ? mergedLead : null,
    workers: mergedWorkers,
  };
}

/**
 * 汇总多工作区（待拍板、任务卡、风控提醒）+ 通讯站小会话
 */
function readHubSummary(opts = {}) {
  const workspaces = listWorkspaces(opts);
  const stationSessions = readStationSessions(opts);
  const allDecisions = [];
  const allTasks = [];
  const allRiskAlerts = [];
  const wsMeta = [];

  for (const ws of workspaces) {
    const wb = usage.readWorkbenchSummary(ws.projectDir);
    const risks = usage.readRiskAlerts(ws.projectDir, { ...opts, projectDir: ws.projectDir });
    const decs = (wb && Array.isArray(wb.decisions) ? wb.decisions : []).map((d) => ({
      ...d,
      workspaceId: ws.id,
      workspaceName: ws.name,
      workspaceColor: ws.color,
    }));
    const tasks = (wb && Array.isArray(wb.tasks) ? wb.tasks : []).map((t) => ({
      ...t,
      workspaceId: ws.id,
      workspaceName: ws.name,
      workspaceColor: ws.color,
    }));
    const taggedRisks = (Array.isArray(risks) ? risks : []).map((r) => ({
      ...r,
      id: `${ws.id}:${r.id}`,
      workspaceId: ws.id,
      workspaceName: ws.name,
      workspaceColor: ws.color,
    }));

    allDecisions.push(...decs);
    allTasks.push(...tasks);
    allRiskAlerts.push(...taggedRisks);

    const sessionUrgent = stationSessions.filter(
      (s) => (s.workspaceId === ws.id || s.workspace === ws.name) && (s.state === 'waiting' || s.state === 'blocked'),
    ).length;

    wsMeta.push({
      ...ws,
      decisionCount: decs.length,
      riskCount: taggedRisks.length,
      taskCount: tasks.length,
      urgentCount: decs.length + taggedRisks.length + sessionUrgent,
    });
  }

  allRiskAlerts.sort((a, b) => (b.score || 0) - (a.score || 0));

  return {
    workspaces: wsMeta,
    stationSessions,
    decisions: allDecisions,
    tasks: allTasks,
    riskAlerts: allRiskAlerts.slice(0, 15),
    inboxDir: getInboxDir(opts),
  };
}

/**
 * 极轻扫描当前工作区已沉淀的 Skill 与工具脚本名称（仅一行目录，防重复造轮子，极省 Token）
 */
function scanWorkspaceToolsIndex(projectDir) {
  const skills = [];
  const scripts = [];
  try {
    if (!projectDir || !fs.existsSync(projectDir)) return { skills, scripts };
    const skillsDir = path.join(projectDir, '.agents', 'skills');
    if (fs.existsSync(skillsDir)) {
      for (const ent of fs.readdirSync(skillsDir, { withFileTypes: true }).slice(0, 20)) {
        if (ent.isDirectory()) skills.push(ent.name);
      }
    }
    const toolsDir = path.join(projectDir, 'tools');
    if (fs.existsSync(toolsDir)) {
      for (const ent of fs.readdirSync(toolsDir, { withFileTypes: true }).slice(0, 20)) {
        if (ent.isFile() && /\.(mjs|cjs|js|ps1|py|sh|cmd|bat)$/i.test(ent.name) && !/\.test\./i.test(ent.name)) {
          scripts.push(ent.name);
        }
      }
    }
  } catch {}
  return { skills: skills.slice(0, 12), scripts: scripts.slice(0, 10) };
}

/**
 * 一键生成发给任意小会话的「轻量接入 + 按需动态装配 + 五条高效协作护栏」指令
 */
function buildPhoneCardPrompt(opts = {}) {
  const inboxDir = ensureStationInbox(opts);
  const sessionId = clip(opts.sessionId || `s-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}`, 32);
  const filePath = path.join(inboxDir, `${sessionId}.json`);
  const personas = usage.readPersonas(undefined, { preset: opts.preset });
  const rosterIndex = personas && Array.isArray(personas.workers) && personas.workers.length
    ? personas.workers.map((w) => `${w.name}(${w.role || w.slot})`).join(' / ')
    : '糯糯(需求·拆解) / 芙芙(用户·反馈) / 柔柔(方案·策划) / 月月(交互·体验) / 妙妙(AI·工作流) / 奈奈(复盘·质检)';

  const workspaces = listWorkspaces(opts);
  const targetWs = (opts.workspaceId && opts.workspaceId !== 'all' ? workspaces.find((w) => w.id === opts.workspaceId) : null) || workspaces[0];
  const projectDir = opts.projectDir || (targetWs && targetWs.projectDir) || '';
  const wsName = clip(opts.workspaceName || (targetWs && targetWs.name) || '当前项目简称', 24);
  const { skills, scripts } = scanWorkspaceToolsIndex(projectDir);
  const toolLines = [];
  if (skills.length) toolLines.push(`   现有技能(.agents/skills)：${skills.join(' / ')}`);
  if (scripts.length) toolLines.push(`   现有脚本(tools/)：${scripts.join(' / ')}`);

  return [
    '【小鲸鱼桌面总台 · 新会话接入指令（轻量优先 · 按需装配）】',
    '你已接入我的桌面小鲸鱼总台，请遵循 5 条极轻高效协作原则：',
    '1. 按需动态装配：普通小任务直接单兵闭环（mode="light"），不加载无关助理；只有复杂任务才按需挑 1~2 位必要角色加载（mode="team"，填入 activeRoles）。',
    `   角色目录（按需再读详情）：${rosterIndex}`,
    '2. 大活先验前提：开工前若有未证实的关键假设，先用最低成本验证真假或标为 waiting 找我确认，禁止顺着猜测闷头白干。',
    '3. 只传文件指针 + 锁清边界：长文档/日志一律落盘只传 artifactPath 指针，不把全文塞进对话；并行干活时只改本任务边界内文件，高风险改动必须等我明确拍板。',
    '4. 先查现成工具再动手：若目录已有现成脚本/技能优先复用，别重复造轮子；新写脚本若复用 ≥2 次，收尾提醒归档入库。',
    ...toolLines,
    '5. 极简报平安 + 留排除法快照：仅在 ① 开始干活(running) ② 卡住/前提待确认(waiting/blocked) ③ 收工或上下文近 70% 需交棒(done) 时，写入本机文件（务必写清 ruledOut 已排除死路，防后续会话重复踩坑）：',
    `- 上报文件：${filePath}`,
    '```json',
    JSON.stringify({
      sessionId,
      workspace: wsName,
      agent: '你的名字或工具名',
      title: '当前这件事的简短标题',
      state: 'running | waiting | blocked | done',
      mode: 'light | team',
      activeRoles: [],
      summary: '一句话说明当前结论/进展/卡点（人话，不贴日志）',
      ruledOut: '已试过不通的方案或已确认无需重查的范围（没有可留空）',
      assumptions: '尚未证实、需要核验的关键前提（没有可留空）',
      nextAction: '需要我拍板或下一步做什么',
      artifactPath: '主要产出文件路径或工作目录指针',
      updatedAt: 'ISO时间戳',
    }, null, 2),
    '```',
    '收到后回复一句“已轻量接入桌面总台”，然后按任务轻重直接开工即可。',
  ].join('\n');
}

/**
 * 一键生成「接力卡」，把 A 会话的结论、已排除死路与文件指针平滑交给 B 会话接着干
 */
function buildRelayCardPrompt(session = {}) {
  const title = clip(session.title || '未命名任务', 60);
  const ws = clip(session.workspace || '当前工作区', 24);
  const agent = clip(session.agent || '上一个会话', 24);
  const summary = clip(session.summary || '（无摘要）', 180);
  const ruledOut = clip(session.ruledOut || '', 180);
  const assumptions = clip(session.assumptions || '', 140);
  const next = clip(session.nextAction || '请基于以上结果继续推进下一步', 120);
  const artifact = clip(session.artifactPath || '', 220);
  const lines = [
    '【小鲸鱼桌面总台 · 会话接力卡】',
    `- 来源项目：${ws}（由 ${agent} 交棒）`,
    `- 任务主题：${title}`,
    `- 上一步结论：${summary}`,
  ];
  if (ruledOut) lines.push(`- 已排除的死路 / 勿重复尝试：${ruledOut}`);
  if (assumptions) lines.push(`- 尚未核验的前提假设（动手前请先确认）：${assumptions}`);
  if (artifact) lines.push(`- 产出/目录指针（按需读取，无需贴全文）：${artifact}`);
  lines.push(`- 接力目标与边界：${next}`);
  lines.push('请先跳过已排除的死路，若有未核验前提先低成本确认，再直接接着往下推进。');
  return lines.join('\n');
}

const CUSTOMIZE_DIMENSIONS = [
  {
    key: 'roster',
    title: '1. 团队编制与分工',
    hint: '需要几位小助手（2/4/6/8位都行）、各自叫什么、负责什么领域',
  },
  {
    key: 'tone',
    title: '2. 称呼与整体语气',
    hint: '怎么称呼你（团长/名字/老板）、整体偏活泼陪伴还是干练职场',
  },
  {
    key: 'domain',
    title: '3. 高频场景与措辞',
    hint: '写方案/评审、写代码/发版、做运营还是做研究，统一全套用语',
  },
  {
    key: 'alerts',
    title: '4. 提醒灵敏度与口令',
    hint: '超时/搁置提前多久提醒，点卡片复制什么催办或续接指令给 AI',
  },
  {
    key: 'mascot',
    title: '5. 主控桌宠贴图与动图',
    hint: '按你的主控模型切换桌宠形象（小鲸鱼 / Gemini / GPT / Claude / 自定义）及工作动图',
  },
];

/**
 * 一键生成「5 维度彻底定制整套改造提示词」
 */
function buildCustomizePrompt(opts = {}) {
  const appDir = opts.appDir || __dirname;
  return [
    '请帮我【整套统一改造】我的桌面端小鲸鱼工作台，避免东改一处西改一处导致风格割裂。',
    `小鲸鱼所在目录：${appDir}`,
    '',
    '请先向我快速确认下面 5 个维度（我可以一句话回答，你也可以给默认建议），确认后再一次性把整套配置改齐：',
    '1. 【团队编制】我需要几位小助手、各自昵称与分工标签；',
    '2. 【称呼与语气】怎么称呼我、主控和助理整体偏活泼还是干练；',
    '3. 【业务场景用词】我的核心工作流是什么（如产品策划/研发/运营/研究），把待办、战报、评审、气泡台词全部对齐到同一套语境；',
    '4. 【提醒与一键口令】风控超时/搁置阈值，以及点击任务/风控卡片时复制给我的指令模板；',
    '5. 【桌宠主形象贴图与动图】按我常用的主控模型（如小鲸鱼/Gemini/GPT/Claude 或自定义角色）设置预设中的 mascot 主贴图；如需新做角色工作动图，可直接使用目录内的 skills/chibi-working-gif/SKILL.md。',
    '',
    '改造要求：',
    '- 在 presets/ 下新建或更新我的专属预设目录（personas.json + 贴图），并在本机 whale-config.json（已被忽略不入库）中切换到该预设与自定义 prompts/alerts；',
    '- 改完后跑一遍语法检查与单测，确保不破坏原有功能，并用简短人话告诉我改了哪些体验。',
  ].join('\n');
}

function addWorkspaceToConfig(folderPath, opts = {}) {
  const resolved = path.resolve(String(folderPath || '').trim());
  if (!resolved || !fs.existsSync(resolved)) return { ok: false, error: '目录不存在' };
  const cfgPath = opts.configPath || path.join(__dirname, 'whale-config.json');
  const cfg = usage.readLocalConfig(cfgPath);
  const current = listWorkspaces({ localConfig: cfg, configPath: cfgPath });
  const exists = current.find((w) => path.resolve(w.projectDir).toLowerCase() === resolved.toLowerCase()
    || path.resolve(w.worktreeRoot).toLowerCase() === resolved.toLowerCase());
  if (exists) return { ok: true, workspace: exists, alreadyExists: true };

  const hasExplicitConfig = Boolean(cfg.projectDir || cfg.worktreeRoot || (Array.isArray(cfg.workspaces) && cfg.workspaces.length));
  const list = Array.isArray(cfg.workspaces) && cfg.workspaces.length
    ? cfg.workspaces.filter((w) => w && typeof w === 'object' && w.enabled !== false)
    : (hasExplicitConfig
        ? current.filter((w) => fs.existsSync(w.projectDir) || fs.existsSync(w.worktreeRoot))
        : current.filter((w) => w.id !== 'default' || (process.env.WHALE_PROJECT_DIR && fs.existsSync(w.projectDir))))
      .map((w) => ({
        id: w.id,
        name: w.name,
        color: w.color,
        worktreeRoot: w.worktreeRoot,
        projectDir: w.projectDir,
        enabled: true,
      }));

  const hasLead = fs.existsSync(path.join(resolved, 'lead'));
  const worktreeRoot = hasLead ? resolved : path.dirname(resolved);
  const projectDir = hasLead ? path.join(resolved, 'lead') : resolved;
  const baseName = clip(path.basename(resolved) || `项目${list.length + 1}`, 20);
  const id = `ws-${Date.now().toString(36).slice(-5)}`;
  const color = WORKSPACE_COLORS[list.length % WORKSPACE_COLORS.length];
  const entry = { id, name: baseName, color, worktreeRoot, projectDir, enabled: true };
  list.push(entry);
  cfg.workspaces = list;
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  return { ok: true, workspace: entry, alreadyExists: false };
}

module.exports = {
  DEFAULT_STATION_DIR,
  WORKSPACE_COLORS,
  CUSTOMIZE_DIMENSIONS,
  getStationDir,
  getInboxDir,
  ensureStationInbox,
  listWorkspaces,
  addWorkspaceToConfig,
  removeWorkspaceFromConfig,
  readStationSessions,
  dismissStationSessions,
  readMultiWorkstationState,
  readMultiLatestEvent,
  readMultiWorkerStatsFull,
  readHubSummary,
  scanWorkspaceToolsIndex,
  buildPhoneCardPrompt,
  buildRelayCardPrompt,
  buildCustomizePrompt,
};
