# Antigravity Android WebUI 与本地中继定制集成指南（2026-11-18 全量更新版）

本目录汇总了截至 **2026-11-18** 的全部已验证定制修改，方便直接写入安装包源码（`assets/web/`，对应运行时 `$HOME/web/`；以及可选的本地中继组件 `$HOME/agy-providers/` 与自启插件），避免每次覆盖安装 APK 后重新手工恢复。

> **核心原则（务必遵守）**
> 1. **禁止整文件覆盖新版本的 `generated/main.js`**：不同版本（如 `2.32.1` 等上游新内核）的 `main.js` 压缩变量名、行号和新增接口均不同，直接覆盖会丢失新版本功能或导致运行时报错。`main.js` 必须按 [`main_js_patches/MAIN_JS_PATCHES.md`](./main_js_patches/MAIN_JS_PATCHES.md) 中的**特征锚点**增量合入（Everforest 预设可使用 [`main_js_patches/apply_everforest_preset.py`](./main_js_patches/apply_everforest_preset.py) 自动注入）。
> 2. **禁止盲目覆盖已包含新 APK 特性的 overlay 文件**：若目标安装包基于更新版本的 `agy_*.js` / `generated/patches/*.js`，请先 `diff -u` 比对新包原文件与 `web_overlay_files/`，只增量合入定制段落，保留新包自带逻辑（如 `attachSubagentButton`、`dismissNotice` 等）。
> 3. **严防压缩单行误删**：`main.js` 中多条顶层声明常位于同一行（例如 `RY`/`SY` 默认配色对象与 `TY()` 同行）。编辑时**只能替换目标函数体本身**，不可用整行范围去覆盖而丢掉前面的声明，且改完后除 `node --check` 外必须做运行时符号/函数仿真校验。
> 4. **Android APK 入口差异**：App 内 WebView 读取的是打包进 APK 的 `assets/web/index.html`（运行时由 `AppHtmlInjector` 加载），外部浏览器才读磁盘 `web/index.html`。因此自定义脚本如 `agy_dashboard_ui.js` 与 `agy_error_hints.js` 必须同时通过 `agy_plugin_bridge.js`（及 `agy_zh.js` 兜底）动态注入，而不能只靠修改 `index.html`。

---

## 一、压缩包文件清单

### 1. `web_overlay_files/`（合入安装包 `assets/web/`）

