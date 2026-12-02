# Gemini 镜像扩展 `v5.2.1` 改动清单 & APK「无黑屏 0.3s 静默热重载内核」改造施工图

> 生成时间：2026-12-02  
> 目标仓库：`WeiErLiTeo/antigravity-android`（`main` 分支，Android `2.37.0`）  
> 说明：本次 `v5.2.1` 前后端改动文件已同步推送到仓库 `main` 分支，本文档可直接作为**修改 APK 源码的 AI 的唯一指令输入**（无需压缩包）。

---

## 一、已推送到 `main` 分支的文件清单（`v5.1.0` → `v5.2.1`）

| 仓库路径（`main` 分支） | 版本 / 改动要点 |
|---|---|
| `web/extensions/gemini-mirror/index.js` | 升级至 **`v5.2.1`**：① 工具执行阶段不再弹按钮，仅完整回复后触发；② `triggerCoreHotRestart()` **已提前预留优先调用 `window.AgyProviders.softRestartCore()`**（APK 加上后零配置自动解锁无黑屏静默重载），当前自动回退官方 `window.AgyProviders.restartCore()`；③ 保留原生任务运行中防误触保护与 `visibilitychange` 后台省电 |
| `web/extensions/gemini-mirror/manifest.json` | 升级版本号至 **`5.2.1`**，同步描述与 `capabilities: ["overlay", "events"]` |
| `agy_webui_custom_pack/gemini_mirror_backend/mirror-store.ts` | ① `finishToolEvent` 传 `notifyReload: false`（工具阶段静默落盘不打扰）；② 仅在写入 `assistantReply` 后进入热重载通知；③ **新增 7 秒静默等待防抖（`reloadQuietMs = 7000`）** + `markMcpActivity()`（期间任何新 `/mcp` 请求或工具开始/结束都重置倒计时，到期前二次确认无 `running` 工具才广播 `native_reload_needed`）；④ `close()` 清理全部 pending timers |
| `agy_webui_custom_pack/gemini_mirror_backend/server.ts` | 在 `POST /mcp` 入口调用 `mirrorStore.markMcpActivity()`，确保 Gemini 连续思考/调工具期间绝不提前弹热重载胶囊 |
| `agy_webui_custom_pack/gemini_mirror_backend/agy-db-sync.ts` | 保留 `JetboxWriteSummary` 零删除直推与 SQLite C 层二进制 BLOB 过滤；导出增强版 `findRunningLanguageServer()`（含 `pid`、`httpsPort`、`startedAtMs`） |
| `agy_webui_custom_pack/gemini_mirror_backend/mirror-router.ts` | 保留仅限 `127.0.0.1` 本机直连（拒绝 Cloudflare 代理头）的 `POST /local-mirror/control/:action`（`restart` / `start-mcp`） |
| `agy_webui_custom_pack/gemini_mirror_backend/GEMINI_MIRROR_V5.2.1_AND_APK_SOFT_RESTART_GUIDE.md` | 本文档归档副本 |

---

## 二、问题背景与实锤根因（为何要在 APK 层加 `softRestartCore()`）

1. **`liblanguage_server.so`（`2.37.0`）原生不支持单对话重载**：
   - `(*CascadeManager).ReloadTrajectoryIfLoaded` 在全二进制中 **0 个调用者**，无对外 RPC；
   - `LoadTrajectory` 入口走 `checkAlreadyLoaded`，对已驻留内存的对话直接跳过；
   - `(*dbTrajectory).NumSteps()` 在内存步数非 0 时短路返回旧值，不重查 SQLite；
   - `DeleteCascadeTrajectory` 会写永久内存墓碑 `s.deleted[id] = true`，导致对话从侧边栏彻底消失。
   - 因此刷新已驻留内存的对话必须重启 `liblanguage_server.so` 子进程。
2. **现有 `AgyProviders.restartCore()` 慢到黑屏 5~8 秒的原因**：
   - `liblanguage_server.so` 本身重启初始化仅需 **`93ms ~ 140ms`**（实测 `core.log`：`initialized server successfully in 139.9ms`）；
   - 真正慢是因为 `AgyProviders.restartCore()` 调了 `MainActivity.prepareForCoreRestart()`（全屏黑屏 `...` + 重载 WebView + 重拉 ~11MB `main.js`）并且停止/重建了整个 `CoreServerService`（换新 `csrf_token`）。
3. **外部 `kill` 子进程不可行的原因**：
   - 外部 `SIGTERM` 会落入 `CoreProcessSupervisor.java` 第 123~125 行的异常分支，设置 `CoreRuntimeState.restarting = true` 与 `CoreRuntimeState.lastError = "core exited unexpectedly (code 0); restarting in Ns (attempt N/3)"`，立刻触发 `MainActivity` 盖上全屏黑屏报错页（含 `core.log tail`）及 `1s → 2s → 4s` 指数退避，3 次后直接 `giving up` 停服。

