package com.agy.phone;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Rect;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Captures and formats the current foreground Accessibility UI tree into a
 * compact, numbered representation (dsh-Go style) with diff markers (+),
 * sensitive action badges (⚠), password masking, and zone grouping.
 */
public final class UiTree {

    private static final int MAX_NODES = 120;
    private static final int MAX_TEXT_LINES = 60;
    private static final int MAX_CHAR_BUDGET = 3000;

    public static final class UiNode {
        public final int index;
        public final String role;
        public final String label;
        public final String viewId;
        public final Rect bounds;
        public final boolean clickable;
        public final boolean editable;
        public final boolean scrollable;
        public final boolean checkable;
        public final boolean checked;
        public final boolean password;
        public final String sensitiveWord;
        public final String fingerprint;
        public final AccessibilityNodeInfo node;

        UiNode(int index, String role, String label, String viewId, Rect bounds,
               boolean clickable, boolean editable, boolean scrollable,
               boolean checkable, boolean checked, boolean password,
               String sensitiveWord, String fingerprint, AccessibilityNodeInfo node) {
            this.index = index;
            this.role = role;
            this.label = label;
            this.viewId = viewId;
            this.bounds = bounds;
            this.clickable = clickable;
            this.editable = editable;
            this.scrollable = scrollable;
            this.checkable = checkable;
            this.checked = checked;
            this.password = password;
            this.sensitiveWord = sensitiveWord;
            this.fingerprint = fingerprint;
            this.node = node;
        }
    }

    public final String packageName;
    public final String appLabel;
    public final int screenWidth;
    public final int screenHeight;
    public final List<UiNode> nodes;
    public final List<String> plainTexts;
    public final Set<String> fingerprints;
    public final String summaryText;

    private UiTree(String packageName, String appLabel, int screenWidth, int screenHeight,
                   List<UiNode> nodes, List<String> plainTexts, Set<String> fingerprints,
                   String summaryText) {
        this.packageName = packageName;
        this.appLabel = appLabel;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;
        this.nodes = nodes;
        this.plainTexts = plainTexts;
        this.fingerprints = fingerprints;
        this.summaryText = summaryText;
    }

    public UiNode findByIndex(int index) {
        for (UiNode n : nodes) {
            if (n.index == index) {
                return n;
            }
        }
        return null;
    }

    public void recycle() {
        for (UiNode n : nodes) {
            try {
                if (n.node != null) {
                    n.node.recycle();
                }
            } catch (Throwable ignored) {
            }
        }
    }

    public static UiTree capture(AccessibilityService service) {
        DisplayMetrics dm = service.getResources().getDisplayMetrics();
        int sw = Math.max(1, dm.widthPixels);
        int sh = Math.max(1, dm.heightPixels);

        AccessibilityNodeInfo root = findTargetRoot(service);
        if (root == null) {
            return new UiTree("", "未知应用", sw, sh,
                    Collections.<UiNode>emptyList(),
                    Collections.<String>emptyList(),
                    Collections.<String>emptySet(),
                    "");
        }

        String pkg = root.getPackageName() != null ? root.getPackageName().toString() : "";
        String appLabel = resolveAppLabel(service, pkg);

        List<RawCandidate> rawInteractive = new ArrayList<>();
        List<String> rawTexts = new ArrayList<>();
        Set<String> seenText = new HashSet<>();
        StringBuilder summaryBuf = new StringBuilder();

        walk(root, sw, sh, 0, false, rawInteractive, rawTexts, seenText, summaryBuf);

        Collections.sort(rawInteractive, new Comparator<RawCandidate>() {
            @Override
            public int compare(RawCandidate a, RawCandidate b) {
                int dy = a.bounds.top - b.bounds.top;
                if (Math.abs(dy) > 24) {
                    return dy;
                }
                return a.bounds.left - b.bounds.left;
            }
        });

        List<UiNode> nodes = new ArrayList<>();
        Set<String> fps = new HashSet<>();
        int idx = 1;
        for (RawCandidate c : rawInteractive) {
            if (nodes.size() >= MAX_NODES) {
                try {
                    c.node.recycle();
                } catch (Throwable ignored) {
                }
                continue;
            }
            String sensitive = c.password ? "密码" : SensitiveWords.match(c.label);
            String fp = c.role + "|" + c.viewId + "|" + c.label + "|" + (c.bounds.centerX() / 40) + "," + (c.bounds.centerY() / 40);
            fps.add(fp);
            nodes.add(new UiNode(
                    idx++, c.role, c.label, c.viewId, c.bounds,
                    c.clickable, c.editable, c.scrollable, c.checkable, c.checked,
                    c.password, sensitive, fp, c.node));
        }

        try {
            root.recycle();
        } catch (Throwable ignored) {
        }

        return new UiTree(pkg, appLabel, sw, sh, nodes, rawTexts, fps, summaryBuf.toString());
    }

