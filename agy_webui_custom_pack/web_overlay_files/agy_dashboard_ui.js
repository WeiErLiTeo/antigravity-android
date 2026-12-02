/* Antigravity Mobile Dashboard (v0.9.21 Mobile Rewrite — Direct ConnectRPC)
 * Adapted from ATtacK030130/antigrative-dashboard for Yhoanes Android WebView.
 * - Zero Node sidecar required: calls LanguageServerService + live Redux store snapshot
 * - 100% live host theme variables (--background, --card, --border, --foreground, --primary)
 * - Outer capsule 3-segment strip (Speed / Tokens+Cache / Context) + Full 4-Tab Bottom Sheet
 * - Effective execution-model attribution & pricing (Orchestrator shell vs routed model)
 * - Full Swarm/subagent BFS discovery, disk rehydration, resurrection & two-tier persistent ledger
 */
(function () {
  "use strict";
  if (window.__agyDashboardUiInstalled || window.__agyDashboardUIInstalled) return;
  window.__agyDashboardUiInstalled = true;
  window.__agyDashboardUIInstalled = true;

  var LEGACY_CACHE_KEY = "agyDashV095StatsCache";
  var LEDGER_KEY = "agyDashV0919Ledger";
  var PREF_KEY = "agyDashV096Prefs";
  var STRIP_MODE_KEY = "ag-pulse-strip-mode";
  var QUOTA_CAL_KEY = "agyDashV0919QuotaCal";
  var UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  var ACTIVE_WINDOW_MS = 8 * 86400000;

  /* ============================== i18n ============================== */
  var I18N = {
    zh: {
      title: "上下文与用量面板",
      connecting: "正在连接本地核心…",
      connected: "已连接本地核心",
      noData: "等待首次对话数据",
      noConv: "暂无活跃对话，发送消息后自动统计",
      refresh: "刷新",
      close: "关闭",
      sampledModel: "当前采样模型",
      quotaGroup: "额度分组",
      loadingQuota: "加载额度中…",
      noQuota: "未返回共享额度数据",
      tabSpeed: "速度",
      tabCache: "缓存",
      tabContext: "上下文",
      tabStats: "统计",
      contextShort: "上下文",
      latestSpeed: "最近输出速度",
      sessionAvg: "会话均速",
      ttft: "首字延迟",
      peakSpeed: "峰值速度",
      samples: "次采样",
      streamingTime: "输出耗时",
      modelTime: "模型耗时",
      toolTime: "工具耗时",
      outputDetail: "输出",
      thinkingDetail: "思考",
      basisResponse: "仅正文输出",
      basisAll: "含思考总输出",
      cacheTitle: "Token 与缓存明细",
      hitRate: "命中率",
      cacheRead: "缓存读取",
      cacheMiss: "未缓存输入",
      cacheOutput: "模型输出",
      cacheWrite: "缓存写入",
      taskOwn: "当前主代理",
      taskSubagents: "委托子代理",
      subagentCount: "个子代理",
      subagentModelsBadge: "+{n} 子代理模型",
      contextWindow: "上下文窗口占用",
      used: "已用",
      remaining: "剩余",
      providerRef: "官方上限参考",
      sharedQuota: "共享额度",
      fiveHour: "5 小时额度",
      weekly: "每周额度",
      fiveShort: "5h",
      weekShort: "周",
      resetIn: "重置倒计时",
      resetAt: "重置时间",
      waitingReset: "等待刷新",
      windowUnavailable: "账户未返回此窗口",
      paceIdle: "充裕",
      paceOk: "节奏正常",
      paceFast: "消耗偏快",
      paceRisk: "预计提前耗尽",
      paceProjected: "按当前速率，周期结束预计剩余",
      paceDepleteIn: "按当前速率，预计约",
      paceDepleteSuffix: "后耗尽",
      otherGroups: "其他额度分组（点击切换）",
      statsTitle: "历史用量统计",
      rangeToday: "今日",
      rangeWeek: "近 7 天",
      rangeMonth: "近 30 天",
      scanning: "正在汇总历史对话…",
      scanDone: "已汇总",
      convsUnit: "个对话",
      reqsUnit: "次请求",
      totalTokens: "总 Token",
      byModel: "按模型分布",
      heatmapTitle: "近 28 天活跃度",
      convPicker: "查看对话",
      allConvs: "全部对话",
      convScopeLabel: "仅当前对话",
      tapDateHint: "点日期格查看当日明细",
      currentConv: "当前对话",
      unnamedConv: "未命名对话",
      noStats: "所选时间范围内暂无用量记录",
      styleMinimal: "折线图",
      styleCat: "像素猫",
      tileToday: "今日用量",
      tileWeek: "本周用量",
      tileMonth: "本月用量",
      tileAll: "累计用量",
      granDay: "天",
      granWeek: "周",
      granMonth: "月",
      chartByModel: "按模型统计",
      colModel: "模型",
      colTotal: "总 Token",
      colUncached: "未缓存",
      colCacheRead: "缓读",
      colCacheWrite: "缓写",
      colOutput: "输出",
      tapBarHint: "点柱状图查看明细",
      shortSampleWarn: "最近一次采样不足 1 秒",
      compactions: "上下文压缩",
      compactionsUnit: "次",
      estCapacity: "按近期消耗估算，剩余约",
      secUnit: "秒",
      minUnit: "分",
      hourUnit: "小时",
      dayUnit: "天",
      stripMode: "状态栏模式",
      stripFull: "完整",
      stripMinimal: "极简",
      stripCollapse: "收起为极简状态栏",
      stripExpand: "展开完整状态栏",
      quotaWindowUsage: "周期用量",
      quotaWindowFullRef: "满额约",
      listPerDay: "按日明细",
      listPerWeek: "按周明细",
      listPerMonth: "按月明细",
      listNew: "新增",
      listCache: "缓存读取",
      totalShort: "合计",
      colCacheRate: "缓存率",
      colCost: "换算金额",
      approxCost: "约 ",
      costAllNote: "按实际执行模型官网 API 标价换算",
      costPartialNote: "按实际执行模型官网 API 标价换算（不含暂无标价的模型）",
      noPriceNote: "暂无官网公开标价",
      tierBreakdown: "思考档位明细",
      routedModel: "实际执行模型",
      routedShort: "路由",
      viaShort: "源自",
      viaBreakdown: "编排器路由来源明细",
      routedBreakdown: "实际执行模型明细",
      routedMore: "等 {n} 个来源",
      tapPeriodHint: "点列表项查看当日分布，点表格行展开路由来源与费率",
      unpricedShort: "未收录标价",
      latestSpeedShort: "最新速度",
      sessionAvgShort: "会话平均",
      ttftShort: "首字耗时",
      peakShort: "峰值",
      roundsUnit: "轮",
      stepsUnit: "步",
      basisResponseShort: "正文输出",
      basisAllShort: "总输出",
      scopeProjects: "项目",
      scopeStandalone: "独立对话",
      projectScopeLabel: "按项目",
      statsShort: "统计",
      colTotalShort: "总计",
      colUncachedShort: "未缓",
      colCostShort: "预估",
      speedStyle: "速度样式",
      cacheHit: "命中率",
      loadingConvStats: "正在加载该对话用量…",
      downgradeBadge: "疑似降智路由",
      downgradeShort: "降智",
      jumpToday: "今",
      filterByConv: "按对话筛选",
      expandAllConvs: "展开全部对话（共 {n} 个）",
      collapseConvs: "收起列表",
      listSingleDay: "当日用量明细"
    },
    en: {
      title: "Context & Quota Dashboard",
      connecting: "Connecting to core…",
      connected: "Connected to local core",
      noData: "Waiting for telemetry",
      noConv: "No active conversation yet",
      refresh: "Refresh",
      close: "Close",
      sampledModel: "Sampled model",
      quotaGroup: "Quota group",
      loadingQuota: "Loading quota…",
      noQuota: "No quota data returned",
      tabSpeed: "Speed",
      tabCache: "Cache",
      tabContext: "Context",
      tabStats: "Stats",
      contextShort: "Ctx",
      latestSpeed: "Latest speed",
      sessionAvg: "Session avg",
      ttft: "TTFT",
      peakSpeed: "Peak",
      samples: "samples",
      streamingTime: "Streaming",
      modelTime: "Model",
      toolTime: "Tools",
      outputDetail: "Output",
      thinkingDetail: "Thinking",
      basisResponse: "Response only",
      basisAll: "All output",
      cacheTitle: "Tokens & Cache",
      hitRate: "Hit rate",
      cacheRead: "Cache read",
      cacheMiss: "Uncached input",
      cacheOutput: "Output",
      cacheWrite: "Cache write",
      taskOwn: "Current agent",
      taskSubagents: "Delegated subagents",
      subagentCount: "subagents",
      subagentModelsBadge: "+{n} subagent models",
      contextWindow: "Context window",
      used: "used",
      remaining: "left",
      providerRef: "Provider limit",
      sharedQuota: "Shared quotas",
      fiveHour: "Five-hour quota",
      weekly: "Weekly quota",
      fiveShort: "5h",
      weekShort: "Wk",
      resetIn: "Resets in",
      resetAt: "Resets at",
      waitingReset: "Pending",
      windowUnavailable: "Window not returned",
      paceIdle: "Plenty",
      paceOk: "On pace",
      paceFast: "Fast burn",
      paceRisk: "May exhaust early",
      paceProjected: "Projected remaining at reset:",
      paceDepleteIn: "Est. depletion in",
      paceDepleteSuffix: "",
      otherGroups: "Other quota groups",
      statsTitle: "Usage statistics",
      rangeToday: "Today",
      rangeWeek: "7 days",
      rangeMonth: "30 days",
      scanning: "Scanning conversations…",
      scanDone: "Scanned",
      convsUnit: "chats",
      reqsUnit: "requests",
      totalTokens: "Total tokens",
      byModel: "By model",
      heatmapTitle: "28-day activity",
      convPicker: "Conversation",
      allConvs: "All chats",
      convScopeLabel: "Selected chat",
      tapDateHint: "Tap a date for details",
      currentConv: "Active",
      unnamedConv: "Untitled chat",
      noStats: "No usage records in this range",
      styleMinimal: "Sparkline",
      styleCat: "Pixel Cat",
      tileToday: "Today",
      tileWeek: "This week",
      tileMonth: "This month",
      tileAll: "All time",
      granDay: "Day",
      granWeek: "Week",
      granMonth: "Month",
      chartByModel: "Usage by model",
      colModel: "Model",
      colTotal: "Total",
      colUncached: "Uncached",
      colCacheRead: "Read",
      colCacheWrite: "Write",
      colOutput: "Output",
      tapBarHint: "Tap a bar for details",
      shortSampleWarn: "Latest sample under 1s",
      compactions: "Compactions",
      compactionsUnit: "",
      estCapacity: "Est. remaining capacity:",
      secUnit: "s",
      minUnit: "m",
      hourUnit: "h",
      dayUnit: "d",
      stripMode: "Status bar",
      stripFull: "Full",
      stripMinimal: "Minimal",
      stripCollapse: "Collapse to minimal bar",
      stripExpand: "Expand full bar",
      quotaWindowUsage: "Window usage",
      quotaWindowFullRef: "Est. full ≈",
      listPerDay: "Daily breakdown",
      listPerWeek: "Weekly breakdown",
      listPerMonth: "Monthly breakdown",
      listNew: "New",
      listCache: "Cache read",
      totalShort: "Total",
      colCacheRate: "Cache hit",
      colCost: "Est. cost",
      approxCost: "≈ ",
      costAllNote: "Estimated at actual execution model API list prices",
      costPartialNote: "Estimated at actual execution model API list prices (excluding unpriced models)",
      noPriceNote: "No official list price available",
      tierBreakdown: "Thinking tier breakdown",
      routedModel: "Execution model",
      routedShort: "routed",
      viaShort: "via",
      viaBreakdown: "Orchestrator routing sources",
      routedBreakdown: "Execution model breakdown",
      routedMore: "+{n} more",
      tapPeriodHint: "Tap a row for breakdown, routing sources, and pricing",
      unpricedShort: "Unpriced",
      latestSpeedShort: "Latest speed",
      sessionAvgShort: "Session avg",
      ttftShort: "TTFT",
      peakShort: "Peak",
      roundsUnit: "turns",
      stepsUnit: "steps",
      basisResponseShort: "Response",
      basisAllShort: "All output",
      scopeProjects: "Projects",
      scopeStandalone: "Standalone",
      projectScopeLabel: "Project",
      statsShort: "Stats",
      colTotalShort: "Total",
      colUncachedShort: "Miss",
      colCostShort: "Est.",
      speedStyle: "Speed style",
      cacheHit: "Hit",
      loadingConvStats: "Loading conversation usage…",
      downgradeBadge: "Downgraded route",
      downgradeShort: "Downgraded",
      jumpToday: "Today",
      filterByConv: "Filter by conversation",
      expandAllConvs: "Show all chats ({n})",
      collapseConvs: "Show less",
      listSingleDay: "Daily summary"
    }
  };

  function getLang() {
    try {
      if (window.__agyI18n && typeof window.__agyI18n.getLanguage === "function") {
        var l = window.__agyI18n.getLanguage();
        if (I18N[l]) return l;
      }
    } catch (_) {}
    var nav = (navigator.language || "zh").toLowerCase();
    if (nav.indexOf("zh") === 0) return "zh";
    return "en";
  }

  function tr(key) {
    var dict = I18N[getLang()] || I18N.zh;
    return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
  }

  /* ============================== Prefs & Storage ============================== */
  function loadPrefs() {
    var out = { tab: "context", groupId: "", speedStyle: "cat", range: "week", chartPeriod: "day", stripMode: "full" };
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          if (p.tab) out.tab = p.tab;
          if (p.groupId !== undefined) out.groupId = p.groupId;
          if (p.speedStyle) out.speedStyle = p.speedStyle;
          if (p.range) out.range = p.range;
          if (p.chartPeriod) out.chartPeriod = p.chartPeriod;
          if (p.stripMode === "minimal" || p.stripMode === "full") out.stripMode = p.stripMode;
        }
      }
      var sm = localStorage.getItem(STRIP_MODE_KEY);
      if (sm === "minimal" || sm === "full") out.stripMode = sm;
    } catch (_) {}
    return out;
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({
        tab: state.activeTab,
        groupId: state.selectedGroupId,
        speedStyle: state.speedStyle,
        range: state.statsRange,
        chartPeriod: state.chartPeriod,
        stripMode: state.stripMode
      }));
      localStorage.setItem(STRIP_MODE_KEY, state.stripMode === "minimal" ? "minimal" : "full");
    } catch (_) {}
  }

  function emptyLedger() {
    return {
      v: 3,
      active: {},
      archived: {
        daily: {},
        recent8d: [],
        cids: {}
      },
      meta: {
        convs: [],
        projects: []
      }
    };
  }

  function expandCompactRecords(strTbl, rows) {
    if (!Array.isArray(rows)) return [];
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      if (Array.isArray(x)) {
        var rec = {
          ts: (Number(x[0]) || 0) * 1000,
          model: (strTbl && strTbl[x[1]]) || "Unknown",
          uncached: Number(x[4]) || 0,
          cached: Number(x[5]) || 0,
          cacheWrite: Number(x[6]) || 0,
          output: Number(x[7]) || 0
        };
        var sh = (strTbl && x[2] >= 0) ? (strTbl[x[2]] || "") : "";
        var trVal = (strTbl && x[3] >= 0) ? (strTbl[x[3]] || "") : "";
        if (sh) rec.shell = sh;
        if (trVal) rec.tier = trVal;
        if (x[8]) rec.rid = String(x[8]);
        out.push(rec);
      } else if (x && typeof x === "object") {
        out.push(x);
      }
    }
    return out;
  }

  function compactRecords(records, strMap, strTbl) {
    var intern = function (s) {
      if (!s) return -1;
      var key = String(s);
      if (Object.prototype.hasOwnProperty.call(strMap, key)) return strMap[key];
      var idx = strTbl.length;
      strTbl.push(key);
      strMap[key] = idx;
      return idx;
    };
    var out = [];
    if (!Array.isArray(records)) return out;
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (!r || typeof r !== "object") continue;
      var row = [
        Math.round((Number(r.ts) || 0) / 1000),
        intern(r.model || "Unknown"),
        intern(r.shell || ""),
        intern(r.tier || ""),
        Math.round(Number(r.uncached) || 0),
        Math.round(Number(r.cached) || 0),
        Math.round(Number(r.cacheWrite) || 0),
        Math.round(Number(r.output) || 0)
      ];
      if (r.rid) row.push(String(r.rid));
      out.push(row);
    }
    return out;
  }

  function loadLedger() {
    var ledger = emptyLedger();
    try {
      var raw = localStorage.getItem(LEDGER_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          var strTbl = Array.isArray(p.s) ? p.s : null;
          var act = (p.active && typeof p.active === "object") ? p.active : {};
          Object.keys(act).forEach(function (cid) {
            var e = act[cid];
            if (!e || typeof e !== "object") return;
            ledger.active[cid] = {
              v: Number(e.v || 3),
              modifiedMs: Number(e.m !== undefined ? e.m : (e.modifiedMs || 0)),
              stepCount: Number(e.sc !== undefined ? e.sc : (e.stepCount || 0)),
              rootId: e.r || e.rootId || "",
              records: expandCompactRecords(strTbl, e.recs || e.records)
            };
          });
          if (p.archived && typeof p.archived === "object") {
            if (p.archived.daily && typeof p.archived.daily === "object") ledger.archived.daily = p.archived.daily;
            if (Array.isArray(p.archived.recent8d)) {
              ledger.archived.recent8d = expandCompactRecords(strTbl, p.archived.recent8d);
            }
            if (p.archived.cids && typeof p.archived.cids === "object") ledger.archived.cids = p.archived.cids;
          }
          if (p.meta && typeof p.meta === "object") {
            if (Array.isArray(p.meta.convs)) ledger.meta.convs = p.meta.convs;
            if (Array.isArray(p.meta.projects)) ledger.meta.projects = p.meta.projects;
          }
          return ledger;
        }
      }
    } catch (_) {}

    // One-time migration from legacy agyDashV095StatsCache (keeps historical stats intact)
    try {
      var legRaw = localStorage.getItem(LEGACY_CACHE_KEY);
      if (legRaw) {
        var leg = JSON.parse(legRaw);
        if (leg && typeof leg === "object") {
          Object.keys(leg).forEach(function (cid) {
            var e = leg[cid];
            if (!e || !Array.isArray(e.records) || !e.records.length) return;
            var migrated = [];
            for (var i = 0; i < e.records.length; i++) {
              var r = e.records[i];
              if (!r || typeof r !== "object") continue;
              var routedClean = r.routedModel ? String(r.routedModel).trim() : "";
              var baseClean = r.model ? String(r.model).trim() : "Unknown";
              var isDiff = !!(routedClean && routedClean.toLowerCase() !== baseClean.toLowerCase());
              migrated.push({
                ts: Number(r.ts) || Number(e.modifiedMs) || 0,
                model: isDiff ? routedClean : baseClean,
                shell: isDiff ? baseClean : "",
                tier: r.tier || "",
                uncached: Number(r.uncached) || 0,
                cached: Number(r.cached) || 0,
                cacheWrite: Number(r.cacheWrite) || 0,
                output: Number(r.output) || 0
              });
            }
            ledger.active[cid] = {
              v: 2, // triggers gentle re-scan for rid & stepCount while showing data immediately
              modifiedMs: Number(e.modifiedMs) || 0,
              stepCount: 0,
              rootId: "",
              records: migrated
            };
          });
        }
      }
    } catch (_) {}
    return ledger;
  }

  function foldRecordIntoArchivedDaily(ledger, r, fallbackMs, registry) {
    var ts = Number(r.ts) || Number(fallbackMs) || 0;
    if (!ts) return;
    var u = Number(r.uncached) || 0;
    var cr = Number(r.cached) || 0;
    var cw = Number(r.cacheWrite) || 0;
    var o = Number(r.output) || 0;
    var tot = u + cr + cw + o;
    if (tot <= 0) return;
    var dk = fmtYmd(new Date(ts));
    var effRaw = (r.model || "Unknown");
    var resolved = resolveModelTier(effRaw, registry);
    var tk = r.tier || resolved.tier || "";
    var mk = tk ? (resolved.key + "::" + tk.toLowerCase()) : resolved.key;
    if (!ledger.archived.daily[dk]) ledger.archived.daily[dk] = {};
    var dayMap = ledger.archived.daily[dk];
    if (!dayMap[mk]) {
      dayMap[mk] = {
        total: 0, uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, reqs: 0,
        cost: 0, priced: false, unpriced: false,
        display: resolved.name, fullName: resolved.fullName, baseKey: resolved.key, tier: tk,
        via: {}
      };
    }
    var dm = dayMap[mk];
    dm.total += tot;
    dm.uncached += u;
    dm.cacheRead += cr;
    dm.cacheWrite += cw;
    dm.output += o;
    dm.reqs += 1;
    var p = modelPrice(resolved.key, dk);
    var c = tokenCost({ uncached: u, cacheRead: cr, cacheWrite: cw, output: o, reqs: 1 }, p);
    if (c !== null) {
      dm.cost += c;
      dm.priced = true;
    } else {
      dm.unpriced = true;
    }
    if (r.shell && !sameBaseModel(r.shell, effRaw)) {
      var shParsed = parseModelBase(r.shell);
      var shLabel = shParsed.name + (shParsed.tier ? (" (" + formatTierText(shParsed.tier) + ")") : "");
      if (!dm.via) dm.via = {};
      if (!dm.via[shLabel]) dm.via[shLabel] = { total: 0, reqs: 0, cost: 0, priced: false };
      dm.via[shLabel].total += tot;
      dm.via[shLabel].reqs += 1;
      if (c !== null) {
        dm.via[shLabel].cost += c;
        dm.via[shLabel].priced = true;
      }
    }
  }

  function unfoldRecordFromArchivedDaily(ledger, r, fallbackMs, registry) {
    if (!ledger || !ledger.archived || !ledger.archived.daily) return;
    var ts = Number(r.ts) || Number(fallbackMs) || 0;
    if (!ts) return;
    var u = Number(r.uncached) || 0;
    var cr = Number(r.cached) || 0;
    var cw = Number(r.cacheWrite) || 0;
    var o = Number(r.output) || 0;
    var tot = u + cr + cw + o;
    if (tot <= 0) return;
    var dk = fmtYmd(new Date(ts));
    var dayMap = ledger.archived.daily[dk];
    if (!dayMap || typeof dayMap !== "object") return;
    var effRaw = (r.model || "Unknown");
    var resolved = resolveModelTier(effRaw, registry);
    var tk = r.tier || resolved.tier || "";
    var mk = tk ? (resolved.key + "::" + tk.toLowerCase()) : resolved.key;
    var dm = dayMap[mk];
    if (!dm) return;
    dm.total = Math.max(0, (dm.total || 0) - tot);
    dm.uncached = Math.max(0, (dm.uncached || 0) - u);
    dm.cacheRead = Math.max(0, (dm.cacheRead || 0) - cr);
    dm.cacheWrite = Math.max(0, (dm.cacheWrite || 0) - cw);
    dm.output = Math.max(0, (dm.output || 0) - o);
    dm.reqs = Math.max(0, (dm.reqs || 0) - 1);
    var p = modelPrice(resolved.key, dk);
    var c = tokenCost({ uncached: u, cacheRead: cr, cacheWrite: cw, output: o, reqs: 1 }, p);
    if (c !== null && typeof dm.cost === "number") {
      dm.cost = Math.max(0, dm.cost - c);
    }
    if (r.shell && !sameBaseModel(r.shell, effRaw) && dm.via) {
      var shParsed = parseModelBase(r.shell);
      var shLabel = shParsed.name + (shParsed.tier ? (" (" + formatTierText(shParsed.tier) + ")") : "");
      if (dm.via[shLabel]) {
        dm.via[shLabel].total = Math.max(0, (dm.via[shLabel].total || 0) - tot);
        dm.via[shLabel].reqs = Math.max(0, (dm.via[shLabel].reqs || 0) - 1);
        if (c !== null && typeof dm.via[shLabel].cost === "number") {
          dm.via[shLabel].cost = Math.max(0, dm.via[shLabel].cost - c);
        }
        if (dm.via[shLabel].total <= 0 || dm.via[shLabel].reqs <= 0) {
          delete dm.via[shLabel];
        }
      }
    }
    if (dm.total <= 0 || dm.reqs <= 0) {
      delete dayMap[mk];
    }
    if (!Object.keys(dayMap).length) {
      delete ledger.archived.daily[dk];
    }
  }

  function resurrectArchivedConversation(cid, records, fallbackMs) {
    var ledger = state.ledger;
    if (!ledger || !ledger.archived || !ledger.archived.cids) return false;
    var archivedTs = Number(ledger.archived.cids[cid] || 0);
    if (!archivedTs) return false;
    var recs = Array.isArray(records) ? records : [];
    if (recs.length) {
      var rawNames = [];
      for (var i = 0; i < recs.length; i++) {
        rawNames.push(recs[i].model || "Unknown");
        if (recs[i].shell) rawNames.push(recs[i].shell);
      }
      var reg = buildModelRegistry(rawNames);
      var seenRid = Object.create(null);
      var removedRids = Object.create(null);
      var noRidSigs = Object.create(null);
      for (var j = 0; j < recs.length; j++) {
        var r = recs[j];
        if (!r) continue;
        var rTs = Number(r.ts) || Number(fallbackMs) || 0;
        if (rTs > archivedTs + 60000) continue;
        if (r.rid) {
          if (seenRid[r.rid]) continue;
          seenRid[r.rid] = true;
          removedRids[r.rid] = true;
        } else {
          var sig = rTs + "|" + (r.model || "") + "|" + (r.uncached || 0) + "|" + (r.cached || 0) + "|" + (r.output || 0);
          noRidSigs[sig] = (noRidSigs[sig] || 0) + 1;
        }
        unfoldRecordFromArchivedDaily(ledger, r, fallbackMs, reg);
      }
      if (Array.isArray(ledger.archived.recent8d) && ledger.archived.recent8d.length) {
        var kept = [];
        for (var k = 0; k < ledger.archived.recent8d.length; k++) {
          var ar = ledger.archived.recent8d[k];
          if (!ar) continue;
          if (ar.rid && removedRids[ar.rid]) continue;
          if (!ar.rid) {
            var aSig = (Number(ar.ts) || 0) + "|" + (ar.model || "") + "|" + (ar.uncached || 0) + "|" + (ar.cached || 0) + "|" + (ar.output || 0);
            if (noRidSigs[aSig] > 0) {
              noRidSigs[aSig]--;
              continue;
            }
          }
          kept.push(ar);
        }
        ledger.archived.recent8d = kept;
      }
    }
    delete ledger.archived.cids[cid];
    return true;
  }

  function archiveConversation(cid, keepInRecent8d) {
    var ledger = state.ledger;
    var entry = ledger.active[cid];
    if (!entry) return false;
    var recs = Array.isArray(entry.records) ? entry.records : [];
    var now = Date.now();
    var cutoff = now - ACTIVE_WINDOW_MS;
    if (recs.length) {
      var rawNames = [];
      for (var i = 0; i < recs.length; i++) {
        rawNames.push(recs[i].model || "Unknown");
        if (recs[i].shell) rawNames.push(recs[i].shell);
      }
      var reg = buildModelRegistry(rawNames);
      // Skip any rid already folded in archived.recent8d OR still live in another active trajectory
      var skipRids = Object.create(null);
      for (var ei = 0; ei < ledger.archived.recent8d.length; ei++) {
        if (ledger.archived.recent8d[ei].rid) skipRids[ledger.archived.recent8d[ei].rid] = true;
      }
      var otherCids = Object.keys(ledger.active);
      for (var oi = 0; oi < otherCids.length; oi++) {
        var ocid = otherCids[oi];
        if (ocid === cid) continue;
        var oe = ledger.active[ocid];
        if (!oe || !Array.isArray(oe.records)) continue;
        for (var ori = 0; ori < oe.records.length; ori++) {
          if (oe.records[ori] && oe.records[ori].rid) skipRids[oe.records[ori].rid] = true;
        }
      }
      for (var j = 0; j < recs.length; j++) {
        var r = recs[j];
        if (r.rid) {
          if (skipRids[r.rid]) continue;
          skipRids[r.rid] = true;
        }
        foldRecordIntoArchivedDaily(ledger, r, entry.modifiedMs, reg);
        var ts = Number(r.ts) || Number(entry.modifiedMs) || 0;
        if (keepInRecent8d && ts >= cutoff) {
          ledger.archived.recent8d.push({
            ts: ts,
            model: r.model || "Unknown",
            shell: r.shell || "",
            tier: r.tier || "",
            uncached: Number(r.uncached) || 0,
            cached: Number(r.cached) || 0,
            cacheWrite: Number(r.cacheWrite) || 0,
            output: Number(r.output) || 0,
            rid: r.rid || ""
          });
        }
      }
    }
    ledger.archived.cids[cid] = Math.max(Number(ledger.archived.cids[cid] || 0), Number(entry.modifiedMs || Date.now()));
    delete ledger.active[cid];
    return true;
  }

  function compactLedgerAge(maxAgeMs, protectCid) {
    var ledger = state.ledger;
    var now = Date.now();
    var cutoff = now - maxAgeMs;
    var changed = false;
    // Prune expired items from archived.recent8d (already folded in archived.daily)
    if (ledger.archived.recent8d.length) {
      var recCutoff = now - ACTIVE_WINDOW_MS;
      var kept = [];
      for (var i = 0; i < ledger.archived.recent8d.length; i++) {
        if ((Number(ledger.archived.recent8d[i].ts) || 0) >= recCutoff) kept.push(ledger.archived.recent8d[i]);
      }
      if (kept.length !== ledger.archived.recent8d.length) {
        ledger.archived.recent8d = kept;
        changed = true;
      }
    }
    // Roll up aged active entries into archived.daily so localStorage stays compact
    var cids = Object.keys(ledger.active);
    for (var j = 0; j < cids.length; j++) {
      var cid = cids[j];
      if (protectCid && (cid === protectCid || ledger.active[cid].rootId === protectCid)) continue;
      var mod = Number(ledger.active[cid].modifiedMs || 0);
      if (mod > 0 && mod < cutoff) {
        archiveConversation(cid, maxAgeMs < ACTIVE_WINDOW_MS);
        changed = true;
      }
    }
    // Cap archived.cids dictionary to 1000 newest entries to prevent unbounded growth
    var acKeys = Object.keys(ledger.archived.cids);
    if (acKeys.length > 1000) {
      acKeys.sort(function (a, b) { return (ledger.archived.cids[b] || 0) - (ledger.archived.cids[a] || 0); });
      var nextCids = {};
      for (var k = 0; k < 800; k++) nextCids[acKeys[k]] = ledger.archived.cids[acKeys[k]];
      ledger.archived.cids = nextCids;
      changed = true;
    }
    return changed;
  }

  var statsCacheDirty = false;
  var statsCacheFlushTimer = 0;

  function serializeLedger(ledger) {
    var strMap = Object.create(null);
    var strTbl = [];
    var actOut = {};
    var cids = Object.keys(ledger.active);
    for (var i = 0; i < cids.length; i++) {
      var cid = cids[i];
      var e = ledger.active[cid];
      if (!e || !Array.isArray(e.records) || !e.records.length) continue;
      var item = {
        v: e.v || 3,
        m: e.modifiedMs || 0,
        sc: e.stepCount || 0,
        recs: compactRecords(e.records, strMap, strTbl)
      };
      if (e.rootId) item.r = e.rootId;
      actOut[cid] = item;
    }
    return JSON.stringify({
      v: 3,
      s: strTbl,
      active: actOut,
      archived: {
        daily: ledger.archived.daily,
        recent8d: compactRecords(ledger.archived.recent8d, strMap, strTbl),
        cids: ledger.archived.cids
      },
      meta: ledger.meta || { convs: [], projects: [] }
    });
  }

  function saveLedger(ledger) {
    var curCid = state.selectedConvId || (state.metrics && state.metrics.conversationId) || "";
    try {
      compactLedgerAge(ACTIVE_WINDOW_MS, curCid);
    } catch (_) {}
    try {
      localStorage.setItem(LEDGER_KEY, serializeLedger(ledger));
    } catch (_) {
      // QuotaExceededError recovery: aggressively fold >2d active entries into daily rollup and retry once
      try {
        compactLedgerAge(2 * 86400000, curCid);
        localStorage.setItem(LEDGER_KEY, serializeLedger(ledger));
      } catch (__) {}
    }
  }

  function flushStatsCacheNow() {
    if (statsCacheFlushTimer) {
      clearTimeout(statsCacheFlushTimer);
      statsCacheFlushTimer = 0;
    }
    if (!statsCacheDirty) return;
    statsCacheDirty = false;
    saveLedger(state.ledger);
  }

  function scheduleSaveStatsCache(delayMs) {
    statsCacheDirty = true;
    if (statsCacheFlushTimer) return;
    var wait = typeof delayMs === "number" ? delayMs : 1500;
    statsCacheFlushTimer = setTimeout(function () {
      statsCacheFlushTimer = 0;
      if (!statsCacheDirty) return;
      if (window.__agyTypingActive) {
        scheduleSaveStatsCache(800);
        return;
      }
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(function () {
          flushStatsCacheNow();
        }, { timeout: 2000 });
      } else {
        flushStatsCacheNow();
      }
    }, wait);
  }

  /* ============================== Formatting ============================== */
  function fmtPct(frac, digits) {
    if (typeof frac !== "number" || !isFinite(frac)) return "—";
    return (frac * 100).toFixed(digits === undefined ? 1 : digits) + "%";
  }

  function fmtRate(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    return n >= 1000 ? n.toFixed(0) : n.toFixed(1);
  }

  function parseProtoTimeMs(val) {
    if (!val) return 0;
    if (typeof val === "number") return isFinite(val) ? val : 0;
    if (typeof val === "string") {
      var parsed = Date.parse(val);
      return isFinite(parsed) ? parsed : 0;
    }
    if (typeof val === "object" && (val.seconds !== undefined || val.nanos !== undefined)) {
      var sec = Number(val.seconds || 0);
      var nanos = Number(val.nanos || 0);
      if (isFinite(sec)) return Math.round(sec * 1000 + (isFinite(nanos) ? nanos / 1e6 : 0));
    }
    return 0;
  }

  function fmtCompact(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K";
    return String(Math.round(n));
  }

  function fmtInt(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    try { return Math.round(n).toLocaleString("en-US"); } catch (_) { return String(Math.round(n)); }
  }

  /* v0.9.15 compact 3-significant-digit table formatting & USD formatting */
  var SCALE_UNITS = ["K", "M", "B", "T"];
  function sig3(n) {
    var i = Math.min(SCALE_UNITS.length - 1, Math.max(0, Math.floor(Math.log10(n) / 3) - 1));
    for (;;) {
      var val = n / Math.pow(10, 3 * (i + 1));
      var text = val.toPrecision(3);
      if (Number(text) >= 1000 && i < SCALE_UNITS.length - 1) { i++; continue; }
      if (Number(text) < 1 && i > 0) { i--; continue; }
      return (text.indexOf("e") !== -1 ? Number(text).toFixed(0) : text) + SCALE_UNITS[i];
    }
  }
  function shortNum(n) {
    var v = Number(n || 0);
    if (!isFinite(v)) return "—";
    var sign = v < 0 ? "-" : "";
    v = Math.abs(v);
    return sign + (Math.round(v) < 1e3 ? fmtInt(Math.round(v)) : sig3(v));
  }
  function fmtUsd(v) {
    if (v === null || v === undefined || !isFinite(v)) return "—";
    if (v === 0) return "$0.00";
    if (v < 0.01) return "$" + v.toFixed(3);
    try {
      return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } catch (_) {
      return "$" + v.toFixed(2);
    }
  }
  function shortUsd(v) {
    if (v === null || v === undefined || !isFinite(v)) return "—";
    return Math.round(Math.abs(v) * 100) < 1e5 ? fmtUsd(v) : (v < 0 ? "-$" : "$") + sig3(Math.abs(v));
  }

  function fmtElapsed(sec) {
    if (typeof sec !== "number" || !isFinite(sec)) return "—";
    if (sec < 60) return sec.toFixed(sec < 10 ? 2 : 1) + " " + tr("secUnit");
    var w = Math.round(sec);
    var h = Math.floor(w / 3600);
    var m = Math.floor((w % 3600) / 60);
    var s = w % 60;
    return (h ? h + tr("hourUnit") : "") + m + tr("minUnit") + s + tr("secUnit");
  }

  function fmtCountdown(resetAt, compact) {
    var end = Date.parse(resetAt);
    if (!isFinite(end)) return "—";
    var now = Date.now();
    if (end <= now) return tr("waitingReset");
    var left = Math.ceil((end - now) / 1000);
    var d = Math.floor(left / 86400);
    var h = Math.floor((left % 86400) / 3600);
    var m = Math.floor((left % 3600) / 60);
    var s = left % 60;
    var pad = function (x) { return x < 10 ? "0" + x : String(x); };
    return (d ? d + tr("dayUnit") + " " : "") + pad(h) + ":" + pad(m) + (compact && d ? "" : ":" + pad(s));
  }

  function fmtResetDate(resetAt) {
    var d = new Date(resetAt);
    if (!isFinite(d.getTime())) return "—";
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    var hh = String(d.getHours()).padStart(2, "0");
    var mi = String(d.getMinutes()).padStart(2, "0");
    return mm + "-" + dd + " " + hh + ":" + mi;
  }

  function quotaColor(remaining) {
    if (typeof remaining !== "number" || !isFinite(remaining)) return "var(--muted-foreground, #888)";
    if (remaining >= 0.7) return "#22c55e";
    if (remaining >= 0.3) return "#f59e0b";
    return "#ef4444";
  }

  function contextColor(usedFraction) {
    if (typeof usedFraction !== "number" || !isFinite(usedFraction)) return "var(--primary, #3b82f6)";
    if (usedFraction >= 0.85) return "#ef4444";
    if (usedFraction >= 0.70) return "#f59e0b";
    return "var(--primary, #3b82f6)";
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ============================== v0.9.5 Metrics Engine ============================== */
  var MODEL_ALIASES = {
    model_placeholder_m669: "Gemini 4 Hydrogen (Worker)",
    model_placeholder_m525: "Gemini 4 Hydrogen (Low)",
    model_placeholder_m526: "Gemini 4 Hydrogen (Medium)",
    model_placeholder_m527: "Gemini 4 Hydrogen (High)",
    model_placeholder_m528: "Gemini 4 Hydrogen (XHigh)",
    model_placeholder_m667: "Gemini 4 Carbon (Orchestrator)",
    model_placeholder_m681: "Gemini 4 Argon (Orchestrator)",
    model_placeholder_m535: "Gemini 4 Neon",
    model_placeholder_m536: "Gemini 4 Neon (High)",
    model_placeholder_m537: "Gemini 4 Neon (Orchestrator)",
    model_placeholder_m417: "Gemini 4 Argon (Low)",
    model_placeholder_m418: "Gemini 4 Argon (Medium)",
    model_placeholder_m419: "Gemini 4 Argon (High)",
    model_placeholder_m427: "Gemini 4 Argon",
    model_placeholder_m318: "Gemini 3.8 Flash (High)",
    model_placeholder_m319: "Gemini 3.8 Flash (Medium)",
    model_placeholder_m320: "Gemini 3.8 Flash (Low)",
    model_placeholder_m35: "Claude Sonnet 4.6 (Thinking)",
    model_placeholder_m26: "Claude Opus 4.6 (Thinking)",
    model_openai_gpt_oss_120b_medium: "GPT-OSS 120B (Medium)"
  };

  function learnModelAliasesFromUserStatus(userResp) {
    try {
      var us = userResp && userResp.userStatus;
      var cfgData = us && us.cascadeModelConfigData;
      var pools = [];
      if (cfgData && Array.isArray(cfgData.clientModelConfigs)) pools.push(cfgData.clientModelConfigs);
      if (cfgData && Array.isArray(cfgData.orchestratorModelConfigs)) pools.push(cfgData.orchestratorModelConfigs);
      if (cfgData && Array.isArray(cfgData.availableModels)) pools.push(cfgData.availableModels);
      if (cfgData && cfgData.defaultOverrideModelConfig && typeof cfgData.defaultOverrideModelConfig === "object") {
        pools.push([cfgData.defaultOverrideModelConfig]);
      }
      for (var p = 0; p < pools.length; p++) {
        var list = pools[p];
        for (var i = 0; i < list.length; i++) {
          var item = list[i];
          if (!item || typeof item !== "object") continue;
          var lbl = String(item.label || item.displayName || "").trim();
          if (!lbl) continue;
          var ma = item.modelOrAlias;
          var keys = [];
          if (typeof ma === "string") keys.push(ma);
          else if (ma && typeof ma === "object") {
            if (typeof ma.model === "string") keys.push(ma.model);
            if (typeof ma.alias === "string") keys.push(ma.alias);
          }
          if (typeof item.modelId === "string") keys.push(item.modelId);
          if (typeof item.model === "string") keys.push(item.model);
          for (var k = 0; k < keys.length; k++) {
            var rawKey = String(keys[k] || "").trim().toLowerCase();
            if (rawKey && !/^(?:model_placeholder_m|model\s+m)\d+$/i.test(lbl)) {
              MODEL_ALIASES[rawKey] = lbl;
            }
          }
        }
      }
    } catch (_) {}
  }

  function formatModelName(model) {
    if (typeof model !== "string") return "";
    var name = model.replace(/[\x00-\x1f\x7f]/g, "").trim();
    if (!name) return "";
    name = name.replace(/^(?:projects\/[^/]+\/locations\/[^/]+\/)?publishers\/[^/]+\/models\//i, "");
    name = name.replace(/^models\//i, "");
    if (name.indexOf("__agyr__") === 0) {
      if (typeof window.__agyDashboardModelName === "function") {
        try { return window.__agyDashboardModelName(name); } catch (_) {}
      }
      if (typeof window.__agyDisplayModelName === "function") {
        try { return window.__agyDisplayModelName(name); } catch (_) {}
      }
      name = name.replace(/^__agyr__[^_]*__/, "");
    }
    var low = name.toLowerCase();
    // Normalize cached "Model M532" / "隐藏路由 (M532)" back to canonical key for alias lookup
    var cachedPh = low.match(/^(?:model\s+|隐藏路由\s*\(|hidden\s+route\s*\()(m\d+)\)?$/i);
    if (cachedPh) {
      low = "model_placeholder_" + cachedPh[1].toLowerCase();
    }
    if (MODEL_ALIASES[low]) return MODEL_ALIASES[low];
    var ph = low.match(/^model_placeholder_(m\d+)$/);
    if (ph) {
      var code = ph[1].toUpperCase();
      return (getLang() === "zh" ? "隐藏路由 (" : "Hidden Route (") + code + ")";
    }
    var norm = low.replace(/(\d)[._-](\d)/g, "$1.$2").replace(/[\s()_]+/g, "-").replace(/-+$/, "");
    var wm = norm.match(/^gemini-(?:4(?:\.0)?-)?(flash|hydrogen|neon|carbon|argon)-worker(?:-agy)?$/);
    if (wm) {
      var wBase = wm[1] === "flash" ? "Hydrogen" : (wm[1][0].toUpperCase() + wm[1].slice(1));
      return "Gemini 4 " + wBase + " (Worker)";
    }
    var m = norm.match(/^gemini-4(?:\.0)?-(neon|hydrogen|carbon|argon(?:-trial)?)(?:-(n|minimal|low|medium|high|xhigh|max|orchestrator|worker))?$/);
    if (m) {
      var codeLbl = m[1].split("-").map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join(" ");
      var tSuffix = m[2] && m[2] !== "n"
        ? " (" + (m[2] === "xhigh" ? "XHigh" : (m[2][0].toUpperCase() + m[2].slice(1))) + ")"
        : "";
      return "Gemini 4 " + codeLbl + tSuffix;
    }
    m = norm.match(/^gemini-3\.8-flash(?:-(n|minimal|low|medium|high|xhigh|max))?$/);
    if (m) return "Gemini 3.8 Flash" + (m[1] && m[1] !== "n" ? " (" + (m[1] === "xhigh" ? "XHigh" : (m[1][0].toUpperCase() + m[1].slice(1))) + ")" : "");
    m = norm.match(/^claude-(sonnet|opus|haiku)-(4\.5|4\.6|5\.5)(?:-(thinking|minimal|low|medium|high|xhigh|max))?(?:-\d{8})?$/);
    if (m) return "Claude " + m[1][0].toUpperCase() + m[1].slice(1) + " " + m[2] + (m[3] ? " (" + (m[3] === "xhigh" ? "XHigh" : (m[3][0].toUpperCase() + m[3].slice(1))) + ")" : "");
    m = norm.match(/^gpt-oss-120b(?:-(minimal|low|medium|high|xhigh|max))?$/);
    if (m) return "GPT-OSS 120B" + (m[1] ? " (" + (m[1] === "xhigh" ? "XHigh" : (m[1][0].toUpperCase() + m[1].slice(1))) + ")" : "");
    return name;
  }
  window.__agyFormatModelName = formatModelName;

  function normalizeThinkingLevel(val) {
    if (val === null || val === undefined) return "";
    var s = String(val).trim();
    if (!s || s === "0") return "";
    var up = s.toUpperCase().replace(/^THINKING_LEVEL_/, "").replace(/^REASONING_EFFORT_/, "");
    if (up === "UNSPECIFIED" || up === "MODEL_DEFAULT" || up === "DEFAULT" || up === "NONE" || up === "OFF") return "";
    if (up === "MINIMAL" || up === "MIN") return "Minimal";
    if (up === "LOW") return "Low";
    if (up === "MEDIUM" || up === "MED") return "Medium";
    if (up === "HIGH") return "High";
    if (up === "XHIGH" || up === "EXTRA_HIGH" || up === "EXTRA HIGH" || up === "VERY_HIGH") return "XHigh";
    if (up === "MAX" || up === "MAXIMUM") return "Max";
    if (up === "THINKING") return "Thinking";
    return "";
  }

  function cleanRoutedName(raw) {
    if (!raw || typeof raw !== "string") return "";
    var s = raw.replace(/[\x00-\x1f\x7f]/g, "").trim();
    if (!s || /^MODEL_UNSPECIFIED$/i.test(s) || /^unknown$/i.test(s)) return "";
    return formatModelName(s);
  }

  function modelTierRank(name) {
    var s = formatModelName(String(name || "")).toLowerCase();
    if (!s) return 0;
    if (/\bworker\b|hydrogen|flash|haiku|\bmini\b|\blite\b|\bnano\b/.test(s)) return 1;
    if (/carbon|argon|opus|gpt-5|\bo3\b|\bo1\b|\bpro\b/.test(s)) return 3;
    if (/neon|sonnet|gpt-4o|gpt-oss-120b/.test(s)) return 2;
    return 0;
  }

  function classifyRouteStatus(selectedModel, routedModel) {
    if (!selectedModel || !routedModel) return "";
    if (sameBaseModel(selectedModel, routedModel)) return "";
    var selLow = String(selectedModel).toLowerCase();
    var execLow = String(routedModel).toLowerCase();
    var selRank = modelTierRank(selectedModel);
    var execRank = modelTierRank(routedModel);
    if (selRank > 0 && execRank > 0 && selRank > execRank) return "downgraded";
    if ((/orchestrator|编排/.test(selLow) || selRank >= 2) && (execRank === 1 || /\bworker\b|hydrogen|flash|haiku|\bmini\b|\blite\b/.test(execLow))) {
      return "downgraded";
    }
    return "routed";
  }

  function canonicalBaseKey(raw) {
    var k = parseModelBase(formatModelName(String(raw || ""))).key;
    if (Array.isArray(GEMINI_SEED_ALIASES)) {
      for (var i = 0; i < GEMINI_SEED_ALIASES.length; i++) {
        if (k === GEMINI_SEED_ALIASES[i][0]) return GEMINI_SEED_ALIASES[i][1].toLowerCase();
      }
    }
    return k;
  }

  function sameBaseModel(a, b) {
    if (!a || !b) return false;
    var ka = canonicalBaseKey(a);
    var kb = canonicalBaseKey(b);
    return !!(ka && kb && ka === kb);
  }

  function shortHash36(str) {
    var h = 2166136261;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function extractChatModelMeta(chat, usage, gen) {
    if (!chat || typeof chat !== "object") {
      return { model: "", tier: "", routedModel: "", routeStatus: "", display: "", effectiveModel: "", shellModel: "", execTier: "" };
    }
    var cm = (chat.customMetadata && typeof chat.customMetadata === "object") ? chat.customMetadata : null;
    var cc = (chat.completionConfig && typeof chat.completionConfig === "object") ? chat.completionConfig : null;
    var cMeta = (chat.metadata && typeof chat.metadata === "object") ? chat.metadata : null;
    var gMeta = (gen && gen.metadata && typeof gen.metadata === "object") ? gen.metadata : null;
    var peCfg = (gen && gen.plannerConfig && gen.plannerConfig.planExecuteConfig && typeof gen.plannerConfig.planExecuteConfig === "object")
      ? gen.plannerConfig.planExecuteConfig : null;

    var dispRaw = chat.modelDisplayName ? String(chat.modelDisplayName) : "";
    var planRaw = peCfg && peCfg.planModel ? String(peCfg.planModel) : "";
    var execCfgRaw = peCfg && peCfg.executionModel ? String(peCfg.executionModel) : "";
    var genModelRaw = (gMeta && gMeta.generatorModel ? String(gMeta.generatorModel) : "") ||
      (cMeta && cMeta.generatorModel ? String(cMeta.generatorModel) : "");
    var respShort = chat.responseModel ? String(chat.responseModel) : "";
    var respFull = chat.responseModelFull ? String(chat.responseModelFull) : "";
    var usageResp = (usage && usage.responseModel ? String(usage.responseModel) : "") ||
      (cMeta && cMeta.responseModel ? String(cMeta.responseModel) : "");
    var cmRouted = cm ? String(cm.routed_model_name || cm.routedModelName || cm.routed_model || cm.actual_model || cm.execution_model || cm.executionModel || "") : "";
    var reqRaw = chat.model ? String(chat.model) : "";
    var usageRaw = (usage && usage.model) ? String(usage.model) : "";

    var primaryRaw = dispRaw || planRaw || reqRaw || respShort || respFull || usageRaw || execCfgRaw || genModelRaw || "";
    var primaryFormatted = formatModelName(primaryRaw);

    // Extract thinking tier from completionConfig.thinkingLevel, customMetadata, or model name itself
    var cfgTier = normalizeThinkingLevel(
      (cc && (cc.thinkingLevel || cc.thinking_level || cc.reasoningEffort || cc.effort)) ||
      chat.thinkingLevel ||
      (cm && (cm.thinking_level || cm.thinkingLevel || cm.reasoning_effort || cm.effort))
    );
    var pPrimary = parseModelBase(primaryFormatted);
    var pReq = reqRaw ? parseModelBase(formatModelName(reqRaw)) : null;
    var pResp = (respShort || respFull) ? parseModelBase(formatModelName(respShort || respFull)) : null;
    var tier = pPrimary.tier || cfgTier || (pReq && pReq.tier) || (pResp && pResp.tier) || "";

    // If primary had e.g. "Orchestrator" as tier AND we also have a thinkingLevel, combine cleanly
    if (tier && cfgTier && tier.toLowerCase().indexOf(cfgTier.toLowerCase()) === -1) {
      tier = tier + " · " + cfgTier;
    }

    // 5-level evidence chain for actual server-routed execution model (including MODEL_PLACEHOLDER_Mxxx & workers)
    var candidates = [
      cleanRoutedName(cmRouted),
      cleanRoutedName(respShort),
      cleanRoutedName(respFull),
      cleanRoutedName(usageResp),
      cleanRoutedName(usageRaw),
      cleanRoutedName(execCfgRaw),
      cleanRoutedName(genModelRaw),
      cleanRoutedName(reqRaw)
    ];
    var routedCandidate = "";
    for (var ci = 0; ci < candidates.length; ci++) {
      var cand = candidates[ci];
      if (!cand) continue;
      if (primaryFormatted && !sameBaseModel(cand, primaryFormatted)) {
        routedCandidate = cand;
        break;
      }
    }
    if (!routedCandidate) {
      for (var ci2 = 0; ci2 < candidates.length; ci2++) {
        if (candidates[ci2]) { routedCandidate = candidates[ci2]; break; }
      }
    }

    // Build full display label preserving tier for outer model
    var display = primaryFormatted;
    if (display && tier && !pPrimary.tier) {
      display = display + " (" + tier + ")";
    }

    var isDiffRouted = !!(routedCandidate && primaryFormatted && !sameBaseModel(routedCandidate, primaryFormatted));
    var routeStatus = isDiffRouted ? classifyRouteStatus(display || primaryFormatted, routedCandidate) : "";
    var effectiveModel = isDiffRouted ? routedCandidate : (primaryFormatted || routedCandidate || "");
    var shellModel = isDiffRouted ? (display || primaryFormatted) : "";
    var execTier = tier;
    if (isDiffRouted) {
      var pRouted = parseModelBase(routedCandidate);
      execTier = pRouted.tier || cfgTier || "";
    }

    return {
      model: primaryFormatted || routedCandidate || "",
      tier: tier,
      routedModel: isDiffRouted ? routedCandidate : "",
      routeStatus: routeStatus,
      display: display || routedCandidate || "",
      effectiveModel: effectiveModel,
      shellModel: shellModel,
      execTier: execTier
    };
  }

  function formatTierText(tier) {
    if (!tier) return "";
    var lang = getLang();
    var mapZh = {
      minimal: "极低",
      low: "低",
      medium: "中",
      high: "高",
      xhigh: "超高",
      max: "最高",
      thinking: "思考",
      tiered: "分级",
      orchestrator: "编排"
    };
    var parts = String(tier).split(/\s*·\s*/);
    return parts.map(function (p) {
      var k = p.trim().toLowerCase();
      if (lang === "zh" && mapZh[k]) return mapZh[k];
      return p.trim();
    }).filter(Boolean).join("·");
  }

  function tierBadgeClass(tier) {
    var low = String(tier || "").toLowerCase();
    if (low.indexOf("xhigh") !== -1 || low.indexOf("max") !== -1) return "agds-tier-xhigh";
    if (low.indexOf("high") !== -1) return "agds-tier-high";
    if (low.indexOf("medium") !== -1) return "agds-tier-medium";
    if (low.indexOf("minimal") !== -1) return "agds-tier-minimal";
    if (low.indexOf("low") !== -1) return "agds-tier-low";
    if (low.indexOf("thinking") !== -1) return "agds-tier-thinking";
    if (low.indexOf("orchestrator") !== -1) return "agds-tier-orch";
    return "";
  }

  function tierBadgeHtml(tier) {
    if (!tier) return "";
    var txt = formatTierText(tier);
    if (!txt) return "";
    return '<span class="agds-tier-badge ' + tierBadgeClass(tier) + '">' + escHtml(txt) + "</span>";
  }

  function providerContextRef(model) {
    var disp = formatModelName(model).toLowerCase();
    if (disp.indexOf("gemini") !== -1) return "1,048,576";
    if (disp.indexOf("claude") !== -1) return "1M";
    if (disp.indexOf("gpt-oss-120b") !== -1) return "131,072";
    return null;
  }

  function parseSeconds(val) {
    if (typeof val === "number") return isFinite(val) && val >= 0 ? val : null;
    if (typeof val === "string" && /^\d+(?:\.\d+)?s$/.test(val)) {
      var n = Number(val.slice(0, -1));
      return isFinite(n) ? n : null;
    }
    if (val && typeof val === "object") {
      if (val.seconds === undefined && val.nanos === undefined) return null;
      var w = Number(val.seconds || 0), ns = Number(val.nanos || 0);
      if (!isFinite(w) || w < 0 || !isFinite(ns) || ns < 0 || ns >= 1e9) return null;
      return w + ns / 1e9;
    }
    return null;
  }

  function parseTokenCount(val) {
    if (typeof val !== "number" && !(typeof val === "string" && /^\d+$/.test(val))) return null;
    var n = Number(val);
    return isFinite(n) && n >= 0 ? Math.floor(n) : null;
  }

  function normalizeUuid(v) {
    return typeof v === "string" && UUID_RE.test(v) ? v.toLowerCase() : null;
  }

  function median(arr) {
    if (!arr.length) return 0;
    var s = arr.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function classifyRates(samples) {
    var profiles = {};
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      if (s.reasons.length || !(s.duration >= 1) || !(s.tps > 0)) continue;
      if (!profiles[s.profile]) profiles[s.profile] = [];
      profiles[s.profile].push(s.tps);
    }
    var limits = {};
    Object.keys(profiles).forEach(function (k) {
      var rates = profiles[k];
      if (rates.length < 5) return;
      var center = median(rates);
      var mad = median(rates.map(function (r) { return Math.abs(r - center); }));
      limits[k] = Math.max(center * 8, center + 12 * mad);
    });
    for (var j = 0; j < samples.length; j++) {
      var sm = samples[j];
      if (!isFinite(sm.tps) && sm.duration > 0 && sm.responseTokens !== null) sm.reasons.push("nonfinite-rate");
      if (sm.duration > 0 && sm.duration < 1 && sm.responseTokens > 0 && sm.toolOnly &&
          sm.ttft >= 2 && sm.ttft / sm.duration >= 20) {
        sm.reasons.push("short-tool-window");
      }
      var lim = limits[sm.profile];
      sm.outlier = lim !== undefined && sm.tps > lim;
      if (sm.outlier && sm.duration < 1 && !sm.reasons.length) sm.reasons.push("short-outlier");
      sm.status = sm.reasons.length ? "unreliable"
        : (sm.responseTokens === null || !(sm.duration > 0)) ? "missing" : "ok";
    }
    return samples;
  }

  function unionSeconds(intervals) {
    var list = intervals.filter(function (iv) {
      return isFinite(iv[0]) && isFinite(iv[1]) && iv[1] >= iv[0];
    }).sort(function (a, b) { return a[0] - b[0]; });
    var total = 0, st = null, en = null;
    for (var i = 0; i < list.length; i++) {
      var a = list[i][0], b = list[i][1];
      if (st === null) { st = a; en = b; }
      else if (a <= en) en = Math.max(en, b);
      else { total += en - st; st = a; en = b; }
    }
    if (st !== null) total += en - st;
    return total / 1000;
  }

  function summarizeRecordsByModel(records) {
    if (!Array.isArray(records) || !records.length) return [];
    var rawNames = [];
    for (var i = 0; i < records.length; i++) rawNames.push(records[i].model || "Unknown");
    var reg = buildModelRegistry(rawNames);
    var map = Object.create(null);
    for (var j = 0; j < records.length; j++) {
      var r = records[j];
      var resolved = resolveModelTier(r.model || "Unknown", reg);
      var tk = r.tier || resolved.tier || "";
      var mk = tk ? (resolved.key + "::" + tk.toLowerCase()) : resolved.key;
      var tot = (r.uncached || 0) + (r.cached || 0) + (r.cacheWrite || 0) + (r.output || 0);
      if (tot <= 0) continue;
      if (!map[mk]) {
        map[mk] = {
          key: mk,
          baseKey: resolved.key,
          name: resolved.name,
          fullName: resolved.fullName,
          tier: tk,
          total: 0,
          uncached: 0,
          cached: 0,
          cacheWrite: 0,
          output: 0,
          reqs: 0
        };
      }
      var dst = map[mk];
      dst.total += tot;
      dst.uncached += (r.uncached || 0);
      dst.cached += (r.cached || 0);
      dst.cacheWrite += (r.cacheWrite || 0);
      dst.output += (r.output || 0);
      dst.reqs += 1;
    }
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.total - a.total; });
  }

  function computeTrajectoryMetrics(generators, steps, cascadeId) {
    generators = Array.isArray(generators) ? generators : [];
    steps = Array.isArray(steps) ? steps : [];
    var ids = {};
    var samples = [];
    var counts = { input: 0, output: 0, responseOutput: 0, thinkingOutput: 0, cacheRead: 0, cacheWrite: 0 };
    var cache = { inputTokens: 0, cachedTokens: 0, cacheWriteTokens: 0, uncachedTokens: 0, outputTokens: 0, measuredRequests: 0 };
    var tokens = { inputTokens: 0, cachedTokens: 0, cacheWriteTokens: 0, uncachedTokens: 0, outputTokens: 0, measuredRequests: 0 };
    var modelSeconds = 0, ttftSum = 0, ttftCount = 0;
    var lastChat = null;
    var lastGen = null;
    var reqRecords = [];

    for (var i = 0; i < generators.length; i++) {
      var gen = generators[i];
      var chat = gen && gen.chatModel;
      if (chat) { lastChat = chat; lastGen = gen; }
      if (!chat || !chat.usage) continue;
      var usage = chat.usage;
      var globalIdRaw = usage.responseId ? ("r:" + (usage.apiProvider || "") + ":" + usage.responseId)
        : usage.messageId ? ("m:" + usage.messageId) : "";
      var id = globalIdRaw || ("i:" + i);
      if (ids[id]) continue;
      ids[id] = true;
      var rid = globalIdRaw ? shortHash36(globalIdRaw) : "";

      var input = parseTokenCount(usage.inputTokens);
      var read = usage.cacheReadTokens === undefined && input !== null ? 0 : parseTokenCount(usage.cacheReadTokens);
      var write = usage.cacheWriteTokens === undefined && input !== null ? 0 : parseTokenCount(usage.cacheWriteTokens);
      var output = parseTokenCount(usage.outputTokens);
      var visible = parseTokenCount(usage.responseOutputTokens);
      var thinking = parseTokenCount(usage.thinkingOutputTokens);

      if (input !== null) {
        var rVal = read || 0;
        var wVal = write || 0;
        var totIn = input + rVal + wVal;
        cache.inputTokens += totIn;
        cache.cachedTokens += rVal;
        cache.cacheWriteTokens += wVal;
        cache.uncachedTokens += input;
        cache.outputTokens += output || 0;
        cache.measuredRequests++;
      }

      if (input !== null) tokens.uncachedTokens += input;
      if (read !== null) tokens.cachedTokens += read;
      if (write !== null) tokens.cacheWriteTokens += write;
      if (output !== null) tokens.outputTokens += output;
      if (input !== null || read !== null || write !== null || output !== null) tokens.measuredRequests++;

      var respTok = visible !== null ? visible
        : (output !== null && thinking !== null ? Math.max(0, output - thinking) : output);
      var dur = parseSeconds(chat.streamingDuration);
      var ttft = parseSeconds(chat.timeToFirstToken);

      counts.input += input || 0;
      counts.output += output || 0;
      counts.responseOutput += respTok || 0;
      counts.thinkingOutput += thinking || 0;
      counts.cacheRead += read || 0;
      counts.cacheWrite += write || 0;
      if (ttft !== null) { ttftSum += ttft; ttftCount++; }
      modelSeconds += (ttft || 0) + (dur || 0);

      var reasons = [];
      var attempts = Array.isArray(chat.retryInfos) ? chat.retryInfos.filter(function (x) { return x && x.usage; }) : [];
      if (attempts.length > 1) {
        for (var a = 0; a < attempts.length; a++) {
          if (parseTokenCount(attempts[a].usage.outputTokens) !== output) {
            reasons.push("retry-scope");
            break;
          }
        }
      }

      var toolOnly = false;
      if (Array.isArray(gen.stepIndices) && gen.stepIndices.length && steps.length) {
        var planners = [];
        for (var si = 0; si < gen.stepIndices.length; si++) {
          var st = steps[gen.stepIndices[si]];
          if (st && /PLANNER_RESPONSE/.test(String(st.type || ""))) planners.push(st);
        }
        if (planners.length > 0) {
          toolOnly = planners.every(function (p) {
            return p.plannerResponse && p.plannerResponse.toolCalls && p.plannerResponse.toolCalls.length > 0 &&
              !String(p.plannerResponse.response || "").trim();
          });
        }
      }

      var basis = (visible !== null || thinking !== null) ? "response" : "all-output";
      var meta = extractChatModelMeta(chat, usage, gen);
      var modelLabel = meta.display || meta.model || "";
      var effModel = meta.effectiveModel || meta.model || "Unknown";
      var sample = {
        responseTokens: respTok,
        duration: dur,
        ttft: ttft,
        reasons: reasons,
        toolOnly: toolOnly,
        tps: (respTok !== null && dur > 0) ? (respTok / dur) : null,
        model: modelLabel,
        modelBase: meta.model,
        tier: meta.tier,
        routedModel: meta.routedModel,
        routeStatus: meta.routeStatus,
        basis: basis,
        profile: (usage.apiProvider || "") + "|" + effModel + "|" + basis
      };
      samples.push(sample);

      var ts = Date.parse((chat.chatStartMetadata && chat.chatStartMetadata.createdAt) || "");
      var recObj = {
        ts: isFinite(ts) ? ts : 0,
        model: effModel,
        uncached: input || 0,
        cached: read || 0,
        cacheWrite: write || 0,
        output: output || 0
      };
      if (meta.shellModel) recObj.shell = meta.shellModel;
      if (meta.execTier) recObj.tier = meta.execTier;
      if (rid) recObj.rid = rid;
      reqRecords.push(recObj);
    }

    classifyRates(samples);
    var accepted = samples.filter(function (s) { return s.status === "ok"; });
    var streamingSeconds = 0, sampledTokens = 0, peakTps = null, recentTps = [];
    for (var k = 0; k < accepted.length; k++) {
      var ac = accepted[k];
      streamingSeconds += ac.duration;
      sampledTokens += ac.responseTokens;
      if (typeof ac.tps === "number" && isFinite(ac.tps)) {
        if (peakTps === null || ac.tps > peakTps) peakTps = ac.tps;
        if (recentTps.length === 16) recentTps.shift();
        recentTps.push(Math.round(ac.tps * 10) / 10);
      }
    }

    var toolIntervals = [];
    for (var t = 0; t < steps.length; t++) {
      var stp = steps[t];
      if (!stp) continue;
      if (/SEARCH_WEB|BROWSE|RUN_COMMAND|COMMAND|READ|WRITE|EDIT|CODE_ACTION|TOOL|MCP|LIST|GREP|VIEW|FIND|TERMINAL/i.test(String(stp.type || "")) ||
          (stp.metadata && stp.metadata.toolCall)) {
        var m0 = stp.metadata || {};
        toolIntervals.push([Date.parse(m0.startedAt || m0.createdAt || ""), Date.parse(m0.completedAt || "")]);
      }
    }
    var toolSeconds = unionSeconds(toolIntervals);

    var latest = samples.length ? samples[samples.length - 1] : null;
    tokens.inputTokens = tokens.uncachedTokens + tokens.cachedTokens + tokens.cacheWriteTokens;
    tokens.totalTokens = tokens.inputTokens + tokens.outputTokens;
    cache.totalTokens = cache.inputTokens + cache.outputTokens;
    cache.hitRate = cache.inputTokens > 0 ? (cache.cachedTokens / cache.inputTokens) : null;

    var lastMeta = lastChat ? extractChatModelMeta(lastChat, lastChat.usage, lastGen) : null;

    // Context window from latest chatStartMetadata
    var ctx = null;
    var cMeta = lastChat && lastChat.chatStartMetadata && lastChat.chatStartMetadata.contextWindowMetadata;
    if (cMeta && typeof cMeta === "object") {
      var usedTok = parseTokenCount(cMeta.estimatedTokensUsed);
      var maxTok = parseTokenCount(cMeta.maxContextTokens);
      if (usedTok !== null) {
        var validMax = maxTok > 0 ? maxTok : null;
        var ctxModel = (lastMeta && (lastMeta.display || lastMeta.model)) || (latest && latest.model) || "";
        ctx = {
          usedTokens: usedTok,
          maxTokens: validMax,
          remainingTokens: validMax !== null ? Math.max(0, validMax - usedTok) : null,
          usedFraction: validMax !== null ? (usedTok / validMax) : null,
          model: ctxModel,
          tier: (lastMeta && lastMeta.tier) || (latest && latest.tier) || "",
          routedModel: (lastMeta && lastMeta.routedModel) || (latest && latest.routedModel) || "",
          routeStatus: (lastMeta && lastMeta.routeStatus) || (latest && latest.routeStatus) || "",
          providerRef: providerContextRef(ctxModel)
        };
      }
    }

    var rounds = 0;
    var compactions = 0;
    for (var r = 0; r < steps.length; r++) {
      var stType = String((steps[r] && steps[r].type) || "");
      if (/USER_INPUT/.test(stType)) rounds++;
      if (/CHECKPOINT|COMPACT|SUMMARIZ/i.test(stType) || (steps[r] && (steps[r].checkpoint || steps[r].compaction))) {
        compactions++;
      }
    }

    return {
      conversationId: cascadeId || null,
      steps: steps.length,
      rounds: rounds,
      compactions: compactions,
      requests: samples.length,
      measuredRequests: accepted.length,
      counts: counts,
      tokens: tokens,
      cache: cache,
      tps: streamingSeconds > 0 ? (sampledTokens / streamingSeconds) : null,
      latestTps: (latest && latest.status === "ok") ? latest.tps : null,
      latestShortSample: !!(latest && latest.status === "ok" && latest.duration < 1),
      peakTps: peakTps,
      recentTps: recentTps,
      rateBasis: (accepted.length ? accepted : samples).every(function (x) { return x.basis === "response"; }) ? "response" : "all-output",
      streamingSeconds: streamingSeconds,
      modelSeconds: modelSeconds,
      toolSeconds: toolSeconds,
      ttftSeconds: ttftCount ? (ttftSum / ttftCount) : null,
      model: (latest && latest.model) || (ctx && ctx.model) || null,
      modelTier: (latest && latest.tier) || (ctx && ctx.tier) || "",
      routedModel: (latest && latest.routedModel) || (ctx && ctx.routedModel) || "",
      routeStatus: (latest && latest.routeStatus) || (ctx && ctx.routeStatus) || "",
      context: ctx,
      records: reqRecords,
      byModel: summarizeRecordsByModel(reqRecords)
    };
  }

  function extractParentLinks(meta) {
    var out = [];
    if (!meta || typeof meta !== "object") return out;
    var pushId = function (v) {
      var id = normalizeUuid(v);
      if (id && out.indexOf(id) === -1) out.push(id);
    };
    pushId(meta.parentConversationId);
    pushId(meta.rootConversationId);
    pushId(meta.parentTrajectoryId);
    pushId(meta.parentCascadeId);
    if (meta.battleModeMetadata && typeof meta.battleModeMetadata === "object") {
      pushId(meta.battleModeMetadata.parentConversationId);
    }
    var sm = meta.sourceMetadata;
    if (sm && typeof sm === "object") {
      pushId(sm.conversationId);
      if (sm.tool && typeof sm.tool === "object") pushId(sm.tool.conversationId);
      if (sm.payload && typeof sm.payload === "object") {
        if (sm.payload.value && typeof sm.payload.value === "object") pushId(sm.payload.value.conversationId);
        pushId(sm.payload.conversationId);
      }
    }
    return out;
  }

  function findDelegatedIds(parentId, steps, summaries) {
    var parent = normalizeUuid(parentId);
    if (!parent) return [];
    var childrenByParent = Object.create(null);
    if (summaries && typeof summaries === "object") {
      Object.keys(summaries).forEach(function (rawCid) {
        var cid = normalizeUuid(rawCid);
        if (!cid) return;
        var meta = summaries[rawCid] && summaries[rawCid].trajectoryMetadata;
        var parents = extractParentLinks(meta);
        for (var pi = 0; pi < parents.length; pi++) {
          var p = parents[pi];
          if (p === cid) continue;
          if (!childrenByParent[p]) childrenByParent[p] = [];
          childrenByParent[p].push(cid);
        }
      });
    }

    var visited = Object.create(null);
    visited[parent] = true;
    var queue = [parent];
    var result = [];
    var enqueue = function (v) {
      var cid = normalizeUuid(v);
      if (!cid || visited[cid] || result.length >= 200) return;
      visited[cid] = true;
      result.push(cid);
      queue.push(cid);
    };

    if (Array.isArray(steps)) {
      for (var i = 0; i < steps.length; i++) {
        var inv = steps[i] && steps[i].invokeSubagent;
        if (!inv || typeof inv !== "object") continue;
        enqueue(inv.conversationId);
        if (Array.isArray(inv.results)) {
          for (var j = 0; j < inv.results.length; j++) enqueue(inv.results[j] && inv.results[j].conversationId);
        }
        if (Array.isArray(inv.subagents)) {
          for (var s = 0; s < inv.subagents.length; s++) enqueue(inv.subagents[s] && inv.subagents[s].conversationId);
        }
      }
    }

    while (queue.length && result.length < 200) {
      var cur = queue.shift();
      var kids = childrenByParent[cur];
      if (!kids) continue;
      for (var k = 0; k < kids.length; k++) enqueue(kids[k]);
    }
    return result;
  }

  function parseQuotaSummary(resp, userStatusFallback) {
    var now = Date.now();
    var root = (resp && resp.response && typeof resp.response === "object") ? resp.response : (resp || {});
    var groups = Array.isArray(root.groups) ? root.groups.filter(function (g) { return g && typeof g === "object"; }) : [];
    var bucketFamily = function (b) { return String((b && b.bucketId) || "").replace(/-(5h|weekly)$/, ""); };
    var cadence = function (b) {
      if (b && Object.prototype.hasOwnProperty.call(b, "window")) {
        return (b.window === "5h" || b.window === "weekly") ? b.window : null;
      }
      var m = String((b && b.bucketId) || "").match(/-(5h|weekly)$/);
      return m ? m[1] : null;
    };
    var parseFrac = function (v) {
      if (typeof v !== "number" && !(typeof v === "string" && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v))) return null;
      var n = Number(v);
      return isFinite(n) && n >= 0 && n <= 1 ? n : null;
    };
    var remVal = function (b, f) {
      if (!b) return undefined;
      if (Object.prototype.hasOwnProperty.call(b, f)) return b[f];
      if (b.remaining && typeof b.remaining === "object") return b.remaining[f];
      return undefined;
    };

    if (!groups.length && Array.isArray(root.buckets)) {
      var fams = {};
      for (var i = 0; i < root.buckets.length; i++) {
        var bk = root.buckets[i];
        if (!bk || typeof bk !== "object") continue;
        var key = bucketFamily(bk) || ("group-" + i);
        if (!fams[key]) fams[key] = { displayName: String(bk.displayName || key), buckets: [] };
        fams[key].buckets.push(bk);
      }
      groups = Object.keys(fams).map(function (k) { return fams[k]; });
    }

    var parsed = groups.map(function (g, idx) {
      var bks = Array.isArray(g.buckets) ? g.buckets.filter(function (x) { return x && typeof x === "object"; }) : [];
      var gid = "";
      for (var b = 0; b < bks.length; b++) {
        var bf = bucketFamily(bks[b]);
        if (bf) { gid = bf; break; }
      }
      if (!gid) gid = "group-" + idx;
      var windows = {};
      ["5h", "weekly"].forEach(function (w) {
        var bucket = null;
        for (var j = 0; j < bks.length; j++) {
          if (cadence(bks[j]) === w) { bucket = bks[j]; break; }
        }
        if (!bucket) {
          windows[w] = { available: false };
          return;
        }
        var rem = parseFrac(remVal(bucket, "remainingFraction"));
        var rt = typeof bucket.resetTime === "string" ? Date.parse(bucket.resetTime) : NaN;
        windows[w] = {
          available: true,
          id: String(bucket.bucketId || ""),
          remaining: rem,
          resetAt: isFinite(rt) ? new Date(rt).toISOString() : null,
          expired: isFinite(rt) && rt <= now,
          disabled: bucket.disabled === true
        };
      });
      return {
        id: gid,
        name: String(g.displayName || ("Group " + (idx + 1))),
        description: String(g.description || ""),
        windows: windows
      };
    });

    // Fallback to GetUserStatus cascadeModelConfigData.clientModelConfigs if RetrieveUserQuotaSummary returned empty
    if (!parsed.length && userStatusFallback && userStatusFallback.userStatus &&
        userStatusFallback.userStatus.cascadeModelConfigData &&
        Array.isArray(userStatusFallback.userStatus.cascadeModelConfigData.clientModelConfigs)) {
      var cfgs = userStatusFallback.userStatus.cascadeModelConfigData.clientModelConfigs;
      var byReset = {};
      for (var c = 0; c < cfgs.length; c++) {
        var m = cfgs[c];
        if (!m || !m.quotaInfo) continue;
        var remF = parseFrac(m.quotaInfo.remainingFraction);
        var rTime = m.quotaInfo.resetTime || "";
        var lbl = String(m.label || m.modelOrAlias || "Model");
        var famKey = /claude|gpt|oss/i.test(lbl) ? "3p" : "gemini";
        if (!byReset[famKey]) {
          byReset[famKey] = {
            id: famKey,
            name: famKey === "gemini" ? "Gemini" : "Claude / GPT (3P)",
            description: "",
            windows: {
              "5h": {
                available: remF !== null,
                remaining: remF,
                resetAt: rTime && isFinite(Date.parse(rTime)) ? new Date(Date.parse(rTime)).toISOString() : null,
                expired: rTime && Date.parse(rTime) <= now
              },
              weekly: { available: false }
            }
          };
        }
      }
      parsed = Object.keys(byReset).map(function (k) { return byReset[k]; });
    }

    return parsed;
  }

  function computeQuotaPace(win, windowDurationSec) {
    if (!win || !win.available || typeof win.remaining !== "number" || !win.resetAt) return null;
    var end = Date.parse(win.resetAt);
    if (!isFinite(end)) return null;
    var now = Date.now();
    var remSec = Math.max(0, (end - now) / 1000);
    if (remSec <= 0 || remSec >= windowDurationSec) return null;
    var elapsedSec = windowDurationSec - remSec;
    var used = Math.max(0, Math.min(1, 1 - win.remaining));
    if (used < 0.015 || elapsedSec < 60) {
      return { level: "idle", label: tr("paceIdle"), color: "#22c55e", projectedRem: win.remaining };
    }
    var ratePerSec = used / elapsedSec;
    var projectedAdd = ratePerSec * remSec;
    var projectedRem = Math.max(0, win.remaining - projectedAdd);
    var elapsedFrac = elapsedSec / windowDurationSec;
    var ratio = used / Math.max(0.02, elapsedFrac);
    var depleteSec = ratePerSec > 0 ? (win.remaining / ratePerSec) : Infinity;

    if (projectedRem <= 0.005 || ratio >= 1.35) {
      return {
        level: "risk",
        label: tr("paceRisk"),
        color: "#ef4444",
        projectedRem: 0,
        depleteSec: depleteSec < remSec ? depleteSec : null
      };
    }
    if (ratio >= 1.05) {
      return { level: "fast", label: tr("paceFast"), color: "#f59e0b", projectedRem: projectedRem };
    }
    return { level: "ok", label: tr("paceOk"), color: "#22c55e", projectedRem: projectedRem };
  }

  /* ============================== v0.9.16 USD Cost-Space Quota Full-Capacity Estimator ============================== */
  var QE_MAX_SAMPLES = 40;
  var QE_SHIFT_HIGH = 1.45;
  var QE_SHIFT_LOW = 0.68;
  var QE_RESET_SHIFT_MIN = 2;
  var QE_MID_CYCLE_BOUNCE = 0.005;
  var QE_SAMPLE_MIN_STEP = 0.002;
  var QE_COST_MIN_COVERAGE = 0.95;
  var QE_WINDOW_CFG = {
    weekly: {
      coldMinUsed: 0.02, coldMinReqs: 5, soloMinUsed: 0.05, warmMinUsed: 0.01,
      priorShrinkU0: 0.025, slopeMinSpan: 0.02, slopeMinPairDu: 0.004,
      shiftMinUsed: 0.03, shiftMinReqs: 8, priorUpdateMinUsed: 0.08, priorUpdateMinReqs: 10
    },
    "5h": {
      coldMinUsed: 0.03, coldMinReqs: 5, soloMinUsed: 0.05, warmMinUsed: 0.015,
      priorShrinkU0: 0.04, slopeMinSpan: 0.03, slopeMinPairDu: 0.008,
      shiftMinUsed: 0.05, shiftMinReqs: 8, priorUpdateMinUsed: 0.10, priorUpdateMinReqs: 10
    }
  };

  function qeFinitePos(n) { return typeof n === "number" && isFinite(n) && n > 0; }
  function qeRoundUsd(n) { return Number(n.toFixed(6)); }
  function qeMedian(vals) {
    if (!vals.length) return null;
    var s = vals.slice().sort(function (a, b) { return a - b; });
    var mid = s.length >> 1;
    return (s.length % 2) ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }
  function qeThinSamples(samples, limit) {
    if (samples.length <= limit) return samples;
    var out = [samples[0]];
    var inner = limit - 2;
    var lastIdx = samples.length - 1;
    for (var i = 1; i <= inner; i++) {
      var idx = Math.round((i * lastIdx) / (inner + 1));
      var item = samples[idx];
      if (item && item !== out[out.length - 1]) out.push(item);
    }
    out.push(samples[lastIdx]);
    return out;
  }
  function qeComputeTheilSenSlope(samples, livePoint, cfg, valueKey) {
    var pts = [];
    if (Array.isArray(samples)) {
      for (var i = 0; i < samples.length; i++) {
        var s = samples[i];
        if (s && qeFinitePos(s.u) && qeFinitePos(s[valueKey])) pts.push(s);
      }
    }
    if (livePoint && qeFinitePos(livePoint.u) && qeFinitePos(livePoint[valueKey])) {
      var last = pts[pts.length - 1];
      if (!last || livePoint.u > last.u + 1e-6) pts.push(livePoint);
    }
    if (pts.length < 3) return null;
    var spanU = pts[pts.length - 1].u - pts[0].u;
    if (spanU < cfg.slopeMinSpan) return null;
    var slopes = [];
    for (var a = 0; a < pts.length; a++) {
      for (var b = a + 1; b < pts.length; b++) {
        var du = pts[b].u - pts[a].u;
        var dv = pts[b][valueKey] - pts[a][valueKey];
        if (du >= cfg.slopeMinPairDu && dv > 0) slopes.push(dv / du);
      }
    }
    return slopes.length >= 2 ? qeMedian(slopes) : null;
  }

  function quotaFamilyOf(raw) {
    var s = String(raw || "");
    if (/(?:^|[^a-z])argon(?:$|[^a-z])/i.test(s)) return "gemini-argon";
    if (/gemini|hydrogen|carbon|neon|orchestrator/i.test(s)) return "gemini";
    if (/claude|sonnet|opus|haiku|anthropic|gpt|openai/i.test(s) || /(?:^|[^a-z0-9])o[134](?:$|[^a-z0-9])/i.test(s) || /^3p(?:$|[-_])/i.test(s)) return "3p";
    return null;
  }

  function qeFreshEntry(resetMinute) {
    return {
      priorFullTokens: null, priorBaseFullTokens: null, priorCycles: 0,
      priorFullUsd: null, priorBaseFullUsd: null, priorUsdCycles: 0,
      resetMinute: resetMinute, midCycleReset: false,
      confirmedShift: false, shiftConfirm: null,
      costConfirmedShift: false, costShiftConfirm: null,
      anchorTokens: 0, anchorCostUsd: 0, anchorUsed: 0, anchorReqs: 0,
      samples: []
    };
  }

  function qeEstimateSpace(opts) {
    var ratioEst = opts.canUseRatio && opts.effVal > 0 && opts.effUsed > 0 ? (opts.effVal / opts.effUsed) : null;
    var slopeEst = qeComputeTheilSenSlope(opts.samples, opts.livePoint, opts.cfg, opts.valueKey);
    var obsEst = null;
    if (opts.midCycleReset) {
      obsEst = slopeEst !== null ? slopeEst : ratioEst;
    } else if (slopeEst !== null && ratioEst !== null) {
      var div = ratioEst / slopeEst;
      obsEst = (div < 0.8 || div > 1.25) ? slopeEst : (0.6 * ratioEst + 0.4 * slopeEst);
    } else {
      obsEst = slopeEst !== null ? slopeEst : ratioEst;
    }

    var mutated = false;
    var nextConfirmed = !!opts.confirmedShift;
    var nextConfirm = opts.shiftConfirm || null;
    var nextPriorFull = opts.priorFull;
    var nextPriorCycles = opts.priorCycles || 0;
    var hasPrior = qeFinitePos(opts.prior);
    var standaloneReady = opts.effUsed >= opts.cfg.soloMinUsed || (opts.effUsed >= opts.cfg.coldMinUsed && opts.effReqs >= opts.cfg.coldMinReqs);
    var warmReady = hasPrior && opts.effUsed >= opts.cfg.warmMinUsed && (opts.effVal > 0 || slopeEst !== null);

    var estimatedFull = null;
    if (obsEst !== null && (standaloneReady || warmReady)) {
      if (!hasPrior) {
        estimatedFull = opts.roundVal(obsEst);
      } else {
        var canDetectShift = opts.effUsed >= opts.cfg.shiftMinUsed && opts.effReqs >= opts.cfg.shiftMinReqs && opts.canUseRatio;
        var ratioToPrior = obsEst / opts.prior;
        var shiftDir = ratioToPrior > QE_SHIFT_HIGH ? 1 : (ratioToPrior < QE_SHIFT_LOW ? -1 : 0);
        if (canDetectShift && shiftDir !== 0) {
          if (opts.allowUpdate && !nextConfirmed) {
            var sc = nextConfirm;
            if (!sc || sc.dir !== shiftDir) {
              var marker = { dir: shiftDir, u: Number(opts.effUsed.toFixed(5)), r: Math.round(opts.effReqs) };
              marker[opts.valueKey] = opts.roundVal(opts.effVal);
              nextConfirm = marker;
              mutated = true;
            } else {
              var du = opts.effUsed - sc.u;
              var dv = opts.effVal - sc[opts.valueKey];
              var dr = opts.effReqs - sc.r;
              if (du >= opts.cfg.slopeMinSpan && dv > 0 && dr >= 4) {
                var segRatio = (dv / du) / opts.prior;
                if (shiftDir === 1 ? segRatio > QE_SHIFT_HIGH : segRatio < QE_SHIFT_LOW) {
                  nextConfirmed = true;
                  mutated = true;
                }
              }
            }
          }
          estimatedFull = opts.roundVal(obsEst);
        } else {
          if (opts.allowUpdate && !nextConfirmed && nextConfirm) {
            nextConfirm = null;
            mutated = true;
          }
          var w = opts.effUsed / (opts.effUsed + opts.cfg.priorShrinkU0);
          estimatedFull = opts.roundVal(w * obsEst + (1 - w) * opts.prior);
        }
      }
    }

    if (opts.allowUpdate && obsEst !== null && opts.effUsed >= opts.cfg.priorUpdateMinUsed && opts.effReqs >= opts.cfg.priorUpdateMinReqs) {
      var candidate = !hasPrior
        ? opts.roundVal(obsEst)
        : opts.roundVal((nextConfirmed ? 0.65 : 0.30) * obsEst + (nextConfirmed ? 0.35 : 0.70) * opts.prior);
      if (candidate !== nextPriorFull) {
        nextPriorFull = candidate;
        if (nextPriorCycles === 0 || hasPrior) nextPriorCycles = Math.max(1, nextPriorCycles);
        mutated = true;
      }
    }
    return {
      estimatedFull: estimatedFull,
      priorFull: nextPriorFull,
      priorCycles: nextPriorCycles,
      confirmedShift: nextConfirmed,
      shiftConfirm: nextConfirm,
      mutated: mutated
    };
  }

  function loadQuotaCal() {
    try {
      var raw = localStorage.getItem(QUOTA_CAL_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") return o;
      }
    } catch (_) {}
    return {};
  }

  function saveQuotaCal(cal) {
    try { localStorage.setItem(QUOTA_CAL_KEY, JSON.stringify(cal)); } catch (_) {}
  }

  function computeRecentFamilyUsdPerToken(targetFam, hasDedicatedArgon) {
    var today = todayYmd();
    var recentFrom = addDaysYmd(today, -6);
    var normFam = function (raw) {
      var f = quotaFamilyOf(raw);
      return (f === "gemini-argon" && !hasDedicatedArgon) ? "gemini" : f;
    };
    var idx = buildUsageIndex(null);
    var recFamCost = 0, recFamTok = 0, allFamCost = 0, allFamTok = 0;
    var recAllCost = 0, recAllTok = 0, allCost = 0, allTok = 0;
    var dKeys = Object.keys(idx.daily);
    for (var i = 0; i < dKeys.length; i++) {
      var dk = dKeys[i];
      var inRec = dk >= recentFrom && dk <= today;
      var dayMap = idx.daily[dk];
      var mNames = Object.keys(dayMap);
      for (var j = 0; j < mNames.length; j++) {
        var mn = mNames[j];
        var baseKey = (idx.modelBase && idx.modelBase[mn]) || mn.split("::")[0];
        var rec = dayMap[mn];
        var c = rec.priced ? rec.cost : tokenCost(rec, modelPrice(baseKey, dk));
        var tok = rec.total || 0;
        if (c === null || !isFinite(c) || tok <= 0) continue;
        allCost += c; allTok += tok;
        if (inRec) { recAllCost += c; recAllTok += tok; }
        if (targetFam && normFam(baseKey) === targetFam) {
          allFamCost += c; allFamTok += tok;
          if (inRec) { recFamCost += c; recFamTok += tok; }
        }
      }
    }
    if (recFamTok > 0) return recFamCost / recFamTok;
    if (allFamTok > 0) return allFamCost / allFamTok;
    if (recAllTok > 0) return recAllCost / recAllTok;
    if (allTok > 0) return allCost / allTok;
    return null;
  }

  function computeQuotaWindowEstimate(group, windowKey, win) {
    if (!group || !win || !win.available || typeof win.remaining !== "number" || !win.resetAt) return null;
    var usedFraction = Math.max(0, Math.min(1, 1 - win.remaining));
    var durMs = windowKey === "weekly" ? (7 * 86400000) : (5 * 3600000);
    var endMs = Date.parse(win.resetAt);
    if (!isFinite(endMs)) return null;
    var startMs = endMs - durMs;
    var resetMinute = Math.round(endMs / 60000);

    var hasDedicatedArgon = false;
    for (var qi = 0; qi < state.quotas.length; qi++) {
      if (quotaFamilyOf(state.quotas[qi].id + " " + state.quotas[qi].name) === "gemini-argon") {
        hasDedicatedArgon = true;
        break;
      }
    }
    var groupFam = quotaFamilyOf(group.id + " " + group.name);
    if (groupFam === "gemini-argon" && !hasDedicatedArgon) groupFam = "gemini";
    var filterByFam = state.quotas.length > 1 && !!groupFam;

    var ledger = state.ledger || emptyLedger();
    var rawNames = [];
    var cids = Object.keys(ledger.active);
    for (var ci = 0; ci < cids.length; ci++) {
      var e0 = ledger.active[cids[ci]];
      if (!e0 || !Array.isArray(e0.records)) continue;
      for (var ri0 = 0; ri0 < e0.records.length; ri0++) rawNames.push(e0.records[ri0].model || "Unknown");
    }
    var archRecs = Array.isArray(ledger.archived && ledger.archived.recent8d) ? ledger.archived.recent8d : [];
    for (var ai0 = 0; ai0 < archRecs.length; ai0++) rawNames.push(archRecs[ai0].model || "Unknown");
    var registry = buildModelRegistry(rawNames);

    var observedTokens = 0, observedCostUsd = 0, pricedTokens = 0, requests = 0;
    var seenRid = Object.create(null);

    function visitRecord(r, fallbackMs) {
      if (!r) return;
      if (r.rid) {
        if (seenRid[r.rid]) return;
        seenRid[r.rid] = true;
      }
      var ts = r.ts || fallbackMs || 0;
      if (ts < startMs || ts > endMs) return;
      // r.model is the actual execution model (e.g., Hydrogen when routed from Neon Orchestrator)
      var resolved = resolveModelTier(r.model || "Unknown", registry);
      var shellResolved = r.shell ? resolveModelTier(r.shell, registry) : null;
      if (filterByFam) {
        var rf = quotaFamilyOf(resolved.key) || (shellResolved ? quotaFamilyOf(shellResolved.key) : "");
        if (rf === "gemini-argon" && !hasDedicatedArgon) rf = "gemini";
        if (rf && rf !== groupFam) return;
      }
      var u = r.uncached || 0, cr = r.cached || 0, cw = r.cacheWrite || 0, o = r.output || 0;
      var tot = u + cr + cw + o;
      if (tot <= 0) return;
      observedTokens += tot;
      requests++;
      var dk = fmtYmd(new Date(ts));
      var p = modelPrice(resolved.key, dk) || (shellResolved ? modelPrice(shellResolved.key, dk) : null);
      var c = tokenCost({ uncached: u, cacheRead: cr, cacheWrite: cw, output: o, reqs: 1 }, p);
      if (c !== null) {
        observedCostUsd += c;
        pricedTokens += tot;
      }
    }

    for (var ci2 = 0; ci2 < cids.length; ci2++) {
      var entryCache = ledger.active[cids[ci2]];
      if (!entryCache || !Array.isArray(entryCache.records)) continue;
      for (var ri = 0; ri < entryCache.records.length; ri++) {
        visitRecord(entryCache.records[ri], entryCache.modifiedMs);
      }
    }
    for (var ai = 0; ai < archRecs.length; ai++) {
      visitRecord(archRecs[ai], 0);
    }

    if (observedTokens <= 0 || requests <= 0) return null;
    var hasCostInput = qeFinitePos(observedCostUsd);
    var pricedCoverage = observedTokens > 0 ? (pricedTokens / observedTokens) : 0;
    var costEligible = hasCostInput && pricedCoverage >= QE_COST_MIN_COVERAGE;

    if (usedFraction <= 0) {
      return {
        observedTokens: observedTokens,
        observedCostUsd: costEligible ? qeRoundUsd(observedCostUsd) : null,
        estimatedFullTokens: null,
        estimatedFullUsd: null,
        remainingTokens: null,
        remainingUsd: null,
        requests: requests,
        usedFraction: usedFraction,
        costBased: false
      };
    }

    var cfg = QE_WINDOW_CFG[windowKey] || QE_WINDOW_CFG["5h"];
    var cal = loadQuotaCal();
    var cKey = (state.userEmail || "local") + "::" + String(group.id || "g") + ":" + windowKey;
    var entry = cal[cKey] && typeof cal[cKey] === "object" ? cal[cKey] : qeFreshEntry(resetMinute);
    if (!Array.isArray(entry.samples)) entry.samples = [];
    var mutated = !cal[cKey];

    // 1. Scheduled cycle reset detection
    if (entry.resetMinute !== null && Math.abs(entry.resetMinute - resetMinute) > QE_RESET_SHIFT_MIN) {
      entry.priorBaseFullTokens = entry.priorFullTokens;
      entry.priorBaseFullUsd = entry.priorFullUsd;
      entry.resetMinute = resetMinute;
      entry.midCycleReset = false;
      entry.confirmedShift = false;
      entry.shiftConfirm = null;
      entry.costConfirmedShift = false;
      entry.costShiftConfirm = null;
      entry.anchorTokens = 0;
      entry.anchorCostUsd = 0;
      entry.anchorUsed = 0;
      entry.anchorReqs = 0;
      entry.samples = [];
      mutated = true;
    } else if (entry.resetMinute === null) {
      entry.resetMinute = resetMinute;
      entry.priorBaseFullTokens = entry.priorFullTokens;
      entry.priorBaseFullUsd = entry.priorFullUsd;
      mutated = true;
    }

    // 2. Sudden mid-cycle quota bounce detection
    var prevSample = entry.samples[entry.samples.length - 1] || null;
    if (prevSample && usedFraction < prevSample.u - QE_MID_CYCLE_BOUNCE) {
      entry.priorBaseFullTokens = entry.priorFullTokens;
      entry.priorBaseFullUsd = entry.priorFullUsd;
      entry.midCycleReset = true;
      entry.confirmedShift = false;
      entry.shiftConfirm = null;
      entry.costConfirmedShift = false;
      entry.costShiftConfirm = null;
      entry.anchorTokens = Math.round(observedTokens);
      entry.anchorCostUsd = costEligible ? qeRoundUsd(observedCostUsd) : null;
      entry.anchorUsed = Number(usedFraction.toFixed(5));
      entry.anchorReqs = Math.round(requests);
      var anchorPt = { t: entry.anchorTokens, u: entry.anchorUsed, r: entry.anchorReqs };
      if (costEligible) anchorPt.c = entry.anchorCostUsd;
      entry.samples = [anchorPt];
      mutated = true;
    }

    // 3. Monotonic active-cycle sampling
    var lastS = entry.samples[entry.samples.length - 1] || null;
    var sample = { t: Math.round(observedTokens), u: Number(usedFraction.toFixed(5)), r: Math.round(requests) };
    if (costEligible) sample.c = qeRoundUsd(observedCostUsd);
    if (!lastS) {
      entry.samples.push(sample);
      mutated = true;
    } else if (sample.u >= lastS.u + QE_SAMPLE_MIN_STEP &&
        (sample.t > lastS.t || (costEligible && qeFinitePos(sample.c) && (!qeFinitePos(lastS.c) || sample.c > lastS.c)))) {
      entry.samples.push(sample);
      if (entry.samples.length > QE_MAX_SAMPLES) entry.samples = qeThinSamples(entry.samples, QE_MAX_SAMPLES);
      mutated = true;
    }

    var effTokens = entry.midCycleReset ? Math.max(0, observedTokens - (entry.anchorTokens || 0)) : observedTokens;
    var effUsed = entry.midCycleReset ? Math.max(0, usedFraction - (entry.anchorUsed || 0)) : usedFraction;
    var effReqs = entry.midCycleReset ? Math.max(0, requests - (entry.anchorReqs || 0)) : requests;
    var livePoint = { t: observedTokens, u: usedFraction, r: requests };
    if (costEligible) livePoint.c = observedCostUsd;

    var tokenRes = qeEstimateSpace({
      samples: entry.samples, livePoint: livePoint, valueKey: "t",
      effVal: effTokens, effUsed: effUsed, effReqs: effReqs,
      midCycleReset: entry.midCycleReset, canUseRatio: true, cfg: cfg,
      prior: entry.priorBaseFullTokens, priorFull: entry.priorFullTokens, priorCycles: entry.priorCycles,
      confirmedShift: entry.confirmedShift, shiftConfirm: entry.shiftConfirm,
      allowUpdate: true, roundVal: Math.round
    });
    if (tokenRes.mutated) {
      entry.priorFullTokens = tokenRes.priorFull;
      entry.priorCycles = tokenRes.priorCycles;
      entry.confirmedShift = tokenRes.confirmedShift;
      entry.shiftConfirm = tokenRes.shiftConfirm;
      mutated = true;
    }

    var estimatedFullUsd = null;
    if (costEligible) {
      var canUseCostRatio = !entry.midCycleReset || entry.anchorCostUsd !== null;
      var effCost = entry.midCycleReset
        ? (entry.anchorCostUsd !== null ? Math.max(0, observedCostUsd - entry.anchorCostUsd) : 0)
        : observedCostUsd;
      var costRes = qeEstimateSpace({
        samples: entry.samples, livePoint: livePoint, valueKey: "c",
        effVal: effCost, effUsed: effUsed, effReqs: effReqs,
        midCycleReset: entry.midCycleReset, canUseRatio: canUseCostRatio, cfg: cfg,
        prior: entry.priorBaseFullUsd, priorFull: entry.priorFullUsd, priorCycles: entry.priorUsdCycles,
        confirmedShift: entry.costConfirmedShift, shiftConfirm: entry.costShiftConfirm,
        allowUpdate: true, roundVal: qeRoundUsd
      });
      if (costRes.mutated) {
        entry.priorFullUsd = costRes.priorFull;
        entry.priorUsdCycles = costRes.priorCycles;
        entry.costConfirmedShift = costRes.confirmedShift;
        entry.costShiftConfirm = costRes.shiftConfirm;
        mutated = true;
      }
      estimatedFullUsd = costRes.estimatedFull;
    }

    if (mutated) {
      cal[cKey] = entry;
      saveQuotaCal(cal);
    }

    // Prefer active window's own blended rate after reset (v0.9.19 fix) rather than mixing pre-reset 7-day rates
    var activeWindowRate = null;
    if (costEligible) {
      var effCostNow = entry.midCycleReset
        ? (entry.anchorCostUsd !== null ? Math.max(0, observedCostUsd - entry.anchorCostUsd) : 0)
        : observedCostUsd;
      if (effTokens > 0 && qeFinitePos(effCostNow)) {
        activeWindowRate = effCostNow / effTokens;
      } else if (observedTokens > 0 && qeFinitePos(observedCostUsd)) {
        activeWindowRate = observedCostUsd / observedTokens;
      }
    }
    var convRate = qeFinitePos(activeWindowRate)
      ? activeWindowRate
      : computeRecentFamilyUsdPerToken(groupFam, hasDedicatedArgon);
    var estimatedFullTokens = (estimatedFullUsd !== null && qeFinitePos(convRate))
      ? Math.round(estimatedFullUsd / convRate)
      : tokenRes.estimatedFull;

    return {
      observedTokens: observedTokens,
      observedCostUsd: costEligible ? qeRoundUsd(observedCostUsd) : null,
      estimatedFullTokens: estimatedFullTokens,
      estimatedFullUsd: estimatedFullUsd,
      remainingTokens: estimatedFullTokens ? Math.round(estimatedFullTokens * win.remaining) : null,
      remainingUsd: estimatedFullUsd !== null ? qeRoundUsd(estimatedFullUsd * win.remaining) : null,
      requests: requests,
      usedFraction: usedFraction,
      costBased: estimatedFullUsd !== null
    };
  }

  /* ============================== Direct ConnectRPC Client ============================== */
  function rpc(method, body) {
    return fetch("/exa.language_server_pb.LanguageServerService/" + method, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Connect-Protocol-Version": "1"
      },
      body: JSON.stringify(body || {})
    }).then(function (res) {
      if (!res.ok) throw new Error("RPC " + method + " HTTP " + res.status);
      return res.json();
    });
  }

  function ensureTrajectoryLoaded(cascadeId) {
    if (!cascadeId) return Promise.resolve(false);
    if (state._loadedTraj[cascadeId]) return Promise.resolve(true);
    state._loadedTraj[cascadeId] = true;
    return rpc("LoadTrajectory", { cascadeId: cascadeId }).then(function () {
      return true;
    }).catch(function () {
      return false;
    });
  }

  function fetchGeneratorMetadataPages(cascadeId, startOffset) {
    var all = [];
    var offset = Number(startOffset) || 0;
    var guard = 0;
    function nextPage() {
      if (guard++ > 20) return Promise.resolve(all);
      return rpc("GetCascadeTrajectoryGeneratorMetadata", {
        cascadeId: cascadeId,
        generatorMetadataOffset: offset,
        includeMessages: false
      }).then(function (page) {
        var items = (page && (page.generatorMetadata || page.generatorMetadatas)) || [];
        if (!Array.isArray(items) || !items.length) return all;
        for (var i = 0; i < items.length; i++) all.push(items[i]);
        offset += items.length;
        if (items.length < 20) return all;
        return nextPage();
      });
    }
    return nextPage();
  }

  function fetchFullTrajectoryRehydrated(cascadeId) {
    return rpc("GetCascadeTrajectory", { cascadeId: cascadeId }).then(function (full) {
      var t = (full && full.trajectory) || {};
      var gens = Array.isArray(t.generatorMetadata) ? t.generatorMetadata.slice() : [];
      var steps = Array.isArray(t.steps) ? t.steps : [];
      var totalGen = Number(full && full.numTotalGeneratorMetadata) || gens.length;
      if (gens.length > 0 && totalGen > gens.length) {
        return fetchGeneratorMetadataPages(cascadeId, gens.length).then(function (more) {
          return { generators: gens.concat(more || []), steps: steps };
        }).catch(function () {
          return { generators: gens, steps: steps };
        });
      }
      return { generators: gens, steps: steps };
    });
  }

  function fetchAllGeneratorMetadata(cascadeId, allowLoadRetry) {
    return fetchGeneratorMetadataPages(cascadeId, 0).then(function (gens) {
      if (gens && gens.length) return gens;
      return fetchFullTrajectoryRehydrated(cascadeId).then(function (fullData) {
        if (fullData.generators && fullData.generators.length) return fullData.generators;
        if (allowLoadRetry && !state._loadedTraj[cascadeId]) {
          return ensureTrajectoryLoaded(cascadeId).then(function () {
            return fetchGeneratorMetadataPages(cascadeId, 0).catch(function () { return []; });
          });
        }
        return [];
      }).catch(function () {
        if (allowLoadRetry && !state._loadedTraj[cascadeId]) {
          return ensureTrajectoryLoaded(cascadeId).then(function () {
            return fetchGeneratorMetadataPages(cascadeId, 0).catch(function () { return []; });
          });
        }
        return [];
      });
    }).catch(function (err) {
      return fetchFullTrajectoryRehydrated(cascadeId).then(function (fullData) {
        if (fullData.generators && fullData.generators.length) return fullData.generators;
        if (allowLoadRetry && !state._loadedTraj[cascadeId]) {
          return ensureTrajectoryLoaded(cascadeId).then(function () {
            return fetchAllGeneratorMetadata(cascadeId, false);
          });
        }
        return [];
      }).catch(function () {
        if (allowLoadRetry && !state._loadedTraj[cascadeId]) {
          return ensureTrajectoryLoaded(cascadeId).then(function () {
            return fetchAllGeneratorMetadata(cascadeId, false);
          });
        }
        throw err;
      });
    });
  }

  function fetchAllSteps(cascadeId) {
    var all = [];
    var offset = 0;
    var guard = 0;
    function nextPage() {
      if (guard++ > 20) return Promise.resolve(all);
      return rpc("GetCascadeTrajectorySteps", {
        cascadeId: cascadeId,
        stepOffset: offset,
        trajectoryVerbosity: 3
      }).then(function (page) {
        var items = (page && page.steps) || [];
        if (!Array.isArray(items) || !items.length) return all;
        for (var i = 0; i < items.length; i++) all.push(items[i]);
        offset += items.length;
        if (items.length < 40) return all;
        return nextPage();
      });
    }
    return nextPage();
  }

  function fetchTrajectoryData(cascadeId, needSteps) {
    var tasks = [fetchAllGeneratorMetadata(cascadeId, true)];
    if (needSteps) tasks.push(fetchAllSteps(cascadeId).catch(function () { return []; }));
    return Promise.all(tasks).then(function (res) {
      var gens = res[0] || [];
      var stps = res[1] || [];
      if (gens.length === 0 || (needSteps && stps.length === 0)) {
        return fetchFullTrajectoryRehydrated(cascadeId).then(function (fullData) {
          return {
            generators: gens.length ? gens : (fullData.generators || []),
            steps: stps.length ? stps : (fullData.steps || [])
          };
        }).catch(function () {
          return { generators: gens, steps: stps };
        });
      }
      return { generators: gens, steps: stps };
    }).catch(function () {
      return fetchFullTrajectoryRehydrated(cascadeId).catch(function () {
        return ensureTrajectoryLoaded(cascadeId).then(function () {
          return fetchFullTrajectoryRehydrated(cascadeId);
        });
      });
    });
  }

  function detectActiveCascadeIdFromUrl() {
    try {
      var sp = new URLSearchParams(window.location.search || "");
      var cid = sp.get("cascadeId") || sp.get("conversationId");
      if (normalizeUuid(cid)) return cid.toLowerCase();
      var m = (window.location.pathname || "").match(/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
      if (m) return m[1].toLowerCase();
    } catch (_) {}
    return null;
  }

  function resolveCurrentConversationId() {
    var raw = detectActiveCascadeIdFromUrl();
    if (!raw) return null;
    var norm = normalizeUuid(raw) || raw;
    if (state && state.subToRoot) {
      if (state.subToRoot[raw]) raw = state.subToRoot[raw];
      else if (state.subToRoot[norm]) raw = state.subToRoot[norm];
    }
    var normTarget = normalizeUuid(raw) || raw;
    if (state && Array.isArray(state.conversations)) {
      for (var i = 0; i < state.conversations.length; i++) {
        var cid = state.conversations[i] && state.conversations[i].id;
        if (!cid) continue;
        if (cid === raw || normalizeUuid(cid) === normTarget) return cid;
      }
    }
    return raw;
  }

  function syncStatsScopeForCurrentConv(forceAuto) {
    var curCid = resolveCurrentConversationId();
    if (curCid) {
      if (forceAuto || state._lastAutoStatsCid !== curCid) {
        state._lastAutoStatsCid = curCid;
        state.statsScopeType = "conv";
        state.statsConvOnly = true;
        state.statsConvId = curCid;
        state.selectedProjectId = "";
        state.selectedBucketKey = null;
        state.lastBodyKey = "";
      }
    } else if (forceAuto || state._lastAutoStatsCid) {
      state._lastAutoStatsCid = "";
      state.statsScopeType = "all";
      state.statsConvOnly = false;
      state.statsConvId = null;
      state.selectedProjectId = "";
      state.selectedBucketKey = null;
      state.lastBodyKey = "";
    }
    return curCid;
  }

  function ensureConvStatsLoadedIfNeeded(cid) {
    if (!cid) return;
    var sumInfo = (state.summaries && state.summaries[cid]) || {};
    var convInfo = null;
    for (var ci = 0; ci < state.conversations.length; ci++) {
      if (state.conversations[ci].id === cid) { convInfo = state.conversations[ci]; break; }
    }
    var modMs = parseProtoTimeMs(sumInfo.lastModifiedTime) || (convInfo && convInfo.modifiedMs) || 0;
    var stepCount = Number(sumInfo.stepCount || (convInfo && convInfo.stepCount) || 0);
    var hasArchived = !!(state.ledger && state.ledger.archived && state.ledger.archived.cids && state.ledger.archived.cids[cid]);
    var needLoad = hasArchived || !isLedgerEntryFresh(cid, modMs, stepCount, false);
    if (!needLoad) {
      var subIds = findDelegatedIds(cid, [], state.summaries);
      for (var si = 0; si < subIds.length; si++) {
        var sSum = (state.summaries && state.summaries[subIds[si]]) || {};
        if (!isLedgerEntryFresh(subIds[si], parseProtoTimeMs(sSum.lastModifiedTime) || 0, Number(sSum.stepCount || 0), false)) {
          needLoad = true;
          break;
        }
      }
    }
    if (needLoad) {
      loadConversationStatsOnDemand(cid);
    }
  }

  function todayYmd() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function normalizeProjectId(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^(outside-of-project|swarm\/|sidecar:)/i.test(s)) return "";
    return s;
  }

  /* ============================== State ============================== */
  var prefs = loadPrefs();
  var initialLedger = loadLedger();
  var initialConvs = (initialLedger.meta && Array.isArray(initialLedger.meta.convs))
    ? initialLedger.meta.convs.map(function (c) {
        return Object.assign({}, c, { projectId: normalizeProjectId(c && c.projectId) });
      })
    : [];
  var initialProjects = (initialLedger.meta && Array.isArray(initialLedger.meta.projects))
    ? initialLedger.meta.projects.filter(function (p) { return p && normalizeProjectId(p.id) && Number(p.count || 0) > 0; })
    : [];
  var state = {
    open: false,
    connected: false,
    hydrated: false,
    lastError: "",
    activeTab: prefs.tab || "context",
    selectedGroupId: prefs.groupId || "",
    speedStyle: prefs.speedStyle || "cat",
    stripMode: prefs.stripMode === "minimal" ? "minimal" : "full",
    statsRange: prefs.range || "week",
    chartPeriod: prefs.chartPeriod || "day",
    chartAnchor: todayYmd(),
    disabledModels: {},
    expandedModel: null,
    selectedBucketKey: null,
    selectedConvId: null,
    statsConvId: null,
    statsLoadingConvId: null,
    statsConvOnly: false,
    statsScopeType: "all",
    _lastAutoStatsCid: "",
    selectedProjectId: "",
    convListExpanded: false,
    userEmail: "",
    quotas: [],
    conversations: initialConvs,
    projects: initialProjects,
    rpcProjects: [],
    summaries: {},
    subToRoot: {},
    metrics: null,
    subagentMetrics: null,
    ledger: initialLedger,
    ledgerRev: 1,
    missingPollCounts: {},
    emptyRetryCooldown: {},
    _loadedTraj: {},
    _lastProjectsAt: 0,
    coldBackfillDone: false,
    coldBackfillTimer: 0,
    statsScanning: false,
    statsScannedCount: 0,
    statsTotalCount: 0,
    lastQuotaAt: 0,
    lastPollAt: 0,
    lastStripKey: "",
    lastTabsKey: "",
    lastQminiKey: "",
    lastBodyKey: "",
    lastRenderedTab: "",
    busy: false,
    _pollPromise: null
  };

  /* ============================== Polling & Stats Scan ============================== */
  function pickActiveGroup() {
    if (!state.quotas.length) return null;
    if (state.selectedGroupId) {
      for (var i = 0; i < state.quotas.length; i++) {
        if (state.quotas[i].id === state.selectedGroupId) return state.quotas[i];
      }
    }
    var curModel = ((state.metrics && (state.metrics.routedModel || state.metrics.model)) || "").toLowerCase();
    if (curModel) {
      for (var j = 0; j < state.quotas.length; j++) {
        var nm = (state.quotas[j].name + " " + state.quotas[j].id).toLowerCase();
        if (curModel.indexOf("gemini") !== -1 && nm.indexOf("gemini") !== -1) return state.quotas[j];
        if ((curModel.indexOf("claude") !== -1 || curModel.indexOf("gpt") !== -1) &&
            (nm.indexOf("claude") !== -1 || nm.indexOf("3p") !== -1 || nm.indexOf("gpt") !== -1)) {
          return state.quotas[j];
        }
      }
    }
    return state.quotas[0];
  }

  function refreshQuotas(force) {
    if (!force && state.quotas.length && Date.now() - state.lastQuotaAt < 25000) {
      return Promise.resolve();
    }
    return Promise.all([
      rpc("GetUserStatus", {}).catch(function () { return null; }),
      rpc("RetrieveUserQuotaSummary", force ? { forceRefresh: true } : {}).catch(function () { return null; })
    ]).then(function (pair) {
      var user = pair[0];
      var qResp = pair[1];
      if (user) learnModelAliasesFromUserStatus(user);
      if (user && user.userStatus && user.userStatus.email) {
        state.userEmail = user.userStatus.email;
      }
      var parsed = parseQuotaSummary(qResp, user);
      if (parsed.length || qResp || user) {
        state.connected = true;
        state.hydrated = true;
        state.quotas = parsed;
        state.lastQuotaAt = Date.now();
      }
    });
  }

  var INTERNAL_TRAJ_TYPE_RE = /SIDE_QUESTION|KNOWLEDGE_GENERATION|BRAIN_UPDATE|COMMIT_MESSAGE|CHECKPOINT|LLM_JUDGE|BROWSER|BACKGROUND_RESEARCH|SUPERCOMPLETE|APPLIER|TOOL_CALL_PROPOSAL|TRAJECTORY_CHOICE|PASSIVE_CODER/i;
  var INTERNAL_TRAJ_TYPE_NUMS = { 3: true, 6: true, 11: true, 12: true, 13: true, 14: true, 16: true, 20: true, 21: true, 22: true, 23: true };

  function readStoreSnapshot() {
    var out = { summaries: {}, projects: [], hasInitial: false, available: false };
    try {
      var stObj = window.__agyStore;
      if (!stObj || typeof stObj.getState !== "function") return out;
      var st = stObj.getState();
      if (!st || typeof st !== "object") return out;
      out.available = true;
      var ts = st.trajectorySummaries;
      if (ts && typeof ts === "object") {
        out.hasInitial = !!ts.hasLoadedInitialSummaries;
        if (ts.summaries && typeof ts.summaries === "object") {
          Object.keys(ts.summaries).forEach(function (k) { out.summaries[k] = ts.summaries[k]; });
        }
        if (ts.externalSummaries && typeof ts.externalSummaries === "object") {
          Object.keys(ts.externalSummaries).forEach(function (k) {
            if (!out.summaries[k]) out.summaries[k] = ts.externalSummaries[k];
          });
        }
      }
      var sp = st.sidebarProjects;
      if (sp && Array.isArray(sp.projects)) {
        for (var i = 0; i < sp.projects.length; i++) {
          var p = sp.projects[i];
          var pid = normalizeProjectId(p && p.id);
          if (!pid) continue;
          out.projects.push({
            id: pid,
            name: String(p.name || pid),
            hideWhenEmpty: !!p.hideWhenEmpty,
            folderUris: Array.isArray(p.folderUris) ? p.folderUris.slice() : []
          });
        }
      }
    } catch (_) {}
    return out;
  }

  function refreshProjects(force) {
    if (!force && state.rpcProjects.length && Date.now() - state._lastProjectsAt < 60000) {
      return Promise.resolve();
    }
    return rpc("ListProjects", {}).then(function (resp) {
      var ids = (resp && Array.isArray(resp.projectIds)) ? resp.projectIds : [];
      if (!ids.length) {
        state._lastProjectsAt = Date.now();
        return;
      }
      return rpc("ReadProjects", { ids: ids }).then(function (rResp) {
        var list = (rResp && Array.isArray(rResp.projects)) ? rResp.projects : [];
        var out = [];
        for (var i = 0; i < list.length; i++) {
          var p = list[i];
          var pid = normalizeProjectId(p && p.id);
          if (!pid) continue;
          out.push({
            id: pid,
            name: String(p.name || p.title || pid),
            hideWhenEmpty: !!p.hideWhenEmpty,
            folderUris: Array.isArray(p.folderUris) ? p.folderUris.slice() : []
          });
        }
        state.rpcProjects = out;
        state._lastProjectsAt = Date.now();
      });
    }).catch(function () {});
  }

  function isVisibleUserConversation(id, v) {
    if (!v || typeof v !== "object") return false;
    if (v.annotations && v.annotations.archived) return false;
    var normId = normalizeUuid(id);
    var meta = v.trajectoryMetadata;
    if (meta && typeof meta === "object") {
      if (meta.isBattleModeFork) return false;
      if (meta.sourceMetadata && meta.sourceMetadata.hideFromConversationList) return false;
      var parents = extractParentLinks(meta);
      for (var pi = 0; pi < parents.length; pi++) {
        if (parents[pi] && parents[pi] !== normId) return false;
      }
    }
    if (typeof v.trajectoryType === "number") {
      if (INTERNAL_TRAJ_TYPE_NUMS[v.trajectoryType]) return false;
    } else if (v.trajectoryType) {
      if (INTERNAL_TRAJ_TYPE_RE.test(String(v.trajectoryType))) return false;
    }
    var title = String((v.annotations && v.annotations.title) || v.summary || "").trim();
    var steps = Number(v.stepCount || 0);
    if (!title && steps <= 0 && !parseProtoTimeMs(v.lastUserInputTime) && !parseProtoTimeMs(v.lastModifiedTime)) return false;
    return true;
  }

  function rebuildProjectList(convList, storeProjects) {
    var projMap = Object.create(null);
    var ordered = [];
    var addProj = function (p) {
      var pid = normalizeProjectId(p && p.id);
      if (!pid || projMap[pid]) return;
      var entry = { id: pid, name: p.name || pid, count: 0, hideWhenEmpty: !!p.hideWhenEmpty };
      projMap[pid] = entry;
      ordered.push(entry);
    };
    if (Array.isArray(storeProjects)) storeProjects.forEach(addProj);
    if (Array.isArray(state.rpcProjects)) state.rpcProjects.forEach(addProj);
    if (!ordered.length && state.ledger.meta && Array.isArray(state.ledger.meta.projects)) {
      state.ledger.meta.projects.forEach(addProj);
    }
    var standaloneCount = 0;
    for (var i = 0; i < convList.length; i++) {
      var pid = normalizeProjectId(convList[i].projectId);
      if (pid) {
        if (!projMap[pid]) addProj({ id: pid, name: pid, hideWhenEmpty: false });
        projMap[pid].count++;
      } else {
        standaloneCount++;
      }
    }
    var visible = ordered.filter(function (p) { return p.count > 0; });
    if (standaloneCount > 0 && visible.length > 0) {
      visible.push({ id: "__standalone__", name: tr("scopeStandalone"), count: standaloneCount, isStandalone: true });
    }
    return visible;
  }

  function mergeSummaryEntry(base, extra) {
    if (!base) return extra;
    if (!extra) return base;
    var baseSteps = Number(base.stepCount || 0);
    var extraSteps = Number(extra.stepCount || 0);
    var baseMod = parseProtoTimeMs(base.lastModifiedTime);
    var extraMod = parseProtoTimeMs(extra.lastModifiedTime);
    var primary = (extraSteps > baseSteps || extraMod > baseMod) ? extra : base;
    var secondary = primary === extra ? base : extra;
    return {
      summary: primary.summary || secondary.summary || "",
      annotations: primary.annotations || secondary.annotations || null,
      stepCount: Math.max(baseSteps, extraSteps),
      lastModifiedTime: Math.max(baseMod, extraMod) ? new Date(Math.max(baseMod, extraMod)).toISOString() : (primary.lastModifiedTime || secondary.lastModifiedTime || ""),
      lastUserInputTime: primary.lastUserInputTime || secondary.lastUserInputTime || "",
      createdTime: primary.createdTime || secondary.createdTime || "",
      status: primary.status || secondary.status || "",
      trajectoryType: primary.trajectoryType !== undefined ? primary.trajectoryType : secondary.trajectoryType,
      trajectoryMetadata: primary.trajectoryMetadata || secondary.trajectoryMetadata || null
    };
  }

  function refreshConversations() {
    var fullFetch = true;
    return rpc("GetAllCascadeTrajectories", { excludeSubtrajectories: false }).catch(function () {
      fullFetch = false;
      return rpc("GetAllCascadeTrajectories", { excludeSubtrajectories: true });
    }).catch(function () {
      fullFetch = false;
      return { trajectorySummaries: {} };
    }).then(function (resp) {
      var rpcMap = (resp && resp.trajectorySummaries && typeof resp.trajectorySummaries === "object")
        ? resp.trajectorySummaries
        : {};
      var snap = readStoreSnapshot();
      var allMap = Object.create(null);
      var rpcKeys = Object.keys(rpcMap);
      // Redux snap.summaries is the full authoritative conversation list from the app.
      // GetAllCascadeTrajectories only returns trajectories currently loaded in Go memory,
      // so it must enrich snap.summaries and NEVER prune conversations absent from rpcMap.
      Object.keys(snap.summaries).forEach(function (id) {
        allMap[id] = snap.summaries[id];
      });
      rpcKeys.forEach(function (id) {
        allMap[id] = mergeSummaryEntry(allMap[id], rpcMap[id]);
      });

      var allKeys = Object.keys(allMap);
      if (allKeys.length > 0) {
        state.connected = true;
        state.hydrated = true;
        var authoritative = snap.hasInitial || (fullFetch && Object.keys(rpcMap).length > 0 && !snap.available);
        if (authoritative) {
          state.summaries = allMap;
        } else {
          var merged = state.summaries && typeof state.summaries === "object" ? Object.assign({}, state.summaries) : {};
          allKeys.forEach(function (id) { merged[id] = mergeSummaryEntry(merged[id], allMap[id]); });
          state.summaries = merged;
        }
      }

      var topIdSet = Object.create(null);
      var list = [];
      Object.keys(state.summaries).forEach(function (id) {
        var v = state.summaries[id] || {};
        if (!isVisibleUserConversation(id, v)) return;
        topIdSet[id] = true;
        var normId = normalizeUuid(id);
        if (normId) topIdSet[normId] = true;
        var title = String((v.annotations && v.annotations.title) || v.summary || "").trim();
        var modMs = parseProtoTimeMs(v.lastModifiedTime) || parseProtoTimeMs(v.lastUserInputTime) || parseProtoTimeMs(v.createdTime) || 0;
        var pid = normalizeProjectId(v.trajectoryMetadata && v.trajectoryMetadata.projectId);
        list.push({
          id: id,
          title: title || tr("unnamedConv"),
          projectId: pid,
          modifiedAt: modMs ? new Date(modMs).toISOString() : "",
          modifiedMs: modMs,
          status: v.status || "",
          stepCount: Number(v.stepCount || 0)
        });
      });
      list.sort(function (a, b) { return b.modifiedMs - a.modifiedMs; });

      var hasAuthoritativeSnapshot = snap.hasInitial || (fullFetch && Object.keys(rpcMap).length > 0 && !snap.available);
      if (list.length > 0 || (hasAuthoritativeSnapshot && !list.length)) {
        state.conversations = list;
        state.projects = rebuildProjectList(list, snap.projects);
        // Persist lightweight metadata in ledger so cold start never shows blank counts/projects
        var nextMetaConvs = list.slice(0, 60).map(function (c) {
          return { id: c.id, title: c.title, projectId: c.projectId || "", modifiedMs: c.modifiedMs || 0, stepCount: c.stepCount || 0 };
        });
        var nextMetaProjs = state.projects.filter(function (p) { return !p.isStandalone && p.count > 0; }).map(function (p) {
          return { id: p.id, name: p.name, count: p.count };
        });
        if (!state.ledger.meta) state.ledger.meta = { convs: [], projects: [] };
        var prevSig = JSON.stringify(state.ledger.meta);
        var nextMeta = { convs: nextMetaConvs, projects: nextMetaProjs };
        if (JSON.stringify(nextMeta) !== prevSig) {
          state.ledger.meta = nextMeta;
          scheduleSaveStatsCache();
        }
      } else if (state.conversations.length) {
        state.projects = rebuildProjectList(state.conversations, snap.projects);
      }

      // Build subagent -> rootId mapping across all visible top conversations
      var nextSubToRoot = Object.create(null);
      for (var li = 0; li < state.conversations.length; li++) {
        var rootCid = state.conversations[li].id;
        var kids = findDelegatedIds(rootCid, [], state.summaries);
        for (var ki = 0; ki < kids.length; ki++) {
          nextSubToRoot[kids[ki]] = rootCid;
          var existingSub = state.ledger.active[kids[ki]];
          if (existingSub && !existingSub.rootId) {
            existingSub.rootId = rootCid;
          }
        }
      }
      state.subToRoot = nextSubToRoot;

      // Only reset selection / archive deleted chats when we have an authoritative full snapshot
      if (hasAuthoritativeSnapshot && allKeys.length > 0) {
        if (state.selectedConvId && !topIdSet[state.selectedConvId]) {
          state.selectedConvId = null;
        }
        if (state.statsConvId && !topIdSet[state.statsConvId]) {
          state.statsConvId = null;
          if (state.statsScopeType === "conv") state.statsScopeType = "all";
          state.statsConvOnly = false;
        }
        if (state.metrics && state.metrics.conversationId && !topIdSet[state.metrics.conversationId]) {
          state.metrics = null;
          state.subagentMetrics = null;
          state.lastFetchedSig = "";
        }

        // Archive conversations confirmed absent for 2 consecutive authoritative full polls (never wipe history!)
        var presentSet = Object.create(null);
        for (var ai = 0; ai < allKeys.length; ai++) {
          presentSet[allKeys[ai]] = true;
          var nAid = normalizeUuid(allKeys[ai]);
          if (nAid) presentSet[nAid] = true;
        }
        var archivedAny = false;
        Object.keys(state.ledger.active).forEach(function (cid) {
          var nCid = normalizeUuid(cid);
          if (presentSet[cid] || (nCid && presentSet[nCid])) {
            delete state.missingPollCounts[cid];
          } else {
            var misses = (state.missingPollCounts[cid] || 0) + 1;
            state.missingPollCounts[cid] = misses;
            if (misses >= 2) {
              if (archiveConversation(cid, true)) archivedAny = true;
              delete state.missingPollCounts[cid];
            }
          }
        });
        if (archivedAny) {
          state.ledgerRev++;
          scheduleSaveStatsCache();
        }
      }
    });
  }

  function isConversationLive(cid) {
    if (!cid) return false;
    var norm = normalizeUuid(cid);
    if (state.summaries && (state.summaries[cid] || (norm && state.summaries[norm]))) return true;
    if (state.subToRoot && (state.subToRoot[cid] || (norm && state.subToRoot[norm]))) return true;
    for (var i = 0; i < state.conversations.length; i++) {
      if (state.conversations[i].id === cid || (norm && normalizeUuid(state.conversations[i].id) === norm)) return true;
    }
    return false;
  }

  function isLedgerEntryFresh(cid, modMs, stepCount, force) {
    if (force) return false;
    var cached = state.ledger.active[cid];
    if (!cached || cached.v !== 3 || !Array.isArray(cached.records) || !cached.records.length) return false;
    if (modMs && cached.modifiedMs < modMs) return false;
    if (stepCount && cached.stepCount < stepCount) return false;
    return true;
  }

  function fetchAndCacheTrajectory(cid, rootId, modMs, stepCount, force) {
    var cached = state.ledger.active[cid];
    if (isLedgerEntryFresh(cid, modMs, stepCount, force)) {
      if (rootId && !cached.rootId) cached.rootId = rootId;
      return Promise.resolve({ records: cached.records, fromCache: true });
    }
    var archivedTs = Number((state.ledger.archived && state.ledger.archived.cids && state.ledger.archived.cids[cid]) || 0);
    var liveNow = isConversationLive(cid);
    if (!force && !liveNow && archivedTs && (!modMs || modMs <= archivedTs)) {
      return Promise.resolve({ records: [], skippedArchived: true });
    }
    var cooldownUntil = state.emptyRetryCooldown[cid] || 0;
    if (!force && cooldownUntil > Date.now()) {
      return Promise.resolve({ records: (cached && cached.records) || [], skippedCooldown: true });
    }
    return fetchAllGeneratorMetadata(cid, true).then(function (gens) {
      var mm = computeTrajectoryMetrics(gens || [], [], cid);
      if (mm.records.length === 0) {
        if (stepCount > 0 || liveNow) state.emptyRetryCooldown[cid] = Date.now() + 30000;
        return { records: (cached && cached.records) || [], emptyRetry: true };
      }
      var finalRecs = mm.records;
      if (archivedTs) {
        if (liveNow || force) {
          resurrectArchivedConversation(cid, finalRecs, modMs);
        } else {
          finalRecs = finalRecs.filter(function (r) { return (Number(r.ts) || 0) > archivedTs; });
        }
      }
      if (finalRecs.length > 0) {
        state.ledger.active[cid] = {
          v: 3,
          modifiedMs: modMs || Date.now(),
          stepCount: stepCount || 0,
          rootId: rootId || (cached && cached.rootId) || "",
          records: finalRecs
        };
        delete state.emptyRetryCooldown[cid];
        state.ledgerRev++;
        scheduleSaveStatsCache();
      }
      return { records: finalRecs, fromCache: false };
    }).catch(function () {
      return { records: (cached && cached.records) || [], failed: true };
    });
  }

  function loadConversationStatsOnDemand(cid) {
    if (!cid) return Promise.resolve();
    var sumInfo = state.summaries[cid] || {};
    var convInfo = null;
    for (var i = 0; i < state.conversations.length; i++) {
      if (state.conversations[i].id === cid) { convInfo = state.conversations[i]; break; }
    }
    var modMs = parseProtoTimeMs(sumInfo.lastModifiedTime) || (convInfo && convInfo.modifiedMs) || 0;
    var stepCount = Number(sumInfo.stepCount || (convInfo && convInfo.stepCount) || 0);
    state.statsLoadingConvId = cid;
    state.lastBodyKey = "";
    if (state.open && state.activeTab === "stats") renderSheetBody(true);

    return fetchAndCacheTrajectory(cid, "", modMs, stepCount, true).then(function () {
      var subIds = findDelegatedIds(cid, [], state.summaries);
      var dirtySubs = [];
      for (var si = 0; si < subIds.length; si++) {
        var sid = subIds[si];
        var sSum = state.summaries[sid] || {};
        var sModMs = parseProtoTimeMs(sSum.lastModifiedTime) || modMs;
        var sSteps = Number(sSum.stepCount || 0);
        if (!isLedgerEntryFresh(sid, sModMs, sSteps, false)) {
          dirtySubs.push({ id: sid, modMs: sModMs, stepCount: sSteps });
        }
      }
      if (!dirtySubs.length) return;
      return new Promise(function (resolve) {
        var idx = 0;
        function nextBatch() {
          if (idx >= dirtySubs.length) { resolve(); return; }
          var batch = dirtySubs.slice(idx, idx + 3);
          idx += 3;
          Promise.all(batch.map(function (it) {
            return fetchAndCacheTrajectory(it.id, cid, it.modMs, it.stepCount, true);
          })).then(function () {
            if (idx < dirtySubs.length) setTimeout(nextBatch, 60);
            else nextBatch();
          });
        }
        nextBatch();
      });
    }).then(function () {
      if (state.statsLoadingConvId === cid) state.statsLoadingConvId = null;
      flushStatsCacheNow();
      state.lastBodyKey = "";
      if (state.open) renderSheet();
    }).catch(function () {
      if (state.statsLoadingConvId === cid) state.statsLoadingConvId = null;
      state.lastBodyKey = "";
      if (state.open) renderSheet();
    });
  }

  function buildSubagentAggregate(subIds, mainRecords) {
    var seenRid = Object.create(null);
    if (Array.isArray(mainRecords)) {
      for (var mi = 0; mi < mainRecords.length; mi++) {
        if (mainRecords[mi].rid) seenRid[mainRecords[mi].rid] = true;
      }
    }
    var agg = { count: subIds.length, loaded: 0, uncached: 0, cached: 0, cacheWrite: 0, output: 0, total: 0, requests: 0, byModel: [] };
    var allSubRecs = [];
    for (var i = 0; i < subIds.length; i++) {
      var sid = subIds[i];
      var e = state.ledger.active[sid];
      if (!e || !Array.isArray(e.records) || !e.records.length) continue;
      agg.loaded++;
      for (var j = 0; j < e.records.length; j++) {
        var r = e.records[j];
        if (r.rid) {
          if (seenRid[r.rid]) continue;
          seenRid[r.rid] = true;
        }
        var u = r.uncached || 0, cr = r.cached || 0, cw = r.cacheWrite || 0, o = r.output || 0;
        var tot = u + cr + cw + o;
        if (tot <= 0) continue;
        agg.uncached += u;
        agg.cached += cr;
        agg.cacheWrite += cw;
        agg.output += o;
        agg.total += tot;
        agg.requests += 1;
        allSubRecs.push(r);
      }
    }
    agg.byModel = summarizeRecordsByModel(allSubRecs);
    return agg;
  }

  function refreshActiveTrajectory(force) {
    var urlCid = detectActiveCascadeIdFromUrl();
    var validUrlCid = null;
    if (urlCid) {
      for (var ui = 0; ui < state.conversations.length; ui++) {
        if (state.conversations[ui].id === urlCid) { validUrlCid = urlCid; break; }
      }
    }
    var targetId = state.selectedConvId || validUrlCid || (state.conversations[0] && state.conversations[0].id) || null;
    if (!targetId) {
      if (!state.metrics) {
        state.subagentMetrics = null;
      }
      return Promise.resolve();
    }
    var sumInfo = state.summaries[targetId] || {};
    var sumSteps = Number(sumInfo.stepCount || 0);
    var sumModMs = parseProtoTimeMs(sumInfo.lastModifiedTime) || 0;
    var running = typeof window.__agyIsChatRunning === "function" && window.__agyIsChatRunning();
    var knownSubIds = findDelegatedIds(targetId, [], state.summaries);
    var subSigParts = [];
    for (var ksi = 0; ksi < knownSubIds.length; ksi++) {
      var ks = state.summaries[knownSubIds[ksi]];
      subSigParts.push(knownSubIds[ksi].slice(0, 8) + ":" + (ks ? ((ks.stepCount || 0) + ":" + parseProtoTimeMs(ks.lastModifiedTime)) : ""));
    }
    var sig = targetId + "|" + sumModMs + "|" + sumSteps + "|" + (sumInfo.status || "") + "|s:" + subSigParts.join(",");
    // Skip redundant step/generator RPC + recomputation when neither main nor subagents changed
    if (!force && !running && state.metrics && state.metrics.conversationId === targetId && state.lastFetchedSig === sig) {
      return Promise.resolve();
    }
    var needSteps = !!state.open || !!force || !state.metrics || state.metrics.conversationId !== targetId;
    return fetchTrajectoryData(targetId, needSteps).then(function (data) {
      var m = computeTrajectoryMetrics(data.generators, data.steps, targetId);
      /* v0.9.14 resilience: do not wipe valid metrics with an empty transient response for same conv */
      if (state.metrics && state.metrics.conversationId === targetId && m.requests === 0 && state.metrics.requests > 0) {
        return;
      }
      state.metrics = m;
      state.lastFetchedSig = sig;
      // Only write valid non-empty records into active ledger (resurrect if previously archived)
      if (m.records.length > 0) {
        var archivedTs = Number((state.ledger.archived && state.ledger.archived.cids && state.ledger.archived.cids[targetId]) || 0);
        if (archivedTs) resurrectArchivedConversation(targetId, m.records, sumModMs);
        state.ledger.active[targetId] = {
          v: 3,
          modifiedMs: sumModMs || Date.now(),
          stepCount: sumSteps || m.steps || 0,
          rootId: "",
          records: m.records
        };
        delete state.emptyRetryCooldown[targetId];
        state.ledgerRev++;
        scheduleSaveStatsCache();
      }

      // Discover ALL delegated subagents (BFS across invokeSubagent steps + summaries metadata, no 12-item cap)
      var subIds = findDelegatedIds(targetId, data.steps, state.summaries);
      if (!subIds.length) {
        state.subagentMetrics = null;
        return;
      }

      // Immediately aggregate any already-cached subagents so strip/sheet show numbers without waiting
      state.subagentMetrics = buildSubagentAggregate(subIds, m.records);

      // Fetch only dirty/uncached subagents in throttled batches of 3 (80ms gap)
      var dirtySubs = [];
      for (var si = 0; si < subIds.length; si++) {
        var sid = subIds[si];
        var sSum = state.summaries[sid] || {};
        var sModMs = parseProtoTimeMs(sSum.lastModifiedTime) || 0;
        var sSteps = Number(sSum.stepCount || 0);
        if (!isLedgerEntryFresh(sid, sModMs, sSteps, false)) {
          dirtySubs.push({ id: sid, modMs: sModMs, stepCount: sSteps });
        } else if (state.ledger.active[sid] && !state.ledger.active[sid].rootId) {
          state.ledger.active[sid].rootId = targetId;
        }
      }
      if (!dirtySubs.length) return;

      return new Promise(function (resolve) {
        var idx = 0;
        function nextBatch() {
          if (idx >= dirtySubs.length) {
            if (state.metrics && state.metrics.conversationId === targetId) {
              state.subagentMetrics = buildSubagentAggregate(subIds, m.records);
              state.lastStripKey = "";
              state.lastTabsKey = "";
              state.lastBodyKey = "";
              renderStrip();
              if (state.open) renderSheet();
            }
            resolve();
            return;
          }
          var batch = dirtySubs.slice(idx, idx + 3);
          idx += 3;
          Promise.all(batch.map(function (item) {
            return fetchAndCacheTrajectory(item.id, targetId, item.modMs, item.stepCount, false);
          })).then(function () {
            if (state.metrics && state.metrics.conversationId === targetId) {
              state.subagentMetrics = buildSubagentAggregate(subIds, m.records);
            }
            if (idx < dirtySubs.length) setTimeout(nextBatch, 80);
            else nextBatch();
          });
        }
        nextBatch();
      });
    });
  }

  function scanUsageStatistics(force) {
    if (state.statsScanning || !state.conversations.length) return;
    var topConvs = state.conversations.slice(0, 36);
    var candMap = Object.create(null);
    var candidates = [];
    var addCand = function (id, rootId, modMs, stepCount) {
      if (!id || candMap[id] || candidates.length >= 160) return;
      candMap[id] = true;
      candidates.push({ id: id, rootId: rootId || "", modifiedMs: modMs || 0, stepCount: stepCount || 0 });
    };
    for (var i = 0; i < topConvs.length; i++) {
      var c = topConvs[i];
      addCand(c.id, "", c.modifiedMs, c.stepCount);
      var subs = findDelegatedIds(c.id, [], state.summaries);
      for (var si = 0; si < subs.length; si++) {
        var sid = subs[si];
        var sSum = state.summaries[sid] || {};
        addCand(sid, c.id, parseProtoTimeMs(sSum.lastModifiedTime) || c.modifiedMs, Number(sSum.stepCount || 0));
      }
    }

    var toFetch = [];
    var now = Date.now();
    for (var j = 0; j < candidates.length; j++) {
      var item = candidates[j];
      if (!force) {
        if (isLedgerEntryFresh(item.id, item.modifiedMs, item.stepCount, false)) {
          if (item.rootId && state.ledger.active[item.id] && !state.ledger.active[item.id].rootId) {
            state.ledger.active[item.id].rootId = item.rootId;
          }
          continue;
        }
        if ((state.emptyRetryCooldown[item.id] || 0) > now) continue;
      }
      toFetch.push(item);
    }

    if (!toFetch.length) {
      if (state.open && state.activeTab === "stats") renderSheetBody(true);
      return;
    }
    state.statsScanning = true;
    state.statsScannedCount = candidates.length - toFetch.length;
    state.statsTotalCount = candidates.length;
    if (state.open && state.activeTab === "stats") renderSheetBody(true);

    var idx = 0;
    function step() {
      if (!dashMounted) {
        state.statsScanning = false;
        flushStatsCacheNow();
        return;
      }
      if (idx >= toFetch.length) {
        state.statsScanning = false;
        flushStatsCacheNow();
        // Refresh subagent aggregate for current active conversation if needed
        if (state.metrics && state.metrics.conversationId) {
          var curSubIds = findDelegatedIds(state.metrics.conversationId, [], state.summaries);
          if (curSubIds.length) {
            state.subagentMetrics = buildSubagentAggregate(curSubIds, state.metrics.records);
            state.lastStripKey = "";
            renderStrip();
          }
        }
        if (state.open) renderSheet();
        return;
      }
      // Yield gently to typing/scrolling/backgrounding so Android WebView stays responsive
      if (document.hidden || window.__agyTypingActive || window.__agyScrollingActive) {
        setTimeout(step, 600);
        return;
      }
      var batch = toFetch.slice(idx, idx + 3);
      idx += 3;
      Promise.all(batch.map(function (it) {
        return fetchAndCacheTrajectory(it.id, it.rootId, it.modifiedMs, it.stepCount, !!force);
      })).then(function () {
        state.statsScannedCount = Math.min(state.statsTotalCount, state.statsScannedCount + batch.length);
        if (state.open && state.activeTab === "stats") renderSheetBody();
        setTimeout(step, 120);
      });
    }
    step();
  }

  function scheduleColdBackfillIfNeeded() {
    if (state.coldBackfillDone || !state.conversations.length) return;
    state.coldBackfillDone = true;
    var recentCutoff = Date.now() - 7 * 86400000;
    var needBackfill = false;
    var checkList = state.conversations.slice(0, 20);
    for (var i = 0; i < checkList.length; i++) {
      var c = checkList[i];
      if (c.modifiedMs && c.modifiedMs < recentCutoff) continue;
      if (!isLedgerEntryFresh(c.id, c.modifiedMs, c.stepCount, false)) {
        needBackfill = true;
        break;
      }
      var subs = findDelegatedIds(c.id, [], state.summaries);
      for (var si = 0; si < subs.length; si++) {
        var sSum = state.summaries[subs[si]] || {};
        if (!isLedgerEntryFresh(subs[si], parseProtoTimeMs(sSum.lastModifiedTime) || 0, Number(sSum.stepCount || 0), false)) {
          needBackfill = true;
          break;
        }
      }
      if (needBackfill) break;
    }
    if (!needBackfill) return;
    if (state.coldBackfillTimer) clearTimeout(state.coldBackfillTimer);
    state.coldBackfillTimer = setTimeout(function () {
      state.coldBackfillTimer = 0;
      if (!dashMounted || document.hidden || state.statsScanning) return;
      scanUsageStatistics(false);
    }, 1500);
  }

  function pollAll(force) {
    if (state.busy && !force) return state._pollPromise || Promise.resolve();
    if (document.hidden && !force) return Promise.resolve();
    state.busy = true;
    var p = Promise.all([
      refreshQuotas(!!force).catch(function (e) { state.lastError = String((e && e.message) || e); }),
      refreshProjects(!!force).then(function () { return refreshConversations(); }).then(function () { return refreshActiveTrajectory(!!force); }).catch(function (e) { state.lastError = String((e && e.message) || e); })
    ]).then(function () {
      state.busy = false;
      state._pollPromise = null;
      state.lastPollAt = Date.now();
      scheduleColdBackfillIfNeeded();
      try {
        if (window.AgyExtensions && typeof window.AgyExtensions.emit === "function") {
          window.AgyExtensions.emit("metrics:update", {
            connected: state.connected,
            tps: state.metrics ? state.metrics.tps : null,
            latestTps: state.metrics ? state.metrics.latestTps : null,
            context: state.metrics ? state.metrics.context : null,
            quota: state.quotas
          });
        }
      } catch (_) {}
      renderStrip();
      if (state.open) renderSheet();
    });
    state._pollPromise = p;
    return p;
  }

  /* ============================== Styles (100% Live Theme Sync) ============================== */
  function injectStyles() {
    if (document.getElementById("agy-dash-v095-css")) return;
    var st = document.createElement("style");
    st.id = "agy-dash-v095-css";
    st.textContent = [
      /* Pixel-Art Cat Theme Variables */
      ":root{--cat:var(--primary,#38bdf8);--cat-shade:color-mix(in srgb,var(--primary,#38bdf8) 70%,var(--background,#18181b));",
      "--cat-light:color-mix(in srgb,var(--primary,#38bdf8) 18%,var(--foreground,#f4f4f5));",
      "--cat-outline:color-mix(in srgb,var(--primary,#38bdf8) 28%,var(--background,#18181b));",
      "--cat-pink:color-mix(in srgb,var(--primary,#38bdf8) 45%,#fb7185);--cat-eye:var(--background,#18181b);",
      "--cat-whisker:color-mix(in srgb,var(--primary,#38bdf8) 32%,var(--foreground,#f4f4f5));",
      "--cat-tip:var(--foreground,#f4f4f5);--cat-tint:color-mix(in srgb,var(--primary,#38bdf8) 16%,transparent);}",
      "html.light{--cat-shade:color-mix(in srgb,var(--primary,#0284c7) 72%,var(--foreground,#0f172a));",
      "--cat-light:color-mix(in srgb,var(--primary,#0284c7) 16%,#ffffff);",
      "--cat-outline:color-mix(in srgb,var(--primary,#0284c7) 28%,var(--foreground,#0f172a));",
      "--cat-eye:var(--foreground,#0f172a);--cat-whisker:color-mix(in srgb,var(--primary,#0284c7) 38%,var(--foreground,#0f172a));",
      "--cat-tint:color-mix(in srgb,var(--primary,#0284c7) 12%,transparent);}",

      /* Inline composer strip (v0.9.21 Outer Capsule + 3 Segments: Speed / Tokens+Cache / Context, 100% Live Theme Sync) */
      /* Dedicated 26px dock row below composer footer for pulse strip */
      "#agy-pulse-dock-row{display:flex;align-items:center;gap:6px;width:100%;height:26px;min-height:26px;max-height:26px;margin-top:3px;padding:0 6px 0 14px;box-sizing:border-box;overflow:hidden;contain:layout style paint;}",
      "#agy-pulse-pill{display:inline-flex;align-items:center;height:26px;border-radius:999px;box-sizing:border-box;max-width:100%;overflow:hidden;contain:layout style paint;",
      "border:1px solid var(--border,rgba(127,127,127,.28));background:color-mix(in srgb,var(--secondary,var(--card,var(--background))) 70%,transparent);",
      "color:var(--foreground);transition:background .15s,border-color .15s;}",
      "#agy-pulse-strip-toggle{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:24px;padding:0;margin:0;border:0;background:transparent;",
      "color:var(--muted-foreground,#888);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .14s,transform .18s;}",
      "#agy-pulse-strip-toggle:active{color:var(--foreground);transform:scale(.9);}",
      "#agy-pulse-strip-toggle svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s ease;}",
      "#agy-pulse-pill.minimal #agy-pulse-strip-toggle svg{transform:rotate(180deg);}",
      "#agy-pulse-strip{display:inline-flex;align-items:center;gap:2px;height:24px;padding:0 5px 0 0;margin:0;border:0;background:transparent;contain:layout style paint;",
      "color:var(--foreground);font:inherit;font-size:10.5px;line-height:1;flex-shrink:1;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;",
      "white-space:nowrap;user-select:none;font-variant-numeric:tabular-nums;}",
      "#agy-pulse-strip::-webkit-scrollbar{display:none;}",
      "#agy-pulse-pill.minimal #agy-pulse-strip{gap:2px;padding:0 5px 0 0;}",
      "#agy-pulse-strip .agdp-seg{display:inline-flex;align-items:center;gap:3.5px;height:20px;padding:0 5.5px;margin:0;border:0;border-radius:999px;background:transparent;",
      "color:var(--foreground);font:inherit;line-height:1;cursor:pointer;flex-shrink:0;min-width:0;-webkit-tap-highlight-color:transparent;transition:background .14s,color .14s,transform .1s;}",
      "#agy-pulse-strip .agdp-seg:active{transform:scale(.95);background:color-mix(in srgb,var(--foreground) 12%,transparent);}",
      "#agy-pulse-strip .agdp-seg.active{background:color-mix(in srgb,var(--foreground) 13%,transparent);color:var(--foreground);}",
      "#agy-pulse-strip .agdp-seg-min{padding:0 3px 0 1px;}",
      "#agy-pulse-strip svg.agdp-cat-badge{width:15px;height:10px;flex-shrink:0;fill:none;stroke:none;overflow:visible;}",
      "#agy-pulse-strip svg.agdp-db-ico{width:12px;height:12px;flex-shrink:0;fill:none;stroke:var(--primary,#3b82f6);stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round;opacity:1;}",
      "#agy-pulse-strip svg.agdp-db-ico ellipse{fill:color-mix(in srgb,var(--primary,#3b82f6) 18%,transparent);}",
      "#agy-pulse-strip .agdp-comp-badge{display:inline-flex;align-items:center;gap:2px;height:15px;padding:0 4.5px;margin-left:1px;border-radius:999px;font-size:9.5px;font-weight:600;line-height:1;flex-shrink:0;",
      "background:color-mix(in srgb,var(--primary,#3b82f6) 15%,transparent);color:var(--primary,#3b82f6);border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 28%,transparent);box-sizing:border-box;}",
      "#agy-pulse-strip svg.agdp-comp-ico{width:9.5px;height:9.5px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;}",
      "svg.agds-comp-ico{width:13px;height:13px;flex-shrink:0;fill:none;stroke:var(--primary,#3b82f6);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}",
      "#agy-pulse-strip .agdp-ring{width:12px;height:12px;flex-shrink:0;transform:rotate(-90deg);}",
      "#agy-pulse-strip .agdp-val{font-weight:600;letter-spacing:-.01em;}",
      "#agy-pulse-strip .agdp-u,#agy-pulse-strip .agdp-tok-u{opacity:.68;font-size:9.5px;font-weight:400;}",
      "#agy-pulse-strip .agdp-slash{opacity:.42;font-size:10px;margin:0 .5px;}",
      "#agy-pulse-strip .agdp-ctx-lbl{opacity:.8;font-size:10px;font-weight:500;}",
      "@media (max-width:410px){#agy-pulse-strip .agdp-tok-u{display:none!important;}#agy-pulse-strip{gap:1.5px;font-size:10px;}#agy-pulse-strip .agdp-seg{padding:0 4.5px;gap:2.5px;}}",
      "@media (max-width:360px){#agy-pulse-strip .agdp-ctx-lbl{display:none!important;}}",
      ".agds-submodel-row{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;padding:2px 0 2px 10px;color:var(--muted-foreground,#888);}",
      ".agds-sub-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:600;flex-shrink:0;background:color-mix(in srgb,var(--primary,#3b82f6) 13%,transparent);color:var(--foreground);border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 24%,transparent);}",

      /* Full-Screen 4-Tab Bottom Sheet (Polished Upstream Aesthetic, 100% Live Theme Sync) */
      "#agy-pulse-backdrop{position:fixed;inset:0;z-index:2147482900;background:rgba(0,0,0,.44);pointer-events:none;",
      "display:flex;align-items:flex-end;justify-content:center;",
      "opacity:0;visibility:hidden;transition:opacity .18s ease-out,visibility .18s ease-out;}",
      "html.light #agy-pulse-backdrop{background:rgba(0,0,0,.26);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-backdrop{background:rgba(0,0,0,.18);}",
      "html[data-agy-has-wallpaper=\"1\"].light #agy-pulse-backdrop{background:rgba(0,0,0,.10);}",
      "#agy-pulse-backdrop.open{opacity:1;visibility:visible;pointer-events:auto;will-change:opacity;}",
      "#agy-pulse-sheet{width:100%;max-width:560px;",
      "max-height:min(88dvh,calc(100dvh - var(--agy-status-bar-height,0px) - 24px));",
      "display:flex;flex-direction:column;border-radius:18px 18px 0 0;",
      "background:var(--background,#18181b);color:var(--foreground,#f4f4f5);",
      "border-top:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.28)) 115%,transparent);",
      "box-shadow:0 -12px 36px rgba(0,0,0,.38);overflow:hidden;box-sizing:border-box;",
      "padding-bottom:env(safe-area-inset-bottom,0px);",
      "font-family:var(--default-font-family,system-ui,-apple-system,sans-serif);font-variant-numeric:tabular-nums;contain:layout paint;",
      "transform:translate3d(0,100%,0);transition:transform .2s cubic-bezier(.2,.9,.25,1);}",
      "html.light #agy-pulse-sheet{box-shadow:0 -10px 30px rgba(15,23,42,.16);}",
      "html[data-agy-has-wallpaper=\"1\"][data-agy-native-glass=\"1\"] #agy-pulse-sheet{background:transparent!important;border-top-color:transparent!important;box-shadow:none!important;}",
      "html[data-agy-has-wallpaper=\"1\"]:not([data-agy-native-glass=\"1\"]) #agy-pulse-sheet{background:var(--agy-sheet-surface,rgba(24,24,28,.62))!important;border-top-color:color-mix(in srgb,var(--foreground,#fff) 16%,transparent)!important;}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet .agds-tab{background:color-mix(in srgb,var(--foreground,#fff) 6%,transparent);border-color:color-mix(in srgb,var(--foreground,#fff) 14%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet .agds-tab.on{background:color-mix(in srgb,var(--primary,#3b82f6) 16%,transparent);border-color:color-mix(in srgb,var(--primary,#3b82f6) 55%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet :is(.agds-qmini,.agdp-conv-item,.agdp-scope-chip,.agds-icon-btn,.agdp-style-pill){background:color-mix(in srgb,var(--foreground,#fff) 5%,transparent);border-color:color-mix(in srgb,var(--foreground,#fff) 13%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet .agdp-conv-item.on{background:color-mix(in srgb,var(--primary,#3b82f6) 15%,transparent);border-color:color-mix(in srgb,var(--primary,#3b82f6) 58%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet .agdp-style-btn.on{background:color-mix(in srgb,var(--foreground,#fff) 14%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] #agy-pulse-sheet .agds-foot{border-top-color:color-mix(in srgb,var(--foreground,#fff) 12%,transparent);}",
      "#agy-pulse-backdrop.open #agy-pulse-sheet{transform:translate3d(0,0,0);will-change:transform;}",
      "@keyframes agds-tab-in{from{opacity:0;transform:translateY(3px);}to{opacity:1;transform:translateY(0);}}",
      ".agds-body.agds-animating{animation:agds-tab-in .14s ease-out;}",

      /* Bottom Sheet Chrome: Handle, Header, Sampled Model, 4 KPI Tabs, Quota Mini Bar, Footer */
      ".agds-handle-wrap{display:flex;justify-content:center;padding:8px 0 3px;flex-shrink:0;cursor:pointer;}",
      ".agds-handle{width:34px;height:4px;border-radius:999px;background:color-mix(in srgb,var(--foreground,#888) 20%,transparent);}",
      ".agds-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 16px 8px;flex-shrink:0;}",
      ".agds-title-wrap{display:inline-flex;align-items:center;gap:8px;min-width:0;}",
      ".agds-title{font-size:14.5px;font-weight:650;letter-spacing:-.01em;color:var(--foreground);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".agds-head-acts{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;}",
      ".agds-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;flex-shrink:0;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.25)) 85%,transparent);background:color-mix(in srgb,var(--foreground,#888) 4%,transparent);color:var(--muted-foreground,#888);cursor:pointer;padding:0;transition:color .14s,background .14s,transform .1s;}",
      ".agds-icon-btn:active{transform:scale(.92);color:var(--foreground);background:color-mix(in srgb,var(--foreground) 10%,transparent);}",
      ".agds-subbar{display:flex;flex-direction:column;gap:3px;padding:0 16px 8px;flex-shrink:0;font-size:11.5px;color:var(--muted-foreground,#888);}",
      ".agds-subbar-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;}",
      ".agds-model-val{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:72%;font-weight:600;color:var(--foreground);overflow:hidden;}",
      ".agds-model-val-txt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".agds-routed-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10.5px;color:var(--muted-foreground,#888);}",
      ".agds-routed-row.downgraded{padding:4px 8px;margin-top:2px;border-radius:8px;background:color-mix(in srgb,#f59e0b 12%,transparent);border:1px solid color-mix(in srgb,#f59e0b 36%,transparent);color:var(--foreground);}",
      ".agds-routed-val{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--primary,#3b82f6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:68%;}",
      ".agds-routed-row.downgraded .agds-routed-val{color:#f59e0b;font-weight:600;}",
      "html.light .agds-routed-row.downgraded .agds-routed-val{color:#b45309;}",
      ".agds-downgrade-pill{display:inline-flex;align-items:center;gap:3px;padding:1.5px 6px;border-radius:999px;font-size:9.5px;font-weight:700;flex-shrink:0;background:color-mix(in srgb,#f59e0b 20%,transparent);color:#fbbf24;border:1px solid color-mix(in srgb,#f59e0b 45%,transparent);}",
      "html.light .agds-downgrade-pill{color:#b45309;}",
      ".agds-downgrade-mini{display:inline-flex;align-items:center;padding:0 4px;margin-left:4px;border-radius:4px;font-size:9px;font-weight:700;background:color-mix(in srgb,#f59e0b 18%,transparent);color:#fbbf24;vertical-align:middle;}",
      "html.light .agds-downgrade-mini{color:#b45309;}",
      ".agds-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 14px 8px;flex-shrink:0;}",
      ".agds-tab{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:7px 9px;border-radius:11px;min-width:0;cursor:pointer;text-align:left;font:inherit;-webkit-tap-highlight-color:transparent;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.24)) 85%,transparent);background:color-mix(in srgb,var(--card,var(--foreground)) 4%,transparent);color:var(--foreground);",
      "transition:border-color .14s,background .14s,transform .1s;}",
      ".agds-tab:active{transform:scale(.97);}",
      ".agds-tab.on{border-color:color-mix(in srgb,var(--primary,#3b82f6) 55%,var(--border));background:color-mix(in srgb,var(--primary,#3b82f6) 11%,var(--card,transparent));}",
      ".agds-tab-k{font-size:10px;color:var(--muted-foreground,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}",
      ".agds-tab.on .agds-tab-k{color:var(--foreground);opacity:.86;font-weight:600;}",
      ".agds-tab-v{font-size:12px;font-weight:700;color:var(--foreground);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}",
      ".agds-qmini-row{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding:0 14px 8px;flex-shrink:0;}",
      ".agds-qmini{display:flex;flex-direction:column;gap:4px;padding:6px 9px;border-radius:10px;cursor:pointer;text-align:left;font:inherit;-webkit-tap-highlight-color:transparent;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 80%,transparent);background:color-mix(in srgb,var(--foreground,#888) 3%,transparent);color:var(--foreground);}",
      ".agds-qmini-top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10.5px;}",
      ".agds-qmini-lbl{color:var(--muted-foreground,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".agds-qmini-val{font-weight:700;flex-shrink:0;}",
      ".agds-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 16px 10px;flex-shrink:0;font-size:10.5px;color:var(--muted-foreground,#888);",
      "border-top:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 75%,transparent);}",
      ".agds-foot-l{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".agds-foot-r{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;}",

      /* Speed style toggle pill (2 buttons: sparkline / pixel cat) */
      ".agdp-style-pill{display:inline-flex;align-items:center;padding:2px;border-radius:9px;gap:2px;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.25)) 85%,transparent);background:color-mix(in srgb,var(--foreground,#888) 4%,transparent);}",
      ".agdp-style-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:22px;border:0;border-radius:7px;padding:0;background:transparent;",
      "color:var(--muted-foreground,#888);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .14s,color .14s;}",
      ".agdp-style-btn.on{background:color-mix(in srgb,var(--foreground) 12%,var(--background,transparent));color:var(--foreground);}",
      ".agdp-style-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;}",
      ".agdp-style-btn svg.agdp-cat-mini{width:15px;height:10px;fill:none;stroke:none;}",

      /* Clean divider & metric layout inside sheet body */
      ".agds-body{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 14px 14px;display:flex;flex-direction:column;gap:10px;}",
      ".agdp-hr{height:1px;width:100%;background:color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 80%,transparent);flex-shrink:0;}",
      ".agdp-speed-hero{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 0;}",
      ".agdp-speed-num{font-size:30px;font-weight:700;line-height:1.05;letter-spacing:-.025em;color:var(--foreground);}",
      ".agdp-speed-unit{font-size:13px;color:var(--muted-foreground,#888);margin-left:5px;font-weight:500;}",
      ".agdp-m3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:2px 0;}",
      ".agdp-m3-item{display:flex;flex-direction:column;gap:3px;min-width:0;}",
      ".agdp-m3-k{font-size:11px;color:var(--muted-foreground,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".agdp-m3-v{font-size:14px;font-weight:700;color:var(--foreground);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".agdp-m3-u{font-size:11px;font-weight:400;color:var(--muted-foreground,#888);margin-left:2px;}",
      ".agdp-foot-lines{display:flex;flex-direction:column;gap:5px;font-size:11.5px;color:var(--muted-foreground,#a1a1aa);padding-top:1px;}",
      ".agdp-foot-line{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}",

      /* Scope Filter Card (bottom placement, wrapping chips + vertical conversation list, zero horizontal scroll) */
      ".agdp-scope-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}",
      ".agdp-scope-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;font:inherit;font-size:11px;line-height:1.2;cursor:pointer;max-width:100%;box-sizing:border-box;-webkit-tap-highlight-color:transparent;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.26)) 95%,transparent);background:color-mix(in srgb,var(--foreground,#888) 3%,transparent);color:var(--foreground);transition:border-color .14s,background .14s;}",
      ".agdp-scope-chip.on{border-color:color-mix(in srgb,var(--primary,#3b82f6) 62%,var(--border));background:color-mix(in srgb,var(--primary,#3b82f6) 13%,transparent);font-weight:600;color:var(--foreground);}",
      ".agdp-chip-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".agdp-scope-cnt{font-size:10px;opacity:.68;flex-shrink:0;}",
      ".agdp-conv-list{display:flex;flex-direction:column;gap:5px;}",
      ".agdp-conv-item{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:8px 10px;border-radius:10px;text-align:left;cursor:pointer;font:inherit;box-sizing:border-box;-webkit-tap-highlight-color:transparent;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.2)) 80%,transparent);background:color-mix(in srgb,var(--foreground,#888) 3%,transparent);color:var(--foreground);transition:border-color .14s,background .14s,transform .1s;}",
      ".agdp-conv-item:active{transform:scale(.99);}",
      ".agdp-conv-item.on{border-color:color-mix(in srgb,var(--primary,#3b82f6) 65%,var(--border));background:color-mix(in srgb,var(--primary,#3b82f6) 12%,transparent);}",
      ".agdp-conv-left{display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 auto;}",
      ".agdp-conv-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;background:color-mix(in srgb,var(--muted-foreground,#888) 45%,transparent);}",
      ".agdp-conv-item.on .agdp-conv-dot{background:var(--primary,#3b82f6);}",
      ".agdp-conv-title{font-size:11.5px;line-height:1.35;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}",
      ".agdp-conv-item.on .agdp-conv-title{font-weight:600;}",
      ".agdp-conv-tok{font-size:10.5px;font-weight:600;color:var(--muted-foreground,#888);flex-shrink:0;white-space:nowrap;}",
      ".agdp-conv-item.on .agdp-conv-tok{color:var(--primary,#3b82f6);}",
      ".agdp-conv-more{width:100%;padding:7px 10px;border-radius:9px;border:1px dashed color-mix(in srgb,var(--border,rgba(127,127,127,.3)) 85%,transparent);background:transparent;color:var(--muted-foreground,#888);font:inherit;font-size:11px;cursor:pointer;text-align:center;-webkit-tap-highlight-color:transparent;}",
      ".agdp-conv-more:active{background:color-mix(in srgb,var(--foreground,#888) 6%,transparent);color:var(--foreground);}",
      ".agds-today-btn{height:26px;padding:0 7px;border-radius:7px;border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 45%,var(--border));background:color-mix(in srgb,var(--primary,#3b82f6) 10%,transparent);color:var(--primary,#3b82f6);font:inherit;font-size:10.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}",
      ".agds-track{position:relative;height:6px;border-radius:999px;background:color-mix(in srgb,var(--foreground,#888) 12%,transparent);overflow:hidden;}",
      ".agds-fill{position:absolute;left:0;top:0;bottom:0;border-radius:999px;transition:width .25s ease;}",
      ".agds-proj{position:absolute;top:0;bottom:0;width:2px;background:var(--foreground,#fff);opacity:.75;border-radius:2px;}",

      /* Shared section blocks inside sheet (single crisp hairline, no double-nested borders) */
      ".agds-card{padding:11px 12px;border-radius:13px;border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 85%,transparent);background:color-mix(in srgb,var(--card,var(--foreground)) 4%,transparent);display:flex;flex-direction:column;gap:9px;}",
      ".agds-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:600;min-width:0;}",
      ".agds-card-head-l{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;overflow:hidden;}",
      ".agds-hero{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;}",
      ".agds-hero-num{font-size:26px;font-weight:700;line-height:1.1;letter-spacing:-.02em;}",
      ".agds-hero-unit{font-size:12px;color:var(--muted-foreground,#888);margin-left:4px;font-weight:500;}",
      ".agds-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:600;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-sizing:border-box;",
      "background:color-mix(in srgb,var(--primary,#3b82f6) 13%,transparent);color:var(--foreground);border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 24%,transparent);}",
      ".agds-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
      ".agds-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;}",
      ".agds-stat{padding:9px 10px;border-radius:11px;border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.18)) 75%,transparent);background:color-mix(in srgb,var(--foreground,#888) 3.5%,transparent);}",
      ".agds-stat-k{font-size:10.5px;color:var(--muted-foreground,#888);margin-bottom:3px;}",
      ".agds-stat-v{font-size:13.5px;font-weight:700;color:var(--foreground);}",
      ".agds-meta-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-size:11.5px;color:var(--muted-foreground,#888);}",
      ".agds-segbar{display:flex;height:7px;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--foreground,#888) 12%,transparent);gap:1px;}",
      ".agds-row-kv{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;padding:5px 0;border-top:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.2)) 60%,transparent);}",
      ".agds-seg-btns{display:inline-flex;flex-shrink:0;padding:2px;border-radius:8px;border:1px solid var(--border,rgba(127,127,127,.22));background:color-mix(in srgb,var(--foreground,#888) 5%,transparent);gap:2px;}",
      ".agds-seg-btn{border:none;background:transparent;color:var(--muted-foreground,#888);font:inherit;font-size:10.5px;padding:2.5px 7px;border-radius:6px;cursor:pointer;transition:background .15s,color .15s;}",
      ".agds-seg-btn.on{background:var(--background);color:var(--foreground);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.15);}",
      ".agds-chips{display:flex;flex-wrap:wrap;gap:5px;}",
      ".agds-chip{border:1px solid var(--border,rgba(127,127,127,.25));background:transparent;color:var(--foreground);font:inherit;font-size:11px;padding:4px 9px;border-radius:999px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:border-color .15s,background .15s;}",
      ".agds-chip.on{border-color:color-mix(in srgb,var(--primary,#3b82f6) 60%,var(--border));background:color-mix(in srgb,var(--primary,#3b82f6) 13%,transparent);font-weight:600;}",
      ".agds-heat{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;}",
      ".agds-heat-cell{aspect-ratio:1.4;border-radius:5px;display:flex;align-items:center;justify-content:center;font:inherit;font-size:9.5px;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;color:var(--muted-foreground,#888);border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.15)) 60%,transparent);transition:transform .12s,border-color .15s,box-shadow .15s;}",
      ".agds-heat-cell:active{transform:scale(.93);}",
      ".agds-heat-cell.sel{border-color:var(--primary,#38bdf8);box-shadow:0 0 0 1.5px var(--primary,#38bdf8);font-weight:700;}",
      ".agds-brand-dot{width:6px;height:6px;border-radius:50%;background:var(--muted-foreground,#888);flex-shrink:0;display:inline-block;}",
      ".agds-brand-dot.on{background:#22c55e;}",

      /* Pixel-Art Cat Trail & Keyframes (antigrative-dashboard) */
      "svg.dashboard-speed-trail{display:block;width:146px;height:56px;flex:0 1 146px;max-width:52%;fill:none;stroke:none;stroke-width:0;overflow:visible;}",
      ".dashboard-cat rect,.dashboard-cat path,.dashboard-speed-line,.dashboard-speed-area{shape-rendering:crispEdges;}",
      ".speed-stop-start{stop-color:color-mix(in srgb,var(--primary,#38bdf8) 42%,var(--muted-foreground,#888));}",
      ".speed-stop-mid{stop-color:var(--primary,#38bdf8);}",
      ".speed-stop-end{stop-color:color-mix(in srgb,var(--primary,#38bdf8) 72%,var(--foreground,#fff));}",
      ".dashboard-speed-base{stroke:var(--border,rgba(127,127,127,.28));stroke-width:1;}",
      ".dashboard-speed-peak{stroke:var(--muted-foreground,#888);stroke-width:1;stroke-dasharray:2 2;opacity:.55;}",
      ".dashboard-speed-line{fill:none;stroke:url(#ag-pulse-prism);stroke-width:2;stroke-linecap:butt;stroke-linejoin:miter;}",
      ".dashboard-speed-area{fill:var(--cat-tint);stroke:none;}",
      ".dashboard-cat-body{fill:var(--cat);}.dashboard-cat-shade{fill:var(--cat-shade);}.dashboard-cat-light{fill:var(--cat-light);}",
      ".dashboard-cat-outline{fill:var(--cat-outline);}.dashboard-cat-pink{fill:var(--cat-pink);}.dashboard-cat-eye{fill:var(--cat-eye);}",
      ".dashboard-cat-hl{fill:#fff;}.dashboard-cat-whisker{fill:var(--cat-whisker);}.dashboard-cat-tip{fill:var(--cat-tip);}",
      ".dashboard-cat-badge-eyes rect{transform-box:fill-box;transform-origin:center;}",
      ".cat-mood-sleep .dashboard-cat-badge-eyes rect{transform:scaleY(.45);}",
      ".dashboard-cat-frame{opacity:0;}",
      ".dashboard-clawd-streaks line{stroke-width:1.2;stroke-linecap:round;}",
      ".dashboard-cat .dashboard-clawd-streaks line:nth-child(1){stroke:var(--cat-tip);}",
      ".dashboard-cat .dashboard-clawd-streaks line:nth-child(2){stroke:var(--cat);}",
      ".dashboard-cat .dashboard-clawd-streaks line:nth-child(3){stroke:#f59e0b;}",
      ".cat-tone-cyan{fill:var(--cat);}.cat-tone-pink{fill:var(--cat-pink);}.dashboard-cat-sparkle-core{fill:#f59e0b;}",
      ".dashboard-speed-trail .cat-mood-run{--cat-cycle:calc(var(--clawd-stride,.36s) * 3);}",
      ".dashboard-speed-trail .cat-mood-dash{--cat-cycle:calc(var(--clawd-stride,.24s) * 1.5);}",
      ".dashboard-speed-trail .cat-mood-sleep{--cat-cycle:3.2s;}",
      "#agy-pulse-strip svg.agdp-cat-badge{contain:strict;}",
      "@media(prefers-reduced-motion:reduce){.cat-mood-idle .cat-pose-upright,.dashboard-cat:not(.cat-mood-idle) .cat-first{opacity:1;}}",
      "@media(prefers-reduced-motion:no-preference){",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-mood-run .dashboard-cat-frame{animation:cat-frame-8 var(--cat-cycle) step-end infinite;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-mood-dash .dashboard-cat-frame{animation:cat-frame-6 var(--cat-cycle) step-end infinite;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-mood-sleep .dashboard-cat-frame{animation:cat-frame-2 var(--cat-cycle) step-end infinite;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-mood-idle .dashboard-cat-frame{animation:7s step-end infinite;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-pose-upright{animation-name:cat-upright!important;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-pose-blink{animation-name:cat-blink!important;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-pose-tilting{animation-name:cat-tilting!important;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-pose-tilted{animation-name:cat-tilted!important;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .cat-pose-tiltedBlink{animation-name:cat-tilted-blink!important;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .dashboard-clawd-streaks line{animation:cat-streak calc(var(--clawd-stride,.24s) * 1.4) linear infinite;}",
      "  #agy-pulse-backdrop.open .dashboard-speed-trail .dashboard-cat-sparkle{animation:cat-sparkle 2.6s ease-in-out infinite;}",
      "}",
      "#agy-pulse-backdrop:not(.open) .dashboard-speed-trail .cat-mood-idle .cat-pose-upright,#agy-pulse-backdrop:not(.open) .dashboard-speed-trail .dashboard-cat:not(.cat-mood-idle) .cat-first{opacity:1;}",
      "@keyframes cat-frame-8{0%{opacity:1}12.5%,100%{opacity:0}}",
      "@keyframes cat-frame-6{0%{opacity:1}16.667%,100%{opacity:0}}",
      "@keyframes cat-frame-2{0%{opacity:1}50%,100%{opacity:0}}",
      "@keyframes cat-upright{0%,19%,67.857%,81.857%{opacity:1}17.143%,31.429%,80%{opacity:0}}",
      "@keyframes cat-blink{17.143%,80%{opacity:1}0%,19%,81.857%{opacity:0}}",
      "@keyframes cat-tilting{31.429%,65.714%{opacity:1}0%,33.571%,67.857%{opacity:0}}",
      "@keyframes cat-tilted{33.571%,50.286%{opacity:1}0%,48.571%,65.714%{opacity:0}}",
      "@keyframes cat-tilted-blink{48.571%{opacity:1}0%,50.286%{opacity:0}}",
      "@keyframes cat-badge-blink{0%,93%{transform:none}94%,97%{transform:scaleY(.2)}}",
      "@keyframes cat-streak{from{transform:translateX(3px);opacity:1}to{transform:translateX(-5px);opacity:0}}",
      "@keyframes cat-sparkle{0%{transform:translate(0,0);opacity:0}30%{opacity:1}100%{transform:translate(4px,-8px);opacity:0}}",

      /* Theme-Adapted Usage Period List & Compact Model Table (v0.9.16) */
      ".agds-period-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}",
      ".agds-period-nav{display:inline-flex;align-items:center;gap:4px;}",
      ".agds-nav-btn{width:26px;height:26px;border-radius:7px;border:1px solid var(--border,rgba(127,127,127,.25));background:transparent;color:var(--foreground);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:12px;}",
      ".agds-nav-btn:disabled{opacity:.35;cursor:default;}",
      ".agds-period-lbl{font-size:11.5px;font-weight:600;min-width:68px;text-align:center;}",
      ".agds-legend{display:flex;flex-wrap:wrap;gap:5px;}",
      ".agds-leg-btn{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;border:1px solid var(--border,rgba(127,127,127,.22));background:transparent;color:var(--foreground);font:inherit;font-size:10.5px;cursor:pointer;transition:opacity .15s,border-color .15s,background .15s;}",
      ".agds-leg-btn.off{opacity:.38;text-decoration:line-through;}",
      ".agds-leg-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;background:var(--primary,#3b82f6);}",
      ".agds-plist-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:10.5px;color:var(--muted-foreground,#888);}",
      ".agds-plist-head strong{font-size:11.5px;color:var(--foreground);font-weight:600;}",
      ".agds-plist-key{display:inline-flex;align-items:center;gap:10px;font-size:10px;}",
      ".agds-plist-key span{display:inline-flex;align-items:center;gap:4px;}",
      ".agds-plist-sw{display:inline-block;width:8px;height:8px;border-radius:2px;}",
      ".agds-plist-sw.new{background:var(--primary,#3b82f6);}",
      ".agds-plist-sw.cache{background:color-mix(in srgb,var(--primary,#3b82f6) 35%,transparent);border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 55%,transparent);box-sizing:border-box;}",
      ".agds-plist{display:flex;flex-direction:column;gap:6px;max-height:280px;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:1px 0;}",
      ".agds-plist-group{display:flex;flex-direction:column;gap:5px;}",
      ".agds-plist-row{display:flex;flex-direction:column;gap:5px;width:100%;padding:8px 10px;border-radius:10px;text-align:left;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent;",
      "border:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 80%,transparent);background:color-mix(in srgb,var(--foreground,#888) 3.5%,transparent);color:var(--foreground);",
      "transition:border-color .14s,background .14s,transform .1s;}",
      ".agds-plist-row:active{transform:scale(.99);}",
      ".agds-plist-row.sel{border-color:var(--primary,#3b82f6);background:color-mix(in srgb,var(--primary,#3b82f6) 11%,var(--card,transparent));}",
      ".agds-plist-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11.5px;}",
      ".agds-plist-date{font-weight:600;color:var(--foreground);white-space:nowrap;}",
      ".agds-plist-meta{font-size:10px;color:var(--muted-foreground,#888);margin-left:6px;white-space:nowrap;}",
      ".agds-plist-val{font-weight:700;color:var(--foreground);white-space:nowrap;}",
      ".agds-plist-cost{font-size:10.5px;font-weight:500;color:var(--primary,#3b82f6);margin-left:5px;white-space:nowrap;}",
      ".agds-plist-bar{display:flex;height:5px;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--foreground,#888) 10%,transparent);}",
      ".agds-plist-bar-new{height:100%;background:var(--primary,#3b82f6);}",
      ".agds-plist-bar-cache{height:100%;background:color-mix(in srgb,var(--primary,#3b82f6) 35%,transparent);}",
      ".agds-bar-detail{padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--primary,#3b82f6) 8%,var(--background,transparent));border:1px solid color-mix(in srgb,var(--primary,#3b82f6) 28%,var(--border,transparent));font-size:11px;display:flex;flex-direction:column;gap:4px;}",
      ".agds-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -2px;}",
      ".agds-tbl{width:100%;border-collapse:collapse;font-size:10.5px;white-space:nowrap;}",
      ".agds-tbl th{text-align:right;font-weight:500;color:var(--muted-foreground,#888);padding:5px 4px;border-bottom:1px solid var(--border,rgba(127,127,127,.22));}",
      ".agds-tbl th:first-child,.agds-tbl td:first-child{text-align:left;padding-left:2px;}",
      ".agds-tbl td{text-align:right;padding:5.5px 4px;border-bottom:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.18)) 55%,transparent);}",
      ".agds-tbl tr.agds-model-row{cursor:pointer;}",
      ".agds-tbl tr.agds-model-row.sel{background:color-mix(in srgb,var(--primary,#3b82f6) 11%,transparent);}",
      ".agds-tbl tr.agds-tier-row td{text-align:left;white-space:normal;padding:7px 8px;background:color-mix(in srgb,var(--foreground,#888) 4%,transparent);font-size:10.5px;color:var(--muted-foreground,#888);}",
      ".agds-tbl tr:last-child td{border-bottom:none;}",
      ".agds-cache-rate{display:inline-flex;align-items:center;justify-content:flex-end;gap:4px;}",
      ".agds-cache-bar{display:inline-block;width:22px;height:4px;border-radius:999px;background:color-mix(in srgb,var(--foreground,#888) 16%,transparent);overflow:hidden;vertical-align:middle;}",
      ".agds-cache-bar>i{display:block;height:100%;background:var(--primary,#3b82f6);border-radius:999px;}",
      ".agds-quota-usage{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:10.5px;color:var(--muted-foreground,#888);margin-top:5px;padding-top:4px;border-top:1px dashed color-mix(in srgb,var(--border,rgba(127,127,127,.22)) 65%,transparent);}",
      ".agds-quota-usage strong{color:var(--foreground);font-weight:600;}",
      ".agds-tier-badge{display:inline-flex;align-items:center;padding:1px 5px;border-radius:4px;font-size:9.5px;font-weight:600;line-height:1.3;flex-shrink:0;",
      "background:color-mix(in srgb,var(--foreground,#888) 10%,transparent);color:var(--foreground);}",
      ".agds-tier-high{background:color-mix(in srgb,#ef4444 16%,transparent);color:#f87171;}",
      ".agds-tier-xhigh{background:color-mix(in srgb,#a855f7 18%,transparent);color:#c084fc;}",
      ".agds-tier-medium{background:color-mix(in srgb,#f59e0b 16%,transparent);color:#fbbf24;}",
      ".agds-tier-low{background:color-mix(in srgb,#22c55e 16%,transparent);color:#4ade80;}",
      ".agds-tier-minimal{background:color-mix(in srgb,#06b6d4 16%,transparent);color:#22d3ee;}",
      ".agds-tier-thinking{background:color-mix(in srgb,var(--primary,#3b82f6) 16%,transparent);color:var(--primary,#60a5fa);}",
      ".agds-tier-orch{background:color-mix(in srgb,#ec4899 16%,transparent);color:#f472b6;}",
      "html.light .agds-tier-high{color:#dc2626;}html.light .agds-tier-xhigh{color:#7e22ce;}html.light .agds-tier-medium{color:#b45309;}html.light .agds-tier-low{color:#15803d;}html.light .agds-tier-minimal{color:#0e7490;}html.light .agds-tier-orch{color:#be185d;}",
      ".agds-routed-sub{font-size:9.5px;color:var(--muted-foreground,#888);margin-top:2px;padding-left:11px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  /* ============================== Pixel-Art Cat Rasterizer (antigrative-dashboard) ============================== */
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, children) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var ks = Object.keys(attrs);
      for (var i = 0; i < ks.length; i++) {
        var v = attrs[ks[i]];
        if (v !== null && v !== undefined) el.setAttribute(ks[i], String(v));
      }
    }
    if (children) {
      for (var j = 0; j < children.length; j++) {
        if (children[j]) el.appendChild(children[j]);
      }
    }
    return el;
  }

  var CAT_SCALE = 30 / 34;
  var CAT_GROUND = 18;
  var CAT_EYE = ["hk", "kk", "kk"];
  var CAT_BLINK = ["kk"];
  var CAT_SLEEP_EYE = ["kkk"];
  var CAT_NOSE = ["ii"];
  var CAT_BLUSH = ["ii"];
  var CAT_STAMP_INK = { k: "eye", h: "hl", i: "pink" };
  var CAT_IDLE_POSES = ["upright", "blink", "tilting", "tilted", "tiltedBlink"];
  var CAT_SPARKLE = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  var CAT_BADGE = [
    ".o........o.",
    "o#o......o#o",
    "oi#oooooo#io",
    "o##########o",
    "o##########o",
    "o#####ii###o",
    "o###wwww###o",
    ".o########o.",
    "..oooooooo.."
  ];
  var CAT_BADGE_INK = { o: "outline", "#": "body", i: "pink", w: "light" };
  var cachedCatFrames = null;

  function getCatFrames() {
    if (cachedCatFrames) return cachedCatFrames;
    var E = function (cx, cy, rx, ry, c, opts) {
      var o = opts || {};
      return { t: "e", cx: cx, cy: cy, rx: rx, ry: ry, c: c, rot: o.rot || 0, over: !!o.over, edge: !!o.edge };
    };
    var P = function (pts, c) { return { t: "p", pts: pts, c: c }; };
    var L = function (a, b, w, c, opts) {
      var o = opts || {};
      return { t: "l", a: a, b: b, w: w, c: c, edge: !!o.edge };
    };
    var B = function (a, b, over) { return { t: "b", a: a, b: b, c: "whisker", over: !!over }; };
    var S = function (x, y, rows) { return { t: "s", x: x, y: y, rows: rows }; };
    var bezier = function (p0, p1, p2, p3, u1) {
      var u = 1 - u1;
      var at = function (k) { return u * u * u * p0[k] + 3 * u * u * u1 * p1[k] + 3 * u * u1 * u1 * p2[k] + u1 * u1 * u1 * p3[k]; };
      return [at(0), at(1)];
    };
    var tail = function (p0, p1, p2, p3, w, c) {
      var n = 18, out = [];
      for (var i = 0; i < n; i++) {
        out.push(L(bezier(p0, p1, p2, p3, i / n), bezier(p0, p1, p2, p3, (i + 1) / n), w * (1 - (0.3 * i) / n), i / n > 0.74 ? "tip" : c));
      }
      return out;
    };
    var shrink = function (pts, f, dy) {
      var cx = 0, cy = 0;
      for (var i = 0; i < pts.length; i++) { cx += pts[i][0]; cy += pts[i][1]; }
      cx /= pts.length; cy /= pts.length;
      return pts.map(function (p) { return [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f + dy]; });
    };
    var xform = function (items, move, angle) {
      var ang = angle || 0;
      return items.map(function (it) {
        if (it.t === "e") {
          var mc = move([it.cx, it.cy]);
          return { t: "e", cx: mc[0], cy: mc[1], rx: it.rx, ry: it.ry, c: it.c, rot: it.rot + ang, over: it.over, edge: it.edge };
        }
        if (it.t === "p") return { t: "p", pts: it.pts.map(move), c: it.c };
        if (it.t === "s") {
          var ms = move([it.x, it.y]);
          return { t: "s", x: ms[0], y: ms[1], rows: it.rows };
        }
        return { t: it.t, a: move(it.a), b: move(it.b), w: it.w, c: it.c, over: it.over, edge: it.edge };
      });
    };
    var translate = function (items, dx) { return xform(items, function (p) { return [p[0] + dx, p[1]]; }); };
    var rotate = function (items, angle, pivot) {
      if (!angle) return items;
      var c = Math.cos(angle), s = Math.sin(angle), px = pivot[0], py = pivot[1];
      return xform(items, function (p) { return [px + (p[0] - px) * c - (p[1] - py) * s, py + (p[0] - px) * s + (p[1] - py) * c]; }, angle);
    };
    var face = function (hy, eyes) {
      var earL = [[-8.8, hy - 1.3], [-3.2, hy - 5.4], [-8.4, hy - 10.8]];
      var earR = earL.map(function (p) { return [-p[0], p[1]]; });
      var eye = eyes === "open" ? CAT_EYE : eyes === "sleep" ? CAT_SLEEP_EYE : CAT_BLINK;
      return {
        shapes: [P(earL, "body"), P(earR, "body"), P(shrink(earL, 0.5, 0.5), "pink"), P(shrink(earR, 0.5, 0.5), "pink"), E(0, hy, 9.2, 7.2, "body"), E(0, hy + 3.8, 4.3, 2.8, "light", { over: true })],
        overlays: [S(-3.7, hy + 0.6, eye), S(3.7, hy + 0.6, eye), S(0, hy + 2.9, CAT_NOSE), S(-6.2, hy + 3.3, CAT_BLUSH), S(6.2, hy + 3.3, CAT_BLUSH), B([-9.4, hy + 3.2], [-13.4, hy + 2.2]), B([-9.4, hy + 4.4], [-13.4, hy + 5.2]), B([9.4, hy + 3.2], [13.4, hy + 2.2]), B([9.4, hy + 4.4], [13.4, hy + 5.2])]
      };
    };
    var sitting = function (tilt, eyes) {
      var head = face(-3.4, eyes);
      var sh = tail([5, 16.4], [12.5, 17], [13.8, 8], [10.6, 3.4], 2.7, "body").concat([
        E(-5.9, 14.6, 4.4, 3.5, "body"), E(5.9, 14.6, 4.4, 3.5, "body"), E(0, 10.4, 7.3, 7.6, "body"),
        E(5.6, 12.4, 1.7, 4.4, "shade", { over: true }), E(0, 9.6, 4, 5.6, "light", { over: true }),
        E(-2.6, 16.8, 2.1, 1.3, "light"), E(2.6, 16.8, 2.1, 1.3, "light")
      ], rotate(head.shapes, tilt, [0, 4]));
      return { box: [-15, -16, 16, 18], shapes: sh, overlays: rotate(head.overlays, tilt, [0, 4]) };
    };
    var sleeping = function (breath, k) {
      var head = face(5.8 - breath / k, "sleep");
      var sh = [E(9.6, 13.4, 4.8, 4.6 + breath * 0.3, "body"), E(2.5, 13.2, 10.5, 5 + breath * 0.4, "body"), E(11.4, 14, 2, 3.2, "shade", { over: true })]
        .concat(tail([13, 16.4], [14, 18.6], [3, 18.8], [-7, 17.4], 2.4, "shade"), translate(head.shapes, -3.5));
      return { box: [-18, -16, 17, 18], shapes: sh, overlays: translate(head.overlays, -3.5) };
    };
    var footPos = function (phase, beta, stride, lift) {
      var p = ((phase % 1) + 1) % 1;
      if (p < beta) return [stride / 2 - (p / beta) * stride, 0];
      var u = (p - beta) / (1 - beta);
      return [-stride / 2 + u * stride, -lift * Math.sin(Math.PI * u)];
    };
    var side = function (phase, run, k) {
      var tau = Math.PI * 2, q = function (v) { return Math.round(v * k) / k; }, flex = run ? Math.cos(tau * phase) : 0;
      var hipX = q(-6 - 0.6 * flex), shX = q(5 + 0.6 * flex), air = run ? Math.max(0, Math.sin(tau * (phase - 0.05))) : 0;
      var bob = run ? 0 : (Math.cos(2 * tau * phase) < -0.3 ? 1 / k : 0), by = q((run ? 8.4 : 7) - air) + bob;
      var pitch = run ? Math.sin(tau * phase) : 0, arch = run ? Math.max(0, -flex) : 0, hipY = q(by + 1.3 * pitch), shY = q(by - 1.3 * pitch);
      var legs = run ? [[false, false, 0], [true, false, 0.5], [false, true, 0.1], [true, true, 0.6]] : [[false, false, 0], [true, false, 0.25], [false, true, 0.5], [true, true, 0.75]];
      var beta = run ? 0.38 : 0.62, stride = run ? 10 : 6;
      var legShapes = function (leg) {
        var front = leg[0], near = leg[1], off = leg[2];
        var fp = footPos(phase + off, beta, stride, run ? 3.4 : (front ? 3.6 : 1.8));
        var x = front ? shX : hipX;
        var joint = [x, (front ? shY : hipY) + 2], foot = [x + fp[0], 17.3 + fp[1]];
        var bend = Math.max(0, 17.3 - joint[1] - Math.hypot(foot[0] - joint[0], foot[1] - joint[1])) * 0.9 + 0.3;
        var knee = [(joint[0] + foot[0]) / 2 + (front ? bend : -bend), (joint[1] + foot[1]) / 2], c = near ? "body" : "shade";
        return [L(joint, knee, 2.7, c), L(knee, foot, 2.3, c, { edge: near }), E(foot[0] + 0.4, foot[1], 1.5, 0.9, near ? "light" : "shade", { edge: near })];
      };
      var mid = (hipX + shX) / 2, half = (shX - hipX) / 2, backY = q((hipY + shY) / 2 - 1.6 * arch), sw = Math.sin(tau * phase), base = [hipX - 3.2, hipY - 1.2];
      var tailShapes = run
        ? tail(base, [hipX - 8, hipY - 1.5], [hipX - 12, hipY - 3 + sw], [hipX - 15.5, hipY - 5.5 + sw], 2.5, "body")
        : tail(base, [hipX - 7.5, by - 3], [hipX - 8.5 + sw * 1.2, by - 12], [hipX - 4.8 + sw * 1.2, by - 14], 2.5, "body");
      var hx = q(shX + 4.8 + (run ? 1 : 0)), hy = q(shY - 6.6 + (run ? 1.8 : 0)), back = run ? [-1.6, 1.4] : [0, 0];
      var earB = [[hx - 5.6, hy - 1.8], [hx - 1.6, hy - 4.6], [hx - 4.8 + back[0], hy - 9.8 + back[1]]];
      var earF = [[hx + 0.6, hy - 4.8], [hx + 5.2, hy - 2.2], [hx + 3.4 + back[0], hy - 9.6 + back[1]]];
      var farLegs = [], nearLegs = [];
      for (var li = 0; li < legs.length; li++) {
        var ls = legShapes(legs[li]);
        if (legs[li][1]) nearLegs = nearLegs.concat(ls); else farLegs = farLegs.concat(ls);
      }
      var ovs = [S(hx - 1.2, hy - 0.4, CAT_EYE), S(hx + 3.3, hy - 0.4, CAT_EYE), S(hx + 2, hy + 1.8, CAT_NOSE), S(hx - 3.7, hy + 1.8, CAT_BLUSH), B([hx + 5.8, hy + 1.6], [hx + 10, hy + 0.8]), B([hx + 5.8, hy + 2.6], [hx + 10, hy + 3.4])];
      if (run) ovs.push(B([hx - 6.8, hy - 0.4], [hx - 9.8, hy - 1.8], true), B([hx - 6.8, hy + 0.6], [hx - 10, hy - 0.2], true));
      else ovs.push(B([hx - 5.8, hy + 1.6], [hx - 9.6, hy + 0.8]), B([hx - 5.8, hy + 2.6], [hx - 9.6, hy + 3.4]));
      return {
        box: [-26, -12, 22, 18],
        shapes: farLegs.concat(tailShapes, [
          E(hipX - 0.5, hipY + 0.4, 4, 4, "body"), E(mid, backY, half + 3.4 - arch, 3.9 + 0.6 * arch, "body"), E(shX + 0.8, shY + 0.2, 4, 4.3, "body"),
          E(mid + 1, backY + 3 + 0.6 * arch, half, 1.3, "light", { over: true }), E(shX + 2.6, shY + 1.4, 2.2, 3, "light", { over: true })
        ], nearLegs, [P(earB, "body"), P(earF, "body"), P(shrink(earB, 0.5, 0.5), "pink"), P(shrink(earF, 0.5, 0.5), "pink"), E(hx, hy, 6.2, 5.3, "body"), E(hx + 1.7, hy + 2.2, 3.1, 2, "light", { over: true })]),
        overlays: ovs
      };
    };
    var hit = function (s, x, y) {
      if (s.t === "e") {
        var dx = x - s.cx, dy = y - s.cy;
        if (s.rot) { var c = Math.cos(-s.rot), sn = Math.sin(-s.rot); var ndx = dx * c - dy * sn; dy = dx * sn + dy * c; dx = ndx; }
        return (dx / s.rx) * (dx / s.rx) + (dy / s.ry) * (dy / s.ry) <= 1;
      }
      if (s.t === "p") {
        var inside = false;
        for (var i = 0, j = s.pts.length - 1; i < s.pts.length; j = i++) {
          var xi = s.pts[i][0], yi = s.pts[i][1], xj = s.pts[j][0], yj = s.pts[j][1];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      }
      var ax = s.a[0], ay = s.a[1], bx = s.b[0], by = s.b[1], vx = bx - ax, vy = by - ay;
      var u = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      return Math.hypot(x - ax - u * vx, y - ay - u * vy) <= s.w / 2;
    };
    var raster = function (scene, k) {
      var i0 = Math.floor(scene.box[0] * k), j0 = Math.floor(scene.box[1] * k);
      var w = Math.ceil(scene.box[2] * k) - i0, h = Math.ceil(scene.box[3] * k) - j0;
      var cells = new Array(w * h).fill(null), edges = new Array(w * h).fill(false);
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
        var x = (i0 + i + 0.5) / k, y = (j0 + j + 0.5) / k, c = null, edge = false;
        for (var si = 0; si < scene.shapes.length; si++) {
          var s = scene.shapes[si];
          if ((!s.over || c) && hit(s, x, y)) { c = s.c; edge = !!s.edge; }
        }
        cells[j * w + i] = c; edges[j * w + i] = edge;
      }
      var out = cells.slice();
      for (var j2 = 0; j2 < h; j2++) for (var i2 = 0; i2 < w; i2++) {
        if (edges[j2 * w + i2]) {
          if (i2 > 0 && cells[j2 * w + i2 - 1] && !edges[j2 * w + i2 - 1]) out[j2 * w + i2 - 1] = "outline";
          if (i2 + 1 < w && cells[j2 * w + i2 + 1] && !edges[j2 * w + i2 + 1]) out[j2 * w + i2 + 1] = "outline";
        }
      }
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var j3 = 0; j3 < h; j3++) for (var i3 = 0; i3 < w; i3++) {
        if (cells[j3 * w + i3]) continue;
        for (var d = 0; d < 4; d++) {
          var ni = i3 + dirs[d][0], nj = j3 + dirs[d][1];
          if (ni >= 0 && nj >= 0 && ni < w && nj < h && cells[nj * w + ni]) { out[j3 * w + i3] = "outline"; break; }
        }
      }
      var put = function (ci, cj, col, onlyEmpty) {
        var ii = ci - i0, jj = cj - j0;
        if (ii < 0 || jj < 0 || ii >= w || jj >= h || (onlyEmpty && cells[jj * w + ii])) return;
        out[jj * w + ii] = col;
      };
      for (var oi = 0; oi < scene.overlays.length; oi++) {
        var o = scene.overlays[oi];
        if (o.t === "s") {
          var left = Math.round(o.x * k - o.rows[0].length / 2), top = Math.round(o.y * k - o.rows.length / 2);
          for (var r = 0; r < o.rows.length; r++) for (var cc = 0; cc < o.rows[r].length; cc++) {
            var ch = o.rows[r][cc];
            if (ch !== ".") put(left + cc, top + r, CAT_STAMP_INK[ch], false);
          }
          continue;
        }
        var ax = Math.floor(o.a[0] * k), ay = Math.floor(o.a[1] * k), bx = Math.floor(o.b[0] * k), by = Math.floor(o.b[1] * k);
        var dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1, err = dx + dy;
        for (;;) {
          put(ax, ay, o.c, !o.over);
          if (ax === bx && ay === by) break;
          var e2 = 2 * err;
          if (e2 >= dy) { err += dy; ax += sx; }
          if (e2 <= dx) { err += dx; ay += sy; }
        }
      }
      return { i0: i0, j0: j0, w: w, h: h, cells: out };
    };
    var k = CAT_SCALE;
    var walk = [], gallop = [];
    for (var wi = 0; wi < 8; wi++) walk.push(raster(side(wi / 8, false, k), k));
    for (var gi = 0; gi < 6; gi++) gallop.push(raster(side(gi / 6, true, k), k));
    cachedCatFrames = {
      walk: walk,
      gallop: gallop,
      idle: {
        upright: raster(sitting(0, "open"), k),
        blink: raster(sitting(0, "blink"), k),
        tilting: raster(sitting(-0.16, "open"), k),
        tilted: raster(sitting(-0.3, "open"), k),
        tiltedBlink: raster(sitting(-0.3, "blink"), k)
      },
      sleep: [raster(sleeping(0, k), k), raster(sleeping(1, k), k)]
    };
    return cachedCatFrames;
  }

  function catPathNodes(frame, x, y) {
    var ground = Math.round(CAT_GROUND * CAT_SCALE);
    var paths = {};
    for (var j = 0; j < frame.h; j++) {
      for (var i = 0; i < frame.w;) {
        var ink = frame.cells[j * frame.w + i];
        if (!ink) { i++; continue; }
        var n = 1;
        while (i + n < frame.w && frame.cells[j * frame.w + i + n] === ink) n++;
        paths[ink] = (paths[ink] || "") + "M" + (x + frame.i0 + i) + " " + (y + frame.j0 + j - ground) + "h" + n + "v1h" + (-n) + "z";
        i += n;
      }
    }
    return Object.keys(paths).map(function (ink) {
      return svgEl("path", { class: "dashboard-cat-" + ink, d: paths[ink] });
    });
  }

  function updateCatBadge(svgNode, mood) {
    if (!svgNode || svgNode._renderKey === mood) return;
    svgNode._renderKey = mood;
    if (!svgNode._catRoot) {
      var cells = [];
      for (var y = 0; y < CAT_BADGE.length; y++) {
        for (var x = 0; x < CAT_BADGE[y].length; x++) {
          var ch = CAT_BADGE[y][x];
          if (ch !== ".") cells.push({ x: x + 2, y: y + 1, ink: ch });
        }
      }
      var groups = Object.keys(CAT_BADGE_INK).map(function (ink) {
        var rects = [];
        for (var i = 0; i < cells.length; i++) {
          if (cells[i].ink === ink) rects.push(svgEl("rect", { x: cells[i].x, y: cells[i].y, width: 1, height: 1 }));
        }
        return svgEl("g", { class: "dashboard-cat-" + CAT_BADGE_INK[ink] }, rects);
      });
      var eyes = svgEl("g", { class: "dashboard-cat-eye dashboard-cat-badge-eyes" }, [
        svgEl("rect", { x: 5, y: 5, width: 1, height: 2 }),
        svgEl("rect", { x: 10, y: 5, width: 1, height: 2 })
      ]);
      var g = svgEl("g", { class: "dashboard-cat cat-mood-" + mood }, groups.concat([eyes]));
      svgNode._catRoot = g;
      while (svgNode.firstChild) svgNode.removeChild(svgNode.firstChild);
      svgNode.appendChild(g);
      return;
    }
    svgNode._catRoot.setAttribute("class", "dashboard-cat cat-mood-" + mood);
  }

  function computeCatMood(m) {
    var tps = m && (m.latestTps !== null ? m.latestTps : m.tps);
    if (typeof tps !== "number" || !isFinite(tps) || tps <= 0) {
      return state.connected ? "idle" : "sleep";
    }
    if (tps >= 55) return "dash";
    return "run";
  }

  function updateSpeedTrail(svgNode, samples, mood, stride) {
    if (!svgNode) return;
    var strideCss = stride.toFixed(2) + "s";
    var key = mood + "|" + strideCss + "|" + samples.join(",");
    if (svgNode._renderKey === key) return;
    svgNode._renderKey = key;
    svgNode.style.setProperty("--clawd-stride", strideCss);
    var W = 140, H = 54, TOP = 22, END = W - 18;
    var snap = function (v) { return Math.round(v / 2) * 2; };
    var line = "", start = 0, peakY = null, endX = END - 4, endY = H - 2;
    if (samples.length) {
      var max = Math.max.apply(null, samples) * 1.04;
      var min = Math.min.apply(null, samples) * 0.82;
      var slots = Math.max(samples.length, 12), last = samples.length - 1;
      var xFn = function (idx) { return snap(END - ((last - idx) * END) / (slots - 1)); };
      var yFn = function (val) { return snap(TOP + (H - TOP - 3) * (1 - (val - min) / (max - min || 1))); };
      start = Math.max(0, snap(xFn(0) - END / (slots - 1)));
      line = "M" + start + " " + yFn(samples[0]);
      for (var si = 1; si < samples.length; si++) line += "H" + xFn(si) + "V" + yFn(samples[si]);
      endY = yFn(samples[last]);
      line += "H" + (W - 4);
      if (samples.length > 1) peakY = yFn(Math.max.apply(null, samples));
    }
    var defs = svgEl("defs", {}, [svgEl("linearGradient", { id: "ag-pulse-prism", x1: 0, x2: 1, y1: 0, y2: 0 }, [
      svgEl("stop", { offset: "0", class: "speed-stop-start" }),
      svgEl("stop", { offset: "0.55", class: "speed-stop-mid" }),
      svgEl("stop", { offset: "1", class: "speed-stop-end" })
    ])]);
    var catY = endY - 1, frames = getCatFrames(), catChildren = [];
    if (mood === "dash") {
      var ys = [catY - 15, catY - 11, catY - 7], lens = [10, 14, 8];
      var lines = ys.map(function (sy, idx) {
        var ln = svgEl("line", { x1: endX - 22, x2: endX - (22 + lens[idx]), y1: sy, y2: sy });
        ln.style.animationDelay = (-idx * 0.15) + "s";
        return ln;
      });
      catChildren.push(svgEl("g", { class: "dashboard-clawd-streaks" }, lines));
    }
    if (mood === "sleep") {
      for (var spi = 0; spi < 2; spi++) {
        var spRects = CAT_SPARKLE.map(function (pt) { return svgEl("rect", { x: endX + 7 + pt[0], y: catY - 20 + pt[1], width: 1, height: 1 }); });
        spRects.push(svgEl("rect", { class: "dashboard-cat-sparkle-core", x: endX + 7, y: catY - 20, width: 1, height: 1 }));
        var sp = svgEl("g", { class: "dashboard-cat-sparkle cat-tone-" + (spi ? "pink" : "cyan") }, spRects);
        sp.style.animationDelay = (-spi * 1.3) + "s";
        catChildren.push(sp);
      }
    }
    if (mood === "idle") {
      for (var pi = 0; pi < CAT_IDLE_POSES.length; pi++) {
        var pose = CAT_IDLE_POSES[pi];
        catChildren.push(svgEl("g", { class: "dashboard-cat-frame cat-pose-" + pose }, catPathNodes(frames.idle[pose], endX, catY)));
      }
    } else {
      var gait = mood === "sleep" ? frames.sleep : mood === "dash" ? frames.gallop : frames.walk;
      for (var fi = 0; fi < gait.length; fi++) {
        var fg = svgEl("g", { class: "dashboard-cat-frame" + (fi === 0 ? " cat-first" : "") }, catPathNodes(gait[fi], endX, catY));
        fg.style.animationDelay = "calc(var(--cat-cycle) * " + (fi / gait.length - 1).toFixed(4) + ")";
        catChildren.push(fg);
      }
    }
    while (svgNode.firstChild) svgNode.removeChild(svgNode.firstChild);
    svgNode.appendChild(defs);
    svgNode.appendChild(svgEl("line", { class: "dashboard-speed-base", x1: 0, x2: W, y1: H - 0.5, y2: H - 0.5 }));
    if (peakY !== null) svgNode.appendChild(svgEl("line", { class: "dashboard-speed-peak", x1: 0, x2: W, y1: peakY, y2: peakY }));
    if (line) {
      svgNode.appendChild(svgEl("path", { class: "dashboard-speed-area", d: line + "V" + H + "H" + start + "Z" }));
      svgNode.appendChild(svgEl("path", { class: "dashboard-speed-line", d: line }));
    }
    svgNode.appendChild(svgEl("g", { class: "dashboard-cat cat-mood-" + mood }, catChildren));
  }

  /* ============================== Inline Strip (v0.9.16 Collapsible Full / Minimal Pill) ============================== */
  function toggleStripMode() {
    state.stripMode = state.stripMode === "minimal" ? "full" : "minimal";
    savePrefs();
    state.lastStripKey = "";
    state.lastBodyKey = "";
    renderStrip();
    if (state.open) renderSheet();
  }

  function fmtStripTok(n) {
    if (typeof n !== "number" || !isFinite(n) || n <= 0) return "";
    if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K";
    return String(Math.round(n));
  }

  function fmtStripRate(n) {
    if (typeof n !== "number" || !isFinite(n)) return "";
    return n >= 1000 ? n.toFixed(0) : n.toFixed(1);
  }

  function ensureStripMounted() {
    if (!dashMounted) return null;
    var trig = document.querySelector('[data-testid="model-selector-trigger"]');
    if (!trig || !trig.parentElement) return null;
    var footer = trig.closest(".agy-composer-footer") || trig.closest("[class*='input-footer']");
    var dockRow = document.getElementById("agy-pulse-dock-row");
    if (!dockRow) {
      dockRow = document.createElement("div");
      dockRow.id = "agy-pulse-dock-row";
      dockRow.setAttribute("data-agy-no-translate", "");
    }
    if (footer && footer.parentElement) {
      if (dockRow.parentElement !== footer.parentElement || dockRow.previousElementSibling !== footer) {
        footer.insertAdjacentElement("afterend", dockRow);
      }
    } else {
      var anchor = trig.parentElement;
      if (dockRow.parentElement !== anchor) anchor.appendChild(dockRow);
    }

    var pill = document.getElementById("agy-pulse-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "agy-pulse-pill";
      pill.setAttribute("data-agy-no-translate", "");
      if (state.stripMode === "minimal") pill.classList.add("minimal");

      var toggleBtn = document.createElement("button");
      toggleBtn.id = "agy-pulse-strip-toggle";
      toggleBtn.type = "button";
      toggleBtn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg>';
      toggleBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleStripMode();
      });

      var strip = document.createElement("div");
      strip.id = "agy-pulse-strip";
      strip.setAttribute("data-agy-no-translate", "");
      strip.setAttribute("aria-label", tr("title"));
      strip.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var target = e.target;
        var seg = target && typeof target.closest === "function" ? target.closest("[data-open-tab]") : null;
        var tab = seg ? seg.getAttribute("data-open-tab") : undefined;
        if (state.open && tab && state.activeTab === tab) {
          closeSheet();
          return;
        }
        openSheet(tab);
      });

      pill.appendChild(toggleBtn);
      pill.appendChild(strip);
    }
    if (pill.parentElement !== dockRow) {
      dockRow.insertBefore(pill, dockRow.firstChild);
    }
    return document.getElementById("agy-pulse-strip");
  }

  function compactionIconSvg(cls) {
    return '<svg class="' + (cls || "agdp-comp-ico") + '" viewBox="0 0 16 16" aria-hidden="true">' +
      '<path d="M8 1.75v4.25"/><path d="M5.6 4.1L8 6.5l2.4-2.4"/>' +
      '<path d="M2.75 8h10.5"/>' +
      '<path d="M8 14.25V10"/><path d="M5.6 11.9L8 9.5l2.4 2.4"/>' +
    "</svg>";
  }

  function renderStrip() {
    var strip = ensureStripMounted();
    if (!strip) return;
    var pill = document.getElementById("agy-pulse-pill");
    var toggleBtn = document.getElementById("agy-pulse-strip-toggle");
    var m = state.metrics;
    var sub = state.subagentMetrics;
    var waitingInit = !state.hydrated && !m;
    var minimal = state.stripMode === "minimal";
    var tps = m && (m.latestTps !== null ? m.latestTps : m.tps);

    var ownTot = (m && m.tokens && m.tokens.totalTokens) || 0;
    var subTot = (sub && sub.total) || 0;
    var grandTot = ownTot + subTot;
    var readTot = ((m && m.tokens && m.tokens.cachedTokens) || 0) + ((sub && sub.cached) || 0);
    var inTot = ((m && m.tokens && m.tokens.inputTokens) || 0) + ((sub && ((sub.uncached || 0) + (sub.cached || 0) + (sub.cacheWrite || 0))) || 0);
    var hitFrac = inTot > 0 ? (readTot / inTot) : (m && m.cache ? m.cache.hitRate : null);

    var ctxFrac = m && m.context && m.context.usedFraction;
    var ctxPct = typeof ctxFrac === "number" ? Math.min(100, Math.max(0, ctxFrac * 100)) : null;
    var compactions = (m && typeof m.compactions === "number" && m.compactions > 0) ? m.compactions : 0;
    var mood = computeCatMood(m);
    var tpsStr = (typeof tps === "number" && isFinite(tps)) ? fmtStripRate(tps) : (waitingInit ? "…" : "—");
    var tokStr = grandTot > 0 ? fmtStripTok(grandTot) : "";
    var cacheStr = (typeof hitFrac === "number" && isFinite(hitFrac)) ? ((hitFrac * 100).toFixed(1) + "%") : "";
    var ctxStr = ctxPct !== null ? (Math.round(ctxPct) + "%") : (waitingInit ? "…" : "—");
    var ctxCol = contextColor(ctxFrac);
    var dashOff = ctxPct !== null ? (31.4 * (1 - ctxPct / 100)).toFixed(1) : "31.4";
    var openTab = state.open ? state.activeTab : "";
    var lang = getLang();

    if (pill) {
      pill.classList.toggle("minimal", minimal);
      pill.classList.toggle("minimal-empty", minimal && ctxPct === null);
    }
    if (toggleBtn) {
      var tLbl = tr(minimal ? "stripExpand" : "stripCollapse");
      toggleBtn.setAttribute("aria-expanded", String(!minimal));
      toggleBtn.setAttribute("aria-label", tLbl);
      toggleBtn.title = tLbl;
    }

    var key = [lang, minimal ? "min" : "full", waitingInit ? "init" : "live", mood, tpsStr, tokStr, cacheStr, ctxStr, ctxCol, compactions, openTab].join("|");
    var catSvg = strip.querySelector("svg.agdp-cat-badge");
    if ((!minimal && !catSvg) || state.lastStripKey !== key) {
      state.lastStripKey = key;
      var ringHtml =
        '<svg class="agdp-ring" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-opacity="0.2" stroke-width="2"></circle>' +
        '<circle cx="7" cy="7" r="5" fill="none" stroke="' + ctxCol + '" stroke-width="2" stroke-dasharray="31.4" stroke-dashoffset="' + dashOff + '" stroke-linecap="round"></circle></svg>';

      if (minimal) {
        strip.innerHTML =
          '<button type="button" class="agdp-seg agdp-seg-min' + (openTab === "context" ? " active" : "") + '" data-open-tab="context" aria-label="' + escHtml(tr("tabContext")) + '">' +
            ringHtml +
            (ctxPct !== null ? ('<span class="agdp-val" style="color:' + (ctxFrac >= 0.7 ? ctxCol : "inherit") + '">' + escHtml(ctxStr) + "</span>") : "") +
          "</button>";
        catSvg = null;
      } else {
        var dbSvg =
          '<svg class="agdp-db-ico" viewBox="0 0 16 16" aria-hidden="true">' +
            '<ellipse cx="8" cy="3.5" rx="5.2" ry="2"></ellipse>' +
            '<path d="M2.8 3.5v9c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2v-9"></path>' +
            '<path d="M2.8 8c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2"></path>' +
          "</svg>";

        var speedSeg =
          '<button type="button" class="agdp-seg agdp-seg-speed' + (openTab === "speed" ? " active" : "") + '" data-open-tab="speed" aria-label="' + escHtml(tr("tabSpeed")) + '">' +
            '<svg class="agdp-cat-badge" viewBox="0 0 16 10" aria-hidden="true"></svg>' +
            '<span class="agdp-val">' + escHtml(tpsStr) + '</span><span class="agdp-u">tok/s</span>' +
          "</button>";

        var cacheInner = "";
        if (tokStr && cacheStr) {
          cacheInner = '<span class="agdp-val">' + escHtml(tokStr) + '</span><span class="agdp-tok-u">tok</span><span class="agdp-slash">/</span><span class="agdp-val">' + escHtml(cacheStr) + "</span>";
        } else if (tokStr) {
          cacheInner = '<span class="agdp-val">' + escHtml(tokStr) + '</span><span class="agdp-tok-u">tok</span>';
        } else if (cacheStr) {
          cacheInner = '<span class="agdp-val">' + escHtml(cacheStr) + "</span>";
        } else {
          cacheInner = '<span class="agdp-val" style="opacity:.6">' + (waitingInit ? "…" : "—") + "</span>";
        }
        var cacheSeg =
          '<button type="button" class="agdp-seg agdp-seg-cache' + (openTab === "cache" ? " active" : "") + '" data-open-tab="cache" aria-label="' + escHtml(tr("tabCache")) + '">' +
            dbSvg + cacheInner +
          "</button>";

        var compBadge = compactions > 0
          ? ('<span class="agdp-comp-badge" title="' + escHtml(tr("compactions") + ": " + compactions) + '">' + compactionIconSvg("agdp-comp-ico") + "<span>" + compactions + "</span></span>")
          : "";

        var ctxSeg =
          '<button type="button" class="agdp-seg agdp-seg-ctx' + (openTab === "context" ? " active" : "") + '" data-open-tab="context" aria-label="' + escHtml(tr("tabContext")) + '">' +
            ringHtml +
            '<span class="agdp-ctx-lbl">' + escHtml(tr("contextShort")) + "</span>" +
            '<span class="agdp-val" style="color:' + (ctxFrac >= 0.7 ? ctxCol : "inherit") + '">' + escHtml(ctxStr) + "</span>" +
            compBadge +
          "</button>";

        strip.innerHTML = speedSeg + cacheSeg + ctxSeg;
        catSvg = strip.querySelector("svg.agdp-cat-badge");
      }
    }
    if (!minimal && catSvg) updateCatBadge(catSvg, mood);
  }

  /* ============================== Full-Screen 4-Tab Bottom Sheet ============================== */
  function ensureSheetDom() {
    var bd = document.getElementById("agy-pulse-backdrop");
    if (bd) return bd;
    bd = document.createElement("div");
    bd.id = "agy-pulse-backdrop";
    bd.setAttribute("data-agy-no-translate", "");
    bd.innerHTML =
      '<div id="agy-pulse-sheet" role="dialog" aria-modal="true">' +
        '<div class="agds-handle-wrap" id="agds-handle"><div class="agds-handle"></div></div>' +
        '<div class="agds-head">' +
          '<div class="agds-title-wrap">' +
            '<i class="agds-brand-dot" id="agds-dot"></i>' +
            '<span class="agds-title" id="agds-title"></span>' +
          "</div>" +
          '<div class="agds-head-acts">' +
            '<button type="button" class="agds-icon-btn" id="agds-refresh" aria-label="' + escHtml(tr("refresh")) + '">' +
              '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.5v2.8h-2.8"/>' +
              "</svg>" +
            "</button>" +
            '<button type="button" class="agds-icon-btn" id="agds-close" aria-label="' + escHtml(tr("close")) + '">' +
              '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">' +
                '<path d="M4 4l8 8"/><path d="M12 4l-8 8"/>' +
              "</svg>" +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="agds-subbar">' +
          '<div class="agds-subbar-row">' +
            '<span id="agds-model-lbl"></span>' +
            '<span class="agds-model-val" id="agds-model-val"></span>' +
          "</div>" +
          '<div class="agds-routed-row" id="agds-routed-bar" style="display:none"></div>' +
        "</div>" +
        '<div class="agds-tabs" id="agds-tabs"></div>' +
        '<div class="agds-qmini-row" id="agds-qmini-row" style="display:none"></div>' +
        '<div class="agds-body" id="agds-body"></div>' +
        '<div class="agds-foot">' +
          '<span class="agds-foot-l" id="agds-foot-l"></span>' +
          '<span class="agds-foot-r" id="agds-foot-r"></span>' +
        "</div>" +
      "</div>";

    bd.addEventListener("click", function (e) {
      if (e.target === bd) closeSheet();
    });
    document.body.appendChild(bd);

    var closeBtn = document.getElementById("agds-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { closeSheet(); });
    var handleEl = document.getElementById("agds-handle");
    if (handleEl) handleEl.addEventListener("click", function () { closeSheet(); });
    var refBtn = document.getElementById("agds-refresh");
    if (refBtn) {
      refBtn.addEventListener("click", function () {
        state.lastFetchedSig = "";
        state.lastTabsKey = "";
        state.lastQminiKey = "";
        state.lastBodyKey = "";
        pollAll(true).then(function () {
          if (state.open && state.activeTab === "stats") {
            if (state.statsScopeType === "conv" && state.statsConvId) {
              loadConversationStatsOnDemand(state.statsConvId);
            } else {
              scanUsageStatistics(true);
            }
          }
        });
      });
    }
    var tabsEl = document.getElementById("agds-tabs");
    if (tabsEl) {
      tabsEl.addEventListener("click", function (e) {
        var btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-tab]") : null;
        if (!btn) return;
        var nextTab = btn.getAttribute("data-tab");
        if (!nextTab || state.activeTab === nextTab) return;
        state.activeTab = nextTab;
        savePrefs();
        state.lastTabsKey = "";
        state.lastBodyKey = "";
        if (nextTab === "stats") {
          var activeStatsCid = syncStatsScopeForCurrentConv(false);
          renderSheet();
          if (state.statsScopeType === "conv" && (state.statsConvId || activeStatsCid)) {
            ensureConvStatsLoadedIfNeeded(state.statsConvId || activeStatsCid);
          } else {
            scanUsageStatistics(false);
          }
        } else {
          renderSheet();
        }
      });
    }
    var qminiEl = document.getElementById("agds-qmini-row");
    if (qminiEl) {
      qminiEl.addEventListener("click", function () {
        if (state.activeTab !== "context") {
          state.activeTab = "context";
          savePrefs();
          state.lastTabsKey = "";
          state.lastBodyKey = "";
          renderSheet();
        }
      });
    }
    return bd;
  }

  function buildSparklineSvg(points) {
    if (!points || !points.length) {
      return '<svg width="128" height="48" viewBox="0 0 128 48"><line x1="4" y1="24" x2="124" y2="24" stroke="currentColor" stroke-opacity="0.2" stroke-dasharray="3 3" stroke-width="1.5"/></svg>';
    }
    var max = Math.max.apply(null, points.concat([10]));
    var min = Math.min.apply(null, points);
    var span = Math.max(1, max - min);
    var coords = points.map(function (v, idx) {
      var x = points.length === 1 ? 64 : (6 + (idx / (points.length - 1)) * 116);
      var y = 40 - ((v - min) / span) * 30;
      return x.toFixed(1) + "," + y.toFixed(1);
    });
    var last = coords[coords.length - 1].split(",");
    return '<svg width="128" height="48" viewBox="0 0 128 48">' +
      '<polyline fill="none" stroke="var(--primary,#3b82f6)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="' + coords.join(" ") + '"/>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" fill="var(--primary,#3b82f6)"/>' +
      "</svg>";
  }

  function renderSpeedCard() {
    var m = state.metrics;
    if (!m) {
      var emptyMsg = !state.hydrated ? tr("connecting") : tr("noConv");
      return '<div class="agds-card"><div style="color:var(--muted-foreground,#888);font-size:12.5px;text-align:center;padding:18px 0">' + escHtml(emptyMsg) + "</div></div>";
    }
    var latest = m.latestTps !== null ? m.latestTps : m.tps;
    var visual = state.speedStyle === "cat"
      ? '<svg id="agds-cat-trail" class="dashboard-speed-trail" viewBox="0 0 140 54" aria-hidden="true"></svg>'
      : buildSparklineSvg(m.recentTps);
    var totOut = (m.counts.responseOutput || 0) + (m.counts.thinkingOutput || 0);
    var respOut = m.counts.responseOutput || 0;
    var leftTime = fmtElapsed(m.modelSeconds) + " / " + fmtElapsed(m.streamingSeconds);
    var rightToks = fmtInt(totOut) + " / " + fmtInt(respOut) + " toks";
    var basisLbl = m.rateBasis === "response" ? tr("basisResponseShort") : tr("basisAllShort");
    var turnStr = (m.rounds > 0 ? (m.rounds + tr("roundsUnit") + " ") : "") +
      (m.steps > 0 ? (m.steps + tr("stepsUnit") + " · ") : "") +
      m.measuredRequests + " " + tr("samples");

    return (
      '<div class="agds-card">' +
        '<div class="agds-card-head">' +
          '<span class="agds-card-head-l">' +
            '<svg class="agdp-cat-badge" id="agds-speed-cat-ico" viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"></svg>' +
            "<span>" + escHtml(tr("latestSpeedShort")) + "</span>" +
          "</span>" +
          '<div class="agdp-style-pill" role="group" aria-label="' + escHtml(tr("speedStyle")) + '">' +
            '<button type="button" class="agdp-style-btn' + (state.speedStyle === "minimal" ? " on" : "") + '" data-speed-style="minimal" title="' + escHtml(tr("styleMinimal")) + '" aria-label="' + escHtml(tr("styleMinimal")) + '">' +
              '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 9h3l1.8-5 2.4 8 1.8-3h4"/></svg>' +
            "</button>" +
            '<button type="button" class="agdp-style-btn' + (state.speedStyle === "cat" ? " on" : "") + '" data-speed-style="cat" title="' + escHtml(tr("styleCat")) + '" aria-label="' + escHtml(tr("styleCat")) + '">' +
              '<svg class="agdp-cat-mini" id="agds-speed-cat-mini" viewBox="0 0 16 10" aria-hidden="true"></svg>' +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="agdp-speed-hero">' +
          '<div><span class="agdp-speed-num">' + escHtml(fmtRate(latest)) + '</span><span class="agdp-speed-unit">tok/s</span></div>' +
          visual +
        "</div>" +
        '<div class="agdp-hr"></div>' +
        '<div class="agdp-m3">' +
          '<div class="agdp-m3-item"><div class="agdp-m3-k">' + escHtml(tr("sessionAvgShort")) + '</div><div class="agdp-m3-v">' + escHtml(fmtRate(m.tps)) + '<span class="agdp-m3-u">tok/s</span></div></div>' +
          '<div class="agdp-m3-item"><div class="agdp-m3-k">' + escHtml(tr("ttftShort")) + '</div><div class="agdp-m3-v">' + escHtml(fmtElapsed(m.ttftSeconds)) + "</div></div>" +
          '<div class="agdp-m3-item"><div class="agdp-m3-k">' + escHtml(tr("peakShort")) + '</div><div class="agdp-m3-v">' + escHtml(fmtRate(m.peakTps)) + '<span class="agdp-m3-u">tok/s</span></div></div>' +
        "</div>" +
        '<div class="agdp-hr"></div>' +
        '<div class="agdp-foot-lines">' +
          '<div class="agdp-foot-line"><span>' + escHtml(leftTime) + "</span><span>" + escHtml(rightToks) + "</span></div>" +
          '<div class="agdp-foot-line"><span>' + escHtml(basisLbl) + "</span><span>" + escHtml(turnStr) + "</span></div>" +
        "</div>" +
        (m.latestShortSample ? '<div style="font-size:11px;color:#f59e0b">' + escHtml(tr("shortSampleWarn")) + "</div>" : "") +
      "</div>"
    );
  }

  function renderCacheCard() {
    var m = state.metrics;
    if (!m) {
      var emptyMsg = !state.hydrated ? tr("connecting") : tr("noConv");
      return '<div class="agds-card"><div style="color:var(--muted-foreground,#888);font-size:12.5px;text-align:center;padding:18px 0">' + escHtml(emptyMsg) + "</div></div>";
    }
    var sub = state.subagentMetrics;
    var ownTot = m.tokens.totalTokens || 0;
    var subTot = sub ? (sub.total || 0) : 0;
    var grandTot = ownTot + subTot;
    var readTot = (m.tokens.cachedTokens || 0) + (sub ? sub.cached : 0);
    var missTot = (m.tokens.uncachedTokens || 0) + (sub ? sub.uncached : 0);
    var outTot = (m.tokens.outputTokens || 0) + (sub ? sub.output : 0);
    var writeTot = (m.tokens.cacheWriteTokens || 0) + (sub ? sub.cacheWrite : 0);
    var inTot = (m.tokens.inputTokens || 0) + (sub ? ((sub.uncached || 0) + (sub.cached || 0) + (sub.cacheWrite || 0)) : 0);
    var combinedHit = inTot > 0 ? (readTot / inTot) : (m.cache ? m.cache.hitRate : null);
    var segSum = Math.max(1, readTot + missTot + outTot);

    var renderModelLines = function (list) {
      if (!Array.isArray(list) || !list.length) return "";
      return list.map(function (it) {
        return '<div class="agds-submodel-row">' +
          '<span style="display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            '<i class="agds-leg-dot"></i><span>' + escHtml(it.name || it.fullName) + "</span>" + tierBadgeHtml(it.tier) +
          "</span>" +
          '<span style="flex-shrink:0">' + escHtml(fmtCompact(it.total) + " (" + it.reqs + ")") + "</span>" +
        "</div>";
      }).join("");
    };

    var ownModels = Array.isArray(m.byModel) ? m.byModel : [];
    var showBreakdown = !!(sub || ownModels.length > 1);

    return (
      '<div class="agds-card">' +
        '<div class="agds-card-head">' +
          '<span class="agds-card-head-l">' + escHtml(tr("cacheTitle")) + "</span>" +
          (combinedHit !== null ? ('<span class="agds-pill" style="flex-shrink:0">' + escHtml(tr("cacheHit") + " " + fmtPct(combinedHit, 1)) + "</span>") : "") +
        "</div>" +
        '<div class="agds-hero" style="padding:2px 0">' +
          '<div><span class="agdp-speed-num">' + escHtml(fmtCompact(grandTot)) + '</span><span class="agdp-speed-unit">tokens</span></div>' +
          '<span style="font-size:11.5px;color:var(--muted-foreground,#888)">' + escHtml(fmtInt(grandTot)) + "</span>" +
        "</div>" +
        '<div class="agds-segbar">' +
          '<i style="width:' + ((readTot / segSum) * 100).toFixed(1) + '%;background:#22c55e"></i>' +
          '<i style="width:' + ((missTot / segSum) * 100).toFixed(1) + '%;background:#f59e0b"></i>' +
          '<i style="width:' + ((outTot / segSum) * 100).toFixed(1) + '%;background:var(--primary,#3b82f6)"></i>' +
        "</div>" +
        '<div class="agdp-hr"></div>' +
        '<div class="agdp-m3">' +
          '<div class="agdp-m3-item"><div class="agdp-m3-k" style="color:#22c55e">● ' + escHtml(tr("cacheRead")) + '</div><div class="agdp-m3-v">' + escHtml(fmtCompact(readTot)) + "</div></div>" +
          '<div class="agdp-m3-item"><div class="agdp-m3-k" style="color:#f59e0b">● ' + escHtml(tr("cacheMiss")) + '</div><div class="agdp-m3-v">' + escHtml(fmtCompact(missTot)) + "</div></div>" +
          '<div class="agdp-m3-item"><div class="agdp-m3-k" style="color:var(--primary,#3b82f6)">● ' + escHtml(tr("cacheOutput")) + '</div><div class="agdp-m3-v">' + escHtml(fmtCompact(outTot)) + "</div></div>" +
        "</div>" +
        (writeTot > 0 ? '<div class="agds-row-kv"><span style="color:var(--muted-foreground,#888)">' + escHtml(tr("cacheWrite")) + "</span><strong>" + escHtml(fmtInt(writeTot)) + "</strong></div>" : "") +
        (showBreakdown ? (
          '<div class="agds-row-kv"><span style="color:var(--muted-foreground,#888)">' + escHtml(tr("taskOwn")) + "</span><strong>" + escHtml(fmtCompact(ownTot) + " (" + m.requests + " " + tr("reqsUnit") + ")") + "</strong></div>" +
          renderModelLines(ownModels) +
          (sub ? (
            '<div class="agds-row-kv"><span style="color:var(--muted-foreground,#888)">' + escHtml(tr("taskSubagents") + " (" + sub.count + " " + tr("subagentCount") + ")") + "</span><strong>" + escHtml(fmtCompact(subTot) + " (" + sub.requests + " " + tr("reqsUnit") + ")") + "</strong></div>" +
            renderModelLines(sub.byModel)
          ) : "")
        ) : "") +
      "</div>"
    );
  }

  function renderQuotaBlock(title, win, durSec, group, windowKey) {
    if (!win || !win.available) {
      return '<div class="agds-stat"><div class="agds-card-head" style="font-size:12px"><span>' + escHtml(title) + '</span><span style="color:var(--muted-foreground,#888)">—</span></div><div style="font-size:11px;color:var(--muted-foreground,#888);margin-top:4px">' + escHtml(tr("windowUnavailable")) + "</div></div>";
    }
    var rem = win.remaining;
    var col = quotaColor(rem);
    var pct = typeof rem === "number" ? Math.max(0, Math.min(100, rem * 100)) : 0;
    var pace = computeQuotaPace(win, durSec);
    var projLeft = (pace && typeof pace.projectedRem === "number") ? Math.max(0, Math.min(100, pace.projectedRem * 100)) : null;
    var winEst = computeQuotaWindowEstimate(group, windowKey, win);

    var forecastHtml = "";
    if (pace && pace.level !== "idle") {
      if (pace.depleteSec) {
        forecastHtml = '<div style="font-size:11px;color:' + pace.color + ';margin-top:5px">' + escHtml(tr("paceDepleteIn") + " " + fmtElapsed(pace.depleteSec) + (tr("paceDepleteSuffix") ? " " + tr("paceDepleteSuffix") : "")) + "</div>";
      } else {
        forecastHtml = '<div style="font-size:11px;color:var(--muted-foreground,#888);margin-top:5px">' + escHtml(tr("paceProjected") + " " + fmtPct(pace.projectedRem, 0)) + "</div>";
      }
    }

    var usageHtml = "";
    if (winEst && winEst.observedTokens > 0) {
      var obsText = shortNum(winEst.observedTokens) + " tok" + (winEst.observedCostUsd !== null ? (" · " + tr("approxCost") + shortUsd(winEst.observedCostUsd)) : "");
      var fullParts = [];
      if (winEst.estimatedFullTokens) fullParts.push(shortNum(winEst.estimatedFullTokens));
      if (winEst.estimatedFullUsd !== null) fullParts.push(shortUsd(winEst.estimatedFullUsd));
      var fullText = fullParts.length ? (tr("quotaWindowFullRef") + " " + fullParts.join(" / ")) : "";
      usageHtml =
        '<div class="agds-quota-usage">' +
          "<span>" + escHtml(tr("quotaWindowUsage")) + ": <strong>" + escHtml(obsText) + "</strong></span>" +
          (fullText ? '<span style="color:var(--primary,#3b82f6);font-weight:500">' + escHtml(fullText) + "</span>" : "") +
        "</div>";
      if (winEst.remainingTokens || winEst.remainingUsd !== null) {
        var remParts = [];
        if (winEst.remainingTokens) remParts.push("~" + shortNum(winEst.remainingTokens) + " tok");
        if (winEst.remainingUsd !== null) remParts.push(tr("approxCost") + shortUsd(winEst.remainingUsd));
        usageHtml += '<div style="font-size:10.5px;color:var(--muted-foreground,#888);margin-top:2px">' + escHtml(tr("estCapacity") + " " + remParts.join(" · ")) + "</div>";
      }
    }

    return (
      '<div class="agds-stat" style="padding:9px 10px">' +
        '<div class="agds-card-head" style="font-size:12px;margin-bottom:6px">' +
          "<span>" + escHtml(title) + (pace ? ' <span style="font-size:10px;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,' + pace.color + ' 16%,transparent);color:' + pace.color + ';margin-left:4px">' + escHtml(pace.label) + "</span>" : "") + "</span>" +
          '<strong style="color:' + col + ';font-size:13.5px">' + escHtml(fmtPct(rem)) + "</strong>" +
        "</div>" +
        '<div class="agds-track">' +
          '<i class="agds-fill" style="width:' + pct.toFixed(1) + "%;background:" + col + '"></i>' +
          (projLeft !== null ? '<i class="agds-proj" style="left:' + projLeft.toFixed(1) + '%"></i>' : "") +
        "</div>" +
        '<div class="agds-meta-row" style="margin-top:6px;font-size:11px">' +
          "<span>" + escHtml(tr("resetIn") + ": " + fmtCountdown(win.resetAt, false)) + "</span>" +
          "<span>" + escHtml(tr("resetAt") + ": " + fmtResetDate(win.resetAt)) + "</span>" +
        "</div>" +
        forecastHtml +
        usageHtml +
      "</div>"
    );
  }

  function renderContextAndQuotaCard() {
    var m = state.metrics;
    var ctx = m && m.context;
    var ctxPct = (ctx && typeof ctx.usedFraction === "number") ? Math.min(100, Math.max(0, ctx.usedFraction * 100)) : 0;
    var ctxCol = contextColor(ctx && ctx.usedFraction);
    var g = pickActiveGroup();
    var compCount = (m && typeof m.compactions === "number") ? m.compactions : 0;
    var ctxRouted = (ctx && ctx.routedModel) || (m && m.routedModel) || "";
    var ctxRouteStatus = (ctx && ctx.routeStatus) || (m && m.routeStatus) || "";
    var ctxIsDowngraded = ctxRouteStatus === "downgraded";

    var ctxCardHtml =
      '<div class="agds-card">' +
        '<div class="agds-card-head">' +
          '<span class="agds-card-head-l">' + escHtml(tr("contextWindow")) + "</span>" +
          '<div class="agds-seg-btns">' +
            '<button type="button" class="agds-seg-btn' + (state.stripMode !== "minimal" ? " on" : "") + '" data-strip-mode="full">' + escHtml(tr("stripFull")) + "</button>" +
            '<button type="button" class="agds-seg-btn' + (state.stripMode === "minimal" ? " on" : "") + '" data-strip-mode="minimal">' + escHtml(tr("stripMinimal")) + "</button>" +
          "</div>" +
        "</div>" +
        (ctx ? (
          '<div class="agds-hero" style="padding:2px 0">' +
            '<div><span class="agdp-speed-num" style="color:' + ctxCol + '">' + escHtml(fmtPct(ctx.usedFraction)) + '</span><span class="agdp-speed-unit">' + escHtml(tr("used")) + "</span></div>" +
            '<span style="font-size:12px;font-weight:600">' + escHtml(fmtCompact(ctx.usedTokens) + " / " + (ctx.maxTokens ? fmtCompact(ctx.maxTokens) : (ctx.providerRef || "—"))) + "</span>" +
          "</div>" +
          '<div class="agds-track" style="height:7px"><i class="agds-fill" style="width:' + ctxPct.toFixed(1) + "%;background:" + ctxCol + '"></i></div>' +
          '<div class="agds-meta-row">' +
            "<span>" + escHtml(tr("remaining") + ": " + fmtInt(ctx.remainingTokens)) + "</span>" +
            (ctx.providerRef ? "<span>" + escHtml(tr("providerRef") + ": " + ctx.providerRef) + "</span>" : "") +
          "</div>" +
          (ctxRouted ? (
            '<div class="agds-row-kv">' +
              '<span style="display:inline-flex;align-items:center;gap:5px;color:var(--muted-foreground,#888)">' +
                escHtml(tr("routedModel")) +
                (ctxIsDowngraded ? ('<span class="agds-downgrade-pill">' + escHtml(tr("downgradeBadge")) + "</span>") : "") +
              "</span>" +
              '<strong style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:' + (ctxIsDowngraded ? "#f59e0b" : "var(--primary,#3b82f6)") + ';overflow:hidden;text-overflow:ellipsis;max-width:58%">' + escHtml(ctxRouted) + "</strong>" +
            "</div>"
          ) : "") +
          (compCount > 0 ? '<div class="agds-row-kv"><span style="display:inline-flex;align-items:center;gap:6px;color:var(--muted-foreground,#888)">' + compactionIconSvg("agds-comp-ico") + "<span>" + escHtml(tr("compactions")) + "</span></span><strong>" + compCount + (tr("compactionsUnit") ? " " + escHtml(tr("compactionsUnit")) : "") + "</strong></div>" : "")
        ) : '<div style="font-size:12px;color:var(--muted-foreground,#888);padding:6px 0">' + escHtml(!state.hydrated ? tr("connecting") : tr("noConv")) + "</div>") +
      "</div>";

    var quotaCardHtml =
      '<div class="agds-card">' +
        '<div class="agds-card-head"><span class="agds-card-head-l">' + escHtml(tr("sharedQuota") + (g ? " · " + g.name : "")) + "</span></div>" +
        (g ? (
          renderQuotaBlock(tr("fiveHour"), g.windows["5h"], 5 * 3600, g, "5h") +
          renderQuotaBlock(tr("weekly"), g.windows.weekly, 7 * 86400, g, "weekly")
        ) : '<div style="font-size:12px;color:var(--muted-foreground,#888)">' + escHtml(!state.hydrated ? tr("loadingQuota") : tr("noQuota")) + "</div>") +
        (state.quotas.length > 1 ? (
          '<div class="agds-chips">' +
            state.quotas.map(function (og) {
              var on = g && og.id === g.id;
              var r5 = og.windows && og.windows["5h"] && og.windows["5h"].available ? fmtPct(og.windows["5h"].remaining, 0) : "—";
              return '<button type="button" class="agds-chip' + (on ? " on" : "") + '" data-switch-group="' + escHtml(og.id) + '">' + escHtml(og.name + " · " + r5) + "</button>";
            }).join("") +
          "</div>"
        ) : "") +
      "</div>";

    return ctxCardHtml + quotaCardHtml;
  }

  /* ============================== Date & Stacked Bar Chart Helpers ============================== */
  function parseYmd(ymd) {
    var p = String(ymd || todayYmd()).split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function fmtYmd(dt) {
    return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  }
  function addDaysYmd(ymd, delta) {
    var d = parseYmd(ymd);
    d.setDate(d.getDate() + delta);
    return fmtYmd(d);
  }
  function shiftMonthYmd(ymd, deltaMonths) {
    var d = parseYmd(ymd);
    d.setDate(1);
    d.setMonth(d.getMonth() + deltaMonths);
    return fmtYmd(d);
  }
  function weekStartYmd(ymd) {
    var d = parseYmd(ymd);
    var day = (d.getDay() + 6) % 7; // Monday start
    d.setDate(d.getDate() - day);
    return fmtYmd(d);
  }
  /* ============================== v0.9.15 Model Merging, Pricing & Monochrome Instrument ============================== */
  var TIER_MAP = {
    minimal: "Minimal",
    low: "Low",
    medium: "Medium",
    med: "Medium",
    high: "High",
    xhigh: "XHigh",
    "extra high": "XHigh",
    max: "Max",
    thinking: "Thinking",
    tiered: "Tiered",
    orchestrator: "Orchestrator"
  };
  var TIER_PAREN_RE = /\s*\((extra[\s-]+high|xhigh|high|medium|med|low|minimal|thinking|max|tiered|orchestrator)\)\s*$/i;
  var TIER_SUFFIX_RE = /[\s-]+(extra[\s-]+high|xhigh|high|medium|med|low|minimal|thinking|max|tiered|orchestrator)$/i;
  var ORCH_PAREN_RE = /^orchestrator\s*\((.+)\)$/i;
  var ORCH_PREFIX_RE = /^orchestrator[\s-]+(.+)$/i;
  var GEMINI_CODENAME_RE = /^gemini[\s-]+(\d+(?:\.\d+)?)[\s-]+(.+)$/i;
  var GEMINI_GENERIC_TIER_RE = /^(?:pro|flash|ultra|nano|lite|mini|exp|experimental|preview|thinking|live)(?:[\s-].*)?$/i;
  var GEMINI_SEED_ALIASES = [
    ["argon", "Gemini 4 Argon"],
    ["argon trial", "Gemini 4 Argon Trial"],
    ["carbon", "Gemini 4 Carbon"],
    ["hydrogen", "Gemini 4 Hydrogen"],
    ["neon", "Gemini 4 Neon"]
  ];

  function formatModelBase(base) {
    var name = String(base || "").trim().replace(/\s+/g, " ");
    if (!name) return "Unknown";
    if (!/[A-Z\s]/.test(name) && name.indexOf("-") !== -1) {
      name = name.replace(/(^|-)(\d+)-(\d)(?=$|-)/g, "$1$2.$3").replace(/-/g, " ");
      name = name.split(" ").map(function (tok) {
        if (tok === "gpt") return "GPT";
        if (/^o\d/.test(tok)) return tok;
        return /^[a-z]/.test(tok) ? tok[0].toUpperCase() + tok.slice(1) : tok;
      }).join(" ");
    } else if (!/[A-Z\s]/.test(name) && !/^o\d/.test(name) && /^[a-z]/.test(name)) {
      name = name[0].toUpperCase() + name.slice(1);
    } else {
      name = name.replace(/(^|[\s-])(\d+)-(\d)(?=$|[\s-])/g, "$1$2.$3");
    }
    return name;
  }

  var parsedModelCache = {};
  function parseModelBase(raw) {
    var input = String(raw || "").trim();
    if (parsedModelCache[input]) return parsedModelCache[input];
    var base = input.replace(/-n$/i, "").trim();
    var tiers = [];
    for (var i = 0; i < 3; i++) {
      var m = base.match(TIER_PAREN_RE) || base.match(TIER_SUFFIX_RE);
      if (m) {
        var rest = base.slice(0, m.index).trim();
        if (!rest) break;
        var tk = m[1].toLowerCase().replace(/[\s-]+/g, " ");
        tiers.unshift(TIER_MAP[tk] || m[1]);
        base = rest;
        continue;
      }
      m = base.match(ORCH_PAREN_RE) || base.match(ORCH_PREFIX_RE);
      if (m) {
        var inner = m[1].trim();
        if (!inner) break;
        tiers.unshift("Orchestrator");
        base = inner;
        continue;
      }
      break;
    }
    var fullName = formatModelBase(base);
    var shortName = fullName, shortKey = null, hasPrefix = false;
    var gm = fullName.match(GEMINI_CODENAME_RE);
    if (gm && /^[a-z]/i.test(gm[2]) && !GEMINI_GENERIC_TIER_RE.test(gm[2])) {
      shortName = gm[2];
      shortKey = shortName.toLowerCase();
      hasPrefix = true;
    }
    var parsed = {
      key: fullName.toLowerCase(),
      name: shortName,
      fullName: fullName,
      shortKey: shortKey,
      hasPrefix: hasPrefix,
      tier: tiers.join(" · "),
      hasDisplay: /[A-Z\s]/.test(base)
    };
    parsedModelCache[input] = parsed;
    return parsed;
  }

  function buildModelRegistry(rawModels) {
    var observed = {};
    for (var i = 0; i < rawModels.length; i++) {
      var p = parseModelBase(rawModels[i]);
      if (!p.hasPrefix || !p.shortKey) continue;
      if (!Object.prototype.hasOwnProperty.call(observed, p.shortKey)) {
        observed[p.shortKey] = { key: p.key, name: p.name, fullName: p.fullName };
      } else if (observed[p.shortKey] && observed[p.shortKey].key !== p.key) {
        observed[p.shortKey] = null;
      }
    }
    var shortAliases = {};
    var ambiguousShorts = {};
    for (var si = 0; si < GEMINI_SEED_ALIASES.length; si++) {
      var sk = GEMINI_SEED_ALIASES[si][0];
      var fn = GEMINI_SEED_ALIASES[si][1];
      if (!Object.prototype.hasOwnProperty.call(observed, sk)) {
        shortAliases[sk] = {
          key: fn.toLowerCase(),
          name: fn.replace(/^Gemini\s+\d+(?:\.\d+)?\s+/i, ""),
          fullName: fn
        };
      }
    }
    Object.keys(observed).forEach(function (sk2) {
      if (observed[sk2]) shortAliases[sk2] = observed[sk2];
      else ambiguousShorts[sk2] = true;
    });
    return { shortAliases: shortAliases, ambiguousShorts: ambiguousShorts };
  }

  function resolveModelTier(raw, registry) {
    var normalized = formatModelName(String(raw || "")) || String(raw || "");
    var p = parseModelBase(normalized);
    if (!p.hasPrefix) {
      var alias = registry.shortAliases[p.key];
      if (alias) {
        return {
          key: alias.key,
          name: alias.name,
          fullName: alias.fullName,
          tier: p.tier,
          hasDisplay: p.hasDisplay
        };
      }
    } else if (p.shortKey && registry.ambiguousShorts[p.shortKey]) {
      return {
        key: p.key,
        name: p.fullName,
        fullName: p.fullName,
        tier: p.tier,
        hasDisplay: p.hasDisplay
      };
    }
    return p;
  }

  function modelPrice(key, date) {
    var k = String(key || "").split("::")[0].toLowerCase().trim();
    var d = String(date || "");
    var afterDec26 = d >= "2026-12-01";
    var afterJan27 = d >= "2027-01-01";
    if (/^gemini 4 neon\b/.test(k)) return { base: [3, 0.15, 0, 15], note: "flat1m" };
    if (/^gemini 4 hydrogen\b/.test(k)) return { base: [1.5, 0.075, 0, 7.5], note: "flat1m" };
    if (/^gemini 4 (carbon|argon)\b/.test(k)) return afterDec26 ? { base: [4, 0.2, 0, 20], note: "flat1m" } : { base: [2, 0.1, 0, 10], note: "intro" };
    if (/^gemini 3\.[678] flash\b/.test(k)) return afterJan27 ? { base: [1.5, 0.15, 0, 7.5] } : { base: [0.75, 0.075, 0, 3.75], note: "intro" };
    if (/^gemini 3\.5 flash[\s-]lite\b/.test(k)) return { base: [0.3, 0.03, 0, 2.5] };
    if (/^gemini 3\.1 flash[\s-]lite\b/.test(k)) return { base: [0.25, 0.025, 0, 1.5] };
    if (/^gemini 2\.5 flash[\s-]lite\b/.test(k)) return { base: [0.1, 0.01, 0, 0.4] };
    if (/^gemini 2\.5 flash\b/.test(k)) return { base: [0.3, 0.03, 0, 2.5] };
    if (/^gemini 2\.0 flash\b/.test(k)) return { base: [0.1, 0.025, 0, 0.4] };
    if (/^gemini (?:3(?:\.\d+)? )?flash\b/.test(k)) return { base: [0.5, 0.05, 0, 3] };
    if (/^gemini 2\.5 pro\b/.test(k)) return { base: [1.25, 0.125, 0, 10], longAt: 200000, long: [2.5, 0.25, 0, 15] };
    if (/^gemini (?:3(?:\.\d+)? )?pro\b/.test(k)) return { base: [2, 0.2, 0, 12], longAt: 200000, long: [4, 0.4, 0, 18] };
    if (/^claude (?:opus 5\.5|5\.5 opus)\b/.test(k)) return { base: [4, 0.2, 5, 20], note: "flat1m" };
    if (/^claude (?:sonnet 5\.5|5\.5 sonnet)\b/.test(k)) return { base: [2, 0.1, 2.5, 10], note: "flat1m" };
    if (/^claude (?:haiku 5\.5|5\.5 haiku)\b/.test(k)) return { base: [0.1, 0.01, 0.125, 0.5], longAt: 100000, long: [0.5, 0.05, 0.625, 2.5] };
    if (/^claude (?:opus 4\.6|4\.6 opus)\b/.test(k)) return { base: [5, 0.5, 6.25, 25], note: "flat1m" };
    if (/^claude (?:opus 4\.5|4\.5 opus)\b/.test(k)) return { base: [5, 0.5, 6.25, 25] };
    if (/^claude (?:opus (?:3|4(?:\.1)?)|(?:3|4(?:\.1)?) opus)\b/.test(k)) return { base: [15, 1.5, 18.75, 75] };
    if (/^claude opus\b/.test(k)) return { base: [5, 0.5, 6.25, 25] };
    if (/^claude (?:sonnet 4\.6|4\.6 sonnet)\b/.test(k)) return { base: [3, 0.3, 3.75, 15], note: "flat1m" };
    if (/^claude (?:sonnet|[\d.]+ sonnet)\b/.test(k)) return { base: [3, 0.3, 3.75, 15] };
    if (/^claude (?:haiku 3\.5|3\.5 haiku)\b/.test(k)) return { base: [0.8, 0.08, 1, 4] };
    if (/^claude (?:haiku|[\d.]+ haiku)\b/.test(k)) return { base: [1, 0.1, 1.25, 5] };
    if (/^gpt 5\.4 nano\b/.test(k)) return { base: [0.2, 0.02, 0.2, 1.25] };
    if (/^gpt 5\.4 mini\b/.test(k)) return { base: [0.75, 0.075, 0.75, 4.5] };
    if (/^gpt 5\.4\b/.test(k)) return { base: [2.5, 0.25, 2.5, 15], longAt: 272000, long: [5, 0.5, 5, 22.5] };
    if (/^gpt 5 mini\b/.test(k)) return { base: [0.25, 0.025, 0.25, 2] };
    if (/^gpt 5\b/.test(k)) return { base: [1.25, 0.125, 1.25, 10] };
    if (/^gpt-oss 120b\b/.test(k)) return { base: [0.15, 0.075, 0.15, 0.6] };
    if (/^gpt 4\.1\b/.test(k)) return { base: [2, 0.5, 2, 8] };
    if (/^gpt 4o\b/.test(k)) return { base: [2.5, 1.25, 2.5, 10] };
    if (/^o3 pro\b/.test(k)) return { base: [20, 5, 20, 80] };
    if (/^o3\b/.test(k)) return { base: [2, 0.5, 2, 8] };
    if (/^o4 mini\b/.test(k)) return { base: [1.1, 0.275, 1.1, 4.4] };
    return null;
  }

  function tokenCost(r, p) {
    if (!p) return null;
    var inp = (r.uncached || 0) + (r.cacheRead || 0) + (r.cacheWrite || 0);
    var avgIn = p.longAt && r.reqs > 0 ? (inp / r.reqs) : 0;
    var rate = (p.long && avgIn > p.longAt) ? p.long : p.base;
    return ((r.uncached || 0) * rate[0] + (r.cacheRead || 0) * rate[1] + (r.cacheWrite || 0) * rate[2] + (r.output || 0) * rate[3]) / 1e6;
  }

  function priceHint(p) {
    if (!p) return tr("noPriceNote");
    var b = p.base;
    var core = "$" + b[0] + "/M · $" + b[1] + "/M · $" + b[3] + "/M";
    if (p.longAt && p.long) {
      var k = Math.round(p.longAt / 1000) + "K";
      var l = p.long;
      return "≤" + k + ": " + core + " · >" + k + ": $" + l[0] + "/$" + l[1] + "/$" + l[3] + "/M";
    }
    return core;
  }

  function buildUsageIndex(filter) {
    var ledger = state.ledger || emptyLedger();
    var rawNames = [];
    var cids = [];
    var normFilter = null;
    if (typeof filter === "string" && filter) {
      normFilter = { type: "conv", convId: filter };
    } else if (filter && typeof filter === "object" && (filter.type === "conv" || filter.type === "project")) {
      normFilter = filter;
    }
    var isFiltered = !!normFilter;
    if (normFilter && normFilter.type === "conv" && normFilter.convId) {
      var want = Object.create(null);
      want[normFilter.convId] = true;
      var normF = normalizeUuid(normFilter.convId);
      if (normF) want[normF] = true;
      var subList = findDelegatedIds(normFilter.convId, [], state.summaries);
      for (var si = 0; si < subList.length; si++) want[subList[si]] = true;
      Object.keys(ledger.active).forEach(function (cid) {
        var e = ledger.active[cid];
        if (!e) return;
        if (want[cid] || (e.rootId && want[e.rootId])) cids.push(cid);
      });
    } else if (normFilter && normFilter.type === "project" && normFilter.projectId) {
      var wantP = Object.create(null);
      var targetPid = normFilter.projectId;
      for (var pci = 0; pci < state.conversations.length; pci++) {
        var conv = state.conversations[pci];
        var matchProj = targetPid === "__standalone__" ? !conv.projectId : (conv.projectId === targetPid);
        if (!matchProj) continue;
        wantP[conv.id] = true;
        var normP = normalizeUuid(conv.id);
        if (normP) wantP[normP] = true;
        var pSubs = findDelegatedIds(conv.id, [], state.summaries);
        for (var psi = 0; psi < pSubs.length; psi++) wantP[pSubs[psi]] = true;
      }
      Object.keys(ledger.active).forEach(function (cid) {
        var e = ledger.active[cid];
        if (!e) return;
        if (wantP[cid] || (e.rootId && wantP[e.rootId])) cids.push(cid);
      });
    } else {
      cids = Object.keys(ledger.active);
    }

    cids.forEach(function (cid) {
      var entry = ledger.active[cid];
      if (!entry || !Array.isArray(entry.records)) return;
      for (var i = 0; i < entry.records.length; i++) {
        rawNames.push(entry.records[i].model || "Unknown");
      }
    });
    if (!isFiltered && ledger.archived && ledger.archived.daily) {
      Object.keys(ledger.archived.daily).forEach(function (dk) {
        var dm = ledger.archived.daily[dk];
        if (!dm || typeof dm !== "object") return;
        Object.keys(dm).forEach(function (mk) {
          var rec = dm[mk];
          if (rec && (rec.fullName || rec.baseKey)) rawNames.push(rec.fullName || rec.baseKey);
        });
      });
    }

    var registry = buildModelRegistry(rawNames);
    var daily = {};
    var modelTotals = {};
    var modelDisplay = {};
    var modelFull = {};
    var modelBase = {};
    var modelTier = {};
    var seenRid = Object.create(null);

    cids.forEach(function (cid) {
      var entry = ledger.active[cid];
      if (!entry || !Array.isArray(entry.records)) return;
      for (var i = 0; i < entry.records.length; i++) {
        var r = entry.records[i];
        if (!r) continue;
        if (r.rid) {
          if (seenRid[r.rid]) continue;
          seenRid[r.rid] = true;
        }
        var ts = r.ts || entry.modifiedMs || 0;
        if (!ts) continue;
        var dk = fmtYmd(new Date(ts));
        var resolved = resolveModelTier(r.model || "Unknown", registry);
        var tk = r.tier || resolved.tier || "";
        var mk = tk ? (resolved.key + "::" + tk.toLowerCase()) : resolved.key;
        var u = r.uncached || 0, cr = r.cached || 0, cw = r.cacheWrite || 0, o = r.output || 0;
        var tot = u + cr + cw + o;
        if (tot <= 0) continue;
        if (!modelDisplay[mk] || resolved.hasDisplay) {
          modelDisplay[mk] = resolved.name;
          modelFull[mk] = resolved.fullName;
          modelBase[mk] = resolved.key;
          modelTier[mk] = tk;
        }
        if (!daily[dk]) daily[dk] = {};
        if (!daily[dk][mk]) {
          daily[dk][mk] = { total: 0, uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, reqs: 0, cost: 0, priced: false, unpriced: false, tiers: {}, via: {} };
        }
        var dm = daily[dk][mk];
        dm.total += tot;
        dm.uncached += u;
        dm.cacheRead += cr;
        dm.cacheWrite += cw;
        dm.output += o;
        dm.reqs += 1;

        var p = modelPrice(resolved.key, dk);
        if (!p && r.shell) p = modelPrice(parseModelBase(r.shell).key, dk);
        var c = tokenCost({ uncached: u, cacheRead: cr, cacheWrite: cw, output: o, reqs: 1 }, p);
        if (c !== null) {
          dm.cost += c;
          dm.priced = true;
        } else {
          dm.unpriced = true;
        }

        if (!dm.tiers[tk]) dm.tiers[tk] = { total: 0, uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, reqs: 0, cost: 0, priced: false };
        dm.tiers[tk].total += tot;
        dm.tiers[tk].uncached += u;
        dm.tiers[tk].cacheRead += cr;
        dm.tiers[tk].cacheWrite += cw;
        dm.tiers[tk].output += o;
        dm.tiers[tk].reqs += 1;
        if (c !== null) {
          dm.tiers[tk].cost += c;
          dm.tiers[tk].priced = true;
        }

        if (r.shell && !sameBaseModel(r.shell, r.model || "")) {
          var shParsed = parseModelBase(r.shell);
          var shLabel = shParsed.name + (shParsed.tier ? (" (" + formatTierText(shParsed.tier) + ")") : "");
          if (!dm.via[shLabel]) dm.via[shLabel] = { total: 0, reqs: 0, cost: 0, priced: false };
          dm.via[shLabel].total += tot;
          dm.via[shLabel].reqs += 1;
          if (c !== null) {
            dm.via[shLabel].cost += c;
            dm.via[shLabel].priced = true;
          }
        }
        modelTotals[mk] = (modelTotals[mk] || 0) + tot;
      }
    });

    // Merge permanently archived daily rollups into global view (deleted or >8d conversations)
    if (!isFiltered && ledger.archived && ledger.archived.daily) {
      var aDays = Object.keys(ledger.archived.daily);
      for (var di = 0; di < aDays.length; di++) {
        var adk = aDays[di];
        var aDayMap = ledger.archived.daily[adk];
        if (!aDayMap || typeof aDayMap !== "object") continue;
        var aModels = Object.keys(aDayMap);
        for (var mi = 0; mi < aModels.length; mi++) {
          var amk = aModels[mi];
          var arec = aDayMap[amk];
          if (!arec || !(arec.total > 0)) continue;
          var aBase = arec.baseKey || amk.split("::")[0];
          var aTier = arec.tier || "";
          var aDispRaw = arec.display || formatModelBase(aBase);
          var aDispNorm = formatModelName(aDispRaw) || aDispRaw;
          if (!modelDisplay[amk]) {
            modelDisplay[amk] = aDispNorm;
            modelFull[amk] = formatModelName(arec.fullName || aDispNorm) || aDispNorm;
            modelBase[amk] = aBase;
            modelTier[amk] = aTier;
          }
          if (!daily[adk]) daily[adk] = {};
          if (!daily[adk][amk]) {
            daily[adk][amk] = { total: 0, uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, reqs: 0, cost: 0, priced: false, unpriced: false, tiers: {}, via: {} };
          }
          var dst = daily[adk][amk];
          dst.total += arec.total || 0;
          dst.uncached += arec.uncached || 0;
          dst.cacheRead += arec.cacheRead || 0;
          dst.cacheWrite += arec.cacheWrite || 0;
          dst.output += arec.output || 0;
          dst.reqs += arec.reqs || 0;
          if (arec.priced && typeof arec.cost === "number" && isFinite(arec.cost)) {
            dst.cost += arec.cost;
            dst.priced = true;
          } else if (arec.unpriced) {
            dst.unpriced = true;
          }
          if (arec.via && typeof arec.via === "object") {
            Object.keys(arec.via).forEach(function (vk) {
              var vv = arec.via[vk];
              if (!vv || sameBaseModel(vk, aBase)) return;
              if (!dst.via[vk]) dst.via[vk] = { total: 0, reqs: 0, cost: 0, priced: false };
              dst.via[vk].total += vv.total || 0;
              dst.via[vk].reqs += vv.reqs || 0;
              if (vv.priced && typeof vv.cost === "number") {
                dst.via[vk].cost += vv.cost;
                dst.via[vk].priced = true;
              }
            });
          }
          modelTotals[amk] = (modelTotals[amk] || 0) + (arec.total || 0);
        }
      }
    }

    var models = Object.keys(modelTotals).sort(function (a, b) { return modelTotals[b] - modelTotals[a]; });
    return { daily: daily, models: models, modelDisplay: modelDisplay, modelFull: modelFull, modelBase: modelBase, modelTier: modelTier };
  }

  function sumRange(index, fromYmd, toYmd, respectDisabled) {
    var res = { from: fromYmd, to: toYmd, total: 0, reqs: 0, cost: 0, priced: false, unpriced: false, models: {} };
    var keys = Object.keys(index.daily);
    for (var i = 0; i < keys.length; i++) {
      var dk = keys[i];
      if (dk < fromYmd || dk > toYmd) continue;
      var dayMap = index.daily[dk];
      var mNames = Object.keys(dayMap);
      for (var j = 0; j < mNames.length; j++) {
        var mn = mNames[j];
        if (respectDisabled && state.disabledModels[mn]) continue;
        var rec = dayMap[mn];
        if (!res.models[mn]) {
          res.models[mn] = { total: 0, uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, reqs: 0, cost: 0, priced: false, tiers: {}, via: {} };
        }
        var dst = res.models[mn];
        dst.total += rec.total;
        dst.uncached += rec.uncached;
        dst.cacheRead += rec.cacheRead;
        dst.cacheWrite += rec.cacheWrite;
        dst.output += rec.output;
        dst.reqs += rec.reqs;
        res.total += rec.total;
        res.reqs += rec.reqs;

        var baseKey = (index.modelBase && index.modelBase[mn]) || mn.split("::")[0];
        if (rec.priced) {
          dst.cost += rec.cost || 0;
          dst.priced = true;
          res.cost += rec.cost || 0;
          res.priced = true;
          if (rec.unpriced) res.unpriced = true;
        } else {
          var fallbackPrice = modelPrice(baseKey, dk);
          var c = tokenCost(rec, fallbackPrice);
          if (c !== null) {
            dst.cost += c;
            dst.priced = true;
            res.cost += c;
            res.priced = true;
          } else if (rec.total > 0) {
            res.unpriced = true;
          }
        }

        if (rec.via) {
          var vKeys = Object.keys(rec.via);
          for (var vi = 0; vi < vKeys.length; vi++) {
            var vk = vKeys[vi];
            var vrc = rec.via[vk];
            if (!dst.via[vk]) dst.via[vk] = { total: 0, reqs: 0, cost: 0, priced: false };
            dst.via[vk].total += vrc.total || 0;
            dst.via[vk].reqs += vrc.reqs || 0;
            if (vrc.priced && typeof vrc.cost === "number") {
              dst.via[vk].cost += vrc.cost;
              dst.via[vk].priced = true;
            }
          }
        }

        if (rec.tiers) {
          var tKeys = Object.keys(rec.tiers);
          for (var ti = 0; ti < tKeys.length; ti++) {
            var tk = tKeys[ti];
            var trc = rec.tiers[tk];
            if (!dst.tiers[tk]) dst.tiers[tk] = { total: 0, reqs: 0, output: 0, cost: 0, priced: false };
            dst.tiers[tk].total += trc.total;
            dst.tiers[tk].reqs += trc.reqs;
            dst.tiers[tk].output += trc.output;
            if (trc.priced) {
              dst.tiers[tk].cost += trc.cost || 0;
              dst.tiers[tk].priced = true;
            }
          }
        }
      }
    }
    return res;
  }

  function monoSplit(bucket) {
    var cache = 0, uncached = 0, write = 0, output = 0;
    var ms = Object.keys(bucket.models);
    for (var i = 0; i < ms.length; i++) {
      var r = bucket.models[ms[i]];
      cache += r.cacheRead || 0;
      uncached += r.uncached || 0;
      write += r.cacheWrite || 0;
      output += r.output || 0;
    }
    return {
      cache: cache,
      uncached: uncached,
      write: write,
      output: output,
      fresh: Math.max(0, bucket.total - cache)
    };
  }

  function renderPeriodList(buckets, index, period) {
    var active = [];
    var maxTot = 1;
    var sumFresh = 0, sumCache = 0;
    for (var i = buckets.length - 1; i >= 0; i--) {
      var b = buckets[i];
      if (b.total > 0 || state.selectedBucketKey === b.key) {
        active.push(b);
        if (b.total > maxTot) maxTot = b.total;
      }
      if (b.total > 0) {
        var sp0 = monoSplit(b);
        sumFresh += sp0.fresh;
        sumCache += sp0.cache;
      }
    }
    if (!active.length) {
      return '<div style="padding:20px 0;text-align:center;color:var(--muted-foreground,#888);font-size:12px">' + escHtml(tr("noStats")) + "</div>";
    }
    var grand = sumFresh + sumCache;
    var pctStr = function (v) { return grand ? ((v / grand) * 100).toFixed(1) + "%" : "—"; };
    var listTitle = period === "day" ? tr("listSingleDay") : tr("listPerDay");

    var headHtml =
      '<div class="agds-plist-head">' +
        "<strong>" + escHtml(listTitle) + "</strong>" +
        '<div class="agds-plist-key">' +
          '<span><i class="agds-plist-sw new"></i>' + escHtml(tr("listNew") + " " + pctStr(sumFresh)) + "</span>" +
          '<span><i class="agds-plist-sw cache"></i>' + escHtml(tr("listCache") + " " + pctStr(sumCache)) + "</span>" +
        "</div>" +
      "</div>";

    var rowsHtml = active.map(function (b) {
      var sp = monoSplit(b);
      var spInp = sp.uncached + sp.cache + sp.write;
      var spHit = spInp > 0 ? Math.round((sp.cache / spInp) * 100) + "%" : "";
      var label = b.from === b.to ? b.from.slice(5) : (b.from.slice(5) + " ~ " + b.to.slice(5));
      var isSel = state.selectedBucketKey === b.key;
      var barNewW = b.total > 0 ? ((sp.fresh / maxTot) * 100).toFixed(2) : "0";
      var barCacheW = b.total > 0 ? ((sp.cache / maxTot) * 100).toFixed(2) : "0";
      var metaText = b.reqs + " " + tr("reqsUnit") + (spHit ? (" · " + tr("colCacheRate") + " " + spHit) : "");

      var inlineDetail = "";
      if (isSel) {
        var dModels = Object.keys(b.models).sort(function (a, c) {
          return b.models[c].total - b.models[a].total;
        });
        var fullDate = b.from === b.to ? b.from : (b.from + " ~ " + b.to);
        inlineDetail =
          '<div class="agds-bar-detail">' +
            '<div style="display:flex;justify-content:space-between;color:var(--muted-foreground,#888);font-size:10.5px;gap:8px;flex-wrap:wrap">' +
              "<span>" + escHtml(fullDate) + "</span>" +
              "<span>" + escHtml(tr("listNew") + " " + shortNum(sp.fresh) + " · " + tr("listCache") + " " + shortNum(sp.cache)) + "</span>" +
            "</div>" +
            (dModels.length ? dModels.map(function (mn) {
              var r = b.models[mn];
              var lbl = index.modelDisplay[mn] || mn;
              var tk = (index.modelTier && index.modelTier[mn]) || "";
              var vNames = Object.keys(r.via || {}).sort(function (x, y) { return r.via[y].total - r.via[x].total; });
              var vTag = vNames.length ? ('<span style="font-size:9.5px;color:var(--primary,#3b82f6);opacity:.88;overflow:hidden;text-overflow:ellipsis">← ' + escHtml(vNames[0]) + (vNames.length > 1 ? " +" + (vNames.length - 1) : "") + "</span>") : "";
              return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
                '<span style="display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                  '<i class="agds-leg-dot"></i>' + escHtml(lbl) + tierBadgeHtml(tk) + vTag +
                "</span>" +
                '<span style="flex-shrink:0;color:var(--muted-foreground,#888)">' + escHtml(shortNum(r.total) + " (" + r.reqs + ")" + (r.priced ? " · " + shortUsd(r.cost) : "")) + "</span>" +
              "</div>";
            }).join("") : '<div style="color:var(--muted-foreground,#888)">' + escHtml(tr("noStats")) + "</div>") +
          "</div>";
      }

      return (
        '<div class="agds-plist-group">' +
          '<button type="button" class="agds-plist-row' + (isSel ? " sel" : "") + '" data-bar-key="' + escHtml(b.key) + '">' +
            '<div class="agds-plist-top">' +
              '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                '<span class="agds-plist-date">' + escHtml(label) + "</span>" +
                '<span class="agds-plist-meta">' + escHtml(metaText) + "</span>" +
              "</span>" +
              '<span style="flex-shrink:0">' +
                '<span class="agds-plist-val">' + escHtml(shortNum(b.total)) + "</span>" +
                (b.priced ? '<span class="agds-plist-cost">' + escHtml(tr("approxCost") + shortUsd(b.cost)) + "</span>" : "") +
              "</span>" +
            "</div>" +
            '<div class="agds-plist-bar">' +
              '<i class="agds-plist-bar-new" style="width:' + barNewW + '%"></i>' +
              '<i class="agds-plist-bar-cache" style="width:' + barCacheW + '%"></i>' +
            "</div>" +
          "</button>" +
          inlineDetail +
        "</div>"
      );
    }).join("");

    return headHtml + '<div class="agds-plist">' + rowsHtml + "</div>";
  }

  function renderStatsCard() {
    var scopeType = state.statsScopeType || (state.statsConvOnly ? "conv" : "all");
    var activePid = state.selectedProjectId || "";
    var selectedProjObj = null;
    if (activePid) {
      for (var pi = 0; pi < state.projects.length; pi++) {
        if (state.projects[pi].id === activePid) {
          selectedProjObj = state.projects[pi];
          break;
        }
      }
      if (!selectedProjObj) {
        activePid = "";
        if (scopeType === "project") scopeType = "all";
      }
    } else if (scopeType === "project") {
      scopeType = "all";
    }

    var activeCid = state.statsConvId || state.selectedConvId || detectActiveCascadeIdFromUrl() || (state.conversations[0] && state.conversations[0].id) || null;
    if (scopeType === "conv" && !activeCid) scopeType = "all";
    var isLoadingThisConv = !!(scopeType === "conv" && activeCid && state.statsLoadingConvId === activeCid);

    var usageFilter = null;
    var scopeLabel = "";
    if (scopeType === "project" && selectedProjObj) {
      usageFilter = { type: "project", projectId: selectedProjObj.id };
      scopeLabel = selectedProjObj.name;
    } else if (scopeType === "conv" && activeCid) {
      usageFilter = { type: "conv", convId: activeCid };
      for (var ci = 0; ci < state.conversations.length; ci++) {
        if (state.conversations[ci].id === activeCid) {
          scopeLabel = state.conversations[ci].title || "";
          break;
        }
      }
    }

    var index = buildUsageIndex(usageFilter);
    var today = todayYmd();
    var anchor = state.chartAnchor || today;
    var period = state.chartPeriod || "day";

    var tToday = sumRange(index, today, today, false);
    var tWeek = sumRange(index, weekStartYmd(today), today, false);
    var tMonth = sumRange(index, today.slice(0, 7) + "-01", today, false);
    var tAll = sumRange(index, "1970-01-01", "2999-12-31", false);

    var buckets = [];
    var periodLabel = "";
    var nextDisabled = false;
    var showJumpToday = false;
    if (anchor > today) anchor = today;
    if (period === "day") {
      var bSingle = sumRange(index, anchor, anchor, true);
      bSingle.key = anchor;
      bSingle.xLabel = anchor.slice(5);
      buckets.push(bSingle);
      periodLabel = anchor;
      nextDisabled = anchor >= today;
      showJumpToday = anchor !== today;
    } else if (period === "week") {
      var wMon = weekStartYmd(anchor);
      var wSun = addDaysYmd(wMon, 6);
      for (var dw = 0; dw < 7; dw++) {
        var wd = addDaysYmd(wMon, dw);
        var bWd = sumRange(index, wd, wd, true);
        bWd.key = wd;
        bWd.xLabel = wd.slice(5);
        buckets.push(bWd);
      }
      periodLabel = wMon.slice(5) + " – " + wSun.slice(5);
      nextDisabled = wMon >= weekStartYmd(today);
      showJumpToday = wMon !== weekStartYmd(today);
    } else {
      var mStart = shiftMonthYmd(anchor, 0);
      var mEnd = addDaysYmd(shiftMonthYmd(anchor, 1), -1);
      for (var d = mStart; d <= mEnd; d = addDaysYmd(d, 1)) {
        var bDay = sumRange(index, d, d, true);
        bDay.key = d;
        bDay.xLabel = String(Number(d.slice(8, 10)));
        buckets.push(bDay);
      }
      periodLabel = mStart.slice(0, 7);
      nextDisabled = anchor.slice(0, 7) >= today.slice(0, 7);
      showJumpToday = anchor.slice(0, 7) !== today.slice(0, 7);
    }

    var rangeTotals = sumRange(index, buckets[0].from, buckets[buckets.length - 1].to, true);
    var refDate = buckets[buckets.length - 1].to || today;
    var periodListHtml = renderPeriodList(buckets, index, period);

    var legendHtml = index.models.length ? (
      '<div class="agds-legend">' +
        index.models.map(function (mn) {
          var off = !!state.disabledModels[mn];
          var disp = index.modelDisplay[mn] || mn;
          var tk = (index.modelTier && index.modelTier[mn]) || "";
          var fullTip = (index.modelFull[mn] || disp) + (tk ? " (" + tk + ")" : "");
          return '<button type="button" class="agds-leg-btn' + (off ? " off" : "") + '" data-toggle-model="' + escHtml(mn) + '" title="' + escHtml(fullTip) + '">' +
            '<i class="agds-leg-dot"></i>' + escHtml(disp) + tierBadgeHtml(tk) +
          "</button>";
        }).join("") +
      "</div>"
    ) : "";

    var tableModels = Object.keys(rangeTotals.models).sort(function (a, b) {
      return rangeTotals.models[b].total - rangeTotals.models[a].total;
    });
    var tableHtml = tableModels.length ? (
      '<div class="agds-table-wrap"><table class="agds-tbl"><thead><tr>' +
        "<th>" + escHtml(tr("colModel")) + "</th>" +
        "<th>" + escHtml(tr("colTotalShort")) + "</th>" +
        "<th>" + escHtml(tr("colUncachedShort")) + "</th>" +
        "<th>" + escHtml(tr("colCacheRead")) + "</th>" +
        "<th>" + escHtml(tr("colOutput")) + "</th>" +
        "<th>" + escHtml(tr("colCacheRate")) + "</th>" +
        "<th>" + escHtml(tr("colCostShort")) + "</th>" +
      "</tr></thead><tbody>" +
        tableModels.map(function (mn) {
          var r = rangeTotals.models[mn];
          var disp = index.modelDisplay[mn] || mn;
          var fullLbl = index.modelFull[mn] || disp;
          var tk = (index.modelTier && index.modelTier[mn]) || "";
          var baseKey = (index.modelBase && index.modelBase[mn]) || mn.split("::")[0];
          var viaNames = Object.keys(r.via || {}).sort(function (a, b) {
            return r.via[b].total - r.via[a].total;
          });
          var viaSub = "";
          if (viaNames.length) {
            var topVia = viaNames[0];
            var extraTxt = viaNames.length > 1 ? (" · " + tr("routedMore").replace("{n}", String(viaNames.length - 1))) : "";
            var hasDowngradeVia = viaNames.some(function (vn) { return classifyRouteStatus(vn, fullLbl || disp) === "downgraded"; });
            viaSub = '<div class="agds-routed-sub" title="' + escHtml(viaNames.join(", ")) + '">↳ ' +
              escHtml(tr("viaShort") + ": " + topVia + extraTxt) +
              (hasDowngradeVia ? ('<span class="agds-downgrade-mini">' + escHtml(tr("downgradeShort")) + "</span>") : "") +
            "</div>";
          }
          var inp = r.uncached + r.cacheRead + (r.cacheWrite || 0);
          var hitRate = inp > 0 ? ((r.cacheRead / inp) * 100) : null;
          var hitCell = hitRate === null
            ? "<td>—</td>"
            : '<td><span class="agds-cache-rate"><i class="agds-cache-bar"><i style="width:' + Math.max(0, Math.min(100, hitRate)).toFixed(1) + '%"></i></i><span>' + hitRate.toFixed(1) + "%</span></span></td>";
          var costCell = "<td>" + escHtml(r.priced ? shortUsd(r.cost) : "—") + "</td>";
          var isExp = state.expandedModel === mn;
          var rowHtml =
            '<tr class="agds-model-row' + (isExp ? " sel" : "") + '" data-expand-model="' + escHtml(mn) + '">' +
              '<td>' +
                '<div style="display:inline-flex;align-items:center;gap:4px"><i class="agds-leg-dot"></i><span>' + escHtml(disp) + "</span>" + tierBadgeHtml(tk) + "</div>" +
                viaSub +
              "</td>" +
              "<td><strong>" + escHtml(shortNum(r.total)) + "</strong></td>" +
              "<td>" + escHtml(shortNum(r.uncached)) + "</td>" +
              "<td>" + escHtml(shortNum(r.cacheRead)) + "</td>" +
              "<td>" + escHtml(shortNum(r.output)) + "</td>" +
              hitCell +
              costCell +
            "</tr>";
          if (isExp) {
            var pInfo = modelPrice(baseKey, refDate);
            var viaLines = viaNames.map(function (vn) {
              var vv = r.via[vn];
              return '<div style="display:flex;justify-content:space-between;gap:8px;padding:1.5px 0">' +
                '<span style="color:var(--primary,#3b82f6);word-break:break-all">' + escHtml(vn) + "</span>" +
                '<span style="flex-shrink:0">' + escHtml(shortNum(vv.total) + " · " + vv.reqs + " " + tr("reqsUnit") + (vv.priced ? " · " + fmtUsd(vv.cost) : "")) + "</span>" +
              "</div>";
            }).join("");
            rowHtml +=
              '<tr class="agds-tier-row"><td colspan="7">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:600;color:var(--foreground);margin-bottom:3px">' +
                  '<span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">' + escHtml(fullLbl) + tierBadgeHtml(tk) + "</span>" +
                  "<span>" + escHtml(r.priced ? fmtUsd(r.cost) : tr("unpricedShort")) + "</span>" +
                "</div>" +
                '<div style="margin-bottom:4px">' + escHtml(priceHint(pInfo)) + "</div>" +
                (viaNames.length ? (
                  '<div style="border-top:1px solid color-mix(in srgb,var(--border,rgba(127,127,127,.2)) 60%,transparent);padding-top:3px;margin-top:2px">' +
                    '<div style="font-weight:600;margin-bottom:2px;color:var(--foreground)">' + escHtml(tr("viaBreakdown")) + "</div>" +
                    viaLines +
                  "</div>"
                ) : "") +
              "</td></tr>";
          }
          return rowHtml;
        }).join("") +
      "</tbody></table></div>"
    ) : "";

    // 28-day heatmap (clickable cells)
    var startOfToday = parseYmd(today);
    var heatCells = [];
    var maxDay = 1;
    var daysArr = [];
    var selectedHeatDay = null;
    for (var dOff = 27; dOff >= 0; dOff--) {
      var dt = new Date(startOfToday.getTime() - dOff * 86400000);
      var dk = fmtYmd(dt);
      var daySumObj = sumRange(index, dk, dk, false);
      if (daySumObj.total > maxDay) maxDay = daySumObj.total;
      var dItem = { key: dk, day: dt.getDate(), val: daySumObj.total, summary: daySumObj };
      daysArr.push(dItem);
      if (state.selectedBucketKey === dk) selectedHeatDay = dItem;
    }
    for (var hi = 0; hi < daysArr.length; hi++) {
      var intensity = daysArr[hi].val > 0 ? Math.max(0.18, Math.min(0.92, Math.sqrt(daysArr[hi].val / maxDay))) : 0;
      var bg = intensity > 0
        ? "color-mix(in srgb,var(--primary,#3b82f6) " + Math.round(intensity * 100) + "%,transparent)"
        : "color-mix(in srgb,var(--foreground,#888) 4%,transparent)";
      var txtCol = intensity > 0.55 ? "var(--primary-foreground,#fff)" : "var(--muted-foreground,#888)";
      var isHeatSel = state.selectedBucketKey === daysArr[hi].key;
      heatCells.push(
        '<button type="button" class="agds-heat-cell' + (isHeatSel ? " sel" : "") + '" data-heat-date="' + escHtml(daysArr[hi].key) + '" aria-label="' + escHtml(daysArr[hi].key) + '" style="background:' + bg + ";color:" + txtCol + '">' + daysArr[hi].day + "</button>"
      );
    }
    var heatDetailHtml = "";
    if (selectedHeatDay) {
      var hdSum = selectedHeatDay.summary;
      var hdModels = Object.keys(hdSum.models).sort(function (a, b) {
        return hdSum.models[b].total - hdSum.models[a].total;
      });
      heatDetailHtml =
        '<div class="agds-bar-detail">' +
          '<div style="display:flex;justify-content:space-between;font-weight:600">' +
            "<span>" + escHtml(selectedHeatDay.key) + "</span>" +
            "<span>" + escHtml(fmtCompact(hdSum.total) + " · " + hdSum.reqs + " " + tr("reqsUnit") + (hdSum.priced ? " · " + tr("approxCost") + shortUsd(hdSum.cost) : "")) + "</span>" +
          "</div>" +
          (hdModels.length ? hdModels.map(function (mn) {
            var r = hdSum.models[mn];
            var lbl = index.modelDisplay[mn] || mn;
            var tk = (index.modelTier && index.modelTier[mn]) || "";
            var vNames = Object.keys(r.via || {}).sort(function (x, y) { return r.via[y].total - r.via[x].total; });
            var vTag = vNames.length ? ('<span style="font-size:9.5px;color:var(--primary,#3b82f6);opacity:.88;overflow:hidden;text-overflow:ellipsis">← ' + escHtml(vNames[0]) + (vNames.length > 1 ? " +" + (vNames.length - 1) : "") + "</span>") : "";
            return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
              '<span style="display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                '<i class="agds-leg-dot"></i>' + escHtml(lbl) + tierBadgeHtml(tk) + vTag +
              "</span>" +
              '<span style="flex-shrink:0;color:var(--muted-foreground,#888)">' + escHtml(shortNum(r.total) + " (" + r.reqs + ")" + (r.priced ? " · " + shortUsd(r.cost) : "")) + "</span>" +
            "</div>";
          }).join("") : '<div style="color:var(--muted-foreground,#888)">' + escHtml(tr("noStats")) + "</div>") +
        "</div>";
    } else {
      heatDetailHtml = '<div style="font-size:10.5px;color:var(--muted-foreground,#888);text-align:right">' + escHtml(tr("tapDateHint")) + "</div>";
    }

    // Bottom Conversation & Project Filter Card (wrapping chips + clean vertical list, zero horizontal scroll)
    var scopeCardHtml = "";
    if (state.conversations.length || state.projects.length) {
      var ledgerActive = (state.ledger && state.ledger.active) || {};
      var convTokMap = Object.create(null);
      Object.keys(ledgerActive).forEach(function (cidKey) {
        var ent = ledgerActive[cidKey];
        if (!ent || !Array.isArray(ent.records)) return;
        var rootKey = ent.rootId || (state.subToRoot && state.subToRoot[cidKey]) || cidKey;
        var sumT = 0;
        for (var rIdx = 0; rIdx < ent.records.length; rIdx++) {
          var rec = ent.records[rIdx];
          if (!rec) continue;
          sumT += (rec.uncached || 0) + (rec.cached || 0) + (rec.cacheWrite || 0) + (rec.output || 0);
        }
        convTokMap[rootKey] = (convTokMap[rootKey] || 0) + sumT;
      });

      var allChipHtml =
        '<button type="button" class="agdp-scope-chip' + (scopeType === "all" ? " on" : "") + '" data-pick-scope="all">' +
          '<span class="agdp-chip-txt">' + escHtml(tr("allConvs")) + "</span>" +
          (state.conversations.length ? '<span class="agdp-scope-cnt">' + state.conversations.length + "</span>" : "") +
        "</button>";

      var scopeWrapChips = allChipHtml;
      if (state.projects.length > 0) {
        for (var pIdx = 0; pIdx < state.projects.length; pIdx++) {
          var prj = state.projects[pIdx];
          var pOn = scopeType === "project" && activePid === prj.id;
          var folderIco = prj.isStandalone ? "" : '<svg width="11" height="11" style="flex-shrink:0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h3l1.3 1.5h4.7A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z"/></svg>';
          scopeWrapChips +=
            '<button type="button" class="agdp-scope-chip' + (pOn ? " on" : "") + '" data-pick-project="' + escHtml(prj.id) + '" title="' + escHtml(prj.name) + '">' +
              folderIco + '<span class="agdp-chip-txt">' + escHtml(prj.name) + '</span><span class="agdp-scope-cnt">' + prj.count + "</span>" +
            "</button>";
        }
      }

      var visibleConvs = state.conversations;
      if (activePid) {
        visibleConvs = state.conversations.filter(function (c) {
          return activePid === "__standalone__" ? !c.projectId : (c.projectId === activePid);
        });
      }
      var maxCollapsed = 5;
      var shownConvs = state.convListExpanded ? visibleConvs : visibleConvs.slice(0, maxCollapsed);
      var convListHtml = shownConvs.map(function (c) {
        var on = scopeType === "conv" && c.id === activeCid;
        var cTok = convTokMap[c.id] || 0;
        return '<button type="button" class="agdp-conv-item' + (on ? " on" : "") + '" data-pick-conv="' + escHtml(c.id) + '" title="' + escHtml(c.title) + '">' +
          '<span class="agdp-conv-left"><i class="agdp-conv-dot"></i><span class="agdp-conv-title">' + escHtml(c.title) + "</span></span>" +
          '<span class="agdp-conv-tok">' + escHtml(cTok > 0 ? shortNum(cTok) : "—") + "</span>" +
        "</button>";
      }).join("");
      var moreBtnHtml = visibleConvs.length > maxCollapsed
        ? ('<button type="button" class="agdp-conv-more" data-toggle-conv-more="1">' +
            escHtml(state.convListExpanded ? tr("collapseConvs") : tr("expandAllConvs").replace("{n}", String(visibleConvs.length))) +
          "</button>")
        : "";

      scopeCardHtml =
        '<div class="agds-card">' +
          '<div class="agds-card-head">' +
            '<span class="agds-card-head-l">' + escHtml(tr("filterByConv")) + "</span>" +
            '<span style="font-size:11px;color:var(--muted-foreground,#888);font-weight:500">' + escHtml(visibleConvs.length + " " + tr("convsUnit")) + "</span>" +
          "</div>" +
          '<div class="agdp-scope-wrap">' + scopeWrapChips + "</div>" +
          (convListHtml ? ('<div class="agdp-conv-list">' + convListHtml + "</div>") : "") +
          moreBtnHtml +
        "</div>";
    }

    var scopeTagHtml = usageFilter
      ? '<button type="button" class="agds-pill" style="cursor:pointer" data-pick-scope="all" title="' + escHtml(scopeLabel || (scopeType === "project" ? tr("projectScopeLabel") : tr("convScopeLabel"))) + '">' + escHtml(scopeLabel || (scopeType === "project" ? tr("projectScopeLabel") : tr("convScopeLabel"))) + ' <span style="opacity:.7">×</span></button>'
      : "";

    var tileHtml = function (kLabel, sumObj) {
      var costStr = sumObj.priced ? (" · " + tr("approxCost") + shortUsd(sumObj.cost)) : "";
      return '<div class="agds-stat"><div class="agds-stat-k">' + escHtml(kLabel) + '</div><div class="agds-stat-v">' + escHtml(shortNum(sumObj.total)) + ' <span style="font-size:10px;opacity:.65;font-weight:500">' + escHtml(sumObj.reqs + " " + tr("reqsUnit") + costStr) + "</span></div></div>";
    };
    var rangeCostHtml = rangeTotals.priced
      ? ' <span style="color:var(--muted-foreground,#888)" title="' + escHtml(rangeTotals.unpriced ? tr("costPartialNote") : tr("costAllNote")) + '">· ' + escHtml(tr("approxCost") + shortUsd(rangeTotals.cost)) + "</span>"
      : "";

    var modelCardBodyHtml = "";
    if (isLoadingThisConv && !tableModels.length) {
      modelCardBodyHtml = '<div style="padding:20px 0;text-align:center;color:var(--primary,#3b82f6);font-size:12px">' + escHtml(tr("loadingConvStats")) + "</div>";
    } else if (!tableModels.length) {
      modelCardBodyHtml = '<div style="padding:18px 0;text-align:center;color:var(--muted-foreground,#888);font-size:12px">' + escHtml(tr("noStats")) + "</div>";
    } else {
      modelCardBodyHtml =
        legendHtml +
        periodListHtml +
        '<div style="font-size:10.5px;color:var(--muted-foreground,#888);text-align:right">' + escHtml(tr("tapPeriodHint")) + "</div>" +
        tableHtml;
    }

    return (
      '<div class="agds-grid2">' +
        tileHtml(tr("tileToday"), tToday) +
        tileHtml(tr("tileWeek"), tWeek) +
        tileHtml(tr("tileMonth"), tMonth) +
        tileHtml(tr("tileAll"), tAll) +
      "</div>" +
      '<div class="agds-card">' +
        '<div class="agds-card-head">' +
          '<span class="agds-card-head-l"><span style="flex-shrink:0">' + escHtml(tr("chartByModel")) + "</span>" + scopeTagHtml + "</span>" +
          '<div class="agds-seg-btns">' +
            ["day", "week", "month"].map(function (gp) {
              var lb = gp === "day" ? tr("granDay") : gp === "week" ? tr("granWeek") : tr("granMonth");
              return '<button type="button" class="agds-seg-btn' + (period === gp ? " on" : "") + '" data-chart-period="' + gp + '">' + escHtml(lb) + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +
        (isLoadingThisConv ? '<div style="font-size:11px;color:var(--primary,#3b82f6)">' + escHtml(tr("loadingConvStats")) + "</div>" : "") +
        (!isLoadingThisConv && state.statsScanning ? '<div style="font-size:11px;color:var(--primary,#3b82f6)">' + escHtml(tr("scanning") + " (" + state.statsScannedCount + "/" + state.statsTotalCount + ")") + "</div>" : "") +
        '<div class="agds-period-row">' +
          '<div style="font-size:11.5px;color:var(--muted-foreground,#888)"><strong style="color:var(--foreground)">' + escHtml(fmtCompact(rangeTotals.total)) + "</strong> · " + escHtml(rangeTotals.reqs + " " + tr("reqsUnit")) + rangeCostHtml + "</div>" +
          '<div class="agds-period-nav">' +
            (showJumpToday ? '<button type="button" class="agds-today-btn" data-chart-today="1">' + escHtml(tr("jumpToday")) + "</button>" : "") +
            '<button type="button" class="agds-nav-btn" data-chart-nav="-1" aria-label="Previous">‹</button>' +
            '<span class="agds-period-lbl">' + escHtml(periodLabel) + "</span>" +
            '<button type="button" class="agds-nav-btn" data-chart-nav="1" aria-label="Next"' + (nextDisabled ? " disabled" : "") + ">›</button>" +
          "</div>" +
        "</div>" +
        modelCardBodyHtml +
      "</div>" +
      '<div class="agds-card">' +
        '<div class="agds-card-head"><span class="agds-card-head-l">' + escHtml(tr("heatmapTitle")) + "</span></div>" +
        '<div class="agds-heat">' + heatCells.join("") + "</div>" +
        heatDetailHtml +
      "</div>" +
      scopeCardHtml
    );
  }

  function computeBodyKey() {
    var m = state.metrics;
    var g = pickActiveGroup();
    var lang = getLang();
    if (state.activeTab === "speed") {
      return [lang, state.hydrated ? "1" : "0", "speed", state.speedStyle, m ? (m.conversationId + "|" + m.requests + "|" + m.latestTps + "|" + (m.recentTps || []).join(",")) : "none"].join("|");
    }
    if (state.activeTab === "cache") {
      var sub = state.subagentMetrics;
      return [lang, state.hydrated ? "1" : "0", "cache", m ? (m.conversationId + "|" + m.tokens.totalTokens + "|" + m.tokens.cachedTokens + "|" + (m.byModel ? m.byModel.length : 0)) : "none", sub ? (sub.count + "|" + sub.total + "|" + (sub.byModel ? sub.byModel.length : 0)) : "0"].join("|");
    }
    if (state.activeTab === "stats") {
      var disabledKeys = Object.keys(state.disabledModels).filter(function (k) { return state.disabledModels[k]; }).sort().join(",");
      var scopeKey = (state.statsScopeType || "all") + ":" + (state.selectedProjectId || "") + ":" + (state.statsConvId || "") + ":" + (state.statsLoadingConvId || "") + ":" + (state.convListExpanded ? "1" : "0");
      return [lang, "stats", scopeKey, state.chartPeriod, state.chartAnchor, disabledKeys, state.expandedModel || "", state.selectedBucketKey || "", state.statsScanning ? ("scan:" + state.statsScannedCount) : "idle", state.ledgerRev, state.conversations.length, state.projects.length].join("|");
    }
    var w5 = g && g.windows && g.windows["5h"];
    var ww = g && g.windows && g.windows.weekly;
    var minTick = Math.floor(Date.now() / 15000);
    return [
      lang, state.hydrated ? "1" : "0", "context", state.stripMode,
      m && m.context ? (m.context.usedTokens + "/" + m.context.maxTokens + "/" + m.context.model + "/" + (m.context.tier || "") + "/" + (m.context.routedModel || "") + "/" + (m.context.routeStatus || "")) : "none",
      m ? ((m.modelTier || "") + "|" + (m.routedModel || "") + "|" + (m.routeStatus || "") + "|" + (m.compactions || 0)) : "",
      g ? g.id : "nog",
      w5 ? (w5.remaining + "|" + w5.resetAt) : "n5",
      ww ? (ww.remaining + "|" + ww.resetAt) : "nw",
      state.quotas.length,
      state.ledgerRev,
      minTick
    ].join("|");
  }

  function syncSpeedCatSvg() {
    if (state.activeTab !== "speed") return;
    var m = state.metrics;
    var hdrCat = document.getElementById("agds-speed-cat-ico");
    if (hdrCat) updateCatBadge(hdrCat, computeCatMood(m));
    var miniCat = document.getElementById("agds-speed-cat-mini");
    if (miniCat) updateCatBadge(miniCat, "steady");
    if (state.speedStyle !== "cat") return;
    var trailSvg = document.getElementById("agds-cat-trail");
    if (!trailSvg || !m) return;
    var tps = m.latestTps !== null ? m.latestTps : m.tps;
    var mood = computeCatMood(m);
    var stride = (typeof tps === "number" && isFinite(tps) && tps > 0)
      ? Math.max(0.18, Math.min(0.42, 18 / Math.max(15, tps)))
      : 0.36;
    updateSpeedTrail(trailSvg, m.recentTps || [], mood, stride);
  }

  function renderSheetBody(force) {
    var body = document.getElementById("agds-body");
    if (!body) return;
    var nextKey = computeBodyKey();
    if (!force && state.lastBodyKey === nextKey) {
      syncSpeedCatSvg();
      return;
    }
    var tabChanged = state.lastRenderedTab && state.lastRenderedTab !== state.activeTab;
    var prevScroll = tabChanged ? 0 : body.scrollTop;
    state.lastBodyKey = nextKey;
    state.lastRenderedTab = state.activeTab;

    if (state.activeTab === "speed") body.innerHTML = renderSpeedCard();
    else if (state.activeTab === "cache") body.innerHTML = renderCacheCard();
    else if (state.activeTab === "stats") body.innerHTML = renderStatsCard();
    else body.innerHTML = renderContextAndQuotaCard();

    body.scrollTop = prevScroll;
    if (tabChanged) {
      body.classList.remove("agds-animating");
      void body.offsetWidth;
      body.classList.add("agds-animating");
    }

    syncSpeedCatSvg();

    body.querySelectorAll("[data-speed-style]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.speedStyle = btn.getAttribute("data-speed-style") || "cat";
        savePrefs();
        renderSheet();
      });
    });
    body.querySelectorAll("[data-strip-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextMode = btn.getAttribute("data-strip-mode") === "minimal" ? "minimal" : "full";
        if (state.stripMode === nextMode) return;
        state.stripMode = nextMode;
        savePrefs();
        state.lastStripKey = "";
        renderStrip();
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-switch-group]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedGroupId = btn.getAttribute("data-switch-group") || "";
        savePrefs();
        state.lastBodyKey = "";
        renderSheet();
        renderStrip();
      });
    });
    body.querySelectorAll("[data-chart-period]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.chartPeriod = btn.getAttribute("data-chart-period") || "day";
        state.chartAnchor = todayYmd();
        state.selectedBucketKey = null;
        savePrefs();
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-chart-today]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.chartAnchor = todayYmd();
        state.selectedBucketKey = null;
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-chart-nav]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var dir = Number(btn.getAttribute("data-chart-nav") || 0);
        if (!dir) return;
        var p = state.chartPeriod || "day";
        var cur = state.chartAnchor || todayYmd();
        var next = p === "day" ? addDaysYmd(cur, dir)
          : p === "week" ? addDaysYmd(cur, dir * 7)
          : shiftMonthYmd(cur, dir);
        var td = todayYmd();
        if (next > td) next = td;
        state.chartAnchor = next;
        state.selectedBucketKey = null;
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-toggle-conv-more]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.convListExpanded = !state.convListExpanded;
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-toggle-model]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mn = btn.getAttribute("data-toggle-model");
        if (!mn) return;
        state.disabledModels[mn] = !state.disabledModels[mn];
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-expand-model]").forEach(function (row) {
      row.addEventListener("click", function () {
        var mn = row.getAttribute("data-expand-model");
        if (!mn) return;
        state.expandedModel = state.expandedModel === mn ? null : mn;
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-bar-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var bk = btn.getAttribute("data-bar-key") || "";
        state.selectedBucketKey = state.selectedBucketKey === bk ? null : bk;
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-heat-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var dk = btn.getAttribute("data-heat-date") || "";
        if (!dk) return;
        if (state.selectedBucketKey === dk) {
          state.selectedBucketKey = null;
        } else {
          state.chartPeriod = "day";
          state.chartAnchor = dk;
          state.selectedBucketKey = dk;
          savePrefs();
        }
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-pick-scope]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.statsScopeType = "all";
        state.selectedProjectId = "";
        state.statsConvId = null;
        state.statsConvOnly = false;
        state.selectedBucketKey = null;
        state.lastBodyKey = "";
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-pick-project]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-pick-project") || "";
        if (!pid) return;
        if (state.statsScopeType === "project" && state.selectedProjectId === pid) {
          state.statsScopeType = "all";
          state.selectedProjectId = "";
        } else {
          state.statsScopeType = "project";
          state.selectedProjectId = pid;
        }
        state.statsConvId = null;
        state.statsConvOnly = false;
        state.selectedBucketKey = null;
        state.lastBodyKey = "";
        renderSheetBody(true);
      });
    });
    body.querySelectorAll("[data-pick-conv]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pick = btn.getAttribute("data-pick-conv") || "";
        if (pick === "__all__" || (state.statsScopeType === "conv" && state.statsConvId === pick)) {
          state.statsScopeType = "all";
          state.selectedProjectId = "";
          state.statsConvId = null;
          state.statsConvOnly = false;
          state.selectedBucketKey = null;
          state.lastBodyKey = "";
          renderSheetBody(true);
          return;
        }
        state.statsConvId = pick || null;
        state.statsScopeType = "conv";
        state.statsConvOnly = true;
        state.selectedBucketKey = null;
        state.lastBodyKey = "";
        var sumInfo = (pick && state.summaries[pick]) || {};
        var convInfo = null;
        for (var ci = 0; ci < state.conversations.length; ci++) {
          if (state.conversations[ci].id === pick) { convInfo = state.conversations[ci]; break; }
        }
        var modMs = parseProtoTimeMs(sumInfo.lastModifiedTime) || (convInfo && convInfo.modifiedMs) || 0;
        var stepCount = Number(sumInfo.stepCount || (convInfo && convInfo.stepCount) || 0);
        var hasArchived = !!(pick && state.ledger.archived && state.ledger.archived.cids && state.ledger.archived.cids[pick]);
        var needLoad = !!(pick && (hasArchived || !isLedgerEntryFresh(pick, modMs, stepCount, false)));
        if (!needLoad && pick) {
          var subIds = findDelegatedIds(pick, [], state.summaries);
          for (var si = 0; si < subIds.length; si++) {
            var sSum = state.summaries[subIds[si]] || {};
            if (!isLedgerEntryFresh(subIds[si], parseProtoTimeMs(sSum.lastModifiedTime) || 0, Number(sSum.stepCount || 0), false)) {
              needLoad = true;
              break;
            }
          }
        }
        if (needLoad) {
          loadConversationStatsOnDemand(pick);
        } else {
          renderSheetBody(true);
        }
        try { body.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { body.scrollTop = 0; }
      });
    });
  }

  function renderSheet() {
    ensureSheetDom();
    var m = state.metrics;
    var sub = state.subagentMetrics;
    var g = pickActiveGroup();
    var tab = state.activeTab || "context";
    var lang = getLang();

    var dotEl = document.getElementById("agds-dot");
    if (dotEl) dotEl.classList.toggle("on", !!state.connected);
    var titleEl = document.getElementById("agds-title");
    if (titleEl) titleEl.textContent = tr("title");
    var modelLblEl = document.getElementById("agds-model-lbl");
    if (modelLblEl) modelLblEl.textContent = tr("sampledModel");

    var modelValEl = document.getElementById("agds-model-val");
    var routedBarEl = document.getElementById("agds-routed-bar");
    var curModelRaw = (m && m.model) || "";
    var curParsed = curModelRaw ? parseModelBase(curModelRaw) : null;
    var curTier = (m && m.modelTier) || (curParsed && curParsed.tier) || "";
    var curName = curParsed ? curParsed.name : (curModelRaw || "—");
    var extraSubModels = 0;
    if (sub && Array.isArray(sub.byModel)) {
      var mainKey = curParsed ? canonicalBaseKey(curParsed.fullName) : "";
      var seenSubBase = Object.create(null);
      for (var smi = 0; smi < sub.byModel.length; smi++) {
        var sbk = canonicalBaseKey(sub.byModel[smi].baseKey || sub.byModel[smi].fullName);
        if (sbk && sbk !== mainKey && !seenSubBase[sbk]) {
          seenSubBase[sbk] = true;
          extraSubModels++;
        }
      }
    }
    if (modelValEl) {
      modelValEl.innerHTML =
        '<span class="agds-model-val-txt" title="' + escHtml(curModelRaw || curName) + '">' + escHtml(curName) + "</span>" +
        tierBadgeHtml(curTier) +
        (extraSubModels > 0 ? ('<span class="agds-sub-badge">' + escHtml(tr("subagentModelsBadge").replace("{n}", String(extraSubModels))) + "</span>") : "");
    }
    if (routedBarEl) {
      var routedStr = (m && m.routedModel) || (m && m.context && m.context.routedModel) || "";
      var routeSt = (m && m.routeStatus) || (m && m.context && m.context.routeStatus) || "";
      if (routedStr && !sameBaseModel(routedStr, curModelRaw)) {
        var isDg = routeSt === "downgraded" || classifyRouteStatus(curModelRaw, routedStr) === "downgraded";
        routedBarEl.classList.toggle("downgraded", isDg);
        routedBarEl.style.display = "flex";
        routedBarEl.innerHTML =
          '<span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0">' +
            (isDg ? ('<span class="agds-downgrade-pill">' + escHtml(tr("downgradeBadge")) + "</span>") : escHtml(tr("routedModel"))) +
          "</span>" +
          '<span class="agds-routed-val" title="' + escHtml(curName + " → " + routedStr) + '">' + escHtml((isDg ? (curName + " → ") : "") + routedStr) + "</span>";
      } else {
        routedBarEl.classList.remove("downgraded");
        routedBarEl.style.display = "none";
      }
    }

    // 4 KPI Tabs
    var tpsVal = m && (m.latestTps !== null ? m.latestTps : m.tps);
    var speedKpi = (typeof tpsVal === "number" && isFinite(tpsVal)) ? (fmtStripRate(tpsVal) + " t/s") : "—";
    var readTot = ((m && m.tokens && m.tokens.cachedTokens) || 0) + ((sub && sub.cached) || 0);
    var inTot = ((m && m.tokens && m.tokens.inputTokens) || 0) + ((sub && ((sub.uncached || 0) + (sub.cached || 0) + (sub.cacheWrite || 0))) || 0);
    var combinedHit = inTot > 0 ? (readTot / inTot) : (m && m.cache ? m.cache.hitRate : null);
    var cacheKpi = combinedHit !== null ? fmtPct(combinedHit, 1) : "—";
    var ctxFrac = m && m.context && m.context.usedFraction;
    var ctxKpi = typeof ctxFrac === "number" ? fmtPct(ctxFrac, 0) : "—";
    var statsKpi = state.conversations.length ? (state.conversations.length + " " + tr("convsUnit")) : "—";

    var tabsKey = [lang, tab, speedKpi, cacheKpi, ctxKpi, statsKpi].join("|");
    var tabsEl = document.getElementById("agds-tabs");
    if (tabsEl && state.lastTabsKey !== tabsKey) {
      state.lastTabsKey = tabsKey;
      var tabDefs = [
        { id: "speed", k: tr("tabSpeed"), v: speedKpi },
        { id: "cache", k: tr("tabCache"), v: cacheKpi },
        { id: "context", k: tr("tabContext"), v: ctxKpi },
        { id: "stats", k: tr("tabStats"), v: statsKpi }
      ];
      tabsEl.innerHTML = tabDefs.map(function (td) {
        return '<button type="button" class="agds-tab' + (tab === td.id ? " on" : "") + '" data-tab="' + td.id + '">' +
          '<span class="agds-tab-k">' + escHtml(td.k) + "</span>" +
          '<span class="agds-tab-v">' + escHtml(td.v) + "</span>" +
        "</button>";
      }).join("");
    }

    // Dual Quota Mini Bar (5h + Weekly)
    var qminiEl = document.getElementById("agds-qmini-row");
    if (qminiEl) {
      var w5 = g && g.windows && g.windows["5h"];
      var ww = g && g.windows && g.windows.weekly;
      if (g && ((w5 && w5.available) || (ww && ww.available))) {
        var q5Pct = w5 && w5.available && typeof w5.remaining === "number" ? Math.max(0, Math.min(100, w5.remaining * 100)) : null;
        var qwPct = ww && ww.available && typeof ww.remaining === "number" ? Math.max(0, Math.min(100, ww.remaining * 100)) : null;
        var qKey = [lang, g.id, q5Pct !== null ? Math.round(q5Pct) : "x", qwPct !== null ? Math.round(qwPct) : "x", w5 ? fmtCountdown(w5.resetAt, true) : "", ww ? fmtCountdown(ww.resetAt, true) : ""].join("|");
        qminiEl.style.display = "grid";
        if (state.lastQminiKey !== qKey) {
          state.lastQminiKey = qKey;
          var renderMini = function (lbl, win, pctVal) {
            if (pctVal === null) {
              return '<div class="agds-qmini"><div class="agds-qmini-top"><span class="agds-qmini-lbl">' + escHtml(lbl) + '</span><span class="agds-qmini-val" style="opacity:.5">—</span></div><div class="agds-track" style="height:4px"></div></div>';
            }
            var col = quotaColor(win.remaining);
            var cd = fmtCountdown(win.resetAt, true);
            return '<div class="agds-qmini">' +
              '<div class="agds-qmini-top">' +
                '<span class="agds-qmini-lbl">' + escHtml(lbl + (cd ? " · " + cd : "")) + "</span>" +
                '<span class="agds-qmini-val" style="color:' + col + '">' + escHtml(Math.round(pctVal) + "%") + "</span>" +
              "</div>" +
              '<div class="agds-track" style="height:4px"><i class="agds-fill" style="width:' + pctVal.toFixed(1) + "%;background:" + col + '"></i></div>' +
            "</div>";
          };
          qminiEl.innerHTML =
            renderMini(tr("fiveShort"), w5, q5Pct) +
            renderMini(tr("weekShort"), ww, qwPct);
        }
      } else {
        qminiEl.style.display = "none";
      }
    }

    var footL = document.getElementById("agds-foot-l");
    if (footL) {
      footL.innerHTML =
        '<i class="agds-brand-dot' + (state.connected ? " on" : "") + '"></i>' +
        "<span>" + escHtml(state.connected ? tr("connected") : tr("connecting")) + "</span>";
    }
    var footR = document.getElementById("agds-foot-r");
    if (footR) footR.textContent = state.userEmail || "";

    renderSheetBody(false);
  }

  var openRefreshTimer = 0;
  function openSheet(initialTab) {
    if (initialTab === "speed" || initialTab === "cache" || initialTab === "context" || initialTab === "stats") {
      if (state.activeTab !== initialTab) {
        state.activeTab = initialTab;
        savePrefs();
      }
    }
    var activeStatsCid = syncStatsScopeForCurrentConv(true);
    var bd = ensureSheetDom();
    state.open = true;
    state.lastStripKey = "";
    state.lastTabsKey = "";
    renderStrip();
    /* Phase 1: render from in-memory cached state and trigger pure GPU slide-up immediately */
    renderSheet();
    requestAnimationFrame(function () {
      bd.classList.add("open");
    });
    /* Phase 2: defer network polling & chained conversation scan until after the 200ms open transition finishes */
    if (openRefreshTimer) clearTimeout(openRefreshTimer);
    openRefreshTimer = setTimeout(function () {
      openRefreshTimer = 0;
      if (!state.open) return;
      pollAll(true).then(function () {
        if (state.open && state.activeTab === "stats") {
          var cidNow = state.statsScopeType === "conv" ? (state.statsConvId || activeStatsCid || resolveCurrentConversationId()) : null;
          if (cidNow) {
            state.statsConvId = cidNow;
            ensureConvStatsLoadedIfNeeded(cidNow);
          } else {
            scanUsageStatistics(false);
          }
        }
      });
    }, 220);
  }

  function closeSheet() {
    if (!state.open) return false;
    state.open = false;
    if (openRefreshTimer) { clearTimeout(openRefreshTimer); openRefreshTimer = 0; }
    var bd = document.getElementById("agy-pulse-backdrop");
    if (bd) bd.classList.remove("open");
    state.lastStripKey = "";
    renderStrip();
    flushStatsCacheNow();
    return true;
  }

  window.__agyPulseClose = closeSheet;
  window.__agyOpenDashboard = openSheet;

  /* ============================== Back Hook ============================== */
  function installBackHook() {
    if (typeof window.__agyBack === "function" && window.__agyBack.__dashV095Wrapped) return;
    var orig = typeof window.__agyBack === "function" ? window.__agyBack : null;
    var wrapped = function () {
      if (closeSheet()) return true;
      return orig ? Boolean(orig.apply(this, arguments)) : false;
    };
    wrapped.__dashV095Wrapped = true;
    window.__agyBack = wrapped;
  }

  /* ============================== Lifecycle (Built-in Extension #1) ============================== */
  var dashMounted = false;
  var dashObserver = null;
  var dashPollTimer = 0;
  var dashSheetPrecreateTimer = 0;
  var dashMountDebounce = 0;
  var dashListenersBound = false;
  var dashStoreUnsub = null;
  var dashStoreRetryTimer = 0;
  var dashStoreSyncTimer = 0;
  var lastStoreSig = "";

  function computeStoreQuickSig() {
    try {
      var st = window.__agyStore && typeof window.__agyStore.getState === "function" ? window.__agyStore.getState() : null;
      if (!st) return "";
      var ts = st.trajectorySummaries || {};
      var s1 = ts.summaries && typeof ts.summaries === "object" ? Object.keys(ts.summaries).length : 0;
      var s2 = ts.externalSummaries && typeof ts.externalSummaries === "object" ? Object.keys(ts.externalSummaries).length : 0;
      var hi = ts.hasLoadedInitialSummaries ? "1" : "0";
      var sp = st.sidebarProjects || {};
      var pr = Array.isArray(sp.projects) ? sp.projects.length : (sp.projects && typeof sp.projects === "object" ? Object.keys(sp.projects).length : 0);
      return hi + ":" + s1 + ":" + s2 + ":" + pr;
    } catch (_) {
      return "";
    }
  }

  function bindStoreSubscription(attempt) {
    if (!dashMounted || dashStoreUnsub) return;
    var store = window.__agyStore;
    if (store && typeof store.subscribe === "function") {
      lastStoreSig = computeStoreQuickSig();
      if (lastStoreSig && lastStoreSig !== "0:0:0:0") {
        refreshConversations().then(function () {
          scheduleColdBackfillIfNeeded();
          state.lastStripKey = "";
          renderStrip();
          if (state.open) renderSheet();
        });
      }
      dashStoreUnsub = store.subscribe(function () {
        if (!dashMounted) return;
        var sig = computeStoreQuickSig();
        if (!sig || sig === lastStoreSig) return;
        lastStoreSig = sig;
        if (dashStoreSyncTimer) clearTimeout(dashStoreSyncTimer);
        dashStoreSyncTimer = setTimeout(function () {
          dashStoreSyncTimer = 0;
          if (!dashMounted) return;
          refreshConversations().then(function () {
            scheduleColdBackfillIfNeeded();
            state.lastStripKey = "";
            renderStrip();
            if (state.open) renderSheet();
          });
        }, 320);
      });
      return;
    }
    var n = Number(attempt) || 0;
    if (n < 20) {
      if (dashStoreRetryTimer) clearTimeout(dashStoreRetryTimer);
      dashStoreRetryTimer = setTimeout(function () {
        dashStoreRetryTimer = 0;
        bindStoreSubscription(n + 1);
      }, 300);
    }
  }

  function onLangChanged() {
    if (!dashMounted) return;
    state.lastStripKey = "";
    state.lastTabsKey = "";
    state.lastQminiKey = "";
    state.lastBodyKey = "";
    renderStrip();
    if (state.open) renderSheet();
  }
  function onHostResume() {
    if (dashMounted) pollAll(false);
  }
  function onVisChange() {
    if (document.hidden) {
      flushStatsCacheNow();
    } else if (dashMounted) {
      pollAll(false);
    }
  }
  function onHostBgFlush() {
    flushStatsCacheNow();
  }

  function mountDashboard() {
    if (dashMounted) return;
    dashMounted = true;
    injectStyles();
    installBackHook();
    state.lastStripKey = "";
    renderStrip();
    pollAll(false);
    bindStoreSubscription(0);
    /* Pre-create hidden sheet DOM once idle so first tap opens without DOM creation hitch */
    if (dashSheetPrecreateTimer) clearTimeout(dashSheetPrecreateTimer);
    dashSheetPrecreateTimer = setTimeout(function () {
      dashSheetPrecreateTimer = 0;
      if (!dashMounted) return;
      try { ensureSheetDom(); } catch (_) {}
    }, 800);

    if (typeof MutationObserver !== "undefined" && document.body) {
      if (dashObserver) { try { dashObserver.disconnect(); } catch (_) {} }
      dashObserver = new MutationObserver(function () {
        if (!dashMounted || document.hidden || window.__agyTypingActive) return;
        if (!document.getElementById("agy-pulse-strip") && document.querySelector('[data-testid="model-selector-trigger"]')) {
          state.lastStripKey = "";
          renderStrip();
          installBackHook();
          return;
        }
        if (dashMountDebounce) return;
        dashMountDebounce = setTimeout(function () {
          dashMountDebounce = 0;
          if (!dashMounted || document.hidden || window.__agyTypingActive) return;
          if (!document.getElementById("agy-pulse-strip")) {
            state.lastStripKey = "";
            renderStrip();
          }
          installBackHook();
        }, 320);
      });
      dashObserver.observe(document.body, { childList: true, subtree: true });
    }

    var lastUrlCid = detectActiveCascadeIdFromUrl();
    syncStatsScopeForCurrentConv(true);
    if (dashPollTimer) clearInterval(dashPollTimer);
    dashPollTimer = setInterval(function () {
      if (!dashMounted || document.hidden || window.__agyTypingActive || window.__agyScrollingActive) return;
      var curCid = detectActiveCascadeIdFromUrl();
      if (curCid !== lastUrlCid) {
        lastUrlCid = curCid;
        state.selectedConvId = null;
        state.lastFetchedSig = "";
        syncStatsScopeForCurrentConv(true);
        pollAll(false);
        return;
      }
      var running = typeof window.__agyIsChatRunning === "function" && window.__agyIsChatRunning();
      var pollIntervalMs = (state.open || running) ? 8000 : 30000;
      if (Date.now() - state.lastPollAt >= pollIntervalMs) {
        pollAll(false);
      } else if (state.open) {
        renderSheet();
      }
    }, 5000);

    if (!dashListenersBound) {
      dashListenersBound = true;
      window.addEventListener("agy-language-changed", onLangChanged);
      window.addEventListener("agy:host-resume", onHostResume);
      window.addEventListener("agy:agent-idle", function () {
        if (dashMounted && !document.hidden) pollAll(false);
      });
      window.addEventListener("agy:host-pause", onHostBgFlush);
      window.addEventListener("agy:host-stop", onHostBgFlush);
      window.addEventListener("pagehide", onHostBgFlush);
      document.addEventListener("visibilitychange", onVisChange);
    }
  }

  function unmountDashboard() {
    dashMounted = false;
    flushStatsCacheNow();
    closeSheet();
    if (state.coldBackfillTimer) { clearTimeout(state.coldBackfillTimer); state.coldBackfillTimer = 0; }
    if (dashSheetPrecreateTimer) { clearTimeout(dashSheetPrecreateTimer); dashSheetPrecreateTimer = 0; }
    if (dashMountDebounce) { clearTimeout(dashMountDebounce); dashMountDebounce = 0; }
    if (dashStoreRetryTimer) { clearTimeout(dashStoreRetryTimer); dashStoreRetryTimer = 0; }
    if (dashStoreSyncTimer) { clearTimeout(dashStoreSyncTimer); dashStoreSyncTimer = 0; }
    if (dashStoreUnsub) { try { dashStoreUnsub(); } catch (_) {} dashStoreUnsub = null; }
    if (dashPollTimer) { clearInterval(dashPollTimer); dashPollTimer = 0; }
    if (dashObserver) {
      try { dashObserver.disconnect(); } catch (_) {}
      dashObserver = null;
    }
    var dockRow = document.getElementById("agy-pulse-dock-row");
    if (dockRow && dockRow.parentNode) dockRow.parentNode.removeChild(dockRow);
    var bd = document.getElementById("agy-pulse-backdrop");
    if (bd && bd.parentNode) bd.parentNode.removeChild(bd);
    var st = document.getElementById("agy-dash-v095-css");
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  var dashboardPluginDef = {
    id: "agy-context-dashboard",
    name: "上下文与用量面板",
    nameEn: "Context & Usage Dashboard",
    version: "0.9.21",
    author: "Built-in (antigrative-dashboard)",
    description: "输入框底部三段式胶囊状态栏（速率 / Token 与缓存 / 上下文，主题配色小桶与重绘压缩图标）与四标签整屏抽屉（速度 / 缓存 / 上下文 / 统计）；冷启动直读全部对话、自动复活历史对话用量、过滤内部假文件夹并支持编排器与蜂群统计。",
    descriptionEn: "3-segment capsule status bar (speed / tokens & cache / context) with theme-colored DB & redesigned compaction SVG icons, plus full-width 4-tab bottom sheet (Speed / Cache / Context / Stats) with automatic disk rehydration, ledger resurrection, clean project filtering, and Swarm/orchestrator accounting.",
    icon: "📊",
    builtin: true,
    defaultEnabled: true,
    capabilities: ["status-bar", "bottom-sheet", "metrics"],
    actions: [
      {
        label: "打开用量面板",
        labelEn: "Open dashboard",
        run: function () { openSheet("stats"); }
      }
    ],
    mount: function () { mountDashboard(); },
    unmount: function () { unmountDashboard(); }
  };

  function registerDashboardPlugin() {
    if (window.AgyExtensions && typeof window.AgyExtensions.register === "function") {
      window.AgyExtensions.register(dashboardPluginDef);
    } else {
      mountDashboard();
    }
  }

  function boot() {
    if (window.AgyExtensions && typeof window.AgyExtensions.register === "function") {
      registerDashboardPlugin();
    } else {
      var settled = false;
      var finish = function () {
        if (settled) return;
        settled = true;
        registerDashboardPlugin();
      };
      window.addEventListener("agy:extensions-ready", finish, { once: true });
      setTimeout(finish, 400);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
