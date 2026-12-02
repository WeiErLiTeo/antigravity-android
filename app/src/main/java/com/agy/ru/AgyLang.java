package com.agy.ru;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;
import android.webkit.JavascriptInterface;

import com.agy.util.AtomicFileWriter;
import com.agy.util.IoUtil;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.Locale;

public final class AgyLang {
    private static final String TAG = "AgyLang";
    private static final String PREFS = "agy_prefs";
    private static final String KEY_LANG = "ui_lang";
    private static final String RULE_FILENAME = "agy_zh_thinking_dispatch.md";
    private static final String MARKER_START = "<!-- AGY_ZH_LANG_RULE_START -->";
    private static final String MARKER_END = "<!-- AGY_ZH_LANG_RULE_END -->";

    private static final String ZH_RULE_BODY =
            "## 中文思考与多模型派发语言规范\n"
            + "当用户使用中文交流时，除代码标识符、文件路径、命令、专有名词与协议字段名外，必须遵守：\n"
            + "1. **内部思考（Thinking / Thought）**：尽量全程使用**简体中文**进行推理与步骤总结。\n"
            + "2. **调用与派发其他模型**：调用 `invoke_subagent`、编排器派发执行模型（Executor）或创建子代理时，传入的任务提示词（prompt / description / goal）和上下文摘要必须使用**简体中文**，并明确要求子模型同样使用简体中文思考与汇报。\n"
            + "3. **蜂群（Swarm）协作内容**：在蜂群中通过 `post_message` 分配任务、更新 `plan.json` / `view.json`、撰写目标（Goal）、任务线（Threads）、进度说明与成员汇报时，统一使用**简体中文**（`@成员名`、路径与代码除外）。\n";

    private static final String ZH_RULE_FILE_CONTENT =
            "---\n"
            + "trigger: always_on\n"
            + "description: 中文思考与多模型任务派发语言规范\n"
            + "---\n\n"
            + ZH_RULE_BODY;

    private final Context ctx;

    public AgyLang(Context context) {
        this.ctx = context.getApplicationContext();
    }

    @JavascriptInterface
    public String getLang() {
        String m = com.agy.i18n.AppLanguageManager.getMode(ctx);
        if ("auto".equals(m)) return "system";
        if ("zh-cn".equals(m)) return "zh";
        return m;
    }

    @JavascriptInterface
    public void setLang(String lang) {
        String m = (lang == null || lang.trim().isEmpty() || "system".equalsIgnoreCase(lang.trim()))
                ? "auto"
                : lang.trim();
        com.agy.i18n.AppLanguageManager.setMode(ctx, m);
    }

    @JavascriptInterface
    public String systemLang() {
        try {
            Locale l = Locale.getDefault();
            if (l != null) {
                return l.toLanguageTag();
            }
        } catch (Throwable ignored) {
        }
        return "en";
    }

    public static boolean isChineseUi(Context context) {
        return com.agy.i18n.AppLanguageManager.isChineseUi(context);
    }

    /**
     * Syncs the managed Simplified Chinese thinking & multi-model dispatch rule
     * into ~/.gemini/config/rules/agy_zh_thinking_dispatch.md and a delimited block
     * in AGENTS.md when Chinese UI is active, without overwriting user edits.
     */
    public static void syncLanguageRules(Context context) {
        if (context == null) {
            return;
        }
        try {
            Context appCtx = context.getApplicationContext();
            File configDir = new File(appCtx.getFilesDir(), ".gemini/config");
            if (!configDir.isDirectory() && !configDir.mkdirs()) {
                return;
            }
            boolean zh = isChineseUi(appCtx);

            // 1. Managed standalone rule file under ~/.gemini/config/rules/
            File rulesDir = new File(configDir, "rules");
            File ruleFile = new File(rulesDir, RULE_FILENAME);
            if (zh) {
                if (rulesDir.isDirectory() || rulesDir.mkdirs()) {
                    String cur = readFileUtf8(ruleFile);
                    if (!ZH_RULE_FILE_CONTENT.equals(cur)) {
                        AtomicFileWriter.writeText(ruleFile, ZH_RULE_FILE_CONTENT);
                    }
                }
            } else if (ruleFile.isFile()) {
                ruleFile.delete();
            }

            // 2. Non-destructive delimited block inside ~/.gemini/config/AGENTS.md
            File agentsMd = new File(configDir, "AGENTS.md");
            if (agentsMd.isFile()) {
                String existing = readFileUtf8(agentsMd);
                if (existing != null) {
                    String stripped = stripManagedBlock(existing);
                    String desired;
                    if (zh) {
                        String sep = stripped.endsWith("\n\n") ? "" : (stripped.endsWith("\n") ? "\n" : "\n\n");
                        desired = stripped + sep + MARKER_START + "\n" + ZH_RULE_BODY + MARKER_END + "\n";
                    } else {
                        desired = stripped.endsWith("\n") || stripped.isEmpty() ? stripped : stripped + "\n";
                    }
                    if (!desired.equals(existing)) {
                        AtomicFileWriter.writeText(agentsMd, desired);
                    }
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "syncLanguageRules failed: " + t.getMessage());
        }
    }

    private static String stripManagedBlock(String text) {
        int s = text.indexOf(MARKER_START);
        if (s < 0) return text;
        int e = text.indexOf(MARKER_END, s + MARKER_START.length());
        if (e < 0) return text;
        int endPos = e + MARKER_END.length();
        while (endPos < text.length() && (text.charAt(endPos) == '\r' || text.charAt(endPos) == '\n')) {
            endPos++;
        }
        String before = text.substring(0, s);
        while (before.endsWith("\n\n\n")) {
            before = before.substring(0, before.length() - 1);
        }
        String after = text.substring(endPos);
        if (after.isEmpty()) {
            return before.replaceAll("\\s+$", "") + "\n";
        }
        return before + after;
    }

    private static String readFileUtf8(File file) {
        if (file == null || !file.isFile()) return null;
        try (InputStream in = new FileInputStream(file)) {
            return IoUtil.readAll(in, "UTF-8");
        } catch (Throwable ignored) {
            return null;
        }
    }
}
