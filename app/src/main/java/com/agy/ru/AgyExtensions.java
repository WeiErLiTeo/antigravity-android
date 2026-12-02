package com.agy.ru;

import android.content.Context;
import android.util.Log;
import android.webkit.JavascriptInterface;

import com.agy.util.AtomicFileWriter;
import com.agy.util.IoUtil;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Comparator;
import java.util.regex.Pattern;

/**
 * Native bridge for Antigravity Android UI Extension Plugins ($HOME/extensions/).
 * Scans external plugin folders, seeds PLUGIN_DEV_GUIDE.md, and allows safe
 * install/remove operations from Settings -> Extensions.
 */
public final class AgyExtensions {

    private static final String TAG = "AgyExtensions";
    private static final String GUIDE_ASSET = "web/extensions/PLUGIN_DEV_GUIDE.md";
    private static final String GUIDE_FILENAME = "PLUGIN_DEV_GUIDE.md";
    private static final Pattern SAFE_ID = Pattern.compile("^[a-z0-9][a-z0-9._-]{1,63}$");

    private final Context appContext;

    public AgyExtensions(Context context) {
        this.appContext = context.getApplicationContext();
    }

    public static File getExtensionsRoot(Context context) {
        File dir = new File(context.getFilesDir(), "extensions");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return dir;
    }

