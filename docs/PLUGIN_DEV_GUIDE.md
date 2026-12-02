# Antigravity Android 前端拓展插件开发与适配指南

本指南面向 **Antigravity Android 界面拓展插件（UI Extensions）**，与技能（Skills）或 MCP 工具不同：拓展插件直接运行在应用 WebView 前端环境中，用于扩展状态栏、悬浮挂件、主题组件、快捷入口、统计面板或自定义交互。

---

## 1. 插件目录结构

所有第三方拓展插件存放在设备目录：

```text
$HOME/extensions/
├── PLUGIN_DEV_GUIDE.md          # 本开发与适配指南（自动同步）
└── my-hello-extension/          # 插件目录名须与 manifest.json 的 id 一致
    ├── manifest.json            # 必填：插件元数据与入口声明
    ├── index.js                 # 必填：主脚本（调用 window.AgyExtensions.register）
    ├── style.css                # 可选：独立样式表（系统会自动按插件生命周期加载/卸载）
    └── assets/                  # 可选：图片、WebP、SVG 等静态资源
```

静态资源在运行期可通过以下 URL 访问：
```text
/user-extensions/<plugin-id>/assets/icon.webp
```

---

## 2. manifest.json 规范

```json
{
  "id": "my-hello-extension",
  "name": "示例拓展",
  "version": "1.0.0",
  "author": "YourName",
  "description": "在界面中添加一个自定义小工具。",
  "entry": "index.js",
  "style": "style.css",
  "defaultEnabled": true,
  "capabilities": ["overlay", "events"]
}
```

字段说明：
- `id`（必填）：小写字母、数字、`-`、`_`、`.`，长度 2~64，全局唯一且与文件夹名一致。
- `name`（必填）：显示在「设置 › 拓展插件」中的名称。
- `version`（必填）：语义化版本号，如 `1.0.0`。
- `entry`（必填）：主 JS 入口相对路径，默认 `index.js`。
- `style`（可选）：CSS 相对路径，留空则不自动加载外部样式表。
- `defaultEnabled`（可选）：首次发现时是否默认启用，默认 `true`。
- `capabilities`（可选）：能力标签数组，仅用于设置页展示（如 `status-bar`、`overlay`、`panel`、`events`、`theme`）。

---

## 3. 核心接口：`window.AgyExtensions`

所有内置插件与第三方插件统一通过 `window.AgyExtensions.register(def)` 注册：

```js
(function () {
  "use strict";

  var pluginDef = {
    id: "my-hello-extension",
    name: "示例拓展",
    version: "1.0.0",
    author: "YourName",
    description: "在右下角显示一个跟随主题配色的快捷按钮。",
    defaultEnabled: true,
    capabilities: ["overlay"],

    // 插件启用时调用（允许重复启用/停用，务必保证幂等）
    mount: function (ctx) {
      ctx.addStyle(
        "#my-hello-btn {" +
        "  position: fixed; right: 14px; bottom: 96px; z-index: 2147483500;" +
        "  padding: 6px 12px; border-radius: 999px;" +
        "  background: var(--card, #1c1d22); color: var(--foreground, #eee);" +
        "  border: 1px solid var(--border, rgba(127,127,127,.28));" +
        "  font-size: 12px; cursor: pointer;" +
        "}"
      );
      var btn = document.createElement("button");
      btn.id = "my-hello-btn";
      btn.type = "button";
      btn.textContent = "Hello";
      btn.setAttribute("data-agy-no-translate", "");
      btn.onclick = function () {
        var cfg = ctx.getConfig();
        ctx.setConfig({ clicks: (cfg.clicks || 0) + 1 });
        btn.textContent = "Clicks: " + ((cfg.clicks || 0) + 1);
      };
      document.body.appendChild(btn);

      // 监听宿主事件（返回取消订阅函数）
      this._offTurn = ctx.on("agent:turn-end", function () {
        btn.style.borderColor = "var(--primary, #38bdf8)";
      });
      this._el = btn;
    },

    // 插件关闭时调用（必须彻底清理 DOM、定时器、事件监听和样式）
    unmount: function (ctx) {
      if (this._offTurn) { this._offTurn(); this._offTurn = null; }
      if (this._el && this._el.parentNode) {
        this._el.parentNode.removeChild(this._el);
      }
      this._el = null;
      ctx.removeStyle();
    },

    // 可选：当用户通过设置修改插件配置时回调
    onConfigChange: function (cfg, ctx) {
      // 按需响应配置变化
    },

    // 可选：显示在设置页卡片上的快捷按钮
    actions: [
      {
        label: "重置计数",
        run: function (ctx) { ctx.setConfig({ clicks: 0 }); }
      }
    ]
  };

  function registerNow() {
    if (window.AgyExtensions && typeof window.AgyExtensions.register === "function") {
      window.AgyExtensions.register(pluginDef);
    }
  }

  if (window.AgyExtensions) {
    registerNow();
  } else {
    window.addEventListener("agy:extensions-ready", registerNow, { once: true });
  }
})();
```

