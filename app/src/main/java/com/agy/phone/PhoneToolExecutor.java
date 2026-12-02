package com.agy.phone;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.util.DisplayMetrics;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Executes the fixed 10 MCP phone-control tools over Android AccessibilityService
 * with SafetyGate enforcement, element fingerprint verification, and interjection delivery.
 */
public final class PhoneToolExecutor {

    public static final class ToolResult {
        public final String text;
        public final String imageBase64Jpeg;
        public final boolean isError;

        public ToolResult(String text, String imageBase64Jpeg, boolean isError) {
            this.text = text;
            this.imageBase64Jpeg = imageBase64Jpeg;
            this.isError = isError;
        }
    }

    private final PhoneController controller;

    public PhoneToolExecutor(PhoneController controller) {
        this.controller = controller;
    }

    public ToolResult execute(String toolName, JSONObject args) {
        if (args == null) {
            args = new JSONObject();
        }
        if (!controller.getPrefs().isEnabled()) {
            return new ToolResult("手机操控功能已在设置中关闭，请提示用户在「设置 → 应用 → 手机操控」中开启。", null, true);
        }

        try {
            ToolResult raw;
            switch (toolName) {
                case "phone_apps":
                    raw = runApps(args);
                    break;
                case "phone_open":
                    raw = runOpen(args);
                    break;
                case "phone_intent":
                    raw = runIntent(args);
                    break;
                case "phone_screen":
                    raw = runScreen(args);
                    break;
                case "phone_tap":
                    raw = runTap(args);
                    break;
                case "phone_tap_xy":
                    raw = runTapXY(args);
                    break;
                case "phone_type":
                    raw = runType(args);
                    break;
                case "phone_scroll":
                    raw = runScroll(args);
                    break;
                case "phone_key":
                    raw = runKey(args);
                    break;
                case "phone_handoff":
                    raw = runHandoff(args);
                    break;
                default:
                    return new ToolResult("未知工具: " + toolName, null, true);
            }

            String interject = controller.drainInterjections();
            if (!interject.isEmpty()) {
                return new ToolResult(raw.text + "\n\n" + interject, raw.imageBase64Jpeg, raw.isError);
            }
            return raw;
        } catch (Throwable t) {
            return new ToolResult("执行 " + toolName + " 出错: " + t.getMessage(), null, true);
        }
    }

    private ToolResult requireAccessibility() {
        if (!controller.isAccessibilityConnected()) {
            if (controller.tryAutoEnableAccessibilitySync()) {
                return null;
            }
            return new ToolResult(
                    "无障碍服务尚未开启。请提示用户打开「设置 → 应用 → 手机操控」，开启「Antigravity 手机操控」无障碍服务（或点「用 Shizuku 一键开启无障碍」）。",
                    null, true);
        }
        return null;
    }

    private ToolResult runApps(JSONObject args) {
        String query = args.optString("query", "").trim().toLowerCase(Locale.ROOT);
        int limit = Math.max(10, Math.min(120, args.optInt("limit", 50)));
        Context ctx = controller.getAppContext();
        PackageManager pm = ctx.getPackageManager();
        Intent launcher = new Intent(Intent.ACTION_MAIN, null);
        launcher.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> list = pm.queryIntentActivities(launcher, 0);

        List<String[]> items = new ArrayList<>();
        for (ResolveInfo ri : list) {
            if (ri.activityInfo == null) continue;
            String pkg = ri.activityInfo.packageName;
            if ("com.agy".equals(pkg)) continue;
            CharSequence l = ri.loadLabel(pm);
            String label = l != null ? l.toString().trim() : pkg;
            if (!query.isEmpty()
                    && !label.toLowerCase(Locale.ROOT).contains(query)
                    && !pkg.toLowerCase(Locale.ROOT).contains(query)) {
                continue;
            }
            items.add(new String[]{label, pkg});
        }
        Collections.sort(items, new Comparator<String[]>() {
            @Override
            public int compare(String[] a, String[] b) {
                return a[0].compareToIgnoreCase(b[0]);
            }
        });

        StringBuilder sb = new StringBuilder();
        sb.append("已安装可启动应用 (").append(items.size()).append("):\n");
        int count = Math.min(limit, items.size());
        for (int i = 0; i < count; i++) {
            sb.append("- ").append(items.get(i)[0]).append(" | ").append(items.get(i)[1]).append("\n");
        }
        if (items.size() > count) {
            sb.append("… 还有 ").append(items.size() - count).append(" 个应用，可用 query 过滤。");
        }
        return new ToolResult(sb.toString().trim(), null, false);
    }