---

## 三、给修改 APK 的 AI 的精确实施指令（共 4 个文件）

> **请严格按以下 4 步修改 `WeiErLiTeo/antigravity-android`（`main` 分支）源码。**  
> **红线**：严禁改动原有 `AgyProviders.restartCore()` 的行为（保留给切换 Provider 和完整重启使用）；只新增独立的 `softRestartCore()` 通道。

### 修改 1：`app/src/main/java/com/agy/core/CoreProcessSupervisor.java`

核对当前源码结构（228 行）：
- 第 29 行：`private volatile Process process;`
- 第 30 行：`private volatile boolean stopping = false;`
- 第 76 行：`ready = waitForReady(proc, log);`
- 第 98 行：`proc.waitFor();`
- 第 108~125 行：判断 `SUSTAINED_READY_MS`，设置 `CoreRuntimeState.restarting = true` 与 `CoreRuntimeState.lastError = "core exited unexpectedly..."`
- 第 167~169 行（`waitForReady` 内）：设置 `CoreRuntimeState.restarting = false`、`CoreRuntimeState.readyGeneration++`、`CoreRuntimeState.serverUrl = CoreUrl.startUrl(port, csrf)`

**具体改造**：
1. 新增字段（放在第 30 行 `stopping` 旁边）：
   ```java
   private final java.util.concurrent.atomic.AtomicBoolean softRestarting = new java.util.concurrent.atomic.AtomicBoolean(false);
   private volatile Runnable onSoftRestartReady = null;
   ```
2. 新增公开方法 `requestSoftRestart(Runnable onReady)`：
   ```java
   public boolean requestSoftRestart(Runnable onReady) {
       Process proc = this.process;
       if (proc == null || this.stopping) {
           return false;
       }
       if (!softRestarting.compareAndSet(false, true)) {
           // 已有软重启进行中，覆盖/复用回调，不重复杀进程
           if (onReady != null) this.onSoftRestartReady = onReady;
           return true;
       }
       this.onSoftRestartReady = onReady;
       destroy(proc);
       return true;
   }
   ```
3. 在 `proc.waitFor()` 之后（第 98 行之后、`if (stopping) break;` 之后，**必须在写 `CoreRuntimeState.serverUrl = null` / `CoreRuntimeState.lastError` / `CoreRuntimeState.restarting = true` 和递增重启次数之前**）插入主动软重启分支：
   ```java
   if (softRestarting.compareAndSet(true, false)) {
       Log.i(TAG, "intentional soft restart: respawning core immediately with same csrf_token");
       CoreLogWriter.writeLine(log, "intentional soft restart: respawning core");
       CoreLogWriter.closeQuietly(log); // 与原循环末尾关闭 log 方式保持一致
       // 关键：
       // 1) 不设置 CoreRuntimeState.lastError（绝不触发黑屏报错页）
       // 2) 不设置 CoreRuntimeState.restarting = true、不清空 CoreRuntimeState.serverUrl
       // 3) 不递增重启计数、不执行指数退避 sleep
       // 4) 直接 continue 立即用同一个 runtime.getCsrfToken() 和原端口 45157 拉起新进程
       continue;
   }
   ```
   > **注意检查循环头部**：确认循环开头（第 61 行附近）不要在 `softRestarting` 刚发生时清空 `CoreRuntimeState.serverUrl` 或写入错误；`CoreRuntimeState.restarting = false;` 和 `CoreRuntimeState.lastError = null;` 保持正常即可。
4. 在 `waitForReady(proc, log)` 返回 `true` 之后（第 169 行写完 `CoreRuntimeState.serverUrl` 之后，或第 81 行 `if (!ready)` 之后确认 `ready == true` 时），触发一次性回调：
   ```java
   Runnable cb = this.onSoftRestartReady;
   if (cb != null) {
       this.onSoftRestartReady = null;
       try { cb.run(); } catch (Throwable ignored) {}
   }
   ```
   （同时如果 `!ready` 异常分支发生，也要清掉 `this.onSoftRestartReady = null;` 防止残留。）

---

### 修改 2：`app/src/main/java/com/agy/core/CoreServerService.java`

核对当前源码结构（90 行）：
- 第 23 行：`private CoreProcessSupervisor supervisor;`
- 第 54~55 行：`supervisor = new CoreProcessSupervisor(this, runtime, openUrlWatcher); supervisor.start();`
- 第 63~65 行：`if (supervisor != null) { supervisor.stop(); }`