    public String format(Set<String> prevFingerprints) {
        StringBuilder sb = new StringBuilder();
        sb.append("应用: ").append(appLabel);
        if (!packageName.isEmpty()) {
            sb.append(" (").append(packageName).append(")");
        }
        sb.append(" · 屏幕 ").append(screenWidth).append("x").append(screenHeight).append("\n");

        if (nodes.isEmpty() && plainTexts.isEmpty()) {
            sb.append("(当前界面未读取到可读节点，可能是自定义画布/游戏/WebView，可尝试 screenshot=true 查看截图)");
            return sb.toString();
        }

        int topCut = (int) (screenHeight * 0.16f);
        int bottomCut = (int) (screenHeight * 0.84f);

        List<UiNode> top = new ArrayList<>();
        List<UiNode> mid = new ArrayList<>();
        List<UiNode> bot = new ArrayList<>();
        for (UiNode n : nodes) {
            int cy = n.bounds.centerY();
            if (cy <= topCut) {
                top.add(n);
            } else if (cy >= bottomCut) {
                bot.add(n);
            } else {
                mid.add(n);
            }
        }

        appendZone(sb, "顶部", top, prevFingerprints);
        appendZone(sb, "中部", mid, prevFingerprints);
        appendZone(sb, "底部", bot, prevFingerprints);

        if (!plainTexts.isEmpty() && sb.length() < MAX_CHAR_BUDGET - 120) {
            sb.append("\n[页面文本]\n");
            int added = 0;
            for (String t : plainTexts) {
                if (added >= MAX_TEXT_LINES || sb.length() + t.length() + 4 > MAX_CHAR_BUDGET) {
                    break;
                }
                sb.append("· ").append(t).append("\n");
                added++;
            }
        }

        if (sb.length() > MAX_CHAR_BUDGET) {
            sb.setLength(MAX_CHAR_BUDGET);
            sb.append("\n…(已截断)");
        }
        return sb.toString().trim();
    }

    private static void appendZone(StringBuilder sb, String title, List<UiNode> list,
                                   Set<String> prevFingerprints) {
        if (list.isEmpty() || sb.length() >= MAX_CHAR_BUDGET - 60) {
            return;
        }
        sb.append("\n[").append(title).append("]\n");
        for (UiNode n : list) {
            if (sb.length() >= MAX_CHAR_BUDGET - 40) {
                break;
            }
            boolean isNew = prevFingerprints != null && !prevFingerprints.isEmpty()
                    && !prevFingerprints.contains(n.fingerprint);
            if (isNew) {
                sb.append("+");
            }
            sb.append("[").append(n.index).append("] ").append(n.role);
            if (n.sensitiveWord != null) {
                sb.append(" ⚠");
            }
            if (!n.label.isEmpty()) {
                sb.append(" \"").append(n.label).append("\"");
            } else if (!n.viewId.isEmpty()) {
                sb.append(" #").append(n.viewId);
            }
            if (n.checkable) {
                sb.append(n.checked ? " [已选]" : " [未选]");
            }
            if (n.scrollable && !n.clickable && !n.editable) {
                sb.append(" [可滚动]");
            }
            sb.append(" (").append(n.bounds.centerX()).append(",").append(n.bounds.centerY()).append(")\n");
        }
    }