| 文件路径 | 主要定制内容 |
|---|---|
| `index.html` | 引入 `./agy_dashboard_ui.js` 与 `./agy_error_hints.js?v=1`（浏览器调试入口） |
| `agy_plugin_bridge.js` | 在 App 内 WebView 动态加载 `./agy_dashboard_ui.js` 与 `./agy_error_hints.js?v=1`，暴露 `window.__agyLoadDashboardUi` 与 `window.__agyLoadErrorHints` |
| `agy_dashboard_ui.js` | 独立增量模块：Pulse `tok/s` 悬浮指示器（`#agy-pulse-chip`）、遥测面板（`#agy-pulse-sheet`）、统一零回流系统返回封装（`__pulseUnifiedBack`）及缓存轮询 |
| `agy_error_hints.js` | **【11-15 新增】** 独立诊断卡片：诊断 `[data-testid="agent-loading"]`（`Model unavailable, retrying...`）与错误块（`model output error`/空响应、`429`、`400`、`401/403`、`5xx`），显示当前模型/供应商/effort/网关端口（`48158` vs `48159`）与 `anthropic`+`effort` 冲突提示；零回流（`.textContent`）、零模糊实心表面、受 `__agyScrollingActive` 保护、支持 EN/ZH/RU |
| `agy_providers.js` | **【11-16 ~ 11-18 升级】** 配合本地中继（`48159`）实现多服务商同名模型 `__agyr__<connId>__` 全量路由同步、`__agyDisplayModelName` 展示剥离、`extractEfforts` 增强与 `modelMeta` 记录、推理档位主动探测（Probe）与中继学习同步（含 `minimal`/`none`/`off`）、详情页档位展示与按钮、`readForm()` 防输入重置、三语助手 `T3`、清理已下线模型选中残留、`__agy_relay__` 置于 `connections` 首位以安全兜底辅助请求 |
| `agy_sidecar_unlock.js` | 拦截 `GetMendelFlags` 响应，开启 `enable-sidecars` 与 `enable-ui-sidecars` 插件面板显示 |
| `agy_brand.js` | 移除 Card 4（`"Frosted glass"` 模糊预览开关）并锁定弹窗风格为 `"solid"` |
| `agy_ru.css` | 彻底禁用高斯模糊（`--agy-glass-blur: none`、所有 `backdrop-filter` 与 Tailwind `.backdrop-blur*` 置 `none !important`）、保持弹出层实心不透明底色（`--agy-glass-surface`）、170ms bottom-sheet 动画 |
| `agy_ru.js` | 1）实心表面与零模糊变量同步；2）零回流统一系统返回 `window.__agyBack`；3）Focus Guard（`GUARD_MS = 3500`）+ 1-Tap IME 发送（`handleSendKeepIme`）+ 放行 Media/Folder 原生选择器（`MEDIA_PICKER_RE`）+ 修复 `Mentions/Actions/Browser` 菜单文本提取与焦点放行；4）`attachSubagentButton`、`dismissNotice` 防误杀与 O(1) 滚动性能缓存 |
| `agy_zh.js` | 中文翻译增强、全局 `window.__agyScrollingActive` 滚动状态追踪、行内 `<code>` 被动双指/双击复制（含 `lastTouchCopyAt` 防重）、思考块点击按需翻译、`__agyLoadDashboardUi` 与 `__agyLoadErrorHints` 兜底加载及 `installBackHook` |
| `agy_i18n.js` | 在 `window.__agyScrollingActive` 期间延后 `flush()`、仅在存在 `add-mcp-screen` 时扫描 MCP 目录、跳过受保护节点属性变更 |
| `agy_shield.js` | 缓存按钮与语言标签减少 DOM 遍历、滚动/后台期跳过轮询、支持中文 `添加上下文` 与结构兜底锚点 |
| `generated/boot/theme-bootstrap.js` | 尊重本地 `agyThemeMode`（`light`/`dark`/`system`），在 `system` 模式下优先根据 `prefers-color-scheme` 同步首帧 `html`/`body` 明暗类名，避免闪白/闪黑 |
| `generated/patches/theme_sync.js` | 1）`OVERLAY_NODE_SEL` 精准过滤与 `180ms` 防抖、滚动期跳过；2）`system` 模式下尊重系统深浅色且不误调 `Android.setThemeByUser` 覆盖宿主模式；3）同步 `documentElement` 的 `theme-dark`/`theme-light` 类并监听 `focus`/`pageshow`/`agy:host-resume` 切回前台重同步 |
| `generated/patches/web_optimizations.js` | 零特异性 `:where(...)` 规则、`touch-action: manipulation`、`pan-y` 仅作用于明确纵向滚动容器（不锁死 bottom-sheet 内代码块横向滚动）、`[data-testid="agent-turn"], [data-testid="cascade-step"]` 使用 `contain: style`（不用 `contain: layout`） |
| `generated/patches/provider_model_groups.js` | `hasRelevantMutation` 过滤、滚动/隐藏跳过、`1800ms` 轮询降频 |
| `generated/patches/touch_model_menu.js` | `hasPanelMutation` 过滤与 `window.__agyScrollingActive` 滚动期跳过扫描 |
| `README.md` | 与上述架构、补丁机制及 `agy_error_hints.js` 同步的模块文档 |

