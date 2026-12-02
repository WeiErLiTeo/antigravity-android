/**
 * patches/ui_i18n/patterns.js - regex translation rules (ZH-CN only).
 */

function translateEffortWord(lvl, lang) {
  var k = String(lvl || '').trim().toLowerCase();
  if (lang === 'zh-cn') {
    if (k === 'extra high') return '超高';
    if (k === 'high') return '高';
    if (k === 'medium') return '中';
    if (k === 'low') return '低';
  }
  return lvl;
}

function translateQuotaPeriod(period, lang) {
  var p = String(period || '').trim().toLowerCase();
  var hMatch = p.match(/^(\d+)[ -]?hour$/);
  if (p === 'five-hour' || p === 'five hour') hMatch = [p, '5'];
  if (lang === 'zh-cn') {
    if (p === 'weekly') return '每周';
    if (p === 'daily') return '每日';
    if (p === 'monthly') return '每月';
    if (p === 'hourly') return '每小时';
    if (hMatch) return ' ' + hMatch[1] + ' 小时';
  }
  return period;
}

function translateQuotaDuration(dur, lang) {
  var s = String(dur || '').trim();
  if (!s) return s;
  if (lang === 'zh-cn') {
    if (/^less than a minute$/i.test(s)) return '不到 1 分钟';
    return s
      .replace(/(\d+)\s+days?/gi, '$1 天')
      .replace(/(\d+)\s+hours?/gi, '$1 小时')
      .replace(/(\d+)\s+minutes?/gi, '$1 分钟')
      .replace(/(\d+)\s+seconds?/gi, '$1 秒')
      .replace(/,\s*/g, ' ')
      .replace(/\s+and\s+/gi, ' ');
  }
  return s;
}

