# 给 AI 的现成提示词（直接复制使用）

将本压缩包解压到工程旁（例如 `./agy_webui_custom_pack/`），然后把下面这段提示词连同你的目标 APK 工程路径一起发给 AI：

---

```text
请帮我把 `./agy_webui_custom_pack/` 中的全部 Android WebUI（及配套本地中继）定制内容集成到当前安装包工程中。

集成时请严格遵循以下规则，禁止偷懒整文件瞎覆盖：

1. 先完整阅读 `./agy_webui_custom_pack/README_INTEGRATION.md` 与 `./agy_webui_custom_pack/main_js_patches/MAIN_JS_PATCHES.md`。

2. 处理 `web_overlay_files/`（合入目标 `assets/web/`）：
   - 先对比目标目录现有文件与 `./agy_webui_custom_pack/web_overlay_files/`（使用 `diff -u`）。
   - 对于目标包新增功能或新版本的适配代码（例如新 UI 钩子、`attachSubagentButton`、`dismissNotice` 等），必须保留，绝不能回退或删除。
   - 若与目标原包属于同一基底版本，可对照合并；若目标包是更新的上游版本（如 2.32.1），请按模块增量合并：
     a) `index.html` + `agy_plugin_bridge.js` + `agy_dashboard_ui.js` + `agy_error_hints.js`：确保 Pulse 悬浮条（`__agyBack`）和上下文错误诊断卡片（`agy_error_hints.js`）既写入 `assets/web/index.html`（外部浏览器用），也通过 `agy_plugin_bridge.js` 与 `agy_zh.js` 兜底动态加载（Android App 内 WebView 必需）。
     b) `agy_brand.js` + `agy_ru.css` + `agy_ru.js`：零高斯模糊 / 实心不透明表面改造（移除 `"Frosted glass"` Card 4，锁定 `--agy-glass-blur: none` 与实心 `--agy-glass-surface`）。
     c) `agy_ru.js`：Focus Guard（`GUARD_MS=3500`）、1-Tap IME 发送（`handleSendKeepIme`）、`MEDIA_PICKER_RE` 放行、`Mentions/Actions/Browser` 菜单项焦点放行修复、O(1) 缓存与滚动优化。
     d) `agy_zh.js` / `agy_i18n.js` / `agy_shield.js`：`window.__agyScrollingActive` 滚动节流、行内 `<code>` 被动双指/双击复制（含 `lastTouchCopyAt` 防重）、思考块点击按需翻译、中文 `aria-label` 适配。
     e) `generated/boot/theme-bootstrap.js` + `generated/patches/theme_sync.js`：System 自动跟随系统主题、同步 `documentElement` 的 `theme-dark`/`theme-light` 类、且不误调 `setThemeByUser` 污染原生偏好，以及 `focus`/`pageshow`/`agy:host-resume` 恢复监听。
     f) `generated/patches/web_optimizations.js`、`provider_model_groups.js`、`touch_model_menu.js`：滚动跳过与 `touch-action` 窄化规则（不锁死 bottom-sheet 内代码块横向滚动，不使用 `contain: layout`）。
     g) `agy_providers.js`（仅当目标包使用自定义服务商/本地网关架构时合入）：合并多服务商同名模型 `__agyr__<connId>__` 路由同步、推理档位主动探测（Probe）与中继学习同步、`minimal`/`none`/`off` 档位支持、`readForm()` 防输入重置及三语支持；若目标包是纯官方无网关版本，则跳过 `agy_providers.js`。

3. 处理 `agy_relay_backend/`（仅当目标包使用自定义服务商网关时合入，否则跳过）：
   - 将 `agy_relay_backend/agy-providers/agy-relay.js` 与 `agy-relay-ctl.sh` 放入工程释放 `agy-providers/` 的资源目录。
   - 将 `agy_relay_backend/plugins/agy-relay/` 写入内置插件释放目录（等价 `$HOME/.gemini/config/plugins/agy-relay/`），并务必把 `sidecars/relay/sidecar.json` 中的 `command` 和 `args` 路径适配为目标 APK 包名 / 运行时路径（避免硬编码不匹配的包名目录）。

4. 处理 `generated/main.js`（严禁整文件替换！）：
   - 先运行：`python3 ./agy_webui_custom_pack/main_js_patches/apply_everforest_preset.py <目标_main.js路径>`，自动注入 **Everforest (Light & Dark)** 预设；若新版本格式微调导致未命中，按 `MAIN_JS_PATCHES.md` 第 1 节手工插入。
   - 再按 `MAIN_JS_PATCHES.md` 第 2–5 节的“特征锚点（不要依赖硬编码压缩变量名和行号）”依次在目标 `main.js` 中定位并合入：
     * 第 2 节：自动主题跟随系统 & `documentElement` 类名同步（原版 `TY` / `XY` / `hrb`）
     * 第 3 节：点击 `@` / `/` 菜单项插入字符与焦点保活（原版 `DJ` / `Ea`）
     * 第 4 节：外观底部抽屉顺滑滑动与底部安全留白（原版 `xK`、`allowSwipe`、`bottom-sheet` `paddingBottom: max(10px, ...)`、`KL` `min-h-0`、底部弹窗外层 `pb-8`、语法预览 `overflowY:"hidden"`）
     * 第 5 节（如合入了 `agy_providers.js` + `agy-relay`）：模型按钮与列表项剥离 `__agyr__` 前缀显示（`__agyDisplayModelName`），以及自定义模型思考强度按钮列表优先使用 `a.efforts`、默认含 `minimal` 并仅在无 `none`/`off`/`disabled` 时补充 `none`。
   - 警告：压缩后的 `main.js` 常把多条顶层声明放在同一行（例如默认亮暗主题种子常量与主题切换函数同行）。替换时只允许修改目标函数/表达式本身，严禁覆盖同行的其他前置变量定义！

5. 合入完成后必须执行校验（全部通过才能交付）：
   - 对所有修改和新增的 `.js` 文件执行 `node --check <file>`，确保退出码全部为 0。
   - 使用 Node 针对修改后的 `main.js` 提取主题预设表和主题应用函数做一次离线仿真执行（验证 `Everforest` Light/Dark 18 个语法高亮键和种子颜色存在、且主题切换函数在 Light/Dark/System 下执行无任何 `ReferenceError`）。
   - 如果需要重建 `assets` 索引/哈希或 APK 资源清单，一并更新并检查编译打包流程。
```