### 2. `main_js_patches/`（针对 `generated/main.js` 的跨版本增量补丁）
- `MAIN_JS_PATCHES.md`：包含 5 大类共 12 处改动点的详细对照表、跨版本锚点搜索方法和完整代码块：
  1. **Everforest Light & Dark 主题预设**（`Drc` 18 项语法高亮配色 + `Jrc` 主题种子配色）
  2. **自动主题跟随系统与无残留类名同步**（`TY()`、`XY()`、`hrb()`）
  3. **`@` Mentions / `/` Actions 菜单点击后输入字符与保活焦点**（`DJ()`、`Ea()`）
  4. **外观 / 底部抽屉滑动与底部安全留白修复**（`xK`、`allowSwipe`、`bottom-sheet` `paddingBottom: max(10px, ...)`、`KL` `min-h-0`、`ECb` `pb-8`、`Hrc` `overflowY:"hidden"`）
  5. **【11-16 ~ 11-18 新增】自定义模型路由前缀剥离展示与思考强度档位增强**（`KXb` / `RXb` 调用 `window.__agyDisplayModelName`，`RXb` 优先采用 `a.efforts`、默认含 `minimal` 并仅在无 `none`/`off`/`disabled` 时补充 `none`）
- `apply_everforest_preset.py`：可在任意版本 `main.js` 中按特征属性自动定位 `Drc` 和 `Jrc` 并幂等注入 `Everforest` 预设的脚本。

### 3. `agy_relay_backend/`（**【11-16 ~ 11-18 新增】** 本地多服务商中继服务与自动拉起插件，可选/配套 `agy_providers.js`）
> 若目标 APK 使用了俄版自定义服务商 / `AgyGateway` 架构（含 `agy_providers.js`），请将以下文件一并打包进工程对应的初始释放目录；若目标包是纯官方 OAuth 版本（不含自定义网关与 `agy_providers.js`），则无需合入本目录和 `agy_providers.js`。
- `agy-providers/agy-relay.js`：本地轻量多服务商同名模型路由中继 v2+（默认端口 `127.0.0.1:48159`）：
  - 支持双协议探测与 OpenAI / Anthropic / Gemini 原生工具调用转换
  - 支持 429 持续温和退避重试（尊重 `Retry-After`、客户端断开立即退出、多连接同模型快速 `failover429`）
  - 支持推理档位动态学习与重映射（`minimal`/`low`/`medium`/`high`/`xhigh`/`max`/`none`/`off`/`disabled`、`persistLearnedEfforts` 原子回写 `providers.json`、主动探测与学习同步接口）
  - 支持 SSE 3.5s/15s 保活、瞬态断流重连、多轮工具上下文自愈与 `<think>`/`<tool_call>` 标签提取
- `agy-providers/agy-relay-ctl.sh`：守护启停与健康检查控制脚本
- `plugins/agy-relay/plugin.json` 与 `plugins/agy-relay/sidecars/relay/sidecar.json`：随 Antigravity Core 冷启动与保活的无头 sidecar 配置（注意：若打包时应用包名或 `$HOME` 路径不同，请将 `sidecar.json` 中的 `/data/user/0/com.agyru.t2/files/...` 替换为目标安装环境的实际路径或由安装脚本动态生成）。

---

## 二、推荐合入与校验流程

1. 将 `web_overlay_files/` 中的独立新增文件（`agy_dashboard_ui.js`、`agy_error_hints.js`、`agy_sidecar_unlock.js`）放入安装包 `assets/web/`；其余与目标包共有的 JS/CSS 文件先用 `diff -u` 对比后增量合入（如需本地中继，同步合入 `agy_providers.js` 与 `agy_relay_backend/`）。
2. 阅读 `main_js_patches/MAIN_JS_PATCHES.md`，先运行 `python3 main_js_patches/apply_everforest_preset.py <path/to/assets/web/generated/main.js>` 注入 Everforest 预设，再按锚点合入第 2–5 节补丁。
3. 校验所有 JS 文件语法（退出码必须全部为 `0`）：
   ```bash
   for f in assets/web/generated/main.js assets/web/agy_*.js assets/web/generated/boot/*.js assets/web/generated/patches/*.js agy-providers/agy-relay.js; do
     [ -f "$f" ] && node --check "$f" || exit 1
   done
   ```
4. 对 `main.js` 做一次 Node 运行时仿真校验（确认包含 `RY`/`SY`、主题切换函数 `XY`、`Drc.*.Everforest`、`Jrc.*.Everforest` 均可正常执行且无 `ReferenceError`）。
