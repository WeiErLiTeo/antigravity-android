/* Antigravity Error Hints — Contextual diagnostics for retries & model errors
 * Zero-reflow (.textContent only), opaque surfaces (zero backdrop blur),
 * scroll-guarded (window.__agyScrollingActive), EN / ZH / RU support.
 */
(function () {
  "use strict";
  if (window.__agyErrorHintsInstalled) return;
  window.__agyErrorHintsInstalled = true;

  var STYLE_ID = "agy-error-hints-style";
  var RETRY_HINT_ID = "agy-retry-hint";
  var CARD_CLASS = "agy-err-hint-box";
  var ACTIVE_RETRY_MS = 2500;

  var dirty = true;
  var applying = false;
  var observerInstalled = false;
  var scanTimer = 0;
  var activeRetryTimer = 0;
  var dismissedMap = typeof WeakMap === "function" ? new WeakMap() : null;
  var lastRetrySig = "";

  function getLang() {
    try {
      if (window.__agyI18n && typeof window.__agyI18n.getLanguage === "function") {
        var l = window.__agyI18n.getLanguage();
        if (l === "zh" || l === "en") return l;
      }
      var nav = (navigator.language || "").toLowerCase();
      if (nav.indexOf("zh") === 0) return "zh";
    } catch (_) {}
    return "en";
  }

  function T(zh, _ru, en) {
    return getLang() === "zh" ? zh : en;
  }

  function isLightTheme() {
    try {
      var html = document.documentElement;
      var body = document.body;
      var attrs = ["data-theme", "data-color-mode", "data-theme-mode"];
      for (var i = 0; i < attrs.length; i++) {
        var v = ((body && body.getAttribute(attrs[i])) || (html && html.getAttribute(attrs[i])) || "").toLowerCase();
        if (/^(light|light-theme|vs|vscode-light|hc-light)$/.test(v)) return true;
        if (/^(dark|dark-theme|vs-dark|vscode-dark|hc-black|hc-dark)$/.test(v)) return false;
      }
      if (html && html.classList) {
        if (html.classList.contains("light")) return true;
        if (html.classList.contains("dark")) return false;
      }
      if (body && body.classList) {
        if (body.classList.contains("light") || body.classList.contains("light-theme")) return true;
        if (body.classList.contains("dark") || body.classList.contains("dark-theme")) return false;
      }
    } catch (_) {}
    return false;
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".agy-err-hint-box, #agy-retry-hint {",
      "  margin-top: 6px;",
      "  margin-bottom: 4px;",
      "  padding: 10px 14px;",
      "  border-radius: var(--nux-composer-radius, 18px);",
      "  font-size: 12.5px;",
      "  line-height: 1.55;",
      "  border: none;",
      "  background-color: var(--glass, var(--card, rgba(255, 255, 255, 0.06)));",
      "  box-shadow: inset 0 1px 0 var(--glass-highlight, rgba(255, 255, 255, 0.08)), 0 0 0 1px var(--glass-border, var(--border, rgba(127, 127, 127, 0.24))), var(--glass-shadow, 0 12px 28px -10px rgba(0, 0, 0, 0.25));",
      "  color: var(--foreground, #e4e4e7);",
      "  white-space: normal;",
      "  word-break: break-word;",
      "  backdrop-filter: none !important;",
      "  -webkit-backdrop-filter: none !important;",
      "}",
      ".agy-err-hint-box.light, #agy-retry-hint.light {",
      "  background-color: var(--glass, var(--card, #f8fafc));",
      "  color: var(--foreground, #1e293b);",
      "}",
      ".agy-err-hint-box.warn, #agy-retry-hint.warn {",
      "  box-shadow: inset 0 1px 0 var(--glass-highlight, rgba(255, 255, 255, 0.08)), inset 3px 0 0 rgba(245, 158, 11, 0.72), 0 0 0 1px rgba(245, 158, 11, 0.34), var(--glass-shadow, 0 12px 28px -10px rgba(0, 0, 0, 0.25));",
      "}",
      ".agy-err-hint-box.warn .agy-err-hint-head, #agy-retry-hint.warn .agy-err-hint-head {",
      "  color: #f59e0b;",
      "}",
      ".agy-err-hint-box.light.warn .agy-err-hint-head, #agy-retry-hint.light.warn .agy-err-hint-head {",
      "  color: #b45309;",
      "}",
      ".agy-err-hint-head {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  gap: 8px;",
      "  font-weight: 600;",
      "  color: var(--foreground, inherit);",
      "  margin-bottom: 4px;",
      "}",
      ".agy-err-hint-meta {",
      "  font-size: 11px;",
      "  color: var(--muted-foreground, inherit);",
      "  opacity: 0.88;",
      "  margin-bottom: 5px;",
      "}",
      ".agy-err-hint-warn-line {",
      "  margin-top: 6px;",
      "  padding-top: 6px;",
      "  border-top: 1px dashed rgba(245, 158, 11, 0.35);",
      "}",
      ".agy-err-hint-close {",
      "  background: transparent;",
      "  border: none;",
      "  color: var(--muted-foreground, inherit);",
      "  opacity: 0.75;",
      "  cursor: pointer;",
      "  padding: 0 4px;",
      "  font-size: 13px;",
      "  line-height: 1;",
      "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function getActiveModelMeta() {
    var info = {
      display: "",
      routeKey: "",
      provider: "",
      providerType: "",
      effort: "",
      isRelay: false,
      isCustom: false
    };
    try {
      var btn = document.querySelector('[data-testid="model-selector-trigger"]');
      if (btn) {
        var aria = btn.getAttribute("data-agy-orig-aria-label") || btn.getAttribute("aria-label") || "";
        var m = aria.match(/current:\s*(.+)$/i);
        if (m && m[1]) info.display = m[1].trim();
        else {
          var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
          if (txt && txt.length < 80) info.display = txt;
        }
      }
      var lastKey = "";
      try { lastKey = localStorage.getItem("agyLastCustomModel") || ""; } catch (_) {}
      var specs = typeof window.__agyProviderSpecs === "function" ? window.__agyProviderSpecs() : [];
      var match = null;
      if (specs && specs.length) {
        if (lastKey) {
          for (var i = 0; i < specs.length; i++) {
            if (specs[i].label === lastKey && (!info.display || specs[i].displayLabel === info.display || specs[i].label === info.display)) {
              match = specs[i];
              break;
            }
          }
        }
        if (!match && info.display) {
          for (var j = 0; j < specs.length; j++) {
            if (specs[j].displayLabel === info.display || specs[j].label === info.display) {
              match = specs[j];
              break;
            }
          }
        }
      }
      if (match) {
        info.isCustom = true;
        info.routeKey = match.label || "";
        info.display = match.displayLabel || info.display;
        info.provider = match.provider || match.providerName || "";
        info.providerType = match.providerType || "";
        info.effort = match.effort || "";
        info.isRelay = info.routeKey.indexOf("__agyr__") === 0;
      } else if (info.display && info.display.indexOf("__agyr__") === 0) {
        info.display = info.display.replace(/^__agyr__[^_]+__/, "");
      }
    } catch (_) {}
    return info;
  }

  function formatMetaLine(meta) {
    if (!meta || !meta.display) return "";
    var parts = [T("当前模型：", "Модель: ", "Model: ") + meta.display];
    if (meta.isCustom) {
      var routeLabel = T("48156 本地网关", "48156 gateway", "48156 gateway");
      var pv = (meta.provider || "Custom") + (meta.providerType ? " (" + meta.providerType + " / " + routeLabel + ")" : " (" + routeLabel + ")");
      parts.push(T("渠道：", "Провайдер: ", "Provider: ") + pv);
      if (meta.effort) {
        parts.push(T("思考强度：", "Мышление: ", "Effort: ") + meta.effort);
      }
    }
    return parts.join(" · ");
  }

  function isAnthropicGatewayEffortRisk(meta) {
    return !!(meta && meta.isCustom && !meta.isRelay && meta.providerType === "anthropic" && meta.effort);
  }

  function diagnoseErrorText(text, meta) {
    var lower = text.toLowerCase();

    if (
      lower.indexOf("model output must contain either output text or tool calls") >= 0 ||
      lower.indexOf("cannot both be empty") >= 0 ||
      lower.indexOf("model output error:") >= 0
    ) {
      return {
        warn: true,
        title: T("原因诊断：模型返回空输出", "Диагностика: пустой ответ модели", "Diagnosis: Empty model output"),
        body: T(
          "模型本次既没有输出正文文本，也没有输出工具调用。常见原因：思考模式预算过长耗尽 max_tokens，或上游返回空包。建议在选模型列表里点模型右侧的思考档位标签调低或切换为默认/关闭后重试，或切换其他渠道/模型。",
          "Модель не вернула ни текста, ни вызовов инструментов. Часто это связано с переполнением max_tokens рассуждениями или пустым ответом провайдера. Попробуйте понизить или отключить уровень мышления справа от модели.",
          "The model returned neither text nor tool calls. This often happens when thinking consumes max_tokens or upstream returns an empty payload. Try lowering or resetting the effort badge next to the model."
        )
      };
    }

    if (
      lower.indexOf("model_concurrency_rate_limit_exceeded") >= 0 ||
      lower.indexOf("rate_limit_error") >= 0 ||
      lower.indexOf("overloaded_error") >= 0 ||
      lower.indexOf("at capacity") >= 0 ||
      lower.indexOf("too many requests") >= 0 ||
      lower.indexOf("resource_exhausted") >= 0 ||
      /\b429\b/.test(lower) ||
      /\b529\b/.test(lower)
    ) {
      return {
        warn: false,
        title: T("原因诊断：供应商并发 / 速率限流 (HTTP 429/529)", "Диагностика: лимит провайдера (HTTP 429/529)", "Diagnosis: Provider Rate Limit / Overloaded (HTTP 429/529)"),
        body: T(
          "这是供应商服务端当前并发已满、过载或触发限流（与思考强度设置无关）。本地网关已先做退避重试与同模型备用节点切换，仍满载时建议稍等片刻重试，或手动切换其他渠道/模型。",
          "Сервер провайдера перегружен или превышен лимит запросов (не связано с настройкой effort). Подождите немного, смените провайдера или модель.",
          "Upstream provider concurrency/rate limit or overload (unrelated to local effort setting). Wait and retry, or switch to another connection/model."
        )
      };
    }

    if (
      (/\b400\b/.test(lower) || lower.indexOf("invalid_request_error") >= 0 || lower.indexOf("invalid argument") >= 0) &&
      (lower.indexOf("budget_tokens") >= 0 || lower.indexOf("thinking") >= 0 || lower.indexOf("reasoning_effort") >= 0 || lower.indexOf("max_tokens") >= 0 || lower.indexOf("effort") >= 0)
    ) {
      return {
        warn: true,
        title: T("原因诊断：思考参数不被上游支持 (HTTP 400)", "Диагностика: параметр мышления отклонён (HTTP 400)", "Diagnosis: Unsupported thinking parameter (HTTP 400)"),
        body: T(
          "上游接口拒绝了当前请求参数（常见于不支持 thinking / budget_tokens / reasoning_effort 或 max_tokens 校验失败）。建议在选模型列表里点模型右侧的思考档位标签调低或切换为默认。",
          "Провайдер отклонил параметры запроса (thinking / budget_tokens / reasoning_effort / max_tokens). Понизьте или сбросьте уровень мышления справа от модели.",
          "Upstream rejected request parameters (thinking / budget_tokens / reasoning_effort / max_tokens). Lower or reset the effort badge next to the model."
        )
      };
    }

    if (
      /\b401\b/.test(lower) ||
      /\b403\b/.test(lower) ||
      lower.indexOf("authentication_error") >= 0 ||
      lower.indexOf("invalid x-api-key") >= 0 ||
      lower.indexOf("invalid api key") >= 0 ||
      lower.indexOf("unauthorized") >= 0
    ) {
      return {
        warn: true,
        title: T("原因诊断：鉴权或权限失败 (HTTP 401/403)", "Диагностика: ошибка авторизации (401/403)", "Diagnosis: Authentication Failed (401/403)"),
        body: T(
          "API Key 无效、已过期，或当前密钥没有该模型的调用权限。请前往「设置 › 供应商」核对密钥与所选模型。",
          "Неверный/истёкший API-ключ или нет доступа к модели. Проверьте настройки в «Настройки › Провайдеры».",
          "API key is invalid, expired, or lacks access to this model. Check Settings › Providers."
        )
      };
    }

    if (
      /\b50[0234]\b/.test(lower) ||
      /\b524\b/.test(lower) ||
      /\b408\b/.test(lower) ||
      lower.indexOf("econnrefused") >= 0 ||
      lower.indexOf("upstream timeout") >= 0 ||
      lower.indexOf("agy-gateway:") >= 0 ||
      lower.indexOf("agy-relay:") >= 0
    ) {
      return {
        warn: false,
        title: T("原因诊断：上游服务或本地网关异常 (5xx / 超时)", "Диагностика: ошибка сервера или шлюза (5xx)", "Diagnosis: Upstream or Gateway Error (5xx / Timeout)"),
        body: T(
          "上游节点返回服务端错误、连接超时，或本地网关 (48156) 异常。可尝试切换供应商节点，或在「设置 › 供应商」测试连接并重启 Core。",
          "Ошибка на стороне провайдера, таймаут или сбой локального шлюза (48156). Попробуйте сменить канал или перезапустить Core.",
          "Upstream returned a server error/timeout, or local gateway (48156) failed. Try switching providers or restarting Core."
        )
      };
    }

    if (
      lower.indexOf("encountered an internal error") >= 0 ||
      lower.indexOf("遇到内部错误") >= 0 ||
      lower.indexOf("внутренняя ошибка") >= 0
    ) {
      return {
        warn: false,
        title: T("提示：可展开查看完整报错", "Подсказка: раскройте Full Error", "Hint: Expand Full Error for details"),
        body: T(
          "点击上方「Full Error」展开原始响应后，此处会自动识别具体状态码（如 429 限流、400 参数不兼容、5xx 异常等）。",
          "Нажмите «Full Error» выше, чтобы увидеть исходный код ошибки (429, 400, 5xx и т.д.).",
          "Tap 'Full Error' above to inspect the raw upstream response and auto-diagnose status codes (429, 400, 5xx)."
        )
      };
    }

    return null;
  }

  function removeRetryHint() {
    var existing = document.getElementById(RETRY_HINT_ID);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    lastRetrySig = "";
  }

  function updateRetryHint(meta) {
    var loadingEl = document.querySelector('[data-testid="agent-loading"]');
    if (!loadingEl) {
      removeRetryHint();
      return;
    }
    var txt = (loadingEl.textContent || "").trim();
    if (!/(Model unavailable|retrying|模型不可用|Модель недоступна)/i.test(txt)) {
      removeRetryHint();
      return;
    }
    var parent = loadingEl.parentElement;
    if (!parent) return;

    var light = isLightTheme();
    var risk = isAnthropicGatewayEffortRisk(meta);
    var metaLine = formatMetaLine(meta);
    var sig = (light ? "L" : "D") + "|" + (risk ? "W" : "N") + "|" + metaLine;

    var box = document.getElementById(RETRY_HINT_ID);
    if (box && lastRetrySig === sig && box.previousElementSibling === loadingEl) {
      return;
    }

    if (!box) {
      box = document.createElement("div");
      box.id = RETRY_HINT_ID;
    }
    box.className = (light ? "light " : "") + (risk ? "warn" : "");

    var html = [];
    html.push('<div class="agy-err-hint-head"><span>' + T("重试原因提示", "Причина повтора", "Retry Hint") + "</span></div>");
    if (metaLine) {
      html.push('<div class="agy-err-hint-meta">' + escHtml(metaLine) + "</div>");
    }
    html.push(
      "<div>" +
        escHtml(
          T(
            "该状态通常由供应商返回 429 并发/配额限流（如模型满载 at capacity）或接口暂时不可用触发，正在自动退避重试；一般与思考强度无关，可等待重试、切其他节点或换模型。",
            "Обычно вызвано лимитом провайдера (429 / at capacity) или временной недоступностью API. Можно подождать, сменить канал или модель.",
            "Usually caused by upstream 429 rate/concurrency limits (at capacity) or temporary unavailability. You can wait, switch provider, or change model."
          )
        ) +
        "</div>"
    );
    box.innerHTML = html.join("");
    if (box.parentElement !== parent || box.previousElementSibling !== loadingEl) {
      parent.insertBefore(box, loadingEl.nextSibling);
    }
    lastRetrySig = sig;
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isInsideProtectedZone(el) {
    if (!el || !el.closest) return true;
    return !!(
      el.closest("." + CARD_CLASS) ||
      el.closest("#" + RETRY_HINT_ID) ||
      el.closest('[data-testid="agent-input-box"]') ||
      el.closest('[contenteditable="true"]') ||
      el.closest(".prose")
    );
  }

  function findErrorContainers() {
    var out = [];
    var seen = new Set();
    var candidates = document.querySelectorAll("pre, [data-testid='cascade-step'], div");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (isInsideProtectedZone(el)) continue;
      if (el.tagName === "DIV" && el.children.length > 8) continue;
      var txt = el.textContent || "";
      if (!txt || txt.length > 4000) continue;
      var trimmed = txt.trim();
      var looksLikeErrorBlock =
        trimmed.indexOf("Error: model output error:") === 0 ||
        trimmed.indexOf("model output error:") === 0 ||
        trimmed.indexOf("API error (attempt") === 0 ||
        trimmed.indexOf("Full Error") >= 0 ||
        trimmed.indexOf("Error ID:") >= 0 ||
        trimmed.indexOf("The agent has encountered an internal error") >= 0 ||
        trimmed.indexOf("智能体遇到内部错误") >= 0 ||
        (el.tagName === "PRE" && (/rate_limit_error|overloaded_error|model_concurrency_rate_limit_exceeded|invalid_request_error|authentication_error|agy-gateway:|agy-relay:|\b429\b|\b40[0138]\b|\b50[0234]\b|\b52[49]\b/i.test(trimmed)));

      if (!looksLikeErrorBlock) continue;

      var host = el.closest("[data-testid='cascade-step']") || el;
      if (isInsideProtectedZone(host)) continue;
      if (!seen.has(host)) {
        seen.add(host);
        out.push(host);
      }
    }
    return out;
  }

  function updateErrorStepHints(meta) {
    var hosts = findErrorContainers();
    var light = isLightTheme();
    var metaLine = formatMetaLine(meta);

    for (var i = 0; i < hosts.length; i++) {
      var host = hosts[i];
      if (dismissedMap && dismissedMap.get(host)) continue;

      var existing = null;
      if (host.nextElementSibling && host.nextElementSibling.classList && host.nextElementSibling.classList.contains(CARD_CLASS)) {
        existing = host.nextElementSibling;
      } else if (host.children) {
        for (var c = 0; c < host.children.length; c++) {
          if (host.children[c].classList && host.children[c].classList.contains(CARD_CLASS)) {
            existing = host.children[c];
            break;
          }
        }
      }

      var rawText = (host.textContent || "").trim();
      if (existing) {
        rawText = rawText.replace(existing.textContent || "", "").trim();
      }

      var diag = diagnoseErrorText(rawText, meta);
      if (!diag) continue;

      var sig = (light ? "L" : "D") + "|" + diag.title + "|" + diag.body + "|" + metaLine;
      if (existing && existing.getAttribute("data-agy-sig") === sig) continue;

      var box = existing || document.createElement("div");
      box.className = CARD_CLASS + (light ? " light" : "") + (diag.warn ? " warn" : "");
      box.setAttribute("data-agy-sig", sig);
      box.innerHTML =
        '<div class="agy-err-hint-head"><span>' +
        escHtml(diag.title) +
        '</span><button type="button" class="agy-err-hint-close" aria-label="Close">×</button></div>' +
        (metaLine ? '<div class="agy-err-hint-meta">' + escHtml(metaLine) + "</div>" : "") +
        "<div>" +
        escHtml(diag.body) +
        "</div>";

      var closeBtn = box.querySelector(".agy-err-hint-close");
      if (closeBtn) {
        (function (h, b) {
          closeBtn.onclick = function (ev) {
            ev.stopPropagation();
            if (dismissedMap) dismissedMap.set(h, true);
            if (b.parentNode) b.parentNode.removeChild(b);
          };
        })(host, box);
      }

      if (!existing) {
        if (host.parentElement && host.getAttribute("data-testid") !== "cascade-step") {
          host.parentElement.insertBefore(box, host.nextSibling);
        } else {
          host.appendChild(box);
        }
      }
    }
  }

  function isOwnMutation(m) {
    var t = m.target;
    if (t && t.nodeType === 1 && t.closest && (t.closest("." + CARD_CLASS) || t.closest("#" + RETRY_HINT_ID))) {
      return true;
    }
    var added = m.addedNodes;
    if (added && added.length) {
      var allOwn = true;
      for (var i = 0; i < added.length; i++) {
        var n = added[i];
        if (!n || n.nodeType !== 1 || ((!n.classList || !n.classList.contains(CARD_CLASS)) && n.id !== RETRY_HINT_ID)) {
          allOwn = false;
          break;
        }
      }
      if (allOwn) return true;
    }
    return false;
  }

  function scheduleScan(delay) {
    if (document.hidden) return;
    if (scanTimer) return;
    scanTimer = setTimeout(function () {
      scanTimer = 0;
      scan();
    }, delay || 350);
  }

  function syncActiveRetryTimer(hasActiveLoading) {
    if (hasActiveLoading && !document.hidden) {
      if (!activeRetryTimer) {
        activeRetryTimer = setTimeout(function () {
          activeRetryTimer = 0;
          dirty = true;
          scan();
        }, ACTIVE_RETRY_MS);
      }
    } else if (activeRetryTimer) {
      clearTimeout(activeRetryTimer);
      activeRetryTimer = 0;
    }
  }

  function installObserver() {
    if (observerInstalled || !document.body || typeof MutationObserver !== "function") return;
    observerInstalled = true;
    try {
      new MutationObserver(function (list) {
        if (applying || document.hidden) return;
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          var t = m.target;
          if (t && t.nodeType === 1 && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "INPUT")) {
            continue;
          }
          if (isOwnMutation(m)) continue;
          if (t && t.nodeType === 1 && t.closest && t.closest("[data-testid='agent-input-box'] [contenteditable='true']")) {
            continue;
          }
          dirty = true;
          if (!window.__agyTypingActive) scheduleScan(380);
          return;
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (_) {}
  }

  function scan() {
    installObserver();
    if (document.hidden) {
      syncActiveRetryTimer(false);
      return;
    }
    if (window.__agyScrollingActive || window.__agyTypingActive) {
      scheduleScan(450);
      return;
    }
    var hasLoading = !!(document.querySelector('[data-testid="agent-loading"]') || document.getElementById(RETRY_HINT_ID));
    if (!dirty && !hasLoading) {
      syncActiveRetryTimer(false);
      return;
    }
    dirty = false;
    applying = true;
    try {
      ensureStyle();
      var meta = getActiveModelMeta();
      updateRetryHint(meta);
      updateErrorStepHints(meta);
    } catch (_) {
    } finally {
      applying = false;
    }
    hasLoading = !!(document.querySelector('[data-testid="agent-loading"]') || document.getElementById(RETRY_HINT_ID));
    syncActiveRetryTimer(hasLoading);
  }

  function onResume() {
    if (document.hidden) {
      syncActiveRetryTimer(false);
      return;
    }
    dirty = true;
    scheduleScan(250);
  }

  document.addEventListener("visibilitychange", onResume);
  window.addEventListener("agy:host-resume", onResume);
  window.addEventListener("agy:typing-end", function () {
    if (dirty && !document.hidden) scheduleScan(200);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scan, { once: true });
  } else {
    scan();
  }
})();