    private static AccessibilityNodeInfo findTargetRoot(AccessibilityService service) {
        try {
            List<AccessibilityWindowInfo> windows = service.getWindows();
            if (windows != null && !windows.isEmpty()) {
                AccessibilityNodeInfo bestApp = null;
                AccessibilityNodeInfo fallback = null;
                for (AccessibilityWindowInfo w : windows) {
                    if (w == null) continue;
                    int type = w.getType();
                    if (type == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) {
                        continue;
                    }
                    AccessibilityNodeInfo r = w.getRoot();
                    if (r == null) continue;
                    String pkg = r.getPackageName() != null ? r.getPackageName().toString() : "";
                    if ("com.android.systemui".equals(pkg) && type != AccessibilityWindowInfo.TYPE_APPLICATION) {
                        r.recycle();
                        continue;
                    }
                    if (type == AccessibilityWindowInfo.TYPE_APPLICATION) {
                        if (w.isActive() || bestApp == null) {
                            if (bestApp != null) bestApp.recycle();
                            bestApp = r;
                            if (w.isActive()) break;
                        } else {
                            r.recycle();
                        }
                    } else if (fallback == null) {
                        fallback = r;
                    } else {
                        r.recycle();
                    }
                }
                if (bestApp != null) {
                    if (fallback != null) fallback.recycle();
                    return bestApp;
                }
                if (fallback != null) {
                    return fallback;
                }
            }
        } catch (Throwable ignored) {
        }
        try {
            return service.getRootInActiveWindow();
        } catch (Throwable ignored) {
            return null;
        }
    }

    private static final class RawCandidate {
        final String role;
        final String label;
        final String viewId;
        final Rect bounds;
        final boolean clickable;
        final boolean editable;
        final boolean scrollable;
        final boolean checkable;
        final boolean checked;
        final boolean password;
        final AccessibilityNodeInfo node;

        RawCandidate(String role, String label, String viewId, Rect bounds,
                     boolean clickable, boolean editable, boolean scrollable,
                     boolean checkable, boolean checked, boolean password,
                     AccessibilityNodeInfo node) {
            this.role = role;
            this.label = label;
            this.viewId = viewId;
            this.bounds = bounds;
            this.clickable = clickable;
            this.editable = editable;
            this.scrollable = scrollable;
            this.checkable = checkable;
            this.checked = checked;
            this.password = password;
            this.node = node;
        }
    }

    private static void walk(AccessibilityNodeInfo node, int sw, int sh, int depth,
                             boolean insideClickableLeaf,
                             List<RawCandidate> outNodes, List<String> outTexts,
                             Set<String> seenText, StringBuilder summaryBuf) {
        if (node == null || depth > 28) {
            return;
        }
        if (!node.isVisibleToUser()) {
            return;
        }
        Rect bounds = new Rect();
        node.getBoundsInScreen(bounds);
        if (bounds.width() <= 1 || bounds.height() <= 1
                || bounds.right <= 0 || bounds.bottom <= 0
                || bounds.left >= sw || bounds.top >= sh) {
            return;
        }

        boolean clickable = node.isClickable() || node.isLongClickable();
        boolean editable = node.isEditable();
        boolean scrollable = node.isScrollable();
        boolean checkable = node.isCheckable();
        boolean password = node.isPassword();

        String ownText = safeText(node.getText(), password);
        String ownDesc = safeText(node.getContentDescription(), password);
        String ownHint = "";
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            ownHint = safeText(node.getHintText(), false);
        }

        if (!ownText.isEmpty() && summaryBuf.length() < 800) {
            summaryBuf.append(ownText).append(' ');
        } else if (!ownDesc.isEmpty() && summaryBuf.length() < 800) {
            summaryBuf.append(ownDesc).append(' ');
        }

        boolean isInteractive = clickable || editable || checkable || scrollable;
        boolean foldedChildren = false;

        if (isInteractive && !insideClickableLeaf) {
            String label = pickLabel(ownText, ownDesc, ownHint);
            if (label.isEmpty() && (clickable || checkable) && !scrollable) {
                label = collectChildText(node, 0);
                if (!label.isEmpty() && !hasInteractiveDescendant(node, 0)) {
                    foldedChildren = true;
                }
            }
            String viewId = shortViewId(node.getViewIdResourceName());
            String role = classifyRole(node, editable, checkable, scrollable);

            // Skip giant empty scrollable containers if we already have plenty of nodes; keep labeled or leaf controls.
            boolean keep = editable || checkable || !label.isEmpty() || !viewId.isEmpty()
                    || (clickable && bounds.width() < sw * 0.92f && bounds.height() < sh * 0.7f);
            if (keep && outNodes.size() < MAX_NODES * 2) {
                AccessibilityNodeInfo copy = AccessibilityNodeInfo.obtain(node);
                outNodes.add(new RawCandidate(
                        role, truncate(label, 64), viewId, bounds,
                        clickable, editable, scrollable, checkable, node.isChecked(),
                        password, copy));
            }
        } else if (!isInteractive && !insideClickableLeaf) {
            String txt = pickLabel(ownText, ownDesc, "");
            if (!txt.isEmpty() && seenText.add(txt) && outTexts.size() < MAX_TEXT_LINES) {
                outTexts.add(truncate(txt, 80));
            }
        }

