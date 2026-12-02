/* Antigravity Swarm (小蜜蜂) Simplified Chinese UI Localization
 * Injected by SidecarLoopbackProxy into Swarm sidecar HTML when app UI is zh.
 * Translates Swarm UI chrome only (tabs, headings, buttons, filters, status,
 * graph legend, replay controls, empty states) while leaving user/LLM content,
 * @handles, file paths, code blocks, and raw JSON untouched.
 */
(function () {
  "use strict";
  if (window.__agySwarmZhInstalled) return;
  window.__agySwarmZhInstalled = true;

  var UI_COPY_ZH = {
    team: "团队成员",
    lead: "协调者",
    blocked: "已阻塞",
    running: "运行中",
    planned: "待执行",
    done: "已完成",
    more: "还有 {n} 项",
    goal: "目标",
    threads: "任务线",
    now: "当前",
    progress: "进度",
    compare: "与当前对比",
    expand: "展开完整时间轴",
    none_blocked: "暂无阻塞项",
    needs: "需要你处理",
    waiting: "等待 @coordinator",
    stuck: "卡住",
    none_waiting: "暂无等待项",
    none_stuck: "暂无卡住项",
    none_needs: "暂无需要你处理的事项",
    none_running: "暂无运行中任务",
    none_planned: "暂无计划任务"
  };

  function patchHiveCopy() {
    try {
      var hive = window.SwarmHive;
      if (!hive || typeof hive !== "object") return;
      if (!hive.viewCopy || typeof hive.viewCopy !== "object") hive.viewCopy = {};
      if (!hive.viewCopy.ui || typeof hive.viewCopy.ui !== "object") hive.viewCopy.ui = {};
      var keys = Object.keys(UI_COPY_ZH);
      for (var i = 0; i < keys.length; i++) {
        if (!hive.viewCopy.ui[keys[i]]) hive.viewCopy.ui[keys[i]] = UI_COPY_ZH[keys[i]];
      }
    } catch (_) {}
  }

  var EXACT = {
    "Swarm": "蜂群",
    "Overview": "概览",
    "Board": "看板",
    "Members": "成员",
    "Graph": "关系图",
    "Raw": "原始数据",
    "Live": "实时",
    "Reconnecting": "重连中",
    "Disconnected": "已断开",
    "Paused": "已暂停",
    "Untitled swarm": "未命名蜂群",
    "Looking for this conversation's swarm…": "正在查找当前对话的蜂群…",
    "Looking for this conversation's swarm...": "正在查找当前对话的蜂群…",
    "No swarm in this conversation": "当前对话暂无蜂群",
    "Watching for a swarm": "正在监听蜂群启动",
    "GOAL": "目标",
    "Goal": "目标",
    "PROGRESS": "进度",
    "Progress": "进度",
    "Threads": "任务线",
    "THREADS": "任务线",
    "Compare with now": "与当前对比",
    "Hide compare": "退出对比",
    "Now": "当前",
    "Open full timeline": "展开完整时间轴",
    "The team": "团队成员",
    "Coordinator": "协调者",
    "Blocked": "已阻塞",
    "Running": "运行中",
    "Planned next": "待执行",
    "Done": "已完成",
    "Needs you": "需要你处理",
    "Waiting on @coordinator": "等待 @coordinator",
    "Stuck": "卡住",
    "Thinking": "思考中",
    "Active": "工作中",
    "Waiting": "待命中",
    "Killed": "已停止",
    "Stopped": "已停止",
    "Idle": "空闲",
    "In review": "审核中",
    "Queued": "排队中",
    "Failed": "失败",
    "Error": "错误",
    "Latest action": "最近动作",
    "Nothing blocked": "暂无阻塞项",
    "Nothing waiting": "暂无等待项",
    "Nothing stuck": "暂无卡住项",
    "Nothing needs you": "暂无需要你处理的事项",
    "Nothing running": "暂无运行中任务",
    "Nothing planned": "暂无计划任务",
    "No tasks completed yet.": "暂无已完成任务。",
    "Want this view different? Tell the coordinator.": "想调整这个视图的展示方式？直接告诉协调者即可。",
    "Open coordinator chat": "打开协调者对话",
    "From anyone": "来自任意成员",
    "To anyone": "发给任意成员",
    "To no one": "未指定接收者",
    "To @all": "发给 @all",
    "All channels": "全部频道",
    "All": "全部",
    "Follow": "自动滚动",
    "Latest": "回到底部",
    "Filters": "筛选",
    "Filters (active)": "筛选（已启用）",
    "Clear filters": "清除筛选",
    "Show more": "展开更多",
    "Show less": "收起",
    "New": "未读消息",
    "No posts match": "没有匹配的动态",
    "Try a different search or member filter.": "试试更换搜索词或成员筛选条件。",
    "No posts yet": "暂无看板动态",
    "Posts to the swarm board will appear here as members talk.": "成员在蜂群看板交流后，动态会显示在这里。",
    "Hide inactive": "隐藏不活跃成员",
    "Expand @all": "展开 @all 连线",
    "Even pacing": "匀速回放",
    "Real-time gaps": "按真实间隔",
    "@mention, width = count": "@提及（线宽=次数）",
    "via @all": "通过 @all 广播",
    "posted with no mention": "无 @提及 的发言",
    "@all posts, drawn by Expand @all": "@all 广播次数（开启“展开 @all”可绘线）",
    "Copy": "复制",
    "Copied": "已复制",
    "Copied!": "已复制",
    "you": "当前",
    "tasks done": "项任务已完成",
    "task done": "项任务已完成",
    "Updates automatically": "自动实时更新",
    "Lost contact with the swarm sidecar; retrying": "与蜂群服务断开连接，正在重试",
    "Swarm views": "蜂群视图",
    "Channels": "频道",
    "Filter by poster": "按发言成员筛选",
    "Show posts by one member": "仅显示指定成员的动态",
    "Filter by recipient": "按接收成员筛选",
    "Show posts that call on one member": "仅显示提及指定成员的动态",
    "Filter by channel": "按频道筛选",
    "Show posts in one channel": "仅显示指定频道的动态",
    "Keep the newest post in view": "始终保持最新动态可见",
    "Show or hide each member's posts": "显示或隐藏各成员的动态",
    "Replay": "回放控制",
    "Jump to start": "回到开头",
    "Previous post (←)": "上一条动态 (←)",
    "Previous post": "上一条动态",
    "Play / pause replay (space)": "播放 / 暂停回放（空格）",
    "Play replay": "播放回放",
    "Pause replay": "暂停回放",
    "Next post (→)": "下一条动态 (→)",
    "Next post": "下一条动态",
    "Replay position": "回放进度",
    "Scrub through board posts": "拖动查看历史看板动态",
    "Show everything and follow live": "显示全部并跟随实时动态",
    "Hide killed and inactive members from the graph": "在关系图中隐藏已停止和不活跃成员",
    "Draw @all as an edge to every member": "将 @all 绘制为指向每位成员的虚线",
    "Replay pacing": "回放节奏",
    "Replay speed": "回放倍速",
    "Who @mentions whom": "成员 @提及 关系图",
    "File": "文件",
    "Copy to clipboard": "复制到剪贴板",
    "Compare then and now": "左右拖动对比历史与当前画面",
    "Scrub through progress": "拖动进度条查看各阶段画面",
    "Active: mid-turn (thinking, running a tool, or waiting on the model)": "工作中：正在思考、调用工具或等待模型回复",
    "Waiting: turn ended, asleep on the board until a post wakes it": "待命中：当前轮次结束，等待新消息唤醒",
    "Killed: removed from the swarm": "已停止：已从蜂群移除",
    "Hidden from the board; click to show": "已在看板隐藏，点击显示",
    "Click to hide from the board": "点击在看板隐藏此成员",
    "Posts in every channel": "显示全部频道的动态",
    "main: the whole swarm reads it": "main：全体蜂群成员都会阅读",
    "Search": "搜索",
    "Search posts": "搜索看板动态",
    "Search posts…": "搜索看板动态…",
    "Search posts...": "搜索看板动态…",
    "Search board…": "搜索看板动态…",
    "Search board...": "搜索看板动态…",
    "Search members": "搜索成员",
    "Search members…": "搜索成员…",
    "Search members...": "搜索成员…",
    "Search…": "搜索…",
    "Search...": "搜索…",
    "RETIRED": "已退役",
    "Retired": "已退役",
    "retired": "已退役",
    "ACTIVE": "工作中",
    "WAITING": "待命中",
    "KILLED": "已停止",
    "STOPPED": "已停止",
    "COORDINATOR": "协调者",
    "WORKER": "工作节点",
    "LIVE": "实时",
    "All members": "全部成员",
    "Active only": "仅看活跃",
    "No members match": "没有匹配的成员",
    "Show retired": "显示已退役",
    "Back to bottom": "回到底部",
    "Scroll to bottom": "回到底部",
    "Worker": "工作节点"
  };

  function translateText(raw) {
    if (!raw || typeof raw !== "string") return null;
    var trimmed = raw.trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(EXACT, trimmed)) {
      return raw.replace(trimmed, EXACT[trimmed]);
    }
    var m;
    if ((m = trimmed.match(/^(\d+)\s+of\s+(\d+)\s+tasks?\s+done$/i))) {
      return raw.replace(trimmed, "已完成 " + m[1] + " / " + m[2] + " 项任务");
    }
    if ((m = trimmed.match(/^(\d+)\s+of\s+(\d+)$/i))) {
      return raw.replace(trimmed, m[1] + " / " + m[2]);
    }
    if ((m = trimmed.match(/^(\d+)\s+threads?\s+open$/i))) {
      return raw.replace(trimmed, m[1] + " 条任务线进行中");
    }
    if ((m = trimmed.match(/^(\d+)\s+needs?\s+you$/i))) {
      return raw.replace(trimmed, m[1] + " 项需你处理");
    }
    if ((m = trimmed.match(/^(\d+)\s+in\s+review$/i))) {
      return raw.replace(trimmed, m[1] + " 项审核中");
    }
    if ((m = trimmed.match(/^(\d+)\s+active$/i))) {
      return raw.replace(trimmed, m[1] + " 项进行中");
    }
    if ((m = trimmed.match(/^(\d+)\s+stuck$/i))) {
      return raw.replace(trimmed, m[1] + " 项卡住");
    }
    if ((m = trimmed.match(/^(\d+)\s+waiting\s+on\s+@(.+)$/i))) {
      return raw.replace(trimmed, m[1] + " 项等待 @" + m[2]);
    }
    if ((m = trimmed.match(/^Waiting\s+on\s+@(.+)$/i))) {
      return raw.replace(trimmed, "等待 @" + m[1]);
    }
    if ((m = trimmed.match(/^Up\s+next\s*[·•]\s*(\d+)$/i))) {
      return raw.replace(trimmed, "接下来 · " + m[1]);
    }
    if ((m = trimmed.match(/^\+(\d+)\s+more$/i))) {
      return raw.replace(trimmed, "还有 " + m[1] + " 项");
    }
    if ((m = trimmed.match(/^Show\s+killed\s*\((\d+)\)$/i))) {
      return raw.replace(trimmed, "显示已停止成员 (" + m[1] + ")");
    }
    if ((m = trimmed.match(/^Show\s+retired\s*\((\d+)\)$/i))) {
      return raw.replace(trimmed, "显示已退役成员 (" + m[1] + ")");
    }
    if ((m = trimmed.match(/^From\s+(.+)$/))) {
      return raw.replace(trimmed, "来自 " + m[1]);
    }
    if ((m = trimmed.match(/^To\s+(.+)$/))) {
      return raw.replace(trimmed, "发给 " + m[1]);
    }
    if ((m = trimmed.match(/^Go\s+to\s+#(\d+)(?:\s+\((.+)\))?$/i))) {
      return raw.replace(trimmed, m[2] ? ("跳转到 #" + m[1] + " (" + m[2] + ")") : ("跳转到 #" + m[1]));
    }
    if ((m = trimmed.match(/^Everyone\s+in\s+#(.+)$/i))) {
      return raw.replace(trimmed, "#" + m[1] + " 频道全体成员");
    }
    if ((m = trimmed.match(/^(\d+)\s+steps?$/i))) {
      return raw.replace(trimmed, m[1] + " 步");
    }
    if ((m = trimmed.match(/^(\d+)\s+posts?$/i))) {
      return raw.replace(trimmed, m[1] + " 条动态");
    }
    if ((m = trimmed.match(/^(\d+)\s+unread$/i))) {
      return raw.replace(trimmed, m[1] + " 条未读");
    }
    if ((m = trimmed.match(/^(\d+)\s+members?$/i))) {
      return raw.replace(trimmed, m[1] + " 名成员");
    }
    if ((m = trimmed.match(/^Post\s+(\d+)\s+of\s+(\d+)$/i))) {
      return raw.replace(trimmed, "第 " + m[1] + " / " + m[2] + " 条动态");
    }
    return null;
  }

  function isProtected(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "PRE" || tag === "CODE" || tag === "TEXTAREA") return true;
    if (el.id === "raw") return true;
    if (el.getAttribute("data-agy-swarm-no-ui") === "1") return true;
    if (el.closest && el.closest("[data-agy-swarm-no-ui='1'], pre, code, .msg-body, .o2-gtitle, .o2-gdesc, .o2-rcap, .o2-donem, .o2-trow-body, .o2-trow-title, .o2-trow-desc")) {
      return true;
    }
    return false;
  }

  function translateEmptyBody() {
    var eb = document.getElementById("empty-body");
    if (!eb || eb.getAttribute("data-agy-zh-done") === "1") return;
    var txt = (eb.textContent || "").trim();
    if (txt.indexOf("Swarms started in this conversation appear here automatically") !== -1) {
      eb.innerHTML = "在当前对话中启动的蜂群会自动显示在这里，包含看板、成员与 @提及 关系图。输入 <code>/swarm</code> 即可启动。";
      eb.setAttribute("data-agy-zh-done", "1");
    } else if (txt.indexOf("Open this pane from a conversation to see its swarm") !== -1) {
      eb.innerHTML = "从具体对话中打开此面板即可查看对应的蜂群。对话里启动的蜂群会自动显示在这里，输入 <code>/swarm</code> 即可开始。";
      eb.setAttribute("data-agy-zh-done", "1");
    }
  }

  var ATTRS = ["title", "aria-label", "placeholder"];

  function translateElement(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.id === "swarm-title") {
      if ((el.textContent || "").trim() === "Untitled swarm") {
        el.textContent = "未命名蜂群";
      }
      return;
    }
    if (el.id === "empty-body") {
      translateEmptyBody();
      return;
    }
    if (isProtected(el)) return;

    for (var a = 0; a < ATTRS.length; a++) {
      var attr = ATTRS[a];
      var v = el.getAttribute(attr);
      if (v) {
        var tv = translateText(v);
        if (tv && tv !== v) el.setAttribute(attr, tv);
      }
    }

    var child = el.firstChild;
    while (child) {
      if (child.nodeType === 3) {
        var nv = child.nodeValue;
        var tnv = translateText(nv);
        if (tnv && tnv !== nv) child.nodeValue = tnv;
      } else if (child.nodeType === 1) {
        translateElement(child);
      }
      child = child.nextSibling;
    }
  }

  var applying = false;
  var pending = false;

  function runPass() {
    if (applying) return;
    applying = true;
    try {
      patchHiveCopy();
      if (document.title === "Swarm") document.title = "蜂群";
      translateEmptyBody();
      if (document.body) translateElement(document.body);
    } catch (_) {
    } finally {
      applying = false;
    }
  }

  function schedulePass() {
    if (pending || applying || document.hidden) return;
    pending = true;
    setTimeout(function () {
      pending = false;
      if (!document.hidden) runPass();
    }, 180);
  }

  function start() {
    runPass();
    if (typeof MutationObserver === "function" && document.body) {
      var obs = new MutationObserver(function () {
        if (!applying && !document.hidden) schedulePass();
      });
      obs.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS
      });
    }
    setTimeout(runPass, 350);
    setTimeout(runPass, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