var PATTERNS_ZH_CN = [
  // Quota & Model Effort Suffixes
  [/^((?:Gemini|Claude|GPT|Orchestrator)[0-9A-Za-z .()+-]*?)\s+(Extra High|High|Medium|Low)(\s*·\s*.+)?$/i, function(_, mdl, lvl, tail) {
    return mdl + ' ' + translateEffortWord(lvl, 'zh-cn') + (tail || '');
  }],
  [/^(Extra High|High|Medium|Low)(\s*·\s*.+)$/i, function(_, lvl, tail) {
    return translateEffortWord(lvl, 'zh-cn') + tail;
  }],
  [/^Select model, current:\s*(.+)$/i, function(_, cur) {
    return '选择模型，当前：' + translateStringForLang(cur, 'zh-cn');
  }],
  [/^(\d+)[ -]Hour Limit Remaining$/i, '$1 小时剩余额度'],
  [/^You have used some of your (.+?) limit, it will (?:fully )?refresh in (.+)\.$/i, function(_, per, dur) {
    return '您已使用部分' + translateQuotaPeriod(per, 'zh-cn') + '额度，将在 ' + translateQuotaDuration(dur, 'zh-cn') + '后完全重置。';
  }],
  [/^You have (?:reached|used all of|exhausted) your (.+?) limit, it will (?:fully )?refresh in (.+)\.$/i, function(_, per, dur) {
    return '您已达到' + translateQuotaPeriod(per, 'zh-cn') + '额度上限，将在 ' + translateQuotaDuration(dur, 'zh-cn') + '后完全重置。';
  }],
  [/^You haven't used any of your (.+?) limit\.?$/i, function(_, per) {
    return '您尚未使用任何' + translateQuotaPeriod(per, 'zh-cn') + '额度。';
  }],
  [/^(?:Fully )?[Rr]efreshes in (.+?)\.?$/, function(_, dur) {
    return translateQuotaDuration(dur, 'zh-cn') + '后重置';
  }],
  [/^[Rr]esets in (.+?)\.?$/, function(_, dur) {
    return translateQuotaDuration(dur, 'zh-cn') + '后重置';
  }],

  // App, OTA & Backup
  [/^Manage (.+) app settings\.$/, '管理 $1 应用设置。'],
  [/^Update v([0-9A-Za-z._-]+) is ready$/, '更新 v$1 已就绪'],
  [/^Update v([0-9A-Za-z._-]+) ready$/, '更新 v$1 已就绪'],
  [/^Update v([0-9A-Za-z._-]+) is downloaded and ready to install\.$/, '更新 v$1 已下载完成，随时可安装。'],
  [/^Downloading update(?: v([0-9A-Za-z._-]+))? in background…$/, function(_, v) {
    return '正在后台下载更新' + (v ? ' v' + v : '') + '…';
  }],
  [/^Conversations & Artifacts \((.+)\)$/, '对话与产物 ($1)'],
  [/^Skills, Rules & Plugins \((.+)\)$/, '技能、规则与插件 ($1)'],
  [/^Projects & Settings \((.+)\)$/, '项目与设置 ($1)'],
  [/^Selected: (.+) uncompressed \((\d+) files\) · compressed into \.zip on save\.$/, '已选：$1 未压缩（$2 个文件）· 保存时压缩为 .zip。'],
  [/^Exporting backup \((\d+)%\)…$/, '正在导出备份 ($1%)…'],
  [/^Restoring backup \((\d+)%\)…$/, '正在恢复备份 ($1%)…'],

  // Models, Plans, Credits & Telemetry
  [/^Your Plan: (.+)$/, '当前套餐：$1'],
  [/^Available AI [Cc]redits: (.+)$/, '可用 AI 积分：$1'],
  [/^When toggled on, (.+) will use your AI credits to fulfill model requests once you're out of model quota\. (.+) will always use your model quota first before using AI credits\.$/, '开启后，当模型额度用尽时，$1 将使用您的 AI 积分继续响应请求。$2 始终优先使用您的模型额度，随后才会消耗 AI 积分。'],
  [/^When toggled on, (.+) collects usage data to help Google enhance performance and features\.$/, '开启后，$1 会收集使用数据，帮助 Google 改进性能和功能。'],
  [/^Receive product updates, tips, and promotions from Google (.+) via email\.$/, '通过电子邮件接收来自 Google $1 的产品更新、技巧与优惠信息。'],
  [/^Compare responses from (\d+) models side-by-side to find the best result\.$/, '并排对比 $1 个模型的回复以挑选最佳结果。'],
  [/^(.+): ([0-9.,]+) tokens$/, '$1：$2 tokens'],
  [/^Cost summary: (.+)$/, '费用汇总：$1'],

  // Greetings, Onboarding & Version
  [/^Welcome to (.+)!$/, '欢迎使用 $1！'],
  [/^Welcome to (.+)$/, '欢迎使用 $1'],
  [/^Welcome back, (.+)\. Where should we pick up\?$/, '欢迎回来，$1。我们从哪里继续？'],
  [/^Good to see you, (.+)\. What's next\?$/, '很高兴见到你，$1。接下来做什么？'],
  [/^Hey (.+), what should we build today\?$/, '嗨 $1，今天我们要构建什么？'],
  [/^Help us improve (.+)\.$/, '帮助我们改进 $1。'],
  [/^Version ([0-9A-Za-z._+-]+)$/, '版本 $1'],
  [/^Sorry, this account is ineligible to use (.+)$/, '抱歉，此账号不符合使用 $1 的条件'],
  [/^Further action is required to use (.+)$/, '需要执行进一步操作才能使用 $1'],

  // Agent Steps, Thinking, Turns & Execution
  [/^Thinking for (\d+)s$/, '已思考 $1 秒'],
  [/^Thought for (\d+)s$/, '思考了 $1 秒'],
  [/^Worked for (.+)$/, '已运行 $1'],
  [/^Running for (.+)$/, '正在运行 $1'],
  [/^Waiting for command completion \(up to (\d+) seconds\)$/, '正在等待命令完成（最多 $1 秒）'],
  [/^Wants to run: (.+)$/, '请求运行：$1'],
  [/^Step (\d+) of (\d+)$/, '第 $1 / $2 步'],
  [/^Turn (\d+) of (\d+)$/, '第 $1 / $2 轮'],
  [/^Turn (\d+)$/, '第 $1 轮'],
  [/^Question (\d+) of (\d+)$/, '问题 $1 / $2'],
  [/^Plan, (\d+) of (\d+) steps done$/, '计划：已完成 $1 / $2 步'],
  [/^Show (\d+) earlier steps$/, '显示前 $1 个步骤'],
  [/^Show (\d+) more subagents?$/, '显示另外 $1 个子智能体'],
  [/^Showing latest (\d+) browser steps$/, '正在显示最近 $1 个浏览器步骤'],
  [/^Showing first (\d+) references$/, '正在显示前 $1 个引用'],
  [/^Cancel Questionnaire and Stop the Agent \((.+)\)$/, '取消问卷并停止智能体 ($1)'],
  [/^Open Subagent: (.+)$/, '打开子智能体：$1'],
  [/^Side Question: (.+)$/, '旁支提问：$1'],
  [/^Fix with Agent: (.+)$/, '使用智能体修复：$1'],
  [/^Unnamed Agent (\d+)$/, '未命名智能体 $1'],
  [/^Unnamed skill (\d+)$/, '未命名技能 $1'],
  [/^Automation (\d+)$/, '自动化任务 $1'],
  [/^Rule (\d+)$/, '规则 $1'],
  [/^Source (\d+)$/, '来源 $1'],
  [/^Image (\d+)$/, '图片 $1'],
  [/^UI Plugin (\d+)$/, '界面插件 $1'],

  // Permissions, Settings & Workspaces
  [/^System default \((.+)\)$/, '系统默认 ($1)'],
  [/^(.+) \(Remote\)$/, '$1（远程）'],
  [/^(Workspace|Worktree) Name$/, '工作区名称'],
  [/^Environment: (.+)$/, '环境：$1'],
  [/^Switch environment \((.+)\)$/, '切换环境 ($1)'],
  [/^Where the agent runs, current: (.+)$/, '智能体运行位置，当前：$1'],
  [/^Agent permissions preset selector, current: (.+)$/, '智能体权限预设选择器，当前：$1'],
  [/^Agent permissions preset: (.+)$/, '智能体权限预设：$1'],
  [/^Inherits your Global Permissions when working (.+)\.$/, '在 $1 工作时继承您的全局权限。'],
  [/^Review permissions for (.+)$/, '查看 $1 的权限'],
  [/^Hidden by policy \((.+)\)\.$/, '因策略隐藏 ($1)。'],
  [/^Blocked: (.+)$/, '已拦截：$1'],
  [/^(\d+) Files? With Changes$/, '$1 个已更改文件'],
  [/^\+(\d+) more \(Show all\)$/, '+$1 项更多（显示全部）'],
  [/^See (\d+) more(.*)$/, '查看更多 $1 项$2'],
  [/^See all \((.+)\)$/, '查看全部 ($1)'],
  [/^Send all \((\d+)\)$/, '全部发送 ($1)'],
  [/^Stop (\d+) selected$/, '停止所选的 $1 项'],
  [/^Sort and filter conversations \((\d+) active\)$/, '排序与筛选对话（$1 个进行中）'],
  [/^(.+) Queues after the turn$/, '$1 在本轮结束后排队发送'],
  [/^(.+) Sends immediately$/, '$1 立即发送'],
  [/^Select (.+) Theme$/, '选择 $1 主题'],
  [/^Choose (.+)'s Voice$/, '选择 $1 的语音'],
  [/^Playback speed ([0-9.]+)x$/, '播放速度 $1x'],
  [/^Zoom (\d+)%, reset to fit$/, '缩放 $1%，点击重置自适应'],
  [/^Downloads, (\d+)% complete$/, '下载已完成 $1%'],

  // Plugins, Marketplace, Accounts & Actions
  [/^Build with (.+) Plugins$/, '使用 $1 插件构建'],
  [/^Plugins in (.+)$/, '$1 中的插件'],
  [/^Adding plugins from (.+)$/, '正在从 $1 添加插件'],
  [/^Search for "(.+)" in the Marketplace$/, '在插件市场中搜索“$1”'],
  [/^Search Google for "(.+)"$/, '在 Google 中搜索“$1”'],
  [/^See more in (.+)$/, '在 $1 中查看更多'],
  [/^See less in (.+)$/, '在 $1 中收起'],
  [/^Open the (.+) plugin$/, '打开 $1 插件'],
  [/^Open (.+) skill$/, '打开 $1 技能'],
  [/^Review (.+) before installing$/, '安装前检查 $1'],
  [/^Account this MCP server uses: (.+)$/, '此 MCP 服务器使用的账号：$1'],
  [/^The (.+) MCP server requires configuration parameters before it can be started\.$/, '$1 MCP 服务器需要先填写配置参数才能启动。'],
  [/^Sign in from the (.+) panel\.$/, '请从 $1 面板登录。'],
  [/^Sign in to use (.+)!$/, '登录即可使用 $1！'],
  [/^Sign in to (.+) remotely$/, '远程登录到 $1'],
  [/^Sign in to (.+)$/, '登录到 $1'],
  [/^Connected to (.+)$/, '已连接到 $1'],
  [/^Couldn't connect to (.+)$/, '无法连接到 $1'],
  [/^Configure (.+), values missing$/, '配置 $1（缺少参数）'],
  [/^Configure (.+)$/, '配置 $1'],
  [/^Reconnect (.+)$/, '重新连接 $1'],
  [/^Disconnect (.+)$/, '断开连接 $1'],
  [/^Connect (.+)$/, '连接 $1'],
  [/^Install (.+)$/, '安装 $1'],
  [/^Enable (.+)$/, '启用 $1'],
  [/^Loading (.+)\.\.\.$/, '正在加载 $1...'],
  [/^Details for (.+)$/, '$1 详情'],
  [/^More actions for (.+)$/, '$1 的更多操作'],
  [/^More options for (.+)$/, '$1 的更多选项'],
  [/^Reset (.+) to default$/, '将 $1 重置为默认值'],
  [/^Created automation "(.+)"\.$/, '已创建自动化任务“$1”。'],
  [/^Deleted "(.+)"\.$/, '已删除“$1”。'],
  [/^Enabled "(.+)"\.$/, '已启用“$1”。'],
  [/^Started "(.+)"\.$/, '已启动“$1”。'],
  [/^Restarted "(.+)"\.$/, '已重启“$1”。'],
  [/^Failed to start "(.+)"\.$/, '启动“$1”失败。'],
  [/^Failed to save "(.+)"$/, '保存“$1”失败'],
  [/^Failed to delete "(.+)"$/, '删除“$1”失败'],
  [/^Failed to update "(.+)"$/, '更新“$1”失败'],
  [/^Failed to load (.+)$/, '加载 $1 失败'],
  [/^You have (\d+) conversations in progress\. Updating will interrupt them, and they will automatically resume once the update completes\.$/, '您有 $1 个正在进行的对话。更新将暂时中断它们，并在更新完成后自动恢复。'],
  [/^You have (\d+) conversations in progress\. Updating will cancel them and you'll need to manually restart them\.$/, '您有 $1 个正在进行的对话。更新将取消它们，之后需要您手动重新开始。']
];