    private ToolResult runOpen(JSONObject args) {
        String target = args.optString("app", "").trim();
        if (target.isEmpty()) target = args.optString("package", "").trim();
        if (target.isEmpty()) {
            return new ToolResult("缺少参数 app（可填应用名或包名）", null, true);
        }
        String blocked = controller.beginToolStep("正在打开「" + target + "」…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        Context ctx = controller.getAppContext();
        PackageManager pm = ctx.getPackageManager();
        String pkg = resolvePackage(pm, target);
        if (pkg == null) {
            return new ToolResult("未找到应用「" + target + "」，请先调用 phone_apps 查询准确包名。", null, true);
        }
        if (ProtectedPages.isSelfPackage(pkg)) {
            return new ToolResult("无需通过 phone_open 打开 Antigravity 自身。", null, true);
        }

        Intent launch = pm.getLaunchIntentForPackage(pkg);
        if (launch == null) {
            return new ToolResult("应用 " + pkg + " 没有可启动的主界面。", null, true);
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        ctx.startActivity(launch);
        String label = UiTree.resolveAppLabel(ctx, pkg);
        controller.recordActionResult(pkg, label, "正在打开「" + label + "」…");
        sleepQuietly(650L);

        if (controller.isAccessibilityConnected()) {
            UiTree tree = captureAndStore();
            if (tree != null) {
                controller.recordActionResult(tree.packageName, tree.appLabel,
                        "已进入「" + tree.appLabel + "」，等待 AI 观察界面…");
                return new ToolResult("已打开 " + label + " (" + pkg + ")\n\n"
                        + tree.format(controller.getPrevFingerprints()), null, false);
            }
        }
        controller.recordActionResult(pkg, label, "已打开「" + label + "」，等待 AI 下一步…");
        return new ToolResult("已打开 " + label + " (" + pkg + ")", null, false);
    }

    private ToolResult runIntent(JSONObject args) {
        String uriStr = args.optString("uri", "").trim();
        if (uriStr.isEmpty()) {
            return new ToolResult("缺少参数 uri", null, true);
        }
        String blocked = controller.beginToolStep("正在跳转「" + shorten(uriStr, 18) + "」…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uriStr));
        String pkg = args.optString("package", "").trim();
        if (!pkg.isEmpty()) {
            intent.setPackage(pkg);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        controller.getAppContext().startActivity(intent);
        sleepQuietly(600L);
        UiTree after = controller.isAccessibilityConnected() ? captureAndStore() : null;
        if (after != null) {
            controller.recordActionResult(after.packageName, after.appLabel,
                    "已跳转到「" + after.appLabel + "」，等待 AI 查看界面…");
        } else {
            controller.recordActionResult(pkg, UiTree.resolveAppLabel(controller.getAppContext(), pkg),
                    "已完成页面跳转，等待 AI 下一步…");
        }
        return new ToolResult("已发起 Intent 跳转: " + uriStr, null, false);
    }

    private ToolResult runScreen(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        boolean includeShot = args.optBoolean("screenshot", false);
        boolean annotate = args.optBoolean("annotate", true);
        String blocked = controller.beginToolStep(
                includeShot ? "正在截取当前画面…" : "正在读取当前界面控件…", false);
        if (blocked != null) return new ToolResult(blocked, null, true);

        UiTree tree = captureAndStore();
        if (tree == null) {
            return new ToolResult("无法读取当前窗口元素树，请稍后重试。", null, true);
        }
        String formatted = tree.format(controller.getPrevFingerprints());
        controller.recordActionResult(tree.packageName, tree.appLabel,
                includeShot ? ("已截图「" + tree.appLabel + "」，等待 AI 识别画面…")
                            : ("已读取「" + tree.appLabel + "」界面，等待 AI 决策…"));

        if (!includeShot) {
            return new ToolResult(formatted, null, false);
        }
        ScreenShooter.ShotResult shot = ScreenShooter.capture(
                controller.getService(), controller.getOverlay(), tree, annotate);
        if (shot.base64Jpeg != null) {
            return new ToolResult(formatted + "\n\n(已附带当前界面截图)", shot.base64Jpeg, false);
        }
        return new ToolResult(formatted + "\n\n(截图未获取: " + shot.error + ")", null, false);
    }

    private ToolResult runTap(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        int index = args.optInt("index", -1);
        if (index <= 0) {
            return new ToolResult("缺少有效的元素编号 index（请先调用 phone_screen 获取 [编号]）", null, true);
        }
        boolean longPress = args.optBoolean("long_press", false);
        boolean doubleTap = args.optBoolean("double_tap", false);

        UiTree tree = controller.getLatestTree();
        if (tree == null) {
            tree = captureAndStore();
        }
        if (tree == null) {
            return new ToolResult("当前无可用屏幕快照，请先调用 phone_screen。", null, true);
        }
        UiTree.UiNode node = tree.findByIndex(index);
        if (node == null) {
            return new ToolResult("编号 [" + index + "] 不在当前界面中，请重新调用 phone_screen 刷新。", null, true);
        }

        String op = longPress ? "长按" : (doubleTap ? "双击" : "点击");
        String targetName = shorten(node.label.isEmpty() ? node.role : node.label, 14);
        String desc = op + " [" + index + "] " + targetName;
        String blocked = controller.beginToolStep("正在" + op + "「" + targetName + "」…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        SafetyGate.Decision dec = controller.getSafetyGate().evaluateAndAwait(
                controller, tree.packageName, tree.appLabel, tree.summaryText,
                desc, node.label, node.password, node.sensitiveWord);
        if (dec == SafetyGate.Decision.STOP) {
            controller.stopTask("用户在确认卡片中停止了任务");
            return new ToolResult("用户已停止手机操控任务。", null, true);
        }
        if (dec == SafetyGate.Decision.DENY) {
            controller.recordActionResult(tree.packageName, tree.appLabel, "已跳过敏感操作，等待 AI 调整方案…");
            return new ToolResult("用户拒绝了操作「" + desc + "」，请调整方案或询问用户。", null, false);
        }

        boolean ok = Actuator.clickNode(controller.getService(), node, longPress, doubleTap);
        sleepQuietly(380L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : tree.packageName,
                after != null ? after.appLabel : tree.appLabel,
                (ok ? "已" + op + "「" + targetName + "」" : op + "「" + targetName + "」失败") + "，等待 AI 观察变化…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult((ok ? "已执行: " : "尝试执行失败: ") + desc + screenTxt, null, !ok);
    }

    private ToolResult runTapXY(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        if (!args.has("x") || !args.has("y")) {
            return new ToolResult("缺少坐标参数 x, y", null, true);
        }
        AccessibilityService svc = controller.getService();
        DisplayMetrics dm = svc.getResources().getDisplayMetrics();
        boolean normalized = args.optBoolean("normalized", false);
        int x = normalized
                ? Math.round((float) args.optDouble("x", 0) / 1000f * dm.widthPixels)
                : args.optInt("x", 0);
        int y = normalized
                ? Math.round((float) args.optDouble("y", 0) / 1000f * dm.heightPixels)
                : args.optInt("y", 0);
        boolean longPress = args.optBoolean("long_press", false);

        String op = longPress ? "长按坐标" : "点击坐标";
        String desc = op + " (" + x + "," + y + ")";
        String blocked = controller.beginToolStep("正在" + desc + "…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        UiTree tree = captureAndStore();
        String pkg = tree != null ? tree.packageName : "";
        String appLabel = tree != null ? tree.appLabel : "当前应用";
        String summary = tree != null ? tree.summaryText : "";
        SafetyGate.Decision dec = controller.getSafetyGate().evaluateAndAwait(
                controller, pkg, appLabel, summary, desc, "", false, null);
        if (dec == SafetyGate.Decision.STOP) {
            controller.stopTask("用户停止了任务");
            return new ToolResult("用户已停止手机操控任务。", null, true);
        }
        if (dec == SafetyGate.Decision.DENY) {
            controller.recordActionResult(pkg, appLabel, "已拒绝坐标点击，等待 AI 调整…");
            return new ToolResult("用户拒绝了操作「" + desc + "」。", null, false);
        }

        boolean ok = Actuator.dispatchTap(svc, x, y, longPress);
        sleepQuietly(380L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : pkg,
                after != null ? after.appLabel : appLabel,
                (ok ? "已" + op + " (" + x + "," + y + ")" : "坐标点击失败") + "，等待 AI 查看变化…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult((ok ? "已执行: " : "坐标点击失败: ") + desc + screenTxt, null, !ok);
    }

    private ToolResult runType(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        int index = args.optInt("index", -1);
        String text = args.optString("text", "");
        boolean clear = args.optBoolean("clear", true);
        if (index <= 0) {
            return new ToolResult("缺少输入框编号 index", null, true);
        }
        UiTree tree = controller.getLatestTree();
        if (tree == null) tree = captureAndStore();
        if (tree == null) {
            return new ToolResult("无当前屏幕快照，请先调用 phone_screen。", null, true);
        }
        UiTree.UiNode node = tree.findByIndex(index);
        if (node == null) {
            return new ToolResult("输入框编号 [" + index + "] 不存在，请重新调用 phone_screen。", null, true);
        }

        String preview = node.password ? "••••" : shorten(text, 14);
        String fieldName = shorten(node.label.isEmpty() ? "输入框" : node.label, 10);
        String desc = "在「" + fieldName + "」输入 \"" + preview + "\"";
        String blocked = controller.beginToolStep("正在" + desc + "…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        SafetyGate.Decision dec = controller.getSafetyGate().evaluateAndAwait(
                controller, tree.packageName, tree.appLabel, tree.summaryText,
                desc, node.label, node.password, node.sensitiveWord);
        if (dec == SafetyGate.Decision.STOP) {
            controller.stopTask("用户停止了任务");
            return new ToolResult("用户已停止手机操控任务。", null, true);
        }
        if (dec == SafetyGate.Decision.DENY) {
            controller.recordActionResult(tree.packageName, tree.appLabel, "已取消文本输入，等待 AI 调整…");
            return new ToolResult("用户拒绝了输入操作。", null, false);
        }

        boolean ok = Actuator.typeText(controller.getService(), node, text, clear);
        sleepQuietly(300L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : tree.packageName,
                after != null ? after.appLabel : tree.appLabel,
                (ok ? "已输入内容到「" + fieldName + "」" : "输入文本失败") + "，等待 AI 下一步…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult((ok ? "已完成输入: " : "输入失败: ") + desc + screenTxt, null, !ok);
    }

    private ToolResult runScroll(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        String dir = args.optString("direction", "down");
        int index = args.optInt("index", -1);
        float amount = (float) args.optDouble("amount", 0.55);

        String dirCn = translateDir(dir);
        String desc = "向" + dirCn + "滚动";
        String blocked = controller.beginToolStep("正在向" + dirCn + "滑动页面…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        UiTree tree = controller.getLatestTree();
        UiTree.UiNode target = (tree != null && index > 0) ? tree.findByIndex(index) : null;
        boolean ok = Actuator.scroll(controller.getService(), target, dir, amount);
        sleepQuietly(420L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : (tree != null ? tree.packageName : ""),
                after != null ? after.appLabel : (tree != null ? tree.appLabel : ""),
                (ok ? "已向" + dirCn + "滑动屏幕" : "滑动未生效") + "，等待 AI 查看内容…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult((ok ? "已执行: " : "滚动失败: ") + desc + screenTxt, null, !ok);
    }

    private ToolResult runKey(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        String key = args.optString("key", "").trim();
        if (key.isEmpty()) {
            return new ToolResult("缺少参数 key（可选: back, home, recents, notifications）", null, true);
        }
        String keyCn = translateKey(key);
        String desc = "按" + keyCn;
        String blocked = controller.beginToolStep("正在按" + keyCn + "…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        boolean ok = Actuator.globalKey(controller.getService(), key);
        sleepQuietly(420L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : "",
                after != null ? after.appLabel : "",
                (ok ? "已按" + keyCn : "按键执行失败") + "，等待 AI 下一步…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult((ok ? "已执行: " : "按键失败: ") + desc + screenTxt, null, !ok);
    }

    private ToolResult runHandoff(JSONObject args) {
        ToolResult err = requireAccessibility();
        if (err != null) return err;

        String reason = args.optString("reason", "请手动完成当前步骤（如登录、验证码或支付）后点击继续");
        String blocked = controller.beginToolStep("需要你手动处理当前步骤…", true);
        if (blocked != null) return new ToolResult(blocked, null, true);

        UiTree tree = captureAndStore();
        String pkg = tree != null ? tree.packageName : "";
        String appLabel = tree != null ? tree.appLabel : "当前应用";

        SafetyGate.Decision dec = controller.getSafetyGate().awaitHandoff(controller, reason, pkg, appLabel);
        if (dec == SafetyGate.Decision.STOP) {
            controller.stopTask("用户在接管阶段停止了任务");
            return new ToolResult("用户已停止任务。", null, true);
        }
        sleepQuietly(350L);
        UiTree after = captureAndStore();
        controller.recordActionResult(
                after != null ? after.packageName : pkg,
                after != null ? after.appLabel : appLabel,
                "你已完成操作，AI 正在继续读取界面…");
        String screenTxt = after != null ? "\n\n" + after.format(controller.getPrevFingerprints()) : "";
        return new ToolResult("用户已完成手动操作并交回控制权。" + screenTxt, null, false);
    }

    private UiTree captureAndStore() {
        AccessibilityService svc = controller.getService();
        if (svc == null) return null;
        UiTree tree = UiTree.capture(svc);
        controller.updateLatestTree(tree);
        return tree;
    }

    private static String resolvePackage(PackageManager pm, String query) {
        // Direct package match
        if (query.contains(".") && !query.contains(" ")) {
            if (pm.getLaunchIntentForPackage(query) != null) {
                return query;
            }
        }
        String qLower = query.toLowerCase(Locale.ROOT);
        Intent launcher = new Intent(Intent.ACTION_MAIN, null);
        launcher.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> list = pm.queryIntentActivities(launcher, 0);
        String partialMatch = null;
        for (ResolveInfo ri : list) {
            if (ri.activityInfo == null) continue;
            String pkg = ri.activityInfo.packageName;
            CharSequence l = ri.loadLabel(pm);
            String label = l != null ? l.toString().trim() : "";
            if (label.equalsIgnoreCase(query) || pkg.equalsIgnoreCase(query)) {
                return pkg;
            }
            if (partialMatch == null
                    && (label.toLowerCase(Locale.ROOT).contains(qLower)
                    || pkg.toLowerCase(Locale.ROOT).contains(qLower))) {
                partialMatch = pkg;
            }
        }
        return partialMatch;
    }

    private static String translateDir(String dir) {
        String d = dir == null ? "down" : dir.toLowerCase(Locale.ROOT);
        if ("up".equals(d)) return "上";
        if ("left".equals(d)) return "左";
        if ("right".equals(d)) return "右";
        return "下";
    }

    private static String translateKey(String key) {
        String k = key == null ? "" : key.toLowerCase(Locale.ROOT);
        if ("back".equals(k)) return "返回键";
        if ("home".equals(k)) return "桌面键";
        if ("recents".equals(k)) return "多任务键";
        if ("notifications".equals(k)) return "通知栏";
        if ("quick_settings".equals(k)) return "快捷设置";
        return "按键 " + key;
    }

    private static String shorten(String s, int maxLen) {
        if (s == null) return "";
        String clean = s.replace('\n', ' ').trim();
        if (clean.length() <= maxLen) return clean;
        return clean.substring(0, Math.max(1, maxLen - 1)) + "…";
    }

    private static void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /**
     * Returns the 100% fixed, deterministic MCP tools/list array so the model's
     * Prompt KV cache is NEVER invalidated by runtime permission changes.
     */
    public static JSONArray buildFixedToolSchemas() {
        JSONArray tools = new JSONArray();
        try {
            tools.put(toolSchema("phone_apps",
                    "List installed launchable Android apps (name + package). Use query to filter.",
                    props(
                            prop("query", "string", "Optional keyword to filter app name or package"),
                            prop("limit", "integer", "Max results (default 50)")
                    ), null));

            tools.put(toolSchema("phone_open",
                    "Launch an Android app by app name or package name and return the new screen UI tree.",
                    props(
                            prop("app", "string", "App display name (e.g. 微信, 设置) or Android package name")
                    ), new String[]{"app"}));

            tools.put(toolSchema("phone_intent",
                    "Open a deep link or URI via Android ACTION_VIEW intent.",
                    props(
                            prop("uri", "string", "Target URI / deep link"),
                            prop("package", "string", "Optional target package name")
                    ), new String[]{"uri"}));

            tools.put(toolSchema("phone_screen",
                    "Read the current foreground screen UI tree with numbered interactive elements [1], [2]... Optionally capture a compressed JPEG screenshot.",
                    props(
                            prop("screenshot", "boolean", "If true, attach a compressed JPEG screenshot (Android 11+)"),
                            prop("annotate", "boolean", "If true and screenshot=true, draw numbered boxes on elements (default true)")
                    ), null));

            tools.put(toolSchema("phone_tap",
                    "Tap, double-tap, or long-press an element by its [index] from the latest phone_screen output.",
                    props(
                            prop("index", "integer", "1-based element index from phone_screen"),
                            prop("long_press", "boolean", "Long press instead of tap"),
                            prop("double_tap", "boolean", "Double tap instead of single tap")
                    ), new String[]{"index"}));

            tools.put(toolSchema("phone_tap_xy",
                    "Tap or long-press raw pixel coordinates (or normalized 0..1000 coordinates) when an element is not in the accessibility tree.",
                    props(
                            prop("x", "number", "X coordinate"),
                            prop("y", "number", "Y coordinate"),
                            prop("normalized", "boolean", "If true, x/y are in 0..1000 screen ratio"),
                            prop("long_press", "boolean", "Long press instead of tap")
                    ), new String[]{"x", "y"}));

            tools.put(toolSchema("phone_type",
                    "Type text into an editable field identified by its [index] from phone_screen.",
                    props(
                            prop("index", "integer", "1-based input element index"),
                            prop("text", "string", "Text to enter"),
                            prop("clear", "boolean", "Replace existing text (default true)")
                    ), new String[]{"index", "text"}));

            tools.put(toolSchema("phone_scroll",
                    "Scroll the screen or a scrollable container in the given direction.",
                    props(
                            prop("direction", "string", "Scroll direction: down, up, left, or right"),
                            prop("index", "integer", "Optional scrollable element index"),
                            prop("amount", "number", "Scroll distance fraction 0.2..0.85 (default 0.55)")
                    ), new String[]{"direction"}));

            tools.put(toolSchema("phone_key",
                    "Press a global Android navigation key: back, home, recents, notifications, quick_settings.",
                    props(
                            prop("key", "string", "One of: back, home, recents, notifications, quick_settings")
                    ), new String[]{"key"}));

            tools.put(toolSchema("phone_handoff",
                    "Pause automation and ask the user to manually complete a step (login, captcha, 2FA, payment), then resume when they tap continue.",
                    props(
                            prop("reason", "string", "Clear explanation shown on the floating card")
                    ), new String[]{"reason"}));
        } catch (Exception ignored) {
        }
        return tools;
    }

    private static JSONObject toolSchema(String name, String description, JSONObject properties, String[] required) throws Exception {
        JSONObject schema = new JSONObject();
        schema.put("type", "object");
        schema.put("properties", properties);
        if (required != null && required.length > 0) {
            JSONArray req = new JSONArray();
            for (String r : required) req.put(r);
            schema.put("required", req);
        }
        JSONObject tool = new JSONObject();
        tool.put("name", name);
        tool.put("description", description);
        tool.put("inputSchema", schema);
        return tool;
    }

    private static JSONObject props(Object[]... entries) throws Exception {
        JSONObject obj = new JSONObject();
        for (Object[] e : entries) {
            obj.put((String) e[0], e[1]);
        }
        return obj;
    }

    private static Object[] prop(String name, String type, String desc) throws Exception {
        JSONObject p = new JSONObject();
        p.put("type", type);
        p.put("description", desc);
        return new Object[]{name, p};
    }
}