        if (foldedChildren) {
            return;
        }

        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = null;
            try {
                child = node.getChild(i);
                if (child != null) {
                    walk(child, sw, sh, depth + 1, insideClickableLeaf,
                            outNodes, outTexts, seenText, summaryBuf);
                }
            } catch (Throwable ignored) {
            } finally {
                if (child != null) {
                    try {
                        child.recycle();
                    } catch (Throwable ignored) {
                    }
                }
            }
        }
    }

    private static boolean hasInteractiveDescendant(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 4) return false;
        int n = node.getChildCount();
        for (int i = 0; i < n; i++) {
            AccessibilityNodeInfo c = node.getChild(i);
            if (c == null) continue;
            try {
                if (c.isClickable() || c.isEditable() || c.isCheckable() || hasInteractiveDescendant(c, depth + 1)) {
                    return true;
                }
            } finally {
                c.recycle();
            }
        }
        return false;
    }

    private static String collectChildText(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 4) return "";
        StringBuilder sb = new StringBuilder();
        int n = node.getChildCount();
        for (int i = 0; i < n; i++) {
            AccessibilityNodeInfo c = node.getChild(i);
            if (c == null) continue;
            try {
                if (!c.isVisibleToUser()) continue;
                String t = safeText(c.getText(), c.isPassword());
                if (t.isEmpty()) t = safeText(c.getContentDescription(), c.isPassword());
                if (!t.isEmpty()) {
                    if (sb.length() > 0) sb.append(' ');
                    sb.append(t);
                } else {
                    String sub = collectChildText(c, depth + 1);
                    if (!sub.isEmpty()) {
                        if (sb.length() > 0) sb.append(' ');
                        sb.append(sub);
                    }
                }
                if (sb.length() >= 64) break;
            } finally {
                c.recycle();
            }
        }
        return sb.toString().trim();
    }

    private static String classifyRole(AccessibilityNodeInfo node, boolean editable,
                                       boolean checkable, boolean scrollable) {
        if (editable) return "输入框";
        CharSequence clsSeq = node.getClassName();
        String cls = clsSeq != null ? clsSeq.toString() : "";
        if (cls.endsWith("Switch") || cls.endsWith("ToggleButton")) return "开关";
        if (cls.endsWith("CheckBox") || cls.endsWith("RadioButton") || checkable) return "勾选框";
        if (cls.endsWith("EditText")) return "输入框";
        if (cls.endsWith("Button") || cls.endsWith("ImageButton")) return "按钮";
        if (cls.endsWith("TabWidget") || cls.contains("Tab")) return "标签";
        if (scrollable && !node.isClickable()) return "滚动区";
        return "可点项";
    }

    private static String pickLabel(String text, String desc, String hint) {
        if (!text.isEmpty() && !desc.isEmpty() && !desc.equals(text) && text.length() < 24) {
            return text + " (" + desc + ")";
        }
        if (!text.isEmpty()) return text;
        if (!desc.isEmpty()) return desc;
        if (!hint.isEmpty()) return "提示:" + hint;
        return "";
    }

    private static String safeText(CharSequence cs, boolean isPassword) {
        if (cs == null) return "";
        String s = cs.toString().replace('\n', ' ').replace('\r', ' ').trim();
        if (s.isEmpty()) return "";
        if (isPassword) {
            return "••••";
        }
        return s.replaceAll("\\s+", " ");
    }

    private static String shortViewId(String fullId) {
        if (fullId == null || fullId.isEmpty()) return "";
        int slash = fullId.indexOf('/');
        return slash >= 0 ? fullId.substring(slash + 1) : fullId;
    }

    private static String truncate(String s, int max) {
        if (s == null || s.length() <= max) return s == null ? "" : s;
        return s.substring(0, max - 1) + "…";
    }

    public static String resolveAppLabel(Context ctx, String pkg) {
        if (pkg == null || pkg.isEmpty()) return "当前应用";
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence l = pm.getApplicationLabel(ai);
            if (l != null && l.length() > 0) {
                return l.toString();
            }
        } catch (Throwable ignored) {
        }
        return pkg;
    }
}
