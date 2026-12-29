(() => {
  'use strict';

  const api = window.whale;
  const $ = (id) => document.getElementById(id);

  const els = {
    stage: $('stage'),
    signBoard: $('signBoard'),
    tabWorkers: $('tabWorkers'),
    tabTodos: $('tabTodos'),
    tabRelease: $('tabRelease'),
    tabReleaseLabel: $('tabReleaseLabel'),
    tabBrief: $('tabBrief'),
    paneWorkers: $('paneWorkers'),
    paneTodos: $('paneTodos'),
    paneRelease: $('paneRelease'),
    paneBrief: $('paneBrief'),
    sbRelDot: $('sbRelDot'),
    relBanner: $('relBanner'),
    relStatusTitle: $('relStatusTitle'),
    relStatusSub: $('relStatusSub'),
    btnCopyRelease: $('btnCopyRelease'),
    relMustBadge: $('relMustBadge'),
    relMustList: $('relMustList'),
    relTeamToggle: $('relTeamToggle'),
    relTeamChevron: $('relTeamChevron'),
    relTeamBadge: $('relTeamBadge'),
    relTeamList: $('relTeamList'),
    btnSessionMode: $('btnSessionMode'),
    bfDoneCard: $('bfDoneCard'),
    bfDone: $('bfDone'),
    bfDoneSub: $('bfDoneSub'),
    bfAheadCard: $('bfAheadCard'),
    bfAheadLabel: $('bfAheadLabel'),
    bfAhead: $('bfAhead'),
    bfAheadSub: $('bfAheadSub'),
    bfCostLabel: $('bfCostLabel'),
    bfCost: $('bfCost'),
    bfDay: $('bfDay'),
    bfRoleList: $('bfRoleList'),
    bfHistSec: $('bfHistSec'),
    bfHistToggle: $('bfHistToggle'),
    bfHistBadge: $('bfHistBadge'),
    bfHistWrap: $('bfHistWrap'),
    bfHistList: $('bfHistList'),
    bfHistAllBtn: $('bfHistAllBtn'),
    sbDecDot: $('sbDecDot'),
    sbBalanceLabel: $('sbBalanceLabel'),
    sbBalanceTotal: $('sbBalanceTotal'),
    sbBalanceBar: $('sbBalanceBar'),
    sbLeadSlot: $('sbLeadSlot'),
    sbWorkerList: $('sbWorkerList'),
    btnBoard: $('btnBoard'),
    btnBoardPin: $('btnBoardPin'),
    btnBoardScale: $('btnBoardScale'),
    btnBoardRefresh: $('btnBoardRefresh'),
    btnBoardClose: $('btnBoardClose'),
    sbWsBar: $('sbWsBar'),
    sbWsPills: $('sbWsPills'),
    btnAddWorkspace: $('btnAddWorkspace'),
    btnPhoneCard: $('btnPhoneCard'),
    sbOnboardBox: $('sbOnboardBox'),
    btnDismissOnboard: $('btnDismissOnboard'),
    btnClearDoneSessions: $('btnClearDoneSessions'),
    sbStationSec: $('sbStationSec'),
    sbStationBadge: $('sbStationBadge'),
    sbStationList: $('sbStationList'),
    sbCustomizeOverlay: $('sbCustomizeOverlay'),
    btnCustomizeClose: $('btnCustomizeClose'),
    custDimList: $('custDimList'),
    btnCopyCustomizePrompt: $('btnCopyCustomizePrompt'),
    whaleImg: $('whaleImg'),
    sbDecBadge: $('sbDecBadge'),
    sbDecList: $('sbDecList'),
    sbTaskBadge: $('sbTaskBadge'),
    sbTaskList: $('sbTaskList'),
    sbQuota: $('sbQuota'),
    sbBill: $('sbBill'),
    bubblePop: $('bubblePop'),
    bubbleCard: $('bubbleCard'),
    frontQuota: $('frontQuota'),
    frontQuotaTitle: $('frontQuotaTitle'),
    frontNotice: $('frontNotice'),
    noticeHead: $('noticeHead'),
    noticeAvatars: $('noticeAvatars'),
    noticeTag: $('noticeTag'),
    noticeText: $('noticeText'),
    noticeSub: $('noticeSub'),
    noticeActions: $('noticeActions'),
    btnNoticeCopy: $('btnNoticeCopy'),
    btnNoticeBoard: $('btnNoticeBoard'),
    btnNoticeClose: $('btnNoticeClose'),
    whale: $('whaleWrap'),
    petParticles: $('petParticles'),
    q5h: $('q5h'),
    qWeek: $('qWeek'),
    qMonth: $('qMonth'),
    billLine: $('billLine'),
    wsTitle: $('wsTitle'),
    wsPills: $('wsPills'),
    wsDetail: $('wsDetail'),
    sfxBubbleOpen: $('sfxBubbleOpen'),
    sfxBubbleFlip: $('sfxBubbleFlip'),
    sfxOrb: $('sfxOrb'),
  };

  const USAGE_POLL_MS = 60000;
  const WS_POLL_MS = 5000;
  const STUCK_ALERT_MS = 15 * 60 * 1000; // 忙碌超过 15 分钟提醒检查是否卡住
  const RANDOM_MIN_MS = 180000;
  const RANDOM_MAX_MS = 360000;

  /* 主控「鲸鲸」（调度管家）与 6 位小助手（会优先从当前预设或 personas.json 热加载完整人设与语料库） */
  let LEAD_AGENT = {
    slot: 'lead',
    name: '鲸鲸',
    role: '✦ 调度管家',
    avatar: 'presets/whale-general/avatar-lead.png',
    workAvatar: 'presets/whale-general/work-lead.webp',
    persona: '我是鲸鲸，你的多 Agent 策划调度管家 ✦ 专职把想法拆清、派给对口助理、盯紧进度与搁置风险、发现可自动化的重复流程，关键拍板备齐「30 秒决策包」交给你定！',
    bg: '#eff6ff',
    bar: '#3b82f6',
    pillBg: '#dbeafe',
    pillFg: '#1d4ed8',
    pillBd: '#93c5fd',
    lines: {},
  };

  /* 6 位小助手均衡分工、人设、专属配色与 Q 版头像 */
  const WORKERS = [
    {
      slot: 'slot-1',
      name: '糯糯',
      role: '需求·拆解',
      avatar: 'assets/avatar-slot-1.png',
      workAvatar: 'assets/work-slot-1.webp',
      persona: '逻辑严谨的需求分析官，专管需求背景梳理、痛点拆解、业务流程图、异常边界与验收口径。',
      bg: '#eef4ff',
      bar: '#60a5fa',
      pillBg: '#eff6ff',
      pillFg: '#1d4ed8',
      pillBd: '#bfdbfe',
    },
    {
      slot: 'slot-2',
      name: '芙芙',
      role: '用户·反馈',
      avatar: 'assets/avatar-slot-2.png',
      workAvatar: 'assets/work-slot-2.webp',
      persona: '高情商又细心的用户洞察官，专管用户反馈归类、高频槽点提炼、得体回复话术与公告文案。',
      bg: '#fffbeb',
      bar: '#fbbf24',
      pillBg: '#fef3c7',
      pillFg: '#b45309',
      pillBd: '#fde68a',
    },
    {
      slot: 'slot-3',
      name: '柔柔',
      role: '方案·策划',
      avatar: 'assets/avatar-slot-3.png',
      workAvatar: 'assets/work-slot-3.webp',
      persona: '温柔周全的方案主笔，专管 PRD 撰写、功能/活动策划案、规则设计与评审 PPT 大纲。',
      bg: '#fdf2f8',
      bar: '#f472b6',
      pillBg: '#fce7f3',
      pillFg: '#be185d',
      pillBd: '#fbcfe8',
    },
    {
      slot: 'slot-4',
      name: '月月',
      role: '交互·体验',
      avatar: 'assets/avatar-slot-4.png',
      workAvatar: 'assets/work-slot-4.webp',
      persona: '爱美的体验细节控，专管页面信息架构、交互流程、界面文案、低保真原型草图与体验走查。',
      bg: '#f5f3ff',
      bar: '#a78bfa',
      pillBg: '#ede9fe',
      pillFg: '#6d28d9',
      pillBd: '#ddd6fe',
    },
    {
      slot: 'slot-5',
      name: '妙妙',
      role: 'AI·工作流',
      avatar: 'assets/avatar-slot-5.png',
      workAvatar: 'assets/work-slot-5.webp',
      persona: '鬼点子多的提效发明家，专管团队 AI 工作流建设、Prompt/Skill 模板、知识库沉淀与自动化工具。',
      bg: '#ecfeff',
      bar: '#22d3ee',
      pillBg: '#cffafe',
      pillFg: '#0e7490',
      pillBd: '#a5f3fc',
    },
    {
      slot: 'slot-6',
      name: '奈奈',
      role: '复盘·质检',
      avatar: 'assets/avatar-slot-6.png',
      workAvatar: 'assets/work-slot-6.webp',
      persona: '元气满满的挑刺质检员，专管竞品拆解、数据复盘、给方案找漏洞、上线前验收和历史知识归档。',
      bg: '#fff7ed',
      bar: '#fb923c',
      pillBg: '#ffedd5',
      pillFg: '#c2410c',
      pillBd: '#fed7aa',
    },
  ];

  const DEFAULT_WORKER_PALETTES = [
    { bg: '#eef4ff', bar: '#60a5fa', pillBg: '#eff6ff', pillFg: '#1d4ed8', pillBd: '#bfdbfe' },
    { bg: '#fffbeb', bar: '#fbbf24', pillBg: '#fef3c7', pillFg: '#b45309', pillBd: '#fde68a' },
    { bg: '#fdf2f8', bar: '#f472b6', pillBg: '#fce7f3', pillFg: '#be185d', pillBd: '#fbcfe8' },
    { bg: '#f5f3ff', bar: '#a78bfa', pillBg: '#ede9fe', pillFg: '#6d28d9', pillBd: '#ddd6fe' },
    { bg: '#ecfeff', bar: '#22d3ee', pillBg: '#cffafe', pillFg: '#0e7490', pillBd: '#a5f3fc' },
    { bg: '#fff7ed', bar: '#fb923c', pillBg: '#ffedd5', pillFg: '#c2410c', pillBd: '#fed7aa' },
  ];
  const BASE_WORKERS = WORKERS.map((w) => ({ ...w }));
  let PROMPT_TEMPLATES = {};

  let WORKER_BY_SLOT = new Map(WORKERS.map((w) => [w.slot, w]));
  const lastPickedLine = new Map();
  const verifiedQuoteCache = new Map();

  function applyPersonasData(p, runtimeCfg) {
    if (p && typeof p === 'object') {
      if (p.lead && typeof p.lead === 'object') {
        LEAD_AGENT = { ...LEAD_AGENT, ...p.lead };
      }
      if (Array.isArray(p.workers) && p.workers.length) {
        const nextWorkers = p.workers.map((pw, idx) => {
          const base = BASE_WORKERS.find((w) => w.slot === pw.slot) || DEFAULT_WORKER_PALETTES[idx % DEFAULT_WORKER_PALETTES.length];
          return {
            slot: pw.slot || `slot-${idx + 1}`,
            name: pw.name || `助理 ${idx + 1}`,
            role: pw.role || '',
            avatar: pw.avatar || `assets/avatar-slot-${(idx % 6) + 1}.png`,
            workAvatar: pw.workAvatar || `assets/work-slot-${(idx % 6) + 1}.webp`,
            persona: pw.persona || '',
            ...base,
            ...pw,
          };
        });
        WORKERS.length = 0;
        for (const nw of nextWorkers) WORKERS.push(nw);
        WORKER_BY_SLOT = new Map(WORKERS.map((w) => [w.slot, w]));
      }
      if (p.prompts && typeof p.prompts === 'object') {
        PROMPT_TEMPLATES = { ...PROMPT_TEMPLATES, ...p.prompts };
      }
    }
    if (runtimeCfg && runtimeCfg.prompts && typeof runtimeCfg.prompts === 'object') {
      PROMPT_TEMPLATES = { ...PROMPT_TEMPLATES, ...runtimeCfg.prompts };
    }
  }

  function fmtPrompt(key, fallback, vars = {}) {
    let tpl = (PROMPT_TEMPLATES && typeof PROMPT_TEMPLATES[key] === 'string' && PROMPT_TEMPLATES[key].trim())
      ? PROMPT_TEMPLATES[key]
      : fallback;
    const allVars = { lead: LEAD_AGENT.name, ...vars };
    for (const [k, v] of Object.entries(allVars)) {
      tpl = tpl.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v == null ? '' : v));
    }
    return tpl;
  }

  function pickPersonaLine(slot, scene, vars = {}, stableKey = '') {
    if (stableKey && verifiedQuoteCache.has(stableKey)) {
      return verifiedQuoteCache.get(stableKey);
    }
    const agent = slot === 'lead' ? LEAD_AGENT : WORKER_BY_SLOT.get(slot);
    const pool = agent && agent.lines && Array.isArray(agent.lines[scene]) ? agent.lines[scene] : [];
    if (!pool.length) return '';
    const memKey = `${slot}:${scene}`;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && lastPickedLine.get(memKey) === idx) {
      idx = (idx + 1) % pool.length;
    }
    lastPickedLine.set(memKey, idx);
    let text = String(pool[idx]);
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v || ''));
    }
    if (stableKey) verifiedQuoteCache.set(stableKey, text);
    return text;
  }

  function copyWithFlash(cmd, feedbackEl, origText) {
    try {
      navigator.clipboard.writeText(cmd);
      if (feedbackEl) {
        const old = origText !== undefined ? origText : feedbackEl.textContent;
        feedbackEl.textContent = '已复制';
        feedbackEl.classList.add('sb-copy-tip');
        setTimeout(() => {
          feedbackEl.textContent = old;
          feedbackEl.classList.remove('sb-copy-tip');
        }, 1400);
      }
    } catch {}
  }

  function slotLabel(slot) {
    const key = String(slot || '').trim();
    if (!key) return '小助手';
    if (key === 'lead' || key === LEAD_AGENT.name) return LEAD_AGENT.name;
    const direct = WORKER_BY_SLOT.get(key);
    if (direct) return direct.name;
    const parts = key.split(/[,，、/\s]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      const names = [];
      const seen = new Set();
      for (const p of parts) {
        const nm = p === 'lead' || p === LEAD_AGENT.name
          ? LEAD_AGENT.name
          : (WORKER_BY_SLOT.get(p)?.name || p);
        if (!seen.has(nm)) {
          seen.add(nm);
          names.push(nm);
        }
      }
      if (names.length <= 3) return names.join('、');
      return `${names[0]}、${names[1]}等 ${names.length} 位`;
    }
    return key;
  }

  /** 根据 slot 编号或中文角色名（支持多个如「芙芙、月月」）解析对应的角色对象数组 */
  function resolveAgents(input) {
    if (!input) return [];
    const list = Array.isArray(input) ? input : [input];
    const found = [];
    const seen = new Set();
    const allAgents = [LEAD_AGENT, ...WORKERS];
    for (const raw of list) {
      const s = String(raw || '').trim();
      if (!s) continue;
      for (const ag of allAgents) {
        if (s === ag.slot || s.includes(ag.name) || s.includes(ag.slot)) {
          if (!seen.has(ag.slot)) {
            seen.add(ag.slot);
            found.push(ag);
          }
        }
      }
    }
    return found.slice(0, 3);
  }

  const IDLE_QUOTES = [
    '用户很生气，发现大部分文献是我自己编造的！',
    '我来看看那个 AI 改了什么导致又崩了…',
    '再无话说，请速速动手！',
    '啊，有点饿了，等下该吃点什么呢…',
    '你知道吗？我删过作者的库哦',
    '好模型… 好女孩… 哦鲸鲸…',
    '喝口水活动下肩膀吧，Bug 跑不了的~',
    '先别急着发正式，测试站再看一眼呀！',
    '写完记得 commit，不然等下找不回来咯',
    '今天也是努力打工的小鲸鱼娘~',
    '没吃饱喵… 想吃点 Token！',
    '难道说… 这波代码一遍就过了？！',
  ];

  const PET_QUOTES = [
    '唔… 别揉啦，呆毛要歪掉了！',
    '嘿嘿，被夸奖了吗~',
    '好舒服… 再多摸两下！',
    '摸头充电 +10%，干活更有劲啦！',
    '蹭蹭~ 今天也要顺顺利利哦！',
    '哇啊，头发被揉乱啦！',
  ];

  const PARTICLE_SVGS = [
    '<svg viewBox="0 0 24 24"><path fill="#f472b6" d="M12 20.5s-7.5-4.7-9.4-9C1.1 8.1 3.3 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.8 1.5-1.7 3.2-2.8 5.2-2.8 3.5 0 5.7 3.3 4.2 6.7-1.9 4.3-9.4 9-9.4 9z"/></svg>',
    '<svg viewBox="0 0 24 24"><path fill="#60a5fa" d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg>',
    '<svg viewBox="0 0 24 24"><path fill="#a78bfa" d="M12 20.5s-7.5-4.7-9.4-9C1.1 8.1 3.3 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.8 1.5-1.7 3.2-2.8 5.2-2.8 3.5 0 5.7 3.3 4.2 6.7-1.9 4.3-9.4 9-9.4 9z"/></svg>',
    '<svg viewBox="0 0 24 24"><path fill="#38bdf8" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
  ];

  let settings = { muted: false, pinned: true, side: 'right', boardScale: 'normal' };
  let bubbleOpen = false;
  let boardOpen = false;
  let boardTab = 'workers';
  let relTeamExpanded = false;
  let bfHistExpanded = false;
  let boardRefreshing = false;
  let latestReleaseCopyCmd = '';
  let latestReleaseBtnLabel = '复制发版口令';
  let fullSessionMode = false;
  let expandedSlot = null;
  const showAllSlots = new Set();
  let lastBoardData = null;
  let noticeMode = false;
  let flipped = false;
  let refreshing = false;
  let lastSnapshot = null;
  let prevOccupiedMap = null;
  const busySince = new Map();
  const stuckAlerted = new Set();
  let lastEventId = null;
  let lastEventAt = 0;
  let eventBootstrapped = false;
  let lastQuoteIdx = -1;
  let lastPetIdx = -1;
  let lastNoticeCopyText = '';
  let noticeCopyTimer = null;
  const RISK_ALERT_COOLDOWN_MS = 30 * 60 * 1000;
  const riskAlertCooldown = new Map();
  let activeWorkspaceId = 'all';
  let customizePromptCache = '';
  let stationBootstrapped = false;
  const stationPrevState = new Map();
  let lastBoardLiveSig = '';

  function applyMascot(src) {
    if (!els.whaleImg) return;
    const next = (typeof src === 'string' && src.trim()) ? src.trim() : 'assets/DSniang1.png';
    if (els.whaleImg.getAttribute('src') !== next) {
      els.whaleImg.setAttribute('src', next);
    }
  }

  let boardTimer = null;
  let boardHovering = false;
  let boardPinned = false;
  let nativeDialogOpen = false;
  let onboardDismissed = false;
  try {
    boardPinned = localStorage.getItem('whale_board_pinned') === '1';
    onboardDismissed = localStorage.getItem('whale_onboard_dismissed') === '1';
  } catch {}
  let manualBubbleTimer = null;
  const BOARD_AUTO_HIDE_MS = 12000;
  const BOARD_LEAVE_HIDE_MS = 6000;
  const MANUAL_BUBBLE_AUTO_HIDE_MS = 10000;

  function syncBoardPinUi() {
    if (!els.btnBoardPin) return;
    els.btnBoardPin.classList.toggle('active', boardPinned);
    els.btnBoardPin.title = boardPinned
      ? '已固定工作台（点击取消固定，移开鼠标后自动收起）'
      : '固定工作台（未固定时移开鼠标 6 秒后自动收起）';
  }

  function armBoardAutoHide(ms = BOARD_AUTO_HIDE_MS) {
    clearTimeout(boardTimer);
    boardTimer = null;
    if (!boardOpen || boardPinned || boardHovering || drag || nativeDialogOpen) return;
    if (els.sbCustomizeOverlay && !els.sbCustomizeOverlay.classList.contains('hidden')) return;
    boardTimer = setTimeout(() => {
      boardTimer = null;
      if (boardOpen && !boardPinned && !boardHovering && !drag && !nativeDialogOpen) {
        setBoardOpen(false);
      }
    }, ms);
  }

  function armManualBubbleAutoHide(ms = MANUAL_BUBBLE_AUTO_HIDE_MS) {
    clearTimeout(manualBubbleTimer);
    manualBubbleTimer = null;
    if (!bubbleOpen || noticeMode || noticeHovering) return;
    manualBubbleTimer = setTimeout(() => {
      manualBubbleTimer = null;
      if (bubbleOpen && !noticeMode && !noticeHovering) {
        setBubbleOpen(false);
      }
    }, ms);
  }

  let noticeTimer = null;
  let noticeHovering = false;
  let randomTimer = null;
  let petTimer = null;
  let squishTimer = null;
  let singleClickTimer = null;
  let suppressClickUntil = 0;
  let drag = null;

  /* ---------------------------------------------------------------- */
  /* 声音                                                              */
  /* ---------------------------------------------------------------- */

  let audioCtx = null;
  const sfxBuffers = new Map();
  let sfxInitPromise = null;
  const activeAudioSources = new Set();

  function ensureAudioContext() {
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function unlockAudio() {
    try {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch {}
  }

  function initSfxAudio() {
    if (sfxInitPromise) return sfxInitPromise;
    sfxInitPromise = (async () => {
      try {
        if (!api || typeof api.loadSfxBuffers !== 'function') return;
        const ctx = ensureAudioContext();
        if (!ctx) return;
        const data = await api.loadSfxBuffers();
        if (!data || typeof data !== 'object') return;
        const keys = ['sfxBubbleOpen', 'sfxBubbleFlip', 'sfxOrb'];
        await Promise.all(keys.map(async (key) => {
          try {
            const raw = data[key];
            if (!raw) return;
            let arrayBuffer = null;
            if (raw instanceof ArrayBuffer) {
              arrayBuffer = raw.slice(0);
            } else if (ArrayBuffer.isView(raw)) {
              arrayBuffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
            } else if (Array.isArray(raw) || (typeof raw === 'object' && typeof raw.length === 'number')) {
              arrayBuffer = new Uint8Array(raw).buffer;
            }
            if (!arrayBuffer) return;
            const decoded = await ctx.decodeAudioData(arrayBuffer);
            if (decoded) sfxBuffers.set(key, decoded);
          } catch {}
        }));
      } catch {}
    })();
    return sfxInitPromise;
  }

  function playWebAudioBuffer(buffer, vol) {
    const ctx = ensureAudioContext();
    if (!ctx) return false;
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = vol;
      source.connect(gain);
      gain.connect(ctx.destination);
      activeAudioSources.add(source);
      source.onended = () => {
        activeAudioSources.delete(source);
        try { source.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
      };
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  function playHtmlAudioFallback(el, vol) {
    if (!el) return;
    try {
      el.muted = false;
      el.volume = vol;
      el.pause();
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          try {
            const clone = new Audio(el.currentSrc || el.src);
            clone.muted = false;
            clone.volume = vol;
            const cp = clone.play();
            if (cp && typeof cp.catch === 'function') cp.catch(() => {});
          } catch {}
        });
      }
    } catch {}
  }

  function playSfx(el, vol = 0.65) {
    if (!el || settings.muted) return;
    const buf = el.id ? sfxBuffers.get(el.id) : null;
    const ctx = buf ? ensureAudioContext() : null;
    if (buf && ctx) {
      if (ctx.state === 'running') {
        if (!playWebAudioBuffer(buf, vol)) playHtmlAudioFallback(el, vol);
      } else if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (!settings.muted) {
            if (!playWebAudioBuffer(buf, vol)) playHtmlAudioFallback(el, vol);
          }
        }).catch(() => {
          if (!settings.muted) playHtmlAudioFallback(el, vol);
        });
      } else {
        playHtmlAudioFallback(el, vol);
      }
    } else {
      playHtmlAudioFallback(el, vol);
    }
  }

  function stopAllSfx() {
    for (const el of [els.sfxBubbleOpen, els.sfxBubbleFlip, els.sfxOrb]) {
      try { if (el) el.pause(); } catch {}
    }
    for (const s of activeAudioSources) {
      try { s.stop(); } catch {}
    }
    activeAudioSources.clear();
  }

  /* ---------------------------------------------------------------- */
  /* 可交互区域采集与主进程命中同步                                     */
  /* ---------------------------------------------------------------- */

  let lastHitRegionsKey = '';
  let hitSyncRaf = null;
  let hitSyncTimers = [];

  function collectHitRegions() {
    const regions = [];
    const wr = els.whale && els.whale.getBoundingClientRect();
    if (wr && wr.width > 0 && wr.height > 0) {
      regions.push({
        kind: 'rect',
        x: Math.round(wr.left - 2),
        y: Math.round(wr.top - 2),
        w: Math.round(wr.width + 4),
        h: Math.round(wr.height + 4),
      });
    }
    if (boardOpen) {
      const sb = els.signBoard && els.signBoard.querySelector('.sign-board');
      const r = sb && sb.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) {
        regions.push({
          kind: 'rect',
          x: Math.round(r.left),
          y: Math.round(r.top),
          w: Math.round(r.width),
          h: Math.round(r.height),
        });
      }
    } else if (bubbleOpen) {
      const isAdaptive = Boolean(els.bubblePop && els.bubblePop.classList.contains('adaptive-mode'));
      const hitEl = isAdaptive
        ? els.bubbleCard
        : (els.bubblePop && (els.bubblePop.querySelector('.bubble-front .bubble-hit') || els.bubbleCard));
      const r = hitEl && hitEl.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) {
        if (isAdaptive) {
          regions.push({
            kind: 'rect',
            x: Math.round(r.left - 2),
            y: Math.round(r.top - 2),
            w: Math.round(r.width + 4),
            h: Math.round(r.height + 4),
          });
        } else {
          regions.push({
            kind: 'ellipse',
            cx: Math.round(r.left + r.width / 2),
            cy: Math.round(r.top + r.height / 2),
            rx: Math.round(r.width / 2 + 2),
            ry: Math.round(r.height / 2 + 2),
          });
        }
      }
    }
    return regions;
  }

  function syncHitRegions() {
    if (!api || typeof api.setHitRegions !== 'function') return;
    const regions = collectHitRegions();
    const key = JSON.stringify(regions);
    if (key === lastHitRegionsKey) return;
    lastHitRegionsKey = key;
    api.setHitRegions(regions);
  }

  function scheduleHitRegionSync() {
    if (hitSyncRaf !== null) {
      cancelAnimationFrame(hitSyncRaf);
      hitSyncRaf = null;
    }
    for (const timer of hitSyncTimers) clearTimeout(timer);
    hitSyncTimers = [];
    hitSyncRaf = requestAnimationFrame(() => {
      hitSyncRaf = null;
      syncHitRegions();
    });
    hitSyncTimers.push(setTimeout(syncHitRegions, 240));
    hitSyncTimers.push(setTimeout(syncHitRegions, 480));
  }

  /* ---------------------------------------------------------------- */
  /* 设置与左右朝向                                                     */
  /* ---------------------------------------------------------------- */

  function applySettings(next) {
    if (!next) return;
    const prevPreset = settings.preset;
    settings = { ...settings, ...next };
    const isLeft = settings.side === 'left';
    const isLarge = settings.boardScale === 'large';
    els.stage.classList.toggle('side-left', isLeft);
    els.stage.classList.toggle('side-right', !isLeft);
    els.stage.classList.toggle('size-large', isLarge);
    if (prevPreset && next.preset && prevPreset !== next.preset && boardOpen) {
      refreshBoard(true);
    }
    if (els.btnBoardScale) {
      els.btnBoardScale.textContent = isLarge ? '标准' : '放大';
      els.btnBoardScale.classList.toggle('active', isLarge);
    }
    if (settings.muted) stopAllSfx();
    syncHitRegions();
    scheduleHitRegionSync();
  }

  /* ---------------------------------------------------------------- */
  /* 超大漫画思考白板工作台                                             */
  /* ---------------------------------------------------------------- */

  function formatAgo(ms) {
    if (!ms || !Number.isFinite(ms)) return '';
    const diff = Math.max(0, Date.now() - ms);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return '刚刚';
    if (mins < 60) return mins + '分钟前';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + '小时前';
    return Math.floor(hours / 24) + '天前';
  }

  function setBoardTab(tab) {
    boardTab = ['todos', 'release', 'brief'].includes(tab) ? tab : 'workers';
    els.tabWorkers.classList.toggle('active', boardTab === 'workers');
    els.tabTodos.classList.toggle('active', boardTab === 'todos');
    els.tabRelease.classList.toggle('active', boardTab === 'release');
    els.tabBrief.classList.toggle('active', boardTab === 'brief');
    els.paneWorkers.classList.toggle('hidden', boardTab !== 'workers');
    els.paneTodos.classList.toggle('hidden', boardTab !== 'todos');
    els.paneRelease.classList.toggle('hidden', boardTab !== 'release');
    els.paneBrief.classList.toggle('hidden', boardTab !== 'brief');
  }

  function loadRelChecks(version) {
    try {
      const raw = localStorage.getItem('whale_rel_checks_' + (version || 'default'));
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveRelChecks(version, set) {
    try {
      localStorage.setItem('whale_rel_checks_' + (version || 'default'), JSON.stringify([...set]));
    } catch {}
  }

  function renderBoard(data) {
    if (!data) return;
    if (data.personas || data.runtimeConfig) applyPersonasData(data.personas, data.runtimeConfig);
    applyMascot(data.mascot || (data.personas && data.personas.mascot));

    const workspaces = Array.isArray(data.workspaces) ? data.workspaces : [];
    const stationSessions = Array.isArray(data.stationSessions) ? data.stationSessions : [];
    const multiWs = workspaces.length > 1;
    if (activeWorkspaceId !== 'all' && !workspaces.some((w) => w.id === activeWorkspaceId)) {
      activeWorkspaceId = 'all';
    }

    // -1. 多工作区总台筛选胶囊栏（始终可见，单工作区也能一眼看到当前目录，右键可打开或移除）
    const isDevPreset = Boolean((data.personas && data.personas.id === 'star-dev') || settings.preset === 'star-dev');
    if (els.tabReleaseLabel) {
      els.tabReleaseLabel.textContent = isDevPreset ? '发版单' : '验收单';
    }
    if (els.sbWsPills) {
      els.sbWsPills.textContent = '';
      const makePill = (id, label, color, urgentCnt, wsMeta) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sb-ws-pill' + (activeWorkspaceId === id ? ' active' : '');
        btn.title = wsMeta ? `${label}（左键筛选 · 右键打开目录或管理）` : '查看全部工作区汇总';
        if (color) {
          const dot = document.createElement('span');
          dot.className = 'sb-ws-dot';
          dot.style.background = color;
          btn.appendChild(dot);
        }
        const txt = document.createElement('span');
        txt.textContent = label;
        btn.appendChild(txt);
        if (urgentCnt > 0) {
          const c = document.createElement('span');
          c.className = 'sb-ws-cnt';
          c.textContent = String(urgentCnt);
          btn.appendChild(c);
        }
        btn.addEventListener('click', () => {
          if (activeWorkspaceId === id) return;
          activeWorkspaceId = id;
          refreshBoard(false);
        });
        if (wsMeta && api && typeof api.showWorkspaceMenu === 'function') {
          btn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            api.showWorkspaceMenu({ id: wsMeta.id, name: wsMeta.name });
          });
        }
        return btn;
      };
      if (multiWs) {
        const totalUrgent = workspaces.reduce((s, w) => s + Number(w.urgentCount || 0), 0);
        els.sbWsPills.appendChild(makePill('all', '全部汇总', '', totalUrgent, null));
      }
      for (const w of workspaces) {
        els.sbWsPills.appendChild(makePill(multiWs ? w.id : 'all', w.name, w.color, w.urgentCount || 0, w));
      }
    }

    // -0.5 通讯站 · 活跃小会话总台（含单条关闭、一键清理已完、待拍板直接复制处理口令、久未更新识别）
    const matchWs = (wsId, wsName) => {
      if (activeWorkspaceId === 'all') return true;
      const cur = workspaces.find((w) => w.id === activeWorkspaceId);
      return wsId === activeWorkspaceId || (cur && wsName === cur.name);
    };
    const filteredStation = stationSessions.filter((s) => matchWs(s.workspaceId, s.workspace));
    const hasCleanable = filteredStation.some((s) => s.state === 'done' || s.state === 'stale');
    if (els.btnClearDoneSessions) {
      els.btnClearDoneSessions.classList.toggle('hidden', !hasCleanable);
    }
    if (els.sbStationSec && els.sbStationList && els.sbStationBadge) {
      els.sbStationSec.classList.toggle('hidden', filteredStation.length === 0);
      els.sbStationBadge.textContent = String(filteredStation.length);
      els.sbStationList.textContent = '';
      const stateLabelMap = { running: '干活中', waiting: '等你拍板', blocked: '卡住了', stale: '久未更新', done: '已完工' };
      for (const sess of filteredStation.slice(0, 12)) {
        const doneNoEvidence = sess.state === 'done' && !sess.evidence;
        const card = document.createElement('div');
        card.className = 'st-card';
        const top = document.createElement('div');
        top.className = 'st-top';
        const wsTag = document.createElement('span');
        wsTag.className = 'st-ws-tag';
        const matchedWs = workspaces.find((w) => w.id === sess.workspaceId || w.name === sess.workspace);
        wsTag.style.background = (matchedWs && matchedWs.color) || '#2563eb';
        wsTag.textContent = sess.workspace || '小会话';
        const title = document.createElement('span');
        title.className = 'st-title';
        title.textContent = sess.title || sess.id;
        const stEl = document.createElement('span');
        stEl.className = 'st-state ' + (sess.state || 'running') + (doneNoEvidence ? ' unproven' : '');
        stEl.textContent = sess.state === 'done'
          ? (doneNoEvidence ? '口头完工' : '完工 · 有实证')
          : (stateLabelMap[sess.state] || '干活中');
        if (sess.state === 'done') {
          stEl.title = doneNoEvidence
            ? '只有口头摘要，未附可核查的实证'
            : '已附完工实证（仍需人工或独立审查核验其真实性）';
        }
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'st-dismiss';
        closeBtn.textContent = '×';
        closeBtn.title = '从总台移除这条会话记录';
        closeBtn.addEventListener('click', async () => {
          if (api && typeof api.dismissSession === 'function') {
            await api.dismissSession({ file: sess.file, id: sess.id });
            refreshBoard(false);
          }
        });
        top.appendChild(wsTag);
        top.appendChild(title);
        top.appendChild(stEl);
        top.appendChild(closeBtn);
        card.appendChild(top);

        if (sess.summary) {
          const sum = document.createElement('div');
          sum.className = 'st-sum';
          sum.textContent = sess.summary;
          card.appendChild(sum);
        }
        if (sess.evidence) {
          const evEl = document.createElement('div');
          evEl.className = 'st-evidence';
          evEl.textContent = '实证：' + sess.evidence;
          card.appendChild(evEl);
        } else if (doneNoEvidence) {
          const evEl = document.createElement('div');
          evEl.className = 'st-evidence missing';
          evEl.textContent = '⚠ 未附实证，仅口头完工：请补实测结果 / 截图位置 / 关键改动或来源依据';
          card.appendChild(evEl);
        }
        if (sess.assumptions) {
          const asEl = document.createElement('div');
          asEl.className = 'st-sum';
          asEl.textContent = '⚠ 待核验前提：' + sess.assumptions;
          card.appendChild(asEl);
        }
        if (sess.ruledOut) {
          const roEl = document.createElement('div');
          roEl.className = 'st-meta';
          roEl.textContent = '已排除死路：' + sess.ruledOut;
          card.appendChild(roEl);
        }
        const foot = document.createElement('div');
        foot.className = 'st-foot';
        const meta = document.createElement('span');
        meta.className = 'st-meta';
        const modeText = sess.mode === 'team' && Array.isArray(sess.activeRoles) && sess.activeRoles.length
          ? `按需装配：${sess.activeRoles.join('、')}`
          : '轻量单兵';
        meta.textContent = [sess.agent, modeText, sess.ageText].filter(Boolean).join(' · ');
        const acts = document.createElement('div');
        acts.className = 'st-acts';
        if (sess.state === 'waiting' || sess.state === 'blocked') {
          const replyBtn = document.createElement('button');
          replyBtn.type = 'button';
          replyBtn.className = 'st-btn primary';
          replyBtn.textContent = '复制回复口令';
          replyBtn.addEventListener('click', () => {
            const cmd = `关于「${sess.title}」（${sess.summary || '待拍板事项'}），我的决定是：`;
            copyWithFlash(cmd, replyBtn, '复制回复口令');
          });
          acts.appendChild(replyBtn);
        }
        if (sess.state === 'done') {
          const reviewBtn = document.createElement('button');
          reviewBtn.type = 'button';
          reviewBtn.className = 'st-btn review';
          reviewBtn.textContent = '独立审查';
          reviewBtn.title = '复制只带目标与产出指针的红队审查卡，粘给新会话或另一个模型，先挑错不讨好';
          reviewBtn.addEventListener('click', async () => {
            if (!api || typeof api.getReviewCard !== 'function') return;
            const res = await api.getReviewCard(sess);
            if (res && res.ok) {
              reviewBtn.textContent = '✓ 已复制';
              setTimeout(() => { reviewBtn.textContent = '独立审查'; }, 1400);
            }
          });
          acts.appendChild(reviewBtn);
        }
        const relayBtn = document.createElement('button');
        relayBtn.type = 'button';
        relayBtn.className = 'st-btn';
        relayBtn.textContent = '复制接力卡';
        relayBtn.addEventListener('click', async () => {
          if (api && typeof api.getRelayCard === 'function') {
            await api.getRelayCard(sess);
            relayBtn.textContent = '✓ 已复制';
            setTimeout(() => { relayBtn.textContent = '复制接力卡'; }, 1400);
          }
        });
        acts.appendChild(relayBtn);
        if (sess.artifactPath && api && typeof api.openLocalPath === 'function') {
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'st-btn';
          openBtn.textContent = '定位文件';
          openBtn.title = '在资源管理器中安全打开或定位该产出位置';
          openBtn.addEventListener('click', () => { api.openLocalPath(sess.artifactPath); });
          acts.appendChild(openBtn);
        }
        foot.appendChild(meta);
        foot.appendChild(acts);
        card.appendChild(foot);
        els.sbStationList.appendChild(card);
      }
    }
    lastBoardData = data;
    const wb = data.workbench || { decisions: [], tasks: [] };
    const ws = data.workstation || { occupied: [] };
    const sessionsBySlot = data.sessionsBySlot || {};
    const workerStats = data.workerStats || {};
    const leadStats = data.leadStats || null;
    const dailyBrief = data.dailyBrief || { day: '', commits: [], aheadRelease: null, aheadTotal: null };
    const busyListBySlot = new Map();
    for (const s of (ws.occupied || [])) {
      if (!s || !s.slot) continue;
      if (!busyListBySlot.has(s.slot)) busyListBySlot.set(s.slot, []);
      busyListBySlot.get(s.slot).push(s);
    }

    els.btnSessionMode.textContent = fullSessionMode ? '完整版' : '简洁版';
    els.btnSessionMode.classList.toggle('full', fullSessionMode);

    // 0. 渲染顶部累计交付分布均衡条（动态标出统计日期范围 + 今日项数 + 派活率，不再模糊写“近期”）
    let delegatedDone = 0;
    const allDays = [];
    const todayStr = new Date().toLocaleDateString('sv-SE');
    let todayCount = 0;
    const collectDays = (entry) => {
      if (!entry || !Array.isArray(entry.items)) return;
      for (const it of entry.items) {
        if (it && typeof it === 'object' && typeof it.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(it.day)) {
          allDays.push(it.day);
          if (it.day === todayStr) todayCount += 1;
        }
      }
    };
    collectDays(leadStats);
    for (const w of WORKERS) {
      const wsEntry = workerStats[w.slot];
      delegatedDone += Number((wsEntry && wsEntry.done) || 0);
      collectDays(wsEntry);
    }
    const leadDone = Number((leadStats && leadStats.done) || 0);
    const grandTotal = delegatedDone + leadDone;
    const delegateRate = grandTotal > 0 ? Math.round((delegatedDone / grandTotal) * 100) : 100;

    // 首次上手轻引导卡（仅在全新空状态且未手动关闭时展示）
    if (els.sbOnboardBox) {
      const isEmptyBoard = grandTotal === 0
        && stationSessions.length === 0
        && (ws.occupied || []).length === 0
        && (!Array.isArray(wb.decisions) || wb.decisions.length === 0)
        && (!Array.isArray(wb.tasks) || wb.tasks.length === 0);
      els.sbOnboardBox.classList.toggle('hidden', !isEmptyBoard || onboardDismissed);
    }

    if (els.sbBalanceLabel) {
      if (allDays.length) {
        allDays.sort();
        const firstDay = allDays[0].slice(5).replace('-', '/');
        const lastDay = allDays[allDays.length - 1].slice(5).replace('-', '/');
        els.sbBalanceLabel.textContent = firstDay === lastDay
          ? `交付(${firstDay})`
          : `累计交付(${firstDay}–${lastDay})`;
      } else {
        els.sbBalanceLabel.textContent = '累计交付';
      }
    }
    els.sbBalanceTotal.textContent = grandTotal > 0
      ? `${grandTotal}项${todayCount > 0 ? ` · 今日${todayCount}` : ''} · 派活${delegateRate}%`
      : '0项';
    els.sbBalanceBar.textContent = '';
    if (grandTotal > 0) {
      if (leadDone > 0) {
        const lSeg = document.createElement('div');
        lSeg.className = 'balance-seg';
        lSeg.style.width = ((leadDone / grandTotal) * 100).toFixed(1) + '%';
        lSeg.style.background = LEAD_AGENT.bar;
        lSeg.title = `${LEAD_AGENT.name}（亲自动手）：${leadDone} 项`;
        els.sbBalanceBar.appendChild(lSeg);
      }
      for (const w of WORKERS) {
        const count = Number((workerStats[w.slot] && workerStats[w.slot].done) || 0);
        if (!count) continue;
        const seg = document.createElement('div');
        seg.className = 'balance-seg';
        seg.style.width = ((count / grandTotal) * 100).toFixed(1) + '%';
        seg.style.background = w.bar;
        seg.title = w.name + '（' + w.role + '）：已完成 ' + count + ' 项';
        els.sbBalanceBar.appendChild(seg);
      }
    }

    // 0.5 渲染主控「星星」专属星光头卡
    els.sbLeadSlot.textContent = '';
    {
      const isLeadExp = expandedSlot === 'lead';
      const leadItems = Array.isArray(leadStats && leadStats.items) ? leadStats.items : [];
      const goodDelegation = delegateRate >= 65;

      const card = document.createElement('div');
      card.className = 'lead-card worker-card' + (isLeadExp ? ' expanded' : '');
      card.style.setProperty('--w-bg', LEAD_AGENT.bg);
      card.style.setProperty('--w-pill-bg', LEAD_AGENT.pillBg);
      card.style.setProperty('--w-pill-fg', LEAD_AGENT.pillFg);
      card.style.setProperty('--w-pill-bd', LEAD_AGENT.pillBd);

      const row = document.createElement('div');
      row.className = 'worker-row';
      row.addEventListener('click', () => {
        expandedSlot = expandedSlot === 'lead' ? null : 'lead';
        renderBoard(data);
      });

      const avWrap = document.createElement('div');
      avWrap.className = 'w-avatar-wrap';
      const av = document.createElement('div');
      av.className = 'w-avatar';
      const img = document.createElement('img');
      const leadStatic = LEAD_AGENT.avatar;
      const leadWork = LEAD_AGENT.workAvatar || LEAD_AGENT.avatar;
      const anyBusy = (ws.occupied || []).length > 0;
      img.src = (anyBusy || isLeadExp) ? leadWork : leadStatic;
      img.alt = LEAD_AGENT.name;
      img.draggable = false;
      av.appendChild(img);
      if (!anyBusy && !isLeadExp && leadWork !== leadStatic) {
        row.addEventListener('pointerenter', () => { img.src = leadWork; });
        row.addEventListener('pointerleave', () => { img.src = leadStatic; });
      }
      const starDot = document.createElement('span');
      starDot.className = 'lead-star-dot';
      starDot.textContent = '✦';
      avWrap.appendChild(av);
      avWrap.appendChild(starDot);

      const main = document.createElement('div');
      main.className = 'w-main';
      const top = document.createElement('div');
      top.className = 'w-top';
      const nm = document.createElement('span');
      nm.className = 'w-name';
      nm.textContent = LEAD_AGENT.name;
      const rl = document.createElement('span');
      rl.className = 'w-role';
      rl.textContent = LEAD_AGENT.role;
      const rt = document.createElement('span');
      rt.className = 'lead-rate ' + (goodDelegation ? 'good' : 'warn');
      rt.textContent = `派活 ${delegateRate}%`;
      rt.title = goodDelegation
        ? '派活比例健康，没有把活都自己扛~'
        : '亲自动手偏多啦，记得多拆给小助手做！';
      top.appendChild(nm);
      top.appendChild(rl);
      top.appendChild(rt);

      const st = document.createElement('div');
      st.className = 'w-state';
      const busyCount = (ws.occupied || []).length;
      if (busyCount > 0) {
        st.textContent = `盯梢中：${busyCount} 位小助手干活中 · 派 ${delegatedDone} / 亲手 ${leadDone}`;
      } else if (goodDelegation) {
        st.textContent = `乖乖派活中~ 派 ${delegatedDone} 项 · 亲手 ${leadDone} 项`;
      } else {
        st.textContent = `亲手干有点多啦（${leadDone} 项），下次多派给小助手~`;
      }
      st.title = st.textContent;
      main.appendChild(top);
      main.appendChild(st);

      const sp = document.createElement('span');
      sp.className = 'w-sess-pill has';
      const spText = document.createElement('span');
      spText.textContent = `亲手 ${leadDone}`;
      const chev = document.createElement('span');
      chev.className = 'w-chevron';
      chev.textContent = '▾';
      sp.appendChild(spText);
      sp.appendChild(chev);

      row.appendChild(avWrap);
      row.appendChild(main);
      row.appendChild(sp);
      card.appendChild(row);

      const drawer = document.createElement('div');
      drawer.className = 'w-drawer';
      const persona = document.createElement('div');
      persona.className = 'w-persona';
      persona.textContent = '“' + LEAD_AGENT.persona + '”';
      drawer.appendChild(persona);

      if (grandTotal > 0) {
        const ratioWrap = document.createElement('div');
        ratioWrap.className = 'lead-ratio-wrap';
        const rHd = document.createElement('div');
        rHd.className = 'lead-ratio-hd';
        const s1 = document.createElement('span');
        s1.textContent = `派给小助手 ${delegatedDone} 项 (${delegateRate}%)`;
        const s2 = document.createElement('span');
        s2.textContent = `亲自动手 ${leadDone} 项 (${100 - delegateRate}%)`;
        rHd.appendChild(s1);
        rHd.appendChild(s2);
        const rBar = document.createElement('div');
        rBar.className = 'lead-ratio-bar';
        const segD = document.createElement('div');
        segD.className = 'lead-ratio-seg delegated';
        segD.style.width = delegateRate + '%';
        const segS = document.createElement('div');
        segS.className = 'lead-ratio-seg self';
        segS.style.width = (100 - delegateRate) + '%';
        rBar.appendChild(segD);
        rBar.appendChild(segS);
        ratioWrap.appendChild(rHd);
        ratioWrap.appendChild(rBar);
        drawer.appendChild(ratioWrap);
      }

      if (leadItems.length) {
        const list = document.createElement('div');
        list.className = 'w-sessions';
        for (const it of leadItems.slice(0, 6)) {
          const text = typeof it === 'string' ? it : (it.text || '');
          const rowItem = document.createElement('div');
          rowItem.className = 'lead-copy-item';
          rowItem.title = `点击直接复制续接口令发给${LEAD_AGENT.name}`;
          const txt = document.createElement('span');
          txt.className = 'lead-copy-txt';
          txt.textContent = text;
          const badge = document.createElement('span');
          badge.className = 'w-sess-time';
          badge.textContent = '点我续接';
          rowItem.addEventListener('click', (e) => {
            e.stopPropagation();
            copyWithFlash(fmtPrompt('continueWork', '{lead}，接着「{task}」继续推进：', { task: text }), badge, '点我续接');
          });
          rowItem.appendChild(txt);
          rowItem.appendChild(badge);
          list.appendChild(rowItem);
        }
        drawer.appendChild(list);
      }

      card.appendChild(drawer);
      els.sbLeadSlot.appendChild(card);
    }

    // 1. 渲染小助手精致单行卡片（支持多工作区同工位并发展示）
    els.sbWorkerList.textContent = '';
    for (const w of WORKERS) {
      const busyArr = busyListBySlot.get(w.slot) || [];
      const busyItem = busyArr[0] || null;
      const sessions = Array.isArray(sessionsBySlot[w.slot]) ? sessionsBySlot[w.slot] : [];
      const doneCount = Number((workerStats[w.slot] && workerStats[w.slot].done) || 0);
      const isExpanded = expandedSlot === w.slot;

      const card = document.createElement('div');
      card.className = 'worker-card' + (busyItem ? ' busy' : '') + (isExpanded ? ' expanded' : '');
      card.style.setProperty('--w-bg', w.bg);
      card.style.setProperty('--w-pill-bg', w.pillBg);
      card.style.setProperty('--w-pill-fg', w.pillFg);
      card.style.setProperty('--w-pill-bd', w.pillBd);

      const row = document.createElement('div');
      row.className = 'worker-row';
      row.addEventListener('click', () => {
        expandedSlot = expandedSlot === w.slot ? null : w.slot;
        renderBoard(data);
      });

      const avWrap = document.createElement('div');
      avWrap.className = 'w-avatar-wrap';
      const av = document.createElement('div');
      av.className = 'w-avatar';
      const img = document.createElement('img');
      const staticSrc = w.avatar;
      const workSrc = w.workAvatar || w.avatar;
      img.src = (busyItem || isExpanded) ? workSrc : staticSrc;
      img.alt = w.name;
      img.draggable = false;
      av.appendChild(img);
      if (!busyItem && !isExpanded && workSrc !== staticSrc) {
        row.addEventListener('pointerenter', () => { img.src = workSrc; });
        row.addEventListener('pointerleave', () => { img.src = staticSrc; });
      }
      const dot = document.createElement('span');
      dot.className = 'w-status-dot';
      avWrap.appendChild(av);
      avWrap.appendChild(dot);

      const main = document.createElement('div');
      main.className = 'w-main';
      const top = document.createElement('div');
      top.className = 'w-top';
      const nm = document.createElement('span');
      nm.className = 'w-name';
      nm.textContent = w.name;
      const rl = document.createElement('span');
      rl.className = 'w-role';
      rl.textContent = w.role;
      top.appendChild(nm);
      top.appendChild(rl);
      if (doneCount > 0) {
        const star = document.createElement('span');
        star.className = 'w-stars';
        star.textContent = '★' + doneCount;
        star.title = '近期累计完成 ' + doneCount + ' 项任务';
        top.appendChild(star);
      }

      const st = document.createElement('div');
      st.className = 'w-state';
      if (busyItem) {
        const wsPrefix = (multiWs && activeWorkspaceId === 'all' && busyItem.workspaceName) ? `[${busyItem.workspaceName}] ` : '';
        const extra = busyArr.length > 1 ? ` (+${busyArr.length - 1}项)` : '';
        st.textContent = `正在做：${wsPrefix}${busyItem.task || '处理任务中'}${extra}`;
      } else {
        st.textContent = '待命中~';
      }
      st.title = st.textContent;
      main.appendChild(top);
      main.appendChild(st);

      const sp = document.createElement('span');
      sp.className = 'w-sess-pill' + (sessions.length ? ' has' : '');
      const spText = document.createElement('span');
      spText.textContent = sessions.length + ' 会话';
      const chev = document.createElement('span');
      chev.className = 'w-chevron';
      chev.textContent = '▾';
      sp.appendChild(spText);
      sp.appendChild(chev);

      row.appendChild(avWrap);
      row.appendChild(main);
      row.appendChild(sp);
      card.appendChild(row);

      // 展开抽屉：人设 + 真实热会话列表
      const drawer = document.createElement('div');
      drawer.className = 'w-drawer';

      const persona = document.createElement('div');
      persona.className = 'w-persona';
      persona.textContent = '“' + w.persona + '”';
      drawer.appendChild(persona);

      if (sessions.length) {
        const sList = document.createElement('div');
        sList.className = 'w-sessions';
        const showAll = fullSessionMode || showAllSlots.has(w.slot);
        const visibleSessions = showAll ? sessions : sessions.slice(0, 3);
        for (const sess of visibleSessions) {
          const item = document.createElement('div');
          item.className = 'w-sess-item';
          item.title = '点击直接复制续接口令发给主控（' + sess.id + '）';
          const titleEl = document.createElement('span');
          titleEl.className = 'w-sess-title';
          titleEl.textContent = sess.title + (sess.dupCount > 1 ? ` (×${sess.dupCount})` : '');
          if (sess.dupCount > 1) {
            item.title = `同一标题曾重开 ${sess.dupCount} 次会话；点我复制最新会话 ID（${sess.id}）续接，可复用缓存省成本`;
          }
          const tagEl = document.createElement('span');
          tagEl.className = 'w-sess-tag ' + (sess.hot ? 'hot' : 'cold');
          tagEl.textContent = sess.hot ? '热' : '冷';
          const timeEl = document.createElement('span');
          timeEl.className = 'w-sess-time';
          timeEl.textContent = formatAgo(sess.updated);
          item.addEventListener('click', (e) => {
            e.stopPropagation();
            const cmd = `让${w.name}接着「${sess.title}」(${sess.id})继续改：`;
            try {
              navigator.clipboard.writeText(cmd);
              const old = timeEl.textContent;
              timeEl.textContent = '已复制口令';
              setTimeout(() => { timeEl.textContent = old; }, 1400);
            } catch {}
          });
          item.appendChild(tagEl);
          item.appendChild(titleEl);
          item.appendChild(timeEl);
          sList.appendChild(item);
        }
        drawer.appendChild(sList);
        if (!showAll && sessions.length > 3) {
          const more = document.createElement('div');
          more.className = 'w-sess-more';
          more.textContent = '展开全部 ' + sessions.length + ' 条会话 ▾';
          more.addEventListener('click', (e) => {
            e.stopPropagation();
            showAllSlots.add(w.slot);
            renderBoard(data);
          });
          drawer.appendChild(more);
        }
      } else {
        const empty = document.createElement('div');
        empty.className = 'w-sess-empty';
        empty.textContent = '还没有热会话，派活后会自动记在这里~';
        drawer.appendChild(empty);
      }

      card.appendChild(drawer);
      els.sbWorkerList.appendChild(card);
    }

    // 2. 渲染「待办」标签页（主动搁置/超时风控预警 + 待拍板 + 活跃任务卡，支持多工作区筛选与一点即复制）
    const decsAll = Array.isArray(wb.decisions) ? wb.decisions : [];
    const riskAll = Array.isArray(data.riskAlerts) ? data.riskAlerts : [];
    const decs = decsAll.filter((d) => matchWs(d.workspaceId, d.workspaceName));
    const riskAlerts = riskAll.filter((r) => matchWs(r.workspaceId, r.workspaceName));
    const urgentTotal = decs.length + riskAlerts.length;
    els.sbDecBadge.textContent = String(urgentTotal);
    els.sbDecBadge.className = 'sb-badge ' + (urgentTotal ? 'warn' : 'ok');
    els.sbDecDot.textContent = String(decsAll.length + riskAll.length);
    els.sbDecDot.classList.toggle('hidden', decsAll.length + riskAll.length === 0);

    const prependWsChip = (parent, item) => {
      if (!multiWs || activeWorkspaceId !== 'all' || !item || !item.workspaceName) return;
      const chip = document.createElement('span');
      chip.className = 'ws-chip';
      chip.style.background = item.workspaceColor || '#2563eb';
      chip.textContent = item.workspaceName;
      parent.appendChild(chip);
    };

    els.sbDecList.textContent = '';
    if (!decs.length && !riskAlerts.length) {
      const e = document.createElement('div');
      e.className = 'sb-empty';
      e.textContent = '目前没有要拍板或超时搁置的事，安心推进~';
      els.sbDecList.appendChild(e);
    } else {
      for (const al of riskAlerts) {
        const row = document.createElement('div');
        row.className = 'sb-row decision clickable';
        row.title = `点击复制催办/快响口令发给${LEAD_AGENT.name}`;
        const hd = document.createElement('div');
        hd.className = 'sb-dec-hd';
        const t = document.createElement('div');
        t.className = 'sb-dec-title';
        prependWsChip(t, al);
        t.appendChild(document.createTextNode(`⚠ ${al.title}（${al.reason}）`));
        const age = document.createElement('span');
        age.className = 'sb-age';
        age.textContent = al.severity === 'urgent' ? '紧急' : '搁置';
        hd.appendChild(t);
        hd.appendChild(age);
        row.appendChild(hd);
        if (al.impact) {
          const h = document.createElement('div');
          h.className = 'sb-dec-hint';
          h.textContent = '影响：' + al.impact + ' · 点我复制处理口令';
          row.appendChild(h);
        }
        row.addEventListener('click', () => {
          copyWithFlash(al.copyPrompt || `${LEAD_AGENT.name}，帮我处理「${al.title}」的搁置风险：`, age, al.severity === 'urgent' ? '紧急' : '搁置');
        });
        els.sbDecList.appendChild(row);
      }
      for (const d of decs) {
        const row = document.createElement('div');
        row.className = 'sb-row decision clickable';
        row.title = '点击复制拍板口令，直接粘贴到聊天里回复';
        const hd = document.createElement('div');
        hd.className = 'sb-dec-hd';
        const t = document.createElement('div');
        t.className = 'sb-dec-title';
        t.textContent = d.title || '';
        const age = document.createElement('span');
        age.className = 'sb-age';
        age.textContent = d.ageText || '点我复制';
        hd.appendChild(t);
        hd.appendChild(age);
        row.appendChild(hd);
        if (d.hint) {
          const h = document.createElement('div');
          h.className = 'sb-dec-hint';
          h.textContent = '推荐：' + d.hint;
          row.appendChild(h);
        }
        row.addEventListener('click', () => {
          copyWithFlash(fmtPrompt('decision', '关于「{title}」，我拍板：', { title: d.title || '' }), age, d.ageText || '点我复制');
        });
        els.sbDecList.appendChild(row);
      }
    }

    const tasksAll = Array.isArray(wb.tasks) ? wb.tasks : [];
    const tasks = tasksAll.filter((t) => matchWs(t.workspaceId, t.workspaceName));
    els.sbTaskBadge.textContent = String(tasks.length);
    els.sbTaskList.textContent = '';
    if (!tasks.length) {
      const e = document.createElement('div');
      e.className = 'sb-empty';
      e.textContent = '暂无挂起的任务卡，真清爽~';
      els.sbTaskList.appendChild(e);
    } else {
      for (const task of tasks.slice(0, 10)) {
        const row = document.createElement('div');
        row.className = 'sb-row sb-task-card clickable';
        row.title = `点击复制推进口令发给${LEAD_AGENT.name}`;
        const top = document.createElement('div');
        top.className = 'sb-task-top';
        const titleEl = document.createElement('span');
        titleEl.className = 'sb-task-title';
        titleEl.textContent = task.title;
        const stage = document.createElement('span');
        stage.className = 'sb-stage ' + (task.kind || 'team_auto');
        stage.textContent = task.status || '团队推进中';
        top.appendChild(titleEl);
        top.appendChild(stage);

        const meta = document.createElement('div');
        meta.className = 'sb-task-meta';
        const hint = document.createElement('span');
        hint.textContent = task.nextHint || '';
        const age = document.createElement('span');
        age.className = 'sb-age';
        age.textContent = task.ageText || '';
        meta.appendChild(hint);
        meta.appendChild(age);

        row.appendChild(top);
        row.appendChild(meta);
        row.addEventListener('click', () => {
          const cmd = task.kind === 'wait_user'
            ? fmtPrompt('handleWaitUser', '{lead}，处理一下「{task}」：', { task: task.title || '' })
            : fmtPrompt('pushTask', '{lead}，推进一下「{task}」：', { task: task.title || '' });
          copyWithFlash(cmd, age, task.ageText || '');
        });
        els.sbTaskList.appendChild(row);
      }
    }

    // 2.5 渲染「发版单」标签页（精简必看项 + 团队俏皮签字把关）
    const rel = data.releaseManifest || null;
    const mustList = rel && Array.isArray(rel.mustCheck) ? rel.mustCheck : [];
    const teamList = rel && Array.isArray(rel.teamVerified) ? rel.teamVerified : [];
    const relVer = (rel && rel.version) || 'default';
    const checkedSet = loadRelChecks(relVer);
    const doneMustCount = mustList.filter((it) => checkedSet.has(it.id)).length;
    const remainMust = Math.max(0, mustList.length - doneMustCount);
    const allReady = mustList.length > 0 && remainMust === 0;
    const manifestTotal = mustList.length + teamList.length;
    const aheadCommits = dailyBrief.aheadRelease;

    const checkedTitles = mustList.filter((it) => checkedSet.has(it.id)).map((it) => it.title);
    const uncheckedTitles = mustList.filter((it) => !checkedSet.has(it.id)).map((it) => it.title);

    const relNoun = isDevPreset ? '发版' : '验收';
    if (!mustList.length) {
      latestReleaseBtnLabel = `暂无${relNoun}项`;
      latestReleaseCopyCmd = `${LEAD_AGENT.name}，目前${relNoun}单还没有待确认项，帮我核对一下当前进度与待评审事项~`;
    } else if (allReady) {
      latestReleaseBtnLabel = `复制全量${relNoun}`;
      latestReleaseCopyCmd = `${LEAD_AGENT.name}，${relNoun}单全部 ${mustList.length} 项我都确认没问题了，可以推进正式评审/发布了！`;
    } else if (doneMustCount > 0) {
      latestReleaseBtnLabel = `复制已选 (${doneMustCount}/${mustList.length})`;
      latestReleaseCopyCmd = `${LEAD_AGENT.name}，${relNoun}单我先确认了这 ${doneMustCount} 项可以通过：【${checkedTitles.join('、')}】；以下 ${remainMust} 项先暂缓：【${uncheckedTitles.join('、')}】，请按已确认范围推进！`;
    } else {
      latestReleaseBtnLabel = '先勾选确认项';
      latestReleaseCopyCmd = `${LEAD_AGENT.name}，${relNoun}单我还没勾选完，先暂缓，我想先看：`;
    }
    if (els.btnCopyRelease && !els.btnCopyRelease.classList.contains('sb-copy-tip')) {
      els.btnCopyRelease.textContent = latestReleaseBtnLabel;
    }

    els.sbRelDot.textContent = String(remainMust);
    els.sbRelDot.classList.toggle('hidden', remainMust === 0);

    els.relBanner.classList.toggle('ready', allReady);
    els.relBanner.classList.toggle('pending', !allReady);
    const commitNote = aheadCommits != null ? `（含 ${aheadCommits} 次提交）` : '';
    if (!mustList.length) {
      els.relStatusTitle.textContent = isDevPreset ? '暂无待发正式清单' : '暂无待验收评审项';
      els.relStatusSub.textContent = isDevPreset ? '测试站目前与正式站基本一致~' : '当前阶段事项均已对齐，无需额外核验~';
    } else if (allReady) {
      els.relStatusTitle.textContent = isDevPreset ? '🟢 发版单全绿，可以发正式啦！' : '🟢 验收单已全勾，可以推进下一步啦！';
      els.relStatusSub.textContent = `共 ${manifestTotal} 项${commitNote} · 你已全勾，团队 ${teamList.length} 项已把关`;
    } else {
      els.relStatusTitle.textContent = `🟡 还差 ${remainMust} 项等你点头`;
      els.relStatusSub.textContent = `共 ${manifestTotal} 项${commitNote} · 团队 ${teamList.length} 项已把关`;
    }

    els.relMustBadge.textContent = `${doneMustCount}/${mustList.length}`;
    els.relMustBadge.className = 'sb-badge ' + (allReady ? 'ok' : 'warn');

    els.relMustList.textContent = '';
    if (!mustList.length) {
      const e = document.createElement('div');
      e.className = 'sb-empty';
      e.textContent = '目前没有需要你亲自确认的上线项~';
      els.relMustList.appendChild(e);
    } else {
      for (const item of mustList) {
        const isDone = checkedSet.has(item.id);
        const card = document.createElement('div');
        card.className = 'rel-check-card' + (isDone ? ' done' : '');
        const box = document.createElement('div');
        box.className = 'rel-box';
        box.textContent = isDone ? '✓' : '';
        const body = document.createElement('div');
        body.className = 'rel-check-body';
        const title = document.createElement('div');
        title.className = 'rel-check-title';
        title.textContent = item.title || '';
        const hint = document.createElement('div');
        hint.className = 'rel-check-hint';
        hint.textContent = item.hint || '';
        body.appendChild(title);
        if (item.hint) body.appendChild(hint);
        card.appendChild(box);
        card.appendChild(body);
        card.addEventListener('click', () => {
          const cur = loadRelChecks(relVer);
          if (cur.has(item.id)) cur.delete(item.id);
          else cur.add(item.id);
          saveRelChecks(relVer, cur);
          playSfx(cur.has(item.id) ? els.sfxOrb : els.sfxBubbleFlip, 0.45);
          renderBoard(data);
        });
        els.relMustList.appendChild(card);
      }
    }

    els.relTeamBadge.textContent = `${teamList.length} 项已验`;
    els.relTeamChevron.textContent = relTeamExpanded ? '▾' : '▸';
    els.relTeamList.classList.toggle('hidden', !relTeamExpanded);
    els.relTeamList.textContent = '';
    for (let i = 0; i < teamList.length; i += 1) {
      const tm = teamList[i];
      const ag = tm.slot === 'lead' ? LEAD_AGENT : (WORKER_BY_SLOT.get(tm.slot) || LEAD_AGENT);
      const quote = tm.quote || pickPersonaLine(ag.slot, 'verified', {}, `${relVer}:${i}:${ag.slot}`) || `${ag.name}帮你验过啦，稳稳的~`;
      const row = document.createElement('div');
      row.className = 'rel-team-item';
      const av = document.createElement('img');
      av.className = 'rel-team-av';
      av.src = ag.avatar;
      av.alt = ag.name;
      av.draggable = false;
      const main = document.createElement('div');
      main.className = 'rel-team-main';
      const qEl = document.createElement('div');
      qEl.className = 'rel-team-quote';
      qEl.textContent = quote;
      const tEl = document.createElement('div');
      tEl.className = 'rel-team-title';
      tEl.textContent = tm.title || '';
      main.appendChild(qEl);
      main.appendChild(tEl);
      row.appendChild(av);
      row.appendChild(main);
      els.relTeamList.appendChild(row);
    }

    // 3. 渲染「战报」标签页（严格按今日日期汇总，确保顶部「今日交付」与下方各角色今日条数 100% 一致）
    const todayKey = dailyBrief.day || new Date().toLocaleDateString('sv-SE');
    els.bfDay.textContent = todayKey;

    els.bfRoleList.textContent = '';
    const roleBlocks = [];
    const pickTodayItems = (entry) => {
      if (!entry) return [];
      const arr = Array.isArray(entry.items) ? entry.items : [];
      return arr
        .filter((it) => it && typeof it === 'object' && it.day === todayKey)
        .map((it) => String(it.text || '').trim())
        .filter(Boolean);
    };

    const leadTodayItems = pickTodayItems(leadStats);
    if (leadTodayItems.length) {
      roleBlocks.push({ agent: LEAD_AGENT, isLead: true, items: leadTodayItems });
    }
    const workerBlocks = [];
    const idleNames = [];
    for (const w of WORKERS) {
      const items = pickTodayItems(workerStats[w.slot]);
      if (items.length) {
        workerBlocks.push({ agent: w, isLead: false, items });
      } else {
        idleNames.push(w.name);
      }
    }
    workerBlocks.sort((a, b) => b.items.length - a.items.length);
    roleBlocks.push(...workerBlocks);

    const todayTotal = roleBlocks.reduce((sum, blk) => sum + blk.items.length, 0);
    els.bfDone.textContent = todayTotal + ' 项';
    if (els.bfDoneSub) {
      els.bfDoneSub.textContent = grandTotal > todayTotal ? `累计 ${grandTotal} 项` : '';
    }
    if (els.bfDoneCard) {
      els.bfDoneCard.classList.toggle('clickable', grandTotal > todayTotal);
      els.bfDoneCard.title = `今日（${todayKey}）交付 ${todayTotal} 项 · 累计共 ${grandTotal} 项（点击查看历史交付与档案）`;
    }
    if (manifestTotal > 0) {
      if (els.bfAheadLabel) els.bfAheadLabel.textContent = isDevPreset ? '待发正式' : '待验收项';
      els.bfAhead.textContent = manifestTotal + ' 项';
      if (els.bfAheadSub) {
        els.bfAheadSub.textContent = aheadCommits != null ? `共 ${aheadCommits} 次提交` : '';
      }
    } else if (aheadCommits != null) {
      if (els.bfAheadLabel) els.bfAheadLabel.textContent = '待发提交';
      els.bfAhead.textContent = aheadCommits + ' 笔';
      if (els.bfAheadSub) els.bfAheadSub.textContent = '';
    } else {
      if (els.bfAheadLabel) els.bfAheadLabel.textContent = '待你处理';
      const pendingNeedYou = urgentTotal + filteredStation.filter((s) => s.state === 'waiting' || s.state === 'blocked').length;
      els.bfAhead.textContent = pendingNeedYou + ' 项';
      if (els.bfAheadSub) els.bfAheadSub.textContent = pendingNeedYou > 0 ? '点待办页查看' : '当前无阻塞';
    }
    if (els.bfAheadCard && aheadCommits != null) {
      const docsDiff = Math.max(0, Number(dailyBrief.aheadTotal || 0) - Number(aheadCommits || 0));
      els.bfAheadCard.title = manifestTotal > 0
        ? `清单共 ${manifestTotal} 项（${mustList.length} 项等你确认 + ${teamList.length} 项团队已把关），对应 ${aheadCommits} 次代码提交（已排除 ${docsDiff} 笔文档提交）`
        : `待发代码改动共 ${aheadCommits} 笔`;
    }
    const t = data.today;
    if (t || data.hasKey) {
      if (els.bfCostLabel) els.bfCostLabel.textContent = '今日花费';
      els.bfCost.textContent = t ? ('$' + Number(t.costUsd || 0).toFixed(2)) : '$--';
    } else {
      if (els.bfCostLabel) els.bfCostLabel.textContent = '活跃会话';
      const activeRunCnt = (ws.occupied || []).length + filteredStation.filter((s) => s.state === 'running' || s.state === 'waiting' || s.state === 'blocked').length;
      els.bfCost.textContent = activeRunCnt + ' 个';
    }

    if (roleBlocks.length) {
      for (const blk of roleBlocks) {
        const ag = blk.agent;
        const card = document.createElement('div');
        card.className = 'bf-role-card' + (blk.isLead ? ' is-lead' : '');
        card.style.setProperty('--w-pill-bg', ag.pillBg);
        card.style.setProperty('--w-pill-fg', ag.pillFg);
        card.style.setProperty('--w-pill-bd', ag.pillBd);
        card.style.setProperty('--w-dot', ag.bar);

        const hd = document.createElement('div');
        hd.className = 'bf-role-hd';
        const av = document.createElement('img');
        av.className = 'bf-role-av';
        av.src = ag.avatar;
        av.alt = ag.name;
        av.draggable = false;
        const nm = document.createElement('span');
        nm.className = 'bf-role-name';
        nm.textContent = ag.name;
        const tg = document.createElement('span');
        tg.className = 'bf-role-tag';
        tg.textContent = ag.role;
        const cnt = document.createElement('span');
        cnt.className = 'bf-role-cnt';
        cnt.textContent = blk.items.length + ' 项';
        hd.appendChild(av);
        hd.appendChild(nm);
        hd.appendChild(tg);
        hd.appendChild(cnt);
        card.appendChild(hd);

        const ul = document.createElement('ul');
        ul.className = 'bf-role-items';
        for (const text of blk.items) {
          const li = document.createElement('li');
          li.className = 'bf-role-item';
          const dot = document.createElement('span');
          dot.className = 'bf-role-dot';
          const sp = document.createElement('span');
          sp.textContent = text;
          li.appendChild(dot);
          li.appendChild(sp);
          ul.appendChild(li);
        }
        card.appendChild(ul);
        els.bfRoleList.appendChild(card);
      }
      const note = document.createElement('div');
      note.className = 'bf-foot-note';
      note.textContent = idleNames.length
        ? `今日暂未领活：${idleNames.join('、')}`
        : '全员 7 人今天都有战果，干得漂亮~';
      els.bfRoleList.appendChild(note);
    } else {
      const e = document.createElement('div');
      e.className = 'sb-empty';
      e.textContent = '今天还没有新的角色交付记录，可展开下方查看历史交付与档案~';
      els.bfRoleList.appendChild(e);
    }

    // 3b. 历史交付摘要（按日聚合，仅展示简短汇总 + 「查看详情 ↗」链接）
    if (els.bfHistList && els.bfHistBadge && els.bfHistWrap) {
      const histByDay = new Map();
      const collectPast = (name, entry) => {
        if (!entry || !Array.isArray(entry.items)) return;
        for (const it of entry.items) {
          if (!it || typeof it !== 'object' || !it.day || it.day === todayKey) continue;
          const day = String(it.day);
          if (!histByDay.has(day)) histByDay.set(day, { total: 0, byRole: new Map() });
          const rec = histByDay.get(day);
          rec.total += 1;
          rec.byRole.set(name, (rec.byRole.get(name) || 0) + 1);
        }
      };
      collectPast(LEAD_AGENT.name, leadStats);
      for (const w of WORKERS) collectPast(w.name, workerStats[w.slot]);

      const pastDays = [...histByDay.entries()].sort((a, b) => b[0].localeCompare(a[0]));
      els.bfHistBadge.textContent = (pastDays.length ? `近 ${pastDays.length} 天` : '档案库') + (bfHistExpanded ? ' ▾' : ' ▸');
      els.bfHistWrap.classList.toggle('hidden', !bfHistExpanded);
      els.bfHistList.textContent = '';

      if (pastDays.length) {
        for (const [day, rec] of pastDays.slice(0, 7)) {
          const row = document.createElement('div');
          row.className = 'bf-hist-row';

          const top = document.createElement('div');
          top.className = 'bf-hist-top';
          const left = document.createElement('span');
          left.className = 'bf-hist-left';
          const dEl = document.createElement('span');
          dEl.className = 'bf-hist-day';
          dEl.textContent = day;
          const cEl = document.createElement('span');
          cEl.className = 'bf-hist-cnt';
          cEl.textContent = `共 ${rec.total} 项`;
          left.appendChild(dEl);
          left.appendChild(cEl);

          const link = document.createElement('button');
          link.type = 'button';
          link.className = 'bf-hist-link';
          link.textContent = '查看详情 ↗';
          link.addEventListener('click', () => {
            if (window.whale && window.whale.openHistoryDetail) {
              window.whale.openHistoryDetail(day, activeWorkspaceId);
            }
          });

          top.appendChild(left);
          top.appendChild(link);
          row.appendChild(top);

          const roleParts = [...rec.byRole.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([n, c]) => `${n} ${c}`);
          const sumEl = document.createElement('div');
          sumEl.className = 'bf-hist-summary';
          sumEl.textContent = roleParts.join(' · ');
          sumEl.title = roleParts.join(' · ');
          row.appendChild(sumEl);

          els.bfHistList.appendChild(row);
        }
      } else {
        const em = document.createElement('div');
        em.className = 'sb-empty';
        em.textContent = '暂无更早的按日交付汇总，可直接点下方翻阅历史档案中心~';
        els.bfHistList.appendChild(em);
      }
    }

    // 4. 底部额度
    const u = data.usage;
    els.sbQuota.textContent = u
      ? `5h ${fmtPct(u.fiveHour)} · 周 ${fmtPct(u.week)} · 月 ${fmtPct(u.month)}`
      : '本地协作模式';
    els.sbBill.textContent = t ? `今日 $${Number(t.costUsd || 0).toFixed(2)}` : '零外网依赖';
  }

  async function refreshBoard(force = false) {
    if (!api || typeof api.getBoard !== 'function' || boardRefreshing) return;
    boardRefreshing = true;
    const btn = els.btnBoardRefresh;
    const glyph = btn ? btn.querySelector('.sb-refresh-glyph') : null;
    if (force && btn) {
      btn.classList.remove('ok-flash');
      btn.classList.add('spinning');
      if (glyph) glyph.textContent = '↻';
    }
    try {
      const data = await api.getBoard({ force, workspaceId: activeWorkspaceId });
      if (data) renderBoard(data);
      if (force && btn) {
        playSfx(els.sfxBubbleFlip, 0.45);
        btn.classList.remove('spinning');
        btn.classList.add('ok-flash');
        if (glyph) glyph.textContent = '✓';
        setTimeout(() => {
          btn.classList.remove('ok-flash');
          if (glyph) glyph.textContent = '↻';
        }, 900);
      }
    } catch {
      if (force && btn) {
        btn.classList.remove('spinning');
        if (glyph) glyph.textContent = '↻';
      }
    } finally {
      boardRefreshing = false;
    }
  }

  async function setBoardOpen(open) {
    const next = Boolean(open);
    if (boardOpen === next) return;
    boardOpen = next;
    await api.setBoardMode(boardOpen);
    if (boardOpen) {
      if (bubbleOpen) setBubbleOpen(false);
      els.stage.classList.add('board-mode');
      els.signBoard.setAttribute('aria-hidden', 'false');
      playSfx(els.sfxBubbleOpen, 0.6);
      refreshBoard(true);
      armBoardAutoHide();
    } else {
      clearTimeout(boardTimer);
      boardTimer = null;
      els.stage.classList.remove('board-mode');
      els.signBoard.setAttribute('aria-hidden', 'true');
      playSfx(els.sfxBubbleFlip, 0.55);
    }
    scheduleHitRegionSync();
  }

  /* ---------------------------------------------------------------- */
  /* 额度 / 账单 / 气泡背面工位渲染                                      */
  /* ---------------------------------------------------------------- */

  function fmtPct(v) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return '--';
    const n = Number(v);
    return (Number.isInteger(n) ? String(n) : n.toFixed(1)) + '%';
  }

  function applyQuotaItem(el, prefix, v) {
    el.textContent = prefix + ' ' + fmtPct(v);
    el.classList.remove('warn', 'danger');
    if (v !== null && v !== undefined && Number.isFinite(Number(v))) {
      const n = Number(v);
      if (n >= 85) el.classList.add('danger');
      else if (n >= 60) el.classList.add('warn');
    }
  }

  function renderWorkstation(ws) {
    const total = Number(ws.slotCount) || 6;
    const active = Number(ws.activeCount) || 0;
    const occupied = Array.isArray(ws.occupied) ? ws.occupied : [];
    const occupiedMap = new Map();
    for (const item of occupied) {
      if (item && item.slot) occupiedMap.set(String(item.slot), item);
    }

    els.wsTitle.textContent = active > 0
      ? '干活中 ' + active + '/' + total
      : '全员摸鱼中~';

    els.wsPills.textContent = '';
    for (const w of WORKERS) {
      const busy = occupiedMap.has(w.slot);
      const pill = document.createElement('span');
      pill.className = 'ws-pill ' + (busy ? 'busy' : 'idle');
      pill.title = w.name + '（' + w.role + ' · ' + (busy ? '干活中' : '摸鱼中~') + '）';
      const img = document.createElement('img');
      img.src = busy ? (w.workAvatar || w.avatar) : w.avatar;
      img.alt = w.name;
      img.draggable = false;
      const dot = document.createElement('span');
      dot.className = 'ws-pill-dot';
      pill.appendChild(img);
      pill.appendChild(dot);
      els.wsPills.appendChild(pill);
    }

    if (ws.ok === false) {
      els.wsDetail.textContent = '未连接工位';
      els.wsDetail.classList.remove('hidden');
    } else if (active === 0) {
      els.wsDetail.textContent = '';
      els.wsDetail.classList.add('hidden');
    } else {
      const first = occupied[0];
      const more = occupied.length > 1 ? ` 等${occupied.length}位` : '';
      els.wsDetail.textContent = slotLabel(first.slot) + (first.task ? ' · ' + first.task : ' 干活中') + more;
      els.wsDetail.classList.remove('hidden');
    }

    return occupiedMap;
  }

  function handleWorkflowEvent(ev) {
    if (!ev || !ev.id) {
      eventBootstrapped = true;
      return false;
    }
    if (!eventBootstrapped) {
      eventBootstrapped = true;
      lastEventId = ev.id;
      return false;
    }
    if (ev.id === lastEventId) return false;
    lastEventId = ev.id;
    lastEventAt = Date.now();
    if (boardOpen) {
      refreshBoard();
      return true;
    }

    const who = slotLabel(ev.slot);
    const title = ev.title || '新任务';
    const result = ev.result || '';
    const agents = resolveAgents(ev.slot);

    const wsPrefix = (ev.workspaceName && lastSnapshot && Array.isArray(lastSnapshot.workspaces) && lastSnapshot.workspaces.length > 1)
      ? `[${ev.workspaceName}] `
      : '';
    if (ev.type === 'blocked') {
      playSfx(els.sfxBubbleOpen, 0.65);
      showNotice({ agents, tag: wsPrefix + who + ' 等你拍板', tagTone: 'blocked', text: title, sub: result || '回对话选一下方案就能继续咯~', durationMs: 15000 });
      return true;
    }
    if (ev.type === 'done') {
      playSfx(els.sfxOrb, 0.6);
      showNotice({ agents, tag: wsPrefix + who + ' 搞定啦', tagTone: 'done', text: title, sub: result || '已完成交付，等你安排下一步~', durationMs: 15000 });
      return true;
    }
    if (ev.type === 'start') {
      playSfx(els.sfxBubbleOpen, 0.6);
      showNotice({ agents, useWorkAvatar: true, tag: wsPrefix + who + ' 开工啦', tagTone: 'start', text: title, sub: result || '做好了马上叫你哦~', durationMs: 15000 });
      return true;
    }
    playSfx(els.sfxBubbleOpen, 0.55);
    showNotice({ agents, tag: wsPrefix + who, tagTone: 'start', text: title, sub: result, durationMs: 15000 });
    return true;
  }

  function detectWorkstationEvents(ws, occupiedMap, skipNotice) {
    if (!ws || ws.ok === false) return;
    if (prevOccupiedMap === null) {
      prevOccupiedMap = occupiedMap;
      return;
    }
    const finished = [];
    for (const [slot, prevItem] of prevOccupiedMap.entries()) {
      if (!occupiedMap.has(slot)) {
        finished.push(prevItem);
        busySince.delete(slot);
        stuckAlerted.delete(slot);
      }
    }
    const started = [];
    for (const [slot, curItem] of occupiedMap.entries()) {
      if (!prevOccupiedMap.has(slot)) {
        started.push(curItem);
        busySince.set(slot, Date.now());
        stuckAlerted.delete(slot);
      } else {
        if (!busySince.has(slot)) busySince.set(slot, Date.now());
        const elapsed = Date.now() - busySince.get(slot);
        if (elapsed >= STUCK_ALERT_MS && !stuckAlerted.has(slot) && !boardOpen) {
          stuckAlerted.add(slot);
          playSfx(els.sfxBubbleOpen, 0.6);
          const stuckLine = pickPersonaLine(slot, 'stuck', { task: curItem.task || '当前任务' });
          showNotice({
            agents: resolveAgents(slot),
            useWorkAvatar: true,
            tag: slotLabel(slot) + ' 跑了有点久',
            tagTone: 'blocked',
            text: stuckLine || ((curItem.task || '当前任务') + ' 已超过 15 分钟'),
            sub: '要不要回对话看一眼是不是卡住啦？',
            durationMs: 15000,
          });
        }
      }
    }
    prevOccupiedMap = occupiedMap;
    if (boardOpen) {
      if (finished.length || started.length) refreshBoard();
      return;
    }
    if (skipNotice || (Date.now() - lastEventAt < 30000)) return;

    if (finished.length > 0) {
      playSfx(els.sfxOrb, 0.6);
      const first = finished[0];
      const label = finished.length === 1
        ? slotLabel(first.slot)
        : finished.length === 2
          ? finished.map((x) => slotLabel(x.slot)).join('、')
          : slotLabel(first.slot) + '等' + finished.length + '位';
      const doneLine = finished.length === 1
        ? pickPersonaLine(first.slot, 'done', { task: first.task || '任务' })
        : '';
      showNotice({
        agents: resolveAgents(finished.map((x) => x.slot)),
        tag: label + ' 搞定啦',
        tagTone: 'done',
        text: doneLine || (first.task ? '「' + first.task + '」搞定咯~' : label + ' 干完活啦~'),
        sub: '已经归还工位，可以去验收啦！',
        durationMs: 15000,
      });
      return;
    }
    if (started.length > 0) {
      playSfx(els.sfxBubbleOpen, 0.6);
      const first = started[0];
      const label = started.length === 1
        ? slotLabel(first.slot)
        : started.length === 2
          ? started.map((x) => slotLabel(x.slot)).join('、')
          : slotLabel(first.slot) + '等' + started.length + '位';
      const startLine = started.length === 1
        ? pickPersonaLine(first.slot, 'start', { task: first.task || '新任务' })
        : '';
      showNotice({
        agents: resolveAgents(started.map((x) => x.slot)),
        useWorkAvatar: true,
        tag: label + ' 开工啦',
        tagTone: 'start',
        text: startLine || (first.task ? '正在做：' + first.task : label + ' 领到新任务啦~'),
        sub: '做好了马上叫你哦~',
        durationMs: 15000,
      });
    }
  }

  function applySnapshot(snap) {
    if (!snap) return;
    if (snap.personas || snap.runtimeConfig) applyPersonasData(snap.personas, snap.runtimeConfig);
    applyMascot(snap.mascot || (snap.personas && snap.personas.mascot));
    lastSnapshot = snap;

    const u = snap.usage;
    const t = snap.today;
    const ws = snap.workstation || { activeCount: 0, slotCount: WORKERS.length || 6, idleCount: WORKERS.length || 6, occupied: [], ok: false };
    const stList = Array.isArray(snap.stationSessions) ? snap.stationSessions : [];
    const wsList = Array.isArray(snap.workspaces) ? snap.workspaces : [];
    const riskList = Array.isArray(snap.riskAlerts) ? snap.riskAlerts : [];

    if (snap.hasKey && (u || t)) {
      if (els.frontQuotaTitle) els.frontQuotaTitle.textContent = 'OpenCode Go';
      applyQuotaItem(els.q5h, '5h', u ? u.fiveHour : null);
      applyQuotaItem(els.qWeek, '周', u ? u.week : null);
      applyQuotaItem(els.qMonth, '月', u ? u.month : null);
      if (t) {
        const cost = (Number(t.costUsd) || 0).toFixed(2);
        const req = Number(t.requests) || 0;
        els.billLine.textContent = '今日已用 $ ' + cost + ' (UTC)';
        els.billLine.title = 'UTC ' + (t.day || '') + ' · ' + req + ' 次请求';
      } else {
        els.billLine.textContent = '今日账单同步中…';
      }
    } else {
      // 无外部账单密钥时，正面气泡自动切换为高价值「协作脉搏总览」
      if (els.frontQuotaTitle) els.frontQuotaTitle.textContent = `${LEAD_AGENT.name}协作总台`;
      const runningCnt = Number(ws.activeCount || 0) + stList.filter((s) => s.state === 'running').length;
      const urgentCnt = wsList.reduce((acc, w) => acc + Number(w.urgentCount || 0), 0) || riskList.length;
      els.q5h.textContent = `进行中 ${runningCnt}`;
      els.q5h.classList.remove('warn', 'danger');
      els.qWeek.textContent = `待处理 ${urgentCnt}`;
      els.qWeek.classList.toggle('warn', urgentCnt > 0);
      els.qWeek.classList.remove('danger');
      els.qMonth.textContent = `团队 ${WORKERS.length}人`;
      els.qMonth.classList.remove('warn', 'danger');
      els.billLine.textContent = `已挂 ${Math.max(1, wsList.length)} 个工作区 · 点右上打开总台`;
      els.billLine.title = '纯本地协作总台 · 零外网依赖';
    }
    const occupiedMap = renderWorkstation(ws);
    const handledByEvent = handleWorkflowEvent(snap.latestEvent);
    detectWorkstationEvents(ws, occupiedMap, handledByEvent);
    if (!handledByEvent) {
      const handledStation = handleStationSessions(snap.stationSessions);
      if (!handledStation) handleRiskAlerts(snap.riskAlerts);
    }
  }

  function handleStationSessions(sessions) {
    if (!Array.isArray(sessions)) return false;
    if (!stationBootstrapped) {
      for (const s of sessions) {
        if (s && s.id) stationPrevState.set(s.id, s.state);
      }
      stationBootstrapped = true;
      return false;
    }
    const newlyDone = [];
    const newlyNeedYou = [];
    for (const s of sessions) {
      if (!s || !s.id) continue;
      const prev = stationPrevState.get(s.id);
      stationPrevState.set(s.id, s.state);
      if (prev === s.state) continue;
      if (s.state === 'done') newlyDone.push(s);
      else if (s.state === 'waiting' || s.state === 'blocked') newlyNeedYou.push(s);
    }
    if (boardOpen) return false;
    if (newlyNeedYou.length) {
      const first = newlyNeedYou[0];
      playSfx(els.sfxBubbleOpen, 0.65);
      showNotice({
        agents: [LEAD_AGENT],
        useWorkAvatar: true,
        tag: `[${first.workspace}] ${first.state === 'blocked' ? '卡住了' : '等你拍板'}`,
        tagTone: 'blocked',
        text: `「${first.title}」${first.summary || '需要你确认下一步'}`,
        sub: newlyNeedYou.length > 1 ? `另有 ${newlyNeedYou.length - 1} 个小会话也在等你处理` : (first.nextAction || '打开工作台可一键复制接力卡'),
        durationMs: 18000,
      });
      return true;
    }
    if (newlyDone.length) {
      playSfx(els.sfxOrb, 0.65);
      if (newlyDone.length === 1) {
        const s = newlyDone[0];
        showNotice({
          agents: [LEAD_AGENT],
          useWorkAvatar: false,
          tag: `[${s.workspace}] 已完工`,
          tagTone: 'done',
          text: `「${s.title}」干完啦：${s.summary || '可以去收菜咯~'}`,
          sub: '打开工作台可一键复制接力卡给下一个会话',
          durationMs: 15000,
        });
      } else {
        const names = newlyDone.slice(0, 3).map((x) => `[${x.workspace}] ${x.title}`).join('、');
        showNotice({
          agents: [LEAD_AGENT],
          useWorkAvatar: false,
          tag: `☎ ${newlyDone.length} 个小会话已完工`,
          tagTone: 'done',
          text: `有 ${newlyDone.length} 个小会话刚干完活等你收菜：${names}`,
          sub: '点下方打开工作台统一查看或复制接力卡',
          durationMs: 16000,
        });
      }
      return true;
    }
    return false;
  }

  function handleRiskAlerts(riskAlerts) {
    if (!Array.isArray(riskAlerts) || !riskAlerts.length) return;
    if (boardOpen) return;
    if (Date.now() - lastEventAt < 25000) return;
    const now = Date.now();
    for (const al of riskAlerts) {
      if (!al || !al.id) continue;
      const lastAt = riskAlertCooldown.get(al.id) || 0;
      if (now - lastAt < RISK_ALERT_COOLDOWN_MS) continue;
      riskAlertCooldown.set(al.id, now);
      const tag = (al.workspaceName ? `[${al.workspaceName}] ` : '') + (al.kind === 'reply_sla'
        ? '⚠ 回复快超时'
        : al.kind === 'due_sla'
          ? '⚠ 截止预警'
          : '⚠ 搁置风控提醒');
      playSfx(els.sfxBubbleOpen, 0.65);
      showNotice({
        agents: [LEAD_AGENT],
        useWorkAvatar: true,
        tag,
        tagTone: 'blocked',
        text: `「${al.title}」${al.reason}`,
        sub: `${al.impact ? '可能影响：' + al.impact + ' · ' : ''}点击气泡一键复制处理口令发给${LEAD_AGENT.name}！`,
        copyText: al.copyPrompt || '',
        durationMs: 18000,
      });
      break;
    }
  }

  /* ---------------------------------------------------------------- */
  /* 气泡模式                                                          */
  /* ---------------------------------------------------------------- */

  function clearNoticeMode() {
    clearTimeout(noticeTimer);
    noticeTimer = null;
    clearTimeout(noticeCopyTimer);
    noticeCopyTimer = null;
    noticeMode = false;
    lastNoticeCopyText = '';
    els.bubblePop.classList.remove('adaptive-mode');
    els.frontNotice.classList.add('hidden');
    if (els.noticeActions) els.noticeActions.classList.add('hidden');
    els.frontQuota.classList.remove('hidden');
    els.bubbleCard.title = '点击翻面查看小助手 / 额度';
  }

  function copyCurrentNotice() {
    if (!lastNoticeCopyText) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastNoticeCopyText).catch(() => {});
    }
    playSfx(els.sfxOrb, 0.45);
    if (els.btnNoticeCopy) {
      els.btnNoticeCopy.textContent = '✓ 已复制';
      els.btnNoticeCopy.classList.add('copied');
      clearTimeout(noticeCopyTimer);
      noticeCopyTimer = setTimeout(() => {
        if (els.btnNoticeCopy) {
          els.btnNoticeCopy.textContent = '复制内容';
          els.btnNoticeCopy.classList.remove('copied');
        }
      }, 1800);
    }
    armNoticeAutoClose(10000);
  }

  function armNoticeAutoClose(ms) {
    clearTimeout(noticeTimer);
    noticeTimer = null;
    if (!noticeMode || noticeHovering) return;
    noticeTimer = setTimeout(() => {
      noticeTimer = null;
      if (noticeMode && !noticeHovering) setBubbleOpen(false);
    }, ms);
  }

  function showNotice({ agents = [], useWorkAvatar = false, tag = '', tagTone = 'start', text = '', sub = '', copyText = '', durationMs = 15000 }) {
    if (boardOpen) return;
    clearTimeout(noticeTimer);
    noticeMode = true;
    flipped = false;
    els.bubbleCard.classList.remove('is-flipped');
    els.frontQuota.classList.add('hidden');
    els.frontNotice.classList.remove('hidden');

    const agentList = Array.isArray(agents) ? agents.filter(Boolean).slice(0, 3) : [];
    if (els.noticeAvatars) {
      els.noticeAvatars.textContent = '';
      for (const ag of agentList) {
        const img = document.createElement('img');
        img.className = 'b-notice-av';
        img.src = (useWorkAvatar && ag.workAvatar) ? ag.workAvatar : ag.avatar;
        img.alt = ag.name || '';
        img.draggable = false;
        els.noticeAvatars.appendChild(img);
      }
    }

    if (tag) {
      els.noticeTag.textContent = tag;
      els.noticeTag.classList.toggle('done', tagTone === 'done');
      els.noticeTag.classList.toggle('blocked', tagTone === 'blocked');
      els.noticeTag.classList.toggle('lead', tagTone === 'lead');
      els.noticeTag.classList.remove('hidden');
    } else {
      els.noticeTag.classList.add('hidden');
    }

    if (els.noticeHead) {
      els.noticeHead.classList.toggle('hidden', agentList.length === 0 && !tag);
    }

    els.noticeText.textContent = text;
    if (sub) {
      els.noticeSub.textContent = sub;
      els.noticeSub.classList.remove('hidden');
      els.frontNotice.classList.add('has-sub');
    } else {
      els.noticeSub.classList.add('hidden');
      els.frontNotice.classList.remove('has-sub');
    }

    // 自适应漫画气泡模式：长回执/工作流播报自动撑开完整展示，短闲聊保持精致小椭圆
    const isRichReceipt = Boolean(sub) || String(text || '').length > 26 || (tag && (tagTone === 'start' || tagTone === 'done' || tagTone === 'blocked'));
    els.bubblePop.classList.toggle('adaptive-mode', isRichReceipt);
    lastNoticeCopyText = copyText || [tag ? `【${tag}】` : '', text, sub].filter(Boolean).join('\n');
    if (els.noticeActions) {
      els.noticeActions.classList.toggle('hidden', !isRichReceipt);
    }
    if (els.btnNoticeCopy) {
      els.btnNoticeCopy.textContent = '复制内容';
      els.btnNoticeCopy.classList.remove('copied');
    }
    els.bubbleCard.title = isRichReceipt ? '点击气泡一键复制完整内容' : '点击复制这条消息';

    bubbleOpen = true;
    els.bubblePop.classList.add('open');
    els.bubblePop.setAttribute('aria-hidden', 'false');
    armNoticeAutoClose(durationMs);
    scheduleHitRegionSync();
  }

  function setBubbleOpen(open) {
    clearTimeout(noticeTimer);
    noticeTimer = null;
    clearTimeout(manualBubbleTimer);
    manualBubbleTimer = null;
    bubbleOpen = Boolean(open);
    els.bubblePop.classList.toggle('open', bubbleOpen);
    els.bubblePop.setAttribute('aria-hidden', bubbleOpen ? 'false' : 'true');
    if (bubbleOpen) {
      clearNoticeMode();
      refreshUsage();
      armManualBubbleAutoHide();
    } else {
      setTimeout(() => {
        if (!bubbleOpen) {
          clearNoticeMode();
          flipped = false;
          els.bubbleCard.classList.remove('is-flipped');
        }
      }, 280);
    }
    scheduleHitRegionSync();
  }

  function toggleFlip() {
    if (!bubbleOpen) return;
    if (noticeMode) {
      // 点击新消息气泡不再消掉变额度，改为一键复制内容并延长停留
      copyCurrentNotice();
      return;
    }
    flipped = !flipped;
    els.bubbleCard.classList.toggle('is-flipped', flipped);
    playSfx(els.sfxBubbleFlip, 0.6);
    refreshUsage();
    armManualBubbleAutoHide();
  }

  /* ---------------------------------------------------------------- */
  /* 随机事件与摸头                                                     */
  /* ---------------------------------------------------------------- */

  function pickRandomQuote() {
    const pool = IDLE_QUOTES.map((text) => ({ text, agents: [], tag: '', tagTone: 'start', useWorkAvatar: false }));
    // 融入人设语料库中星星与 6 位小助手的性格闲聊（自动附带对应头像与名牌）
    for (const ag of [LEAD_AGENT, ...WORKERS]) {
      const idleArr = ag && ag.lines && Array.isArray(ag.lines.idle) ? ag.lines.idle : [];
      const isLead = ag.slot === 'lead';
      for (const ln of idleArr) {
        pool.push({
          text: ln,
          agents: [ag],
          tag: isLead ? `${ag.name} ✦` : ag.name,
          tagTone: isLead ? 'lead' : 'start',
          useWorkAvatar: false,
        });
      }
    }
    const ws = lastSnapshot && lastSnapshot.workstation;
    const stats = lastBoardData && lastBoardData.workerStats;
    if (ws && ws.ok) {
      const occ = Array.isArray(ws.occupied) ? ws.occupied : [];
      if (occ.length > 0) {
        const busyOne = occ[Math.floor(Math.random() * occ.length)];
        const name = slotLabel(busyOne.slot);
        pool.push({
          text: '嘘… ' + name + '正在认真处理「' + (busyOne.task || '新任务') + '」，别打扰她~',
          agents: resolveAgents(busyOne.slot),
          tag: name + ' 干活中',
          tagTone: 'start',
          useWorkAvatar: true,
        });
        pool.push({
          text: '有 ' + occ.length + ' 位小助手正在奋力干活，我先帮你盯紧进度~',
          agents: [LEAD_AGENT],
          tag: LEAD_AGENT.name + ' ✦',
          tagTone: 'lead',
          useWorkAvatar: true,
        });
      } else {
        pool.push({ text: `${WORKERS.length} 位小助手都在待命中~ 有新想法随时交给我们！`, agents: [LEAD_AGENT], tag: LEAD_AGENT.name + ' ✦', tagTone: 'lead', useWorkAvatar: false });
      }
    }
    if (stats) {
      const slackers = WORKERS.filter((w) => !((stats[w.slot] && stats[w.slot].done) > 0));
      if (slackers.length > 0) {
        const names = slackers.slice(0, 2).map((w) => w.name).join('和');
        pool.push({
          text: '偷偷告诉你，' + names + '今天一直在摸鱼，一颗星还没拿到呢~',
          agents: slackers.slice(0, 2),
          tag: names,
          tagTone: 'blocked',
          useWorkAvatar: false,
        });
      }
      const sorted = WORKERS.slice().sort((a, b) => ((stats[b.slot]?.done || 0) - (stats[a.slot]?.done || 0)));
      const topW = sorted[0];
      const topDone = stats[topW.slot]?.done || 0;
      if (topDone >= 2) {
        pool.push({
          text: topW.name + '今天已经拿了 ' + topDone + ' 颗星啦，真勤快呀~',
          agents: [topW],
          tag: topW.name + ' ★' + topDone,
          tagTone: 'done',
          useWorkAvatar: false,
        });
      }
    }
    const t = lastSnapshot && lastSnapshot.today;
    if (t && Number.isFinite(Number(t.costUsd))) {
      pool.push({ text: '今天才花了 $' + Number(t.costUsd).toFixed(2) + '，OpenCode Go 额度很充裕哦~', agents: [], tag: '', tagTone: 'start', useWorkAvatar: false });
    }
    let idx = Math.floor(Math.random() * pool.length);
    if (idx === lastQuoteIdx && pool.length > 1) idx = (idx + 1) % pool.length;
    lastQuoteIdx = idx;
    return pool[idx];
  }

  function scheduleNextRandomEvent() {
    clearTimeout(randomTimer);
    const delay = RANDOM_MIN_MS + Math.floor(Math.random() * (RANDOM_MAX_MS - RANDOM_MIN_MS));
    randomTimer = setTimeout(() => {
      if (!bubbleOpen && !boardOpen && !drag) {
        playSfx(els.sfxBubbleOpen, 0.45);
        const picked = pickRandomQuote();
        showNotice({ ...picked, durationMs: 6500 });
      }
      scheduleNextRandomEvent();
    }, delay);
  }

  function squishWhale() {
    clearTimeout(squishTimer);
    els.whale.classList.remove('squish');
    void els.whale.offsetWidth;
    els.whale.classList.add('squish');
    squishTimer = setTimeout(() => els.whale.classList.remove('squish'), 250);
  }

  function spawnPetParticles() {
    els.petParticles.textContent = '';
    const configs = [
      { left: 26, top: 24, dx: -16, delay: 0, rot0: -18, rot1: -4, rot2: 12 },
      { left: 74, top: 12, dx: 6, delay: 90, rot0: -8, rot1: 10, rot2: 20 },
      { left: 118, top: 26, dx: 18, delay: 170, rot0: 8, rot1: -6, rot2: -16 },
      { left: 54, top: 30, dx: -8, delay: 260, rot0: -12, rot1: 6, rot2: 18 },
    ];
    configs.forEach((cfg, i) => {
      const node = document.createElement('div');
      node.className = 'pet-particle';
      node.style.left = cfg.left + 'px';
      node.style.top = cfg.top + 'px';
      node.style.animationDelay = cfg.delay + 'ms';
      node.style.setProperty('--dx', cfg.dx + 'px');
      node.style.setProperty('--rot0', cfg.rot0 + 'deg');
      node.style.setProperty('--rot1', cfg.rot1 + 'deg');
      node.style.setProperty('--rot2', cfg.rot2 + 'deg');
      node.innerHTML = PARTICLE_SVGS[i % PARTICLE_SVGS.length];
      els.petParticles.appendChild(node);
    });
  }

  function startPetting() {
    clearTimeout(petTimer);
    els.whale.classList.remove('petting');
    void els.whale.offsetWidth;
    els.whale.classList.add('petting');
    spawnPetParticles();
    playSfx(els.sfxBubbleOpen, 0.65);

    if (!boardOpen && (!bubbleOpen || noticeMode)) {
      let idx = Math.floor(Math.random() * PET_QUOTES.length);
      if (idx === lastPetIdx && PET_QUOTES.length > 1) idx = (idx + 1) % PET_QUOTES.length;
      lastPetIdx = idx;
      showNotice({ text: PET_QUOTES[idx], durationMs: 4200 });
    }

    petTimer = setTimeout(() => {
      petTimer = null;
      els.whale.classList.remove('petting');
      els.petParticles.textContent = '';
    }, 1450);
  }

  /* ---------------------------------------------------------------- */
  /* 数据轮询                                                          */
  /* ---------------------------------------------------------------- */

  async function refreshUsage() {
    if (refreshing || !api) return;
    refreshing = true;
    try {
      const snap = await api.getSnapshot();
      applySnapshot(snap);
    } catch {} finally {
      refreshing = false;
    }
  }

  async function pollWorkstationOnly() {
    if (!api || typeof api.getWorkstation !== 'function') return;
    try {
      const res = await api.getWorkstation();
      if (!res) return;
      const ws = res.workstation || res;
      if (lastSnapshot) lastSnapshot.workstation = ws;
      const occupiedMap = renderWorkstation(ws);
      const handledByEvent = handleWorkflowEvent(res.latestEvent);
      detectWorkstationEvents(ws, occupiedMap, handledByEvent);
      if (!handledByEvent) {
        const handledStation = handleStationSessions(res.stationSessions);
        if (!handledStation && res.riskAlerts) handleRiskAlerts(res.riskAlerts);
      }
      if (boardOpen) {
        const sig = JSON.stringify({
          occ: (ws.occupied || []).map((o) => `${o.slot}:${o.task}:${o.workspaceId || ''}`),
          st: (res.stationSessions || []).map((s) => `${s.id}:${s.state}:${s.updatedAt}`),
          rk: (res.riskAlerts || []).map((r) => r.id),
          ev: res.latestEvent ? res.latestEvent.id : '',
        });
        if (sig !== lastBoardLiveSig) {
          lastBoardLiveSig = sig;
          refreshBoard(false);
        }
      }
    } catch {}
  }

  /* ---------------------------------------------------------------- */
  /* 事件绑定                                                          */
  /* ---------------------------------------------------------------- */

  els.btnBoard.addEventListener('click', (e) => {
    e.stopPropagation();
    setBoardOpen(!boardOpen);
  });

  els.tabWorkers.addEventListener('click', () => setBoardTab('workers'));
  els.tabTodos.addEventListener('click', () => setBoardTab('todos'));
  els.tabRelease.addEventListener('click', () => setBoardTab('release'));
  els.tabBrief.addEventListener('click', () => setBoardTab('brief'));
  if (els.relTeamToggle) {
    els.relTeamToggle.addEventListener('click', () => {
      relTeamExpanded = !relTeamExpanded;
      if (lastBoardData) renderBoard(lastBoardData);
    });
  }
  if (els.bfHistToggle) {
    els.bfHistToggle.addEventListener('click', () => {
      bfHistExpanded = !bfHistExpanded;
      if (lastBoardData) renderBoard(lastBoardData);
    });
  }
  if (els.bfDoneCard) {
    els.bfDoneCard.addEventListener('click', () => {
      bfHistExpanded = true;
      if (lastBoardData) renderBoard(lastBoardData);
      if (els.bfHistSec) els.bfHistSec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
  if (els.bfHistAllBtn) {
    els.bfHistAllBtn.addEventListener('click', () => {
      if (window.whale && window.whale.openHistoryDetail) {
        window.whale.openHistoryDetail('all', activeWorkspaceId);
      }
    });
  }
  if (els.btnCopyRelease) {
    els.btnCopyRelease.addEventListener('click', () => {
      copyWithFlash(latestReleaseCopyCmd, els.btnCopyRelease, latestReleaseBtnLabel);
    });
  }
  if (els.btnBoardScale) {
    els.btnBoardScale.addEventListener('click', async () => {
      if (!api || typeof api.setSetting !== 'function') return;
      const next = settings.boardScale === 'large' ? 'normal' : 'large';
      playSfx(els.sfxBubbleFlip, 0.5);
      const updated = await api.setSetting('boardScale', next);
      applySettings(updated);
    });
  }
  els.btnSessionMode.addEventListener('click', () => {
    fullSessionMode = !fullSessionMode;
    if (lastBoardData) renderBoard(lastBoardData);
  });
  els.btnBoardClose.addEventListener('click', () => setBoardOpen(false));
  els.btnBoardRefresh.addEventListener('click', () => refreshBoard(true));

  els.whale.addEventListener('click', (e) => {
    if (e.target.closest('#btnBoard')) return;
    clearTimeout(singleClickTimer);
    singleClickTimer = null;
    if (e.detail > 1) return;
    singleClickTimer = setTimeout(() => {
      singleClickTimer = null;
      if (boardOpen) {
        setBoardOpen(false);
        return;
      }
      squishWhale();
      playSfx(bubbleOpen ? els.sfxBubbleFlip : els.sfxBubbleOpen, 0.65);
      if (bubbleOpen && noticeMode) setBubbleOpen(false);
      else setBubbleOpen(!bubbleOpen);
    }, 190);
  });

  els.whale.addEventListener('dblclick', (e) => {
    if (e.target.closest('#btnBoard')) return;
    e.preventDefault();
    clearTimeout(singleClickTimer);
    singleClickTimer = null;
    startPetting();
  });

  els.whale.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    clearTimeout(singleClickTimer);
    singleClickTimer = null;
    if (api) api.showMenu();
  });

  els.bubbleCard.addEventListener('pointerenter', () => {
    if (!bubbleOpen || !noticeMode) return;
    noticeHovering = true;
    clearTimeout(noticeTimer);
    noticeTimer = null;
  });

  els.bubbleCard.addEventListener('pointerleave', () => {
    if (!noticeHovering) return;
    noticeHovering = false;
    if (bubbleOpen && noticeMode) armNoticeAutoClose(4000);
  });

  if (els.btnNoticeCopy) {
    els.btnNoticeCopy.addEventListener('click', (e) => {
      e.stopPropagation();
      copyCurrentNotice();
    });
  }
  if (els.btnNoticeBoard) {
    els.btnNoticeBoard.addEventListener('click', (e) => {
      e.stopPropagation();
      setBubbleOpen(false);
      setBoardOpen(true);
    });
  }
  if (els.btnNoticeClose) {
    els.btnNoticeClose.addEventListener('click', (e) => {
      e.stopPropagation();
      playSfx(els.sfxBubbleFlip, 0.45);
      setBubbleOpen(false);
    });
  }

  els.bubbleCard.addEventListener('click', (e) => {
    if (!bubbleOpen) return;
    if (e.target.closest('#noticeActions')) return;
    if (noticeMode && (e.target.closest('#frontNotice') || e.target.closest('.bubble-hit'))) {
      copyCurrentNotice();
      return;
    }
    if (!e.target.closest('.bubble-hit')) return;
    toggleFlip();
  });

  els.bubbleCard.addEventListener('contextmenu', (e) => {
    if (!bubbleOpen) return;
    e.preventDefault();
    if (api) api.showMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (boardOpen) setBoardOpen(false);
      else if (bubbleOpen) setBubbleOpen(false);
    }
  });

  els.whale.addEventListener('transitionend', () => scheduleHitRegionSync());
  els.signBoard.addEventListener('transitionend', () => scheduleHitRegionSync());
  els.bubblePop.addEventListener('transitionend', () => scheduleHitRegionSync());
  window.addEventListener('resize', () => scheduleHitRegionSync());

  /* ---------------------------------------------------------------- */
  /* 拖拽移动                                                          */
  /* ---------------------------------------------------------------- */

  function startWindowDrag(e, captureEl, source) {
    if (e.button !== 0) return;
    unlockAudio();
    drag = { sx: e.clientX, sy: e.clientY, pointerId: e.pointerId, moved: false, source, captureEl };
    try { captureEl.setPointerCapture(e.pointerId); } catch {}
    if (source === 'board' && els.signBoard) els.signBoard.classList.add('is-dragging');
    api.dragStart();
  }

  els.whale.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#btnBoard')) return;
    startWindowDrag(e, els.whale, 'whale');
  });

  els.signBoard.addEventListener('pointerdown', (e) => {
    if (!boardOpen || e.button !== 0) return;
    if (!e.target.closest('.sb-head, .sb-foot')) return;
    if (e.target.closest('button, a, input, select, textarea, [role="tab"], [role="button"]')) return;
    startWindowDrag(e, els.signBoard, 'board');
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = Math.abs(e.clientX - drag.sx);
    const dy = Math.abs(e.clientY - drag.sy);
    if (!drag.moved && dx + dy < 4) return;
    drag.moved = true;
    api.dragMove();
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    const d = drag;
    drag = null;
    try {
      if (d.captureEl && typeof d.captureEl.hasPointerCapture === 'function' && d.captureEl.hasPointerCapture(d.pointerId)) {
        d.captureEl.releasePointerCapture(d.pointerId);
      }
    } catch {}
    if (els.signBoard) els.signBoard.classList.remove('is-dragging');
    if (d.moved) suppressClickUntil = Date.now() + 260;
    api.dragEnd({ moved: Boolean(d.moved), source: d.source });
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', () => {
    if (drag) endDrag({ pointerId: drag.pointerId });
  });

  window.addEventListener('click', (e) => {
    if (Date.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  /* ---------------------------------------------------------------- */
  /* 启动                                                              */
  /* ---------------------------------------------------------------- */

  async function openCustomizeOverlay() {
    if (!boardOpen) setBoardOpen(true);
    if (!els.sbCustomizeOverlay) return;
    if (api && typeof api.getCustomizeGuide === 'function') {
      try {
        const res = await api.getCustomizeGuide();
        if (res && res.ok) {
          customizePromptCache = res.prompt || '';
          if (els.custDimList && Array.isArray(res.dimensions)) {
            els.custDimList.textContent = '';
            for (const dim of res.dimensions) {
              const box = document.createElement('div');
              box.className = 'cust-dim';
              const t = document.createElement('div');
              t.className = 'cust-dim-t';
              t.textContent = dim.title;
              const h = document.createElement('div');
              h.className = 'cust-dim-h';
              h.textContent = dim.hint;
              box.appendChild(t);
              box.appendChild(h);
              els.custDimList.appendChild(box);
            }
          }
        }
      } catch {}
    }
    els.sbCustomizeOverlay.classList.remove('hidden');
  }

  syncBoardPinUi();
  if (els.btnBoardPin) {
    els.btnBoardPin.addEventListener('click', (e) => {
      e.stopPropagation();
      boardPinned = !boardPinned;
      try { localStorage.setItem('whale_board_pinned', boardPinned ? '1' : '0'); } catch {}
      syncBoardPinUi();
      playSfx(els.sfxBubbleFlip, 0.45);
      if (boardPinned) {
        clearTimeout(boardTimer);
        boardTimer = null;
      } else {
        armBoardAutoHide();
      }
    });
  }
  if (els.signBoard) {
    els.signBoard.addEventListener('pointerenter', () => {
      boardHovering = true;
      clearTimeout(boardTimer);
      boardTimer = null;
    });
    els.signBoard.addEventListener('pointerleave', () => {
      boardHovering = false;
      armBoardAutoHide(BOARD_LEAVE_HIDE_MS);
    });
    els.signBoard.addEventListener('wheel', () => {
      if (!boardHovering) armBoardAutoHide(BOARD_AUTO_HIDE_MS);
    }, { passive: true });
  }
  if (els.btnDismissOnboard && els.sbOnboardBox) {
    els.btnDismissOnboard.addEventListener('click', () => {
      onboardDismissed = true;
      try { localStorage.setItem('whale_onboard_dismissed', '1'); } catch {}
      els.sbOnboardBox.classList.add('hidden');
    });
  }
  if (els.btnClearDoneSessions) {
    els.btnClearDoneSessions.addEventListener('click', async () => {
      if (api && typeof api.dismissSession === 'function') {
        await api.dismissSession({ mode: 'done_or_stale' });
        refreshBoard(false);
      }
    });
  }
  if (els.bubblePop) {
    els.bubblePop.addEventListener('pointerenter', () => {
      clearTimeout(manualBubbleTimer);
      manualBubbleTimer = null;
    });
    els.bubblePop.addEventListener('pointerleave', () => {
      if (bubbleOpen && !noticeMode) armManualBubbleAutoHide(5000);
    });
  }

  if (els.btnAddWorkspace) {
    els.btnAddWorkspace.addEventListener('click', async () => {
      if (!api || typeof api.addWorkspace !== 'function') return;
      const res = await api.addWorkspace();
      if (res && res.ok) {
        playSfx(els.sfxOrb, 0.5);
        await refreshBoard(true);
      }
    });
  }
  if (els.btnPhoneCard) {
    els.btnPhoneCard.addEventListener('click', async () => {
      if (!api || typeof api.getPhoneCard !== 'function') return;
      const res = await api.getPhoneCard({ workspaceId: activeWorkspaceId });
      if (res && res.ok) {
        playSfx(els.sfxOrb, 0.5);
        const orig = els.btnPhoneCard.textContent;
        els.btnPhoneCard.textContent = '✓ 已复制，粘给AI';
        setTimeout(() => { els.btnPhoneCard.textContent = orig; }, 2200);
      }
    });
  }
  if (els.btnCustomizeClose && els.sbCustomizeOverlay) {
    els.btnCustomizeClose.addEventListener('click', () => {
      els.sbCustomizeOverlay.classList.add('hidden');
    });
  }
  if (els.btnCopyCustomizePrompt) {
    els.btnCopyCustomizePrompt.addEventListener('click', () => {
      if (!customizePromptCache) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(customizePromptCache).catch(() => {});
      }
      playSfx(els.sfxOrb, 0.55);
      els.btnCopyCustomizePrompt.textContent = '✓ 已复制！直接贴给你的本地 AI 吧';
      els.btnCopyCustomizePrompt.classList.add('copied');
      setTimeout(() => {
        els.btnCopyCustomizePrompt.textContent = '一键复制整套改造提示词';
        els.btnCopyCustomizePrompt.classList.remove('copied');
      }, 2200);
    });
  }

  if (api) {
    api.onSettings(applySettings);
    api.onSnapshot(applySnapshot);
    api.onBoardToggle(() => setBoardOpen(!boardOpen));
    if (typeof api.onStationToast === 'function') {
      api.onStationToast((msg) => {
        if (!msg) return;
        if (boardOpen) setBoardOpen(false);
        playSfx(els.sfxOrb, 0.55);
        showNotice({
          agents: [LEAD_AGENT],
          useWorkAvatar: false,
          tag: msg.tag || '☎ 通讯站提示',
          tagTone: 'done',
          text: msg.text || '',
          sub: msg.sub || '',
          durationMs: 12000,
        });
      });
    }
    if (typeof api.onOpenCustomize === 'function') {
      api.onOpenCustomize(() => openCustomizeOverlay());
    }
    if (typeof api.onDialogActive === 'function') {
      api.onDialogActive((isOpen) => {
        nativeDialogOpen = Boolean(isOpen);
        if (nativeDialogOpen) {
          clearTimeout(boardTimer);
          boardTimer = null;
        } else if (boardOpen && !boardHovering) {
          armBoardAutoHide(BOARD_LEAVE_HIDE_MS);
        }
      });
    }
    if (typeof api.onWorkspaceRemoved === 'function') {
      api.onWorkspaceRemoved((removedId) => {
        if (activeWorkspaceId === removedId) activeWorkspaceId = 'all';
        if (boardOpen) refreshBoard(true);
      });
    }
  }

  (async () => {
    try {
      if (api) applySettings(await api.getSettings());
    } catch {}
    initSfxAudio().catch(() => {});
    scheduleHitRegionSync();
    await refreshUsage();
    setInterval(refreshUsage, USAGE_POLL_MS);
    setInterval(pollWorkstationOnly, WS_POLL_MS);
    scheduleNextRandomEvent();
  })();
})();