### 上下文对象 `ctx` API
| 方法 / 属性 | 说明 |
| :--- | :--- |
| `ctx.id` | 当前插件 ID |
| `ctx.getConfig()` | 读取本插件持久化 JSON 配置对象 |
| `ctx.setConfig(patch)` | 合并写入配置并触发 `onConfigChange` |
| `ctx.addStyle(cssText)` | 注入绑定到当前插件 ID 的 `<style>` 标签 |
| `ctx.removeStyle()` | 移除本插件通过 `addStyle` 注入的样式 |
| `ctx.assetUrl(relPath)` | 解析插件内静态资源路径（第三方插件返回 `/user-extensions/<id>/<relPath>`） |
| `ctx.on(event, handler)` | 订阅全局事件总线，返回 `unsubscribe()` |
| `ctx.emit(event, payload)` | 向其他插件广播事件 |
| `ctx.getLanguage()` | 获取当前界面语言（`"zh"` / `"ru"` / `"en"`） |
| `ctx.isDarkTheme()` | 检测当前宿主是否为深色模式 |

### 全局管理器 `window.AgyExtensions` API
- `register(def)`：注册插件；若当前状态为启用，会自动执行 `mount(ctx)`。
- `isEnabled(id)`：返回插件是否启用（boolean）。
- `setEnabled(id, enabled)`：实时启用/停用插件，并持久化到 `localStorage`。
- `list()`：返回全部已注册插件（内置 + 第三方）的状态列表。
- `get(id)`：获取单个插件描述与运行时状态。
- `reloadExternal()`：重新扫描 `$HOME/extensions/` 加载新增或修改的第三方插件。

---

## 4. 宿主事件总线

| 事件名 | 触发时机 | 负载示例 |
| :--- | :--- | :--- |
| `agy:extensions-ready` | 宿主拓展引擎初始化完成（`window` 事件） | — |
| `agy:extensions-changed` | 任意插件开关或列表变动 | `{ id, enabled }` |
| `metrics:update` | 上下文/速率面板拉取到最新遥测数据 | `{ tps, latestTps, context, quota, connected }` |
| `agent:busy` | 检测到 AI 开始思考或流式输出 | `{ source }` |
| `agent:idle` | 检测到 AI 回到空闲态 | `{ source }` |
| `agent:turn-end` | 检测到本轮回答结束（由忙转闲） | `{ durationMs }` |
| `theme:change` | 宿主深浅色或主题强调色切换 | `{ dark }` |

---

## 5. 主题配色与页面锚点

为自动适配浅色/深色主题和用户自定义强调色，样式中请始终优先使用宿主 CSS 变量，不要写死深色或浅色 hex：

- 主强调色：`var(--primary)`、`var(--primary-foreground)`
- 背景与卡片：`var(--background)`、`var(--card)`、`var(--secondary)`
- 文字颜色：`var(--foreground)`、`var(--muted-foreground)`
- 边框分割线：`var(--border)`
- 状态栏安全留白：`var(--agy-status-bar-height, 0px)`

常用 DOM 锚点：
- 输入框容器：`#antigravity\\.agentSidePanelInputBox` 或 `[data-testid="agent-input-box"]`
- 底部状态栏挂载行：`#agy-pulse-dock-row`
- 阻止自动翻译标记：给自绘容器加上 `data-agy-no-translate=""`

---

## 6. 桌面插件迁移到 Android WebView 适配清单

1. **禁止依赖桌面 Electron/Node IPC**：将 `ipcRenderer`、本地文件读写替换为 `localStorage`、宿主事件总线或同源 RPC。
2. **触控交互替代鼠标悬停/右键**：使用 `pointerdown` / `pointermove` / `pointerup` + `touch-action: none` 处理拖拽与点击，不要依赖 `:hover` 或 `contextmenu` 右键菜单。
3. **禁止使用 `backdrop-filter: blur(...)`**：Android WebView 上高斯模糊会导致严重掉帧与发热，请使用纯色或 `color-mix()` 半透明背景。
4. **严格实现 `unmount(ctx)`**：关闭开关时必须清除所有 DOM、`setInterval`、`MutationObserver`、事件监听与 `<style>`，确保关闭后零后台消耗。
5. **避让弹窗与软键盘**：悬浮组件应检查 `[data-testid="bottom-sheet"]`、`#agy-pulse-backdrop.open` 及设置弹窗状态，弹窗打开时自动隐藏。
6. **本地资源优先 WebP**：贴图类素材建议使用透明 WebP 并预加载，避免使用外链图片导致离线裂图。

---

## 7. 快速安装与调试流程

1. 在「设置 › 拓展插件」中点击 **「新建 / 导入拓展」**，直接粘贴 JS 代码或从本地文件导入，系统会自动写入 `$HOME/extensions/<id>/` 并立即挂载。
2. 也可以在终端或让 AI 助手直接把文件写到 `$HOME/extensions/<id>/`，然后回到「设置 › 拓展插件」点击 **「刷新扫描」** 即可生效。
3. 若某个第三方插件抛出异常，宿主会自动捕获并在该插件卡片上显示错误信息，不会影响主界面和其他内置插件运行。
