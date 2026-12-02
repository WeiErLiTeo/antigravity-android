// Archived from SidecarLoopbackProxy.java
private static String injectSwarmWallpaperScript(Context context, String html) {
        if (html == null || html.contains("__agySwarmWpInstalled")) {
            return html;
        }
        boolean hasWp = false;
        try {
            if (context != null) {
                String meta = MainActivity.getWallpaperMetaJson(context);
                hasWp = meta != null && meta.length() > 2;
            }
        } catch (Throwable ignored) {
        }
        String snippet = "<style id=\"agy-swarm-wp-css\">"
                + "html[data-agy-has-wallpaper=\"1\"],html[data-agy-has-wallpaper=\"1\"]:root,"
                + "html[data-agy-has-wallpaper=\"1\"]:root[data-theme=\"dark\"]{"
                + "--sw-bg:transparent !important;"
                + "--sw-card:rgba(255,255,255,0.06) !important;"
                + "--o2-card:rgba(255,255,255,0.06) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"]:root:not([data-theme=\"dark\"]){"
                + "--sw-card:rgba(255,255,255,0.52) !important;"
                + "--o2-card:rgba(255,255,255,0.52) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"],html[data-agy-has-wallpaper=\"1\"] body,"
                + "html[data-agy-has-wallpaper=\"1\"] #root,html[data-agy-has-wallpaper=\"1\"] #app,"
                + "html[data-agy-has-wallpaper=\"1\"] main,html[data-agy-has-wallpaper=\"1\"] [data-testid=\"swarm-board\"],"
                + "html[data-agy-has-wallpaper=\"1\"] .header,html[data-agy-has-wallpaper=\"1\"] .toolbar,"
                + "html[data-agy-has-wallpaper=\"1\"] .toolbar.stuck,"
                + "html[data-agy-has-wallpaper=\"1\"] .ov-frame,html[data-agy-has-wallpaper=\"1\"] .ov-plain,"
                + "html[data-agy-has-wallpaper=\"1\"] .segmented button.on,"
                + "html[data-agy-has-wallpaper=\"1\"] .empty-icon .node,"
                + "html[data-agy-has-wallpaper=\"1\"] [data-agy-wp-clear=\"1\"]{"
                + "background:transparent !important;background-color:transparent !important;"
                + "box-shadow:none !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .toolbar,"
                + "html[data-agy-has-wallpaper=\"1\"] .toolbar.stuck{"
                + "box-shadow:none !important;"
                + "border-bottom:1px solid var(--sw-line,rgba(128,128,128,0.16)) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .header{"
                + "border-bottom-color:var(--sw-line,rgba(128,128,128,0.18)) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .msg-body.clamped:not(.open)::after{display:none !important;}"
                + "html[data-agy-has-wallpaper=\"1\"] .msg-body.clamped:not(.open){"
                + "-webkit-mask-image:linear-gradient(to bottom,#000 72%,transparent);"
                + "mask-image:linear-gradient(to bottom,#000 72%,transparent);"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-goal,"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-prog,"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-run,"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-card,"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-th:not(.done),"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-lead,"
                + "html[data-agy-has-wallpaper=\"1\"] .pane .o2-reel,"
                + "html[data-agy-has-wallpaper=\"1\"] .card{"
                + "background:var(--sw-card) !important;background-color:var(--sw-card) !important;"
                + "border-color:var(--sw-card-border,rgba(255,255,255,0.14)) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .select option{"
                + "background:#1e2028 !important;color:#f3f4f6 !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"]:root:not([data-theme=\"dark\"]) .select option{"
                + "background:#ffffff !important;color:#1d1f21 !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .toast{"
                + "background:rgba(24,26,34,0.92) !important;color:#f4f5f8 !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .gif-modal-card,"
                + "html[data-agy-has-wallpaper=\"1\"] .gif-modal-body{"
                + "background:rgba(22,24,32,0.92) !important;"
                + "}"
                + "html[data-agy-has-wallpaper=\"1\"] .slider::-webkit-slider-thumb{"
                + "border-color:rgba(24,26,34,0.75) !important;"
                + "}"
                + "</style>"
                + "<script>(function(){if(window.__agySwarmWpInstalled)return;window.__agySwarmWpInstalled=true;"
                + "function syncSubFrames(on){try{var fs=document.querySelectorAll(\"iframe\");"
                + "for(var i=0;i<fs.length;i++){try{var d=fs[i].contentDocument;"
                + "if(d&&d.documentElement){if(on)d.documentElement.setAttribute(\"data-agy-has-wallpaper\",\"1\");"
                + "else d.documentElement.removeAttribute(\"data-agy-has-wallpaper\");"
                + "if(!d.getElementById(\"agy-swarm-sub-wp-css\")){var st=d.createElement(\"style\");"
                + "st.id=\"agy-swarm-sub-wp-css\";st.textContent=\"html[data-agy-has-wallpaper='1'],html[data-agy-has-wallpaper='1'] body{background:transparent !important;background-color:transparent !important;}\";"
                + "(d.head||d.documentElement).appendChild(st);}}}catch(_fe){}"
                + "try{fs[i].contentWindow&&fs[i].contentWindow.postMessage({type:\"agy-wallpaper-state\",active:on},\"*\");}catch(_pe){}}}catch(_e){}}"
                + "function setWp(on){var r=document.documentElement;if(!r)return;"
                + "if(on)r.setAttribute(\"data-agy-has-wallpaper\",\"1\");else r.removeAttribute(\"data-agy-has-wallpaper\");"
                + "syncSubFrames(on);if(on)sched();}"
                + "function isOpaqueBg(bg){if(!bg||bg===\"transparent\"||bg===\"rgba(0, 0, 0, 0)\")return false;"
                + "var m=bg.match(/rgba?\\(\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+(?:\\s*,\\s*([\\d.]+))?\\s*\\)/);"
                + "return !m||m[1]===undefined||parseFloat(m[1])>0.75;}"
                + "var raf=0;function scan(){raf=0;var on=document.documentElement.getAttribute(\"data-agy-has-wallpaper\")===\"1\";"
                + "syncSubFrames(on);if(!on)return;"
                + "var vw=window.innerWidth||0,vh=window.innerHeight||0;if(vw<40||vh<40)return;"
                + "var root=document.getElementById(\"root\")||document.body;if(!root)return;"
                + "var cand=[document.body,root];var kids=root.querySelectorAll(\"div,main,section,header,nav\");"
                + "for(var i=0;i<kids.length&&i<64;i++)cand.push(kids[i]);"
                + "for(var j=0;j<cand.length;j++){var el=cand[j];if(!el||el.getAttribute(\"data-agy-wp-clear\")===\"1\")continue;"
                + "var r=el.getBoundingClientRect();if(r.width>=vw*0.85&&r.height>=vh*0.55){"
                + "try{if(isOpaqueBg(getComputedStyle(el).backgroundColor))el.setAttribute(\"data-agy-wp-clear\",\"1\");}catch(_e){}}}}"
                + "function sched(){if(!raf)raf=requestAnimationFrame(scan);}"
                + "setWp(" + (hasWp ? "true" : "false") + ");"
                + "window.addEventListener(\"message\",function(e){var d=e&&e.data;if(d&&d.type===\"agy-wallpaper-state\")setWp(!!d.active);});"
                + "document.addEventListener(\"load\",function(e){if(e&&e.target&&e.target.tagName===\"IFRAME\")sched();},true);"
                + "if(typeof MutationObserver===\"function\"&&document.documentElement){"
                + "new MutationObserver(sched).observe(document.documentElement,{childList:true,subtree:true});}"
                + "window.addEventListener(\"DOMContentLoaded\",sched);})();</script>";
        int bodyCloseIdx = html.toLowerCase(Locale.US).lastIndexOf("</body>");
        if (bodyCloseIdx >= 0) {
            return html.substring(0, bodyCloseIdx) + snippet + html.substring(bodyCloseIdx);
        }
        return html + snippet;
    }

    private static String injectSwarmZhScript(Context context, String html) {
        if (html == null || html.contains("__agySwarmZhInstalled")) {
            return html;
        }
        String js = loadSwarmZhScript(context);
        if (js.isEmpty()) {
            return html;
        }
        String snippet = "<script>" + js + "</script>";
        int bodyCloseIdx = html.toLowerCase(Locale.US).lastIndexOf("</body>");
        if (bodyCloseIdx >= 0) {
            return html.substring(0, bodyCloseIdx) + snippet + html.substring(bodyCloseIdx);
        }
        return html + snippet;
    }

    private static String parseMimeType(String contentType, String path) {
        if (contentType != null && !contentType.trim().isEmpty()) {
            int semi = contentType.indexOf(';');
            String m = (semi >= 0 ? contentType.substring(0, semi) : contentType).trim();
            if (!m.isEmpty()) {
                return m;
            }
        }
        return MimeTypes.getMimeType(path);
    }

    private static String parseCharset(String contentType, String mimeType) {
        if (contentType != null) {
            String[] parts = contentType.split(";");
            for (int i = 1; i < parts.length; i++) {
                String p = parts[i].trim();
                if (p.toLowerCase(Locale.US).startsWith("charset=")) {
                    String cs = p.substring("charset=".length()).trim();
                    if (cs.startsWith("\"") && cs.endsWith("\"") && cs.length() >= 2) {
                        cs = cs.substring(1, cs.length() - 1);
                    }
                    if (!cs.isEmpty()) {
                        return cs;
                    }
                }
            }
        }
        return MimeTypes.isTextMime(mimeType) ? "UTF-8" : null;
    }

    private static Map<String, String> extractResponseHeaders(Map<String, List<String>> raw, int enginePort) {
        Map<String, String> out = new HashMap<>();
        if (raw != null) {
            for (Map.Entry<String, List<String>> e : raw.entrySet()) {
                String k = e.getKey();
                List<String> vals = e.getValue();
                if (k == null || vals == null || vals.isEmpty()) {
                    continue;
                }
                String lower = k.toLowerCase(Locale.US);
                if ("set-cookie".equals(lower) || "transfer-encoding".equals(lower)
                        || "connection".equals(lower) || "keep-alive".equals(lower)) {
                    continue;
                }
                out.put(k, vals.get(vals.size() - 1));
            }
        }
        if (!out.containsKey("Access-Control-Allow-Origin") && enginePort > 0) {
            out.put("Access-Control-Allow-Origin", "https://127.0.0.1:" + enginePort);
        }
        return out;
    }

    private static String safeReason(String msg, int status) {
        if (msg != null) {
            String trimmed = msg.trim();
            if (!trimmed.isEmpty()) {
                return trimmed;
            }
        }
        switch (status) {
            case 200: return "OK";
            case 204: return "No Content";
            case 304: return "Not Modified";
            case 400: return "Bad Request";
            case 401: return "Unauthorized";
            case 403: return "Forbidden";
            case 404: return "Not Found";
            default: return status >= 400 ? "Error" : "OK";
        }
    }

    private static byte[] readUpTo(InputStream in, int maxBytes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while (out.size() < maxBytes && (n = in.read(buf, 0, Math.min(buf.length, maxBytes - out.size()))) != -1) {
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    private static void closeQuietly(HttpURLConnection conn) {
        if (conn == null) {
            return;
        }
        try {
            InputStream in = conn.getInputStream();
            if (in != null) in.close();
        } catch (Exception ignored) {
        }
        try {
            InputStream err = conn.getErrorStream();
            if (err != null) err.close();
        } catch (Exception ignored) {
        }
        conn.disconnect();
    }
}