**具体改造**：
1. 新增静态字段与静态入口：
   ```java
   private static volatile CoreProcessSupervisor activeSupervisor;

   public static boolean requestSoftRestartCore(Runnable onReady) {
       CoreProcessSupervisor sup = activeSupervisor;
       return sup != null && sup.requestSoftRestart(onReady);
   }
   ```
2. 在 `onCreate()` 创建 `supervisor` 后赋值 `activeSupervisor = supervisor;`。
3. 在 `onDestroy()` 停止 `supervisor` 前清理：`if (activeSupervisor == supervisor) activeSupervisor = null;`。

---

### 修改 3：`app/src/main/java/com/agy/ru/AgyProviders.java`

核对当前源码结构（255 行）：
- 第 30 行：`private static volatile boolean restarting = false;`
- 第 159 行：`@JavascriptInterface public void restartCore()`（**保持完全不变！**）

**具体改造**：
在 `restartCore()` 紧邻下方新增：
```java
private static final java.util.concurrent.atomic.AtomicBoolean softRestarting =
        new java.util.concurrent.atomic.AtomicBoolean(false);

@JavascriptInterface
public void softRestartCore() {
    if (!softRestarting.compareAndSet(false, true)) return;
    final android.os.Handler mainHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    final Runnable unlockGuard = () -> softRestarting.set(false);
    mainHandler.postDelayed(unlockGuard, 12_000L);

    final Runnable onReady = () -> mainHandler.post(() -> {
        mainHandler.removeCallbacks(unlockGuard);
        softRestarting.set(false);
        com.agy.ui.MainActivity act = com.agy.ui.MainActivity.activeActivity;
        if (act != null && !act.isFinishing()) {
            android.webkit.WebView wv = act.getWebView();
            if (wv != null) {
                // 关键：不调用 act.prepareForCoreRestart()，不黑屏、不重载 WebView！
                // 仅通知前端 ws-resume.js 零延迟重建 ConnectRPC / WebSocket 数据流
                wv.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('agy:core-soft-reloaded',{detail:{ts:Date.now()}}));",
                        null
                );
            }
        }
    });

    boolean accepted = com.agy.core.CoreServerService.requestSoftRestartCore(onReady);
    if (!accepted) {
        mainHandler.removeCallbacks(unlockGuard);
        softRestarting.set(false);
        restartCore(); // 兜底回退原完整重启
    }
}
```
> 注：如类顶部已有 `Handler` / `Looper` / `WebView` / `MainActivity` / `CoreServerService` 等 import，直接复用简写即可，保持代码风格与原文件一致。

---

### 修改 4：`web/src/core/ws-resume.js`（及对应构建产物 `web/generated/bridge.core.js`）

**关键原因**：当前 `ws-resume.js` 里的 `recycleTrackedStateStreams()` 有 `awayDurationMs >= 1500` 的防抖阈值，如果原生软重启仅耗时 `140ms`，直接触发 `agy:host-resume` 会被跳过而不重建流！

**具体改造**：
在 `web/src/core/ws-resume.js` 末尾 `global.addEventListener('agy:host-resume', ...)` 紧邻下方新增：
```javascript
  global.addEventListener('agy:core-soft-reloaded', function () {
    // 原生无黑屏软重启完成后，跳过 1500ms 切后台阈值与 450ms 节流，立即重建全部数据流与 WebSocket
    lastStreamRecycleAt = 0;
    lastResumeProbeAt = 0;
    probeTrackedSockets('agy:host-resume', 3000);
  });
```
> 务必同步更新构建产物 `web/generated/bridge.core.js`（或执行项目自带的 web bridge 构建脚本重新生成 `bridge.core.js`）。

---

## 四、APK 编包安装后的预期效果 & 验收清单

因为 `web/extensions/gemini-mirror/index.js`（`v5.2.1`，已推入 `main`）提前写好了自动探测：
```javascript
var hasSoftNative = Boolean(window.AgyProviders && typeof window.AgyProviders.softRestartCore === "function");
```
所以新 APK 装上后**无需再改扩展**：
1. 打开一个已有对话，让 Gemini 通过 MCP 追加消息 → 工具执行期间不弹按钮，完整回复后静默约 **7 秒**无新请求弹出 `[热重载]` 胶囊；
2. 点击 `[热重载]`：
   - **0 黑屏 `...`**、**0「正在重启 Antigravity」报错页**、**0 WebView 重刷新**、**0 重拉 11MB `main.js`**；
   - `files/logs/core.log` 记录 `intentional soft restart: respawning core` 与新 PID `initialized server successfully in ~140ms`，无 `core exited unexpectedly`；
   - 60 秒内连续点击 4 次以上均稳定生效，绝不触发 `attempt 3/3` 或 `giving up`；
   - 当前对话自动刷新出最新消息，本地服务 `127.0.0.1:7676` 与 `cloudflared` 隧道保持 `200 OK` 不断线。