    /** Seeds or refreshes PLUGIN_DEV_GUIDE.md inside $HOME/extensions/ on boot. */
    public static void seedDevGuide(Context context) {
        try {
            File dir = getExtensionsRoot(context);
            File guideFile = new File(dir, GUIDE_FILENAME);
            try (InputStream in = context.getAssets().open(GUIDE_ASSET)) {
                String bundled = IoUtil.readAll(in, "UTF-8");
                if (bundled != null && !bundled.isEmpty()) {
                    String current = "";
                    if (guideFile.isFile()) {
                        try (InputStream curIn = new FileInputStream(guideFile)) {
                            current = IoUtil.readAll(curIn, "UTF-8");
                        } catch (Throwable ignored) {
                        }
                    }
                    if (!bundled.equals(current)) {
                        AtomicFileWriter.writeText(guideFile, bundled);
                    }
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "seedDevGuide skipped: " + t.getMessage());
        }
    }

    @JavascriptInterface
    public String getExtensionsDir() {
        return getExtensionsRoot(appContext).getAbsolutePath();
    }

    @JavascriptInterface
    public String getGuidePath() {
        seedDevGuide(appContext);
        return new File(getExtensionsRoot(appContext), GUIDE_FILENAME).getAbsolutePath();
    }

    @JavascriptInterface
    public String readGuide() {
        seedDevGuide(appContext);
        File guideFile = new File(getExtensionsRoot(appContext), GUIDE_FILENAME);
        if (guideFile.isFile()) {
            try (InputStream in = new FileInputStream(guideFile)) {
                return IoUtil.readAll(in, "UTF-8");
            } catch (Throwable ignored) {
            }
        }
        try (InputStream in = appContext.getAssets().open(GUIDE_ASSET)) {
            return IoUtil.readAll(in, "UTF-8");
        } catch (Throwable t) {
            Log.w(TAG, "readGuide failed: " + t.getMessage());
            return "";
        }
    }

    @JavascriptInterface
    public String listExternal() {
        JSONArray out = new JSONArray();
        try {
            File root = getExtensionsRoot(appContext);
            File[] children = root.listFiles();
            if (children == null) {
                return out.toString();
            }
            Arrays.sort(children, new Comparator<File>() {
                @Override
                public int compare(File a, File b) {
                    return a.getName().compareToIgnoreCase(b.getName());
                }
            });
            for (File dir : children) {
                if (!dir.isDirectory()) continue;
                String folderName = dir.getName();
                if (!SAFE_ID.matcher(folderName).matches()) continue;
                File manifestFile = new File(dir, "manifest.json");
                if (!manifestFile.isFile()) continue;
                try (InputStream in = new FileInputStream(manifestFile)) {
                    String raw = IoUtil.readAll(in, "UTF-8");
                    JSONObject m = new JSONObject(raw);
                    String id = m.optString("id", folderName).trim();
                    if (!SAFE_ID.matcher(id).matches()) id = folderName;
                    String entry = sanitizeRelPath(m.optString("entry", "index.js"));
                    if (entry == null || !new File(dir, entry).isFile()) {
                        continue;
                    }
                    String style = sanitizeRelPath(m.optString("style", ""));
                    if (style != null && !new File(dir, style).isFile()) {
                        style = null;
                    }
                    JSONObject item = new JSONObject();
                    item.put("id", id);
                    item.put("folder", folderName);
                    item.put("name", m.optString("name", id));
                    item.put("version", m.optString("version", "1.0.0"));
                    item.put("author", m.optString("author", ""));
                    item.put("description", m.optString("description", ""));
                    item.put("entry", entry);
                    item.put("entryUrl", "/user-extensions/" + folderName + "/" + entry);
                    if (style != null) {
                        item.put("style", style);
                        item.put("styleUrl", "/user-extensions/" + folderName + "/" + style);
                    }
                    item.put("defaultEnabled", m.optBoolean("defaultEnabled", true));
                    JSONArray caps = m.optJSONArray("capabilities");
                    item.put("capabilities", caps != null ? caps : new JSONArray());
                    item.put("dir", dir.getAbsolutePath());
                    out.put(item);
                } catch (Throwable e) {
                    Log.w(TAG, "skip invalid extension " + folderName + ": " + e.getMessage());
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "listExternal failed: " + t.getMessage());
        }
        return out.toString();
    }

    @JavascriptInterface
    public String installInline(String id, String name, String version, String description,
                                String scriptCode, String cssCode) {
        JSONObject res = new JSONObject();
        try {
            String cleanId = id == null ? "" : id.trim().toLowerCase();
            if (!SAFE_ID.matcher(cleanId).matches()) {
                res.put("ok", false);
                res.put("error", "插件 ID 需为 2-64 位小写字母、数字、-、_ 或 .");
                return res.toString();
            }
            if (scriptCode == null || scriptCode.trim().isEmpty()) {
                res.put("ok", false);
                res.put("error", "插件 JS 代码不能为空");
                return res.toString();
            }
            File root = getExtensionsRoot(appContext);
            File targetDir = new File(root, cleanId);
            if (!isSafeChild(root, targetDir)) {
                res.put("ok", false);
                res.put("error", "非法插件路径");
                return res.toString();
            }
            if (!targetDir.exists() && !targetDir.mkdirs()) {
                res.put("ok", false);
                res.put("error", "无法创建插件目录");
                return res.toString();
            }
            JSONObject manifest = new JSONObject();
            manifest.put("id", cleanId);
            manifest.put("name", (name == null || name.trim().isEmpty()) ? cleanId : name.trim());
            manifest.put("version", (version == null || version.trim().isEmpty()) ? "1.0.0" : version.trim());
            manifest.put("author", "User");
            manifest.put("description", description == null ? "" : description.trim());
            manifest.put("entry", "index.js");
            boolean hasCss = cssCode != null && !cssCode.trim().isEmpty();
            if (hasCss) {
                manifest.put("style", "style.css");
            }
            manifest.put("defaultEnabled", true);
            JSONArray caps = new JSONArray();
            caps.put("custom");
            manifest.put("capabilities", caps);

            AtomicFileWriter.writeText(new File(targetDir, "manifest.json"), manifest.toString(2) + "\n");
            AtomicFileWriter.writeText(new File(targetDir, "index.js"), scriptCode);
            File cssFile = new File(targetDir, "style.css");
            if (hasCss) {
                AtomicFileWriter.writeText(cssFile, cssCode);
            } else if (cssFile.exists()) {
                cssFile.delete();
            }

            res.put("ok", true);
            res.put("id", cleanId);
            res.put("dir", targetDir.getAbsolutePath());
        } catch (Throwable t) {
            try {
                res.put("ok", false);
                res.put("error", t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName());
            } catch (Throwable ignored) {
            }
        }
        return res.toString();
    }

    @JavascriptInterface
    public boolean removeExternal(String folder) {
        try {
            if (folder == null || !SAFE_ID.matcher(folder.trim()).matches()) {
                return false;
            }
            File root = getExtensionsRoot(appContext);
            File target = new File(root, folder.trim());
            if (!isSafeChild(root, target) || !target.isDirectory()) {
                return false;
            }
            deleteRecursive(target);
            return !target.exists();
        } catch (Throwable t) {
            Log.w(TAG, "removeExternal failed: " + t.getMessage());
            return false;
        }
    }

    private static String sanitizeRelPath(String rel) {
        if (rel == null) return null;
        String s = rel.trim().replace('\\', '/');
        while (s.startsWith("/")) s = s.substring(1);
        if (s.isEmpty() || s.contains("..") || s.endsWith("/")) return null;
        return s;
    }

    private static boolean isSafeChild(File root, File child) {
        try {
            String r = root.getCanonicalPath();
            String c = child.getCanonicalPath();
            return c.startsWith(r + File.separator);
        } catch (Throwable t) {
            return false;
        }
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        File[] list = f.listFiles();
        if (list != null) {
            for (File c : list) deleteRecursive(c);
        }
        f.delete();
    }
}
