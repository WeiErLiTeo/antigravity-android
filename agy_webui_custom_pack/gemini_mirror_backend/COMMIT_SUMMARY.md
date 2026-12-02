# Antigravity Android (`v2.34.21-zh-custom`) & Gemini Mirror `v5.1.0` 提交说明

## 建议 Commit Message

```text
fix(web,mirror): unify composer dock geometry, eliminate i18n flash, and ship pure-native mirror v5.1.0
```

> 说明：由于当前手机运行环境未安装 `git` 且未配置 GitHub 凭证，所有已改动并验证通过的前后端文件与标准 unified diff 补丁已整理于本目录，可直接拉回桌面环境或安装 `git` 后合入 `WeiErLiTeo/antigravity-android@v2.34.21-zh-custom`。

---

## 本次前端 `web/` UI 与汉化修复（4 个文件）

- **补丁文件**：`patches/web_ui_and_i18n_fix.patch`（相对于原始 `v2.34.21-zh-custom` 基线生成的标准 `a/web/...` → `b/web/...` unified diff）
- `web/agy_ru.css`
  - 新增 `Unified Composer Dock Geometry` 规则：统一对话页 `ConversationComposerDock`（原 `px-4 pb-4` / `pb-1` + 行内 `1rem` 左边距）与首页发送框容器（`p-2` / `px-2 py-1`）的左右与底部内边距（左右均 `8px`、底边距常规态 `8px` / 键盘态 `4px`），解决首页与对话页发送框宽窄、离底位置不一致的问题。
- `web/agy_dashboard_ui.js`
  - 优化 `mountDashboard()` 中的 `dashObserver`：检测到 `#agy-pulse-strip` 尚未挂载且 `[data-testid="model-selector-trigger"]` 已存在时，立即同步挂载速率/上下文胶囊条，不再等待 `320ms` 防抖，消除切入对话页后底部发送框突然撑高 29px 的跳动。
- `web/agy_zh.js`
  - 修复 `window.__agyScrollingActive` 滚动保护锁：仅由真实触摸滑动（`touchmove` 及随后 `350ms` 内的惯性 `scroll`）触发，防止切对话时程序自动滚到底部误锁翻译流程；并在滚动保护结束时派发 `agy:scroll-end` 事件（定时器间隔收紧至 `140ms`）。
- `web/agy_i18n.js`
  - 新增 `scheduleMicroFlush()`：在无滚动和无打字状态下，通过 `queueMicrotask`（回退 `Promise.resolve().then`）将新挂载英文节点的中文替换提前到浏览器首帧绘制前执行；
  - 将滚动/打字保护回退延迟 `scrollDefer` 由 `240ms` 缩短为 `100ms`，并监听 `agy:scroll-end` 事件在手滑结束后立即恢复待处理节点的汉化，彻底消除切页后长达 `450~600ms` 的英文闪屏与分波变中文现象。

---

## 前期已验证通过的插件与后端改动

### 1. 前端扩展 `extensions/gemini-mirror/`（`v5.1.0`）
- `extensions/gemini-mirror/index.js`
- `extensions/gemini-mirror/manifest.json`
- 改动摘要：彻底移除临时 HTML 渲染层与宿主 `main.js` 依赖，保留极简原生控制面板；服务重启/重连按钮改走本机沙箱 HTTP 接口（彻底修复无 `window.Android.exec` 时的失败）；新增「热重启内核（不断隧道）」及已加载对话收到代理新消息时的底部轻胶囊提醒（调用官方 `window.AgyProviders.restartCore()` 2~3 秒原地重载）；接入 `visibilitychange` 后台省电。

### 2. 后端服务 `gemini-workspace/src/`
- `gemini-workspace/src/agy-db-sync.ts`
  - 零外部依赖 Protobuf Wire Encoder 直接幂等追加原生 `.db`；
  - 改用 `JetboxWriteSummary` 零删除实时推送侧边栏（消除 `DeleteCascadeTrajectory` 触发的永久墓碑消失 Bug）；
  - 利用只读 `GetAllCascadeTrajectories` 精确通知 `onInMemoryStale`；
  - `collectExistingMirrorEventIds` 改为 SQLite C 层二进制 `instr(metadata, X'6167792d676d2d65762d') > 0` 过滤以优化长对话性能。
- `gemini-workspace/src/mirror-store.ts`
  - 自动同步原生 `.db` 与 `gemini_proxy_history.md` 账本；接入 `onInMemoryStale` 广播 `native_reload_needed`；精修 MCP 工具提示词。
- `gemini-workspace/src/mirror-router.ts`
  - 新增 `POST /local-mirror/sync-native` 与仅限本机直连的 `POST /local-mirror/control/:action`。
