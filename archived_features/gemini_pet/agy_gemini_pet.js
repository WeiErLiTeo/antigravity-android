/* Antigravity Built-in Extension: Gemini Girl Desktop Pet (Composer-Only Dock, Visual-Only).
 * Uses the 10 full-body Q-version Gemini Girl WebP stickers (/pet/gemini_*.webp).
 * - Docks strictly along the top border of the chat composer (no screen-edge snapping).
 * - Clipped neatly at the composer top border while resting (no dangling feet),
 *   revealing full legs & boots while dragging or jumping.
 * - Optimized idle cadence (gentle breathing, occasional peek, typing curiosity, drowsy sleep)
 *   and responsive work state machine (thinking -> streaming work -> turn-end celebration).
 * - Strictly visual-only: zero text or speech bubbles.
 */
(function () {
  "use strict";
  if (window.__agyGeminiPetPluginInstalled) return;
  window.__agyGeminiPetPluginInstalled = true;

  var PLUGIN_ID = "agy-gemini-pet";
  var ANCHOR_KEY = "agyGeminiPetComposerRatioV2";
  var LEGACY_ANCHOR_KEY = "agyGeminiPetAnchorV1";
  var ROOT_ID = "agy-gemini-pet";
  var GUIDE_ID = "agy-gemini-pet-guide";

  var FRAMES = {
    sit: "/pet/gemini_sit.webp",
    peek: "/pet/gemini_peek.webp",
    walk: "/pet/gemini_walk.webp",
    think: "/pet/gemini_think.webp",
    stream: "/pet/gemini_stream.webp",
    jump: "/pet/gemini_jump.webp",
    heart: "/pet/gemini_heart.webp",
    sleep: "/pet/gemini_sleep.webp",
    warn: "/pet/gemini_warn.webp",
    error: "/pet/gemini_error.webp"
  };

  var SIZE_PRESETS = {
    small: 54,
    medium: 64,
    large: 78
  };

  function clampNum(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function loadXRatio() {
    try {
      var raw = localStorage.getItem(ANCHOR_KEY);
      if (raw !== null && raw !== "") {
        var n = parseFloat(raw);
        if (isFinite(n)) return clampNum(n, 0, 1);
      }
      var legacy = localStorage.getItem(LEGACY_ANCHOR_KEY);
      if (legacy) {
        var obj = JSON.parse(legacy);
        if (obj && obj.mode === "composer" && typeof obj.ratio === "number" && isFinite(obj.ratio)) {
          return clampNum(obj.ratio, 0, 1);
        }
      }
    } catch (_) {}
    return 0.86;
  }

  function saveXRatio(ratio) {
    try {
      localStorage.setItem(ANCHOR_KEY, String(Math.round(clampNum(ratio, 0, 1) * 1000) / 1000));
    } catch (_) {}
  }

  var rt = {
    mounted: false,
    ctx: null,
    timer: 0,
    pokeTimer: 0,
    celebrateTimer: 0,
    offMetrics: null,
    focusHandler: null,
    inputHandler: null,
    sizePx: 64,
    xRatio: loadXRatio(),
    dragging: false,
    moved: false,
    activePointerId: null,
    dragX: 0,
    dragY: 0,
    dragStartX: 0,
    dragStartY: 0,
    ptrStartX: 0,
    ptrStartY: 0,
    snappingUntil: 0,
    pokeUntil: 0,
    pokePose: "heart",
    celebrateUntil: 0,
    pokeCombo: 0,
    lastPokeAt: 0,
    // Idle micro-behavior state
    lastActiveAt: Date.now(),
    typingUntil: 0,
    idlePeekUntil: 0,
    nextIdlePeekAt: Date.now() + 14000,
    // Work state detection (thinking vs streaming)
    wasBusy: false,
    busyStartedAt: 0,
    lastStreamGrowthAt: 0,
    lastConvTextLen: 0,
    lastWorkSparkAt: 0,
    latestTps: 0,
    latestCtxPct: 0,
    lastMetricsAt: 0,
    errorUntil: 0,
    lastErrorCount: 0,
    curPose: "sit",
    preloaded: false
  };

  function resolveSizePx(cfg) {
    var k = cfg && cfg.sizePreset;
    if (k && SIZE_PRESETS[k]) return SIZE_PRESETS[k];
    if (cfg && typeof cfg.sizePx === "number" && isFinite(cfg.sizePx)) {
      return clampNum(Math.round(cfg.sizePx), 48, 96);
    }
    return SIZE_PRESETS.medium;
  }

  function getClipHeight(sizePx) {
    // At 64px, clip to 40px so hands rest on the composer top border and lower legs/boots stay hidden behind it.
    return Math.round(sizePx * 0.625);
  }

  function preloadFrames() {
    if (rt.preloaded) return;
    rt.preloaded = true;
    try {
      Object.keys(FRAMES).forEach(function (k) {
        var im = new Image();
        im.decoding = "async";
        im.src = FRAMES[k];
      });
    } catch (_) {}
  }

  function findComposerHost() {
    var box = document.getElementById("antigravity.agentSidePanelInputBox");
    if (box && box.isConnected) return box;
    return document.querySelector('[data-testid="agent-input-box"] .surface-composer') ||
      document.querySelector('[data-testid="agent-input-box"]');
  }

  function getComposerRect(forceFresh) {
    var now = Date.now();
    if (!forceFresh && rt.cachedCompRect && (now - rt.cachedCompRectAt) < 160 && !rt.dragging) {
      return rt.cachedCompRect;
    }
    var host = findComposerHost();
    if (!host) {
      rt.cachedCompRect = null;
      return null;
    }
    try {
      var r = host.getBoundingClientRect();
      if (r && r.width >= 90 && r.height >= 24 && r.bottom > 0 && r.top < window.innerHeight && r.top > 32) {
        rt.cachedCompRect = { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        rt.cachedCompRectAt = now;
        return rt.cachedCompRect;
      }
    } catch (_) {}
    rt.cachedCompRect = null;
    return null;
  }

  function isObstructedByModal(force) {
    var now = Date.now();
    if (!force && typeof rt.cachedObstructed === "boolean" && (now - (rt.cachedObstructedAt || 0)) < 600) {
      return rt.cachedObstructed;
    }
    var obstructed = false;
    try {
      var pulseBd = document.getElementById("agy-pulse-backdrop");
      if (pulseBd && pulseBd.classList.contains("open")) {
        obstructed = true;
      } else {
        var ovs = document.querySelectorAll(
          '[data-testid="in-tab-sidebar-overlay"],[data-testid="sidebar-popover-backdrop"],[data-testid="overview-panel-overlay-backdrop"],[data-testid="bottom-sheet"]'
        );
        for (var i = 0; i < ovs.length; i++) {
          if (ovs[i].offsetParent !== null) { obstructed = true; break; }
        }
        if (!obstructed) {
          var settingsEl = document.querySelector('[data-testid^="settings-nav-item-"]');
          if (settingsEl && settingsEl.offsetParent !== null) obstructed = true;
        }
      }
    } catch (_) {}
    rt.cachedObstructed = obstructed;
    rt.cachedObstructedAt = now;
    return obstructed;
  }

  function detectDomBusy() {
    try {
      if (typeof window.__agyIsChatRunning === "function") {
        return !!window.__agyIsChatRunning();
      }
      if (document.querySelector('[data-tooltip-id="input-send-button-cancel-tooltip"]')) return true;
      var stopBtn = document.querySelector("[data-testid='agent-input-box'] [data-testid='stop-button'], [data-testid='agent-input-box'] button[aria-label*='Stop'], [data-testid='agent-input-box'] button[aria-label*='停止']");
      if (stopBtn && stopBtn.offsetParent !== null) return true;
    } catch (_) {}
    return false;
  }

  function sampleErrors(now) {
    if ((now - (rt.lastErrorSampleAt || 0)) < 1500) return;
    rt.lastErrorSampleAt = now;
    try {
      var errs = document.querySelectorAll('[data-testid="error-banner"], .agy-error-hint-card');
      var cnt = errs ? errs.length : 0;
      if (cnt > rt.lastErrorCount && rt.lastErrorCount >= 0) {
        rt.errorUntil = now + 2600;
      }
      rt.lastErrorCount = cnt;
    } catch (_) {}
  }

  function getWorkPhase(now) {
    // STRICT: busy state MUST come from live running/streaming DOM state, never from
    // cached historical latestTps > 0 of a previous completed turn.
    var domBusy = detectDomBusy();
    if (!domBusy) return "idle";

    var metricsFresh = (now - rt.lastMetricsAt) < 12000 && rt.latestTps > 0;
    var streamingAttr = false;
    try {
      streamingAttr = !!document.querySelector('[data-state="streaming"],[data-streaming="true"]');
    } catch (_) {}
    if (metricsFresh || streamingAttr) return "stream";

    // Initial reasoning / tool wait -> thoughtful pose ("think")
    return "think";
  }

  function resolveComposerXY(xRatio, compRect, fullBody) {
    var sz = rt.sizePx;
    var clipH = getClipHeight(sz);
    var minX = compRect.left + 8;
    var maxX = Math.max(minX, compRect.right - sz - 8);
    var x = Math.round(minX + clampNum(xRatio, 0, 1) * (maxX - minX));
    // When docked & clipped, the bottom of the clipped frame sits snugly on compRect.top (+2px overlap).
    // When fullBody (e.g. jump/poke), keep the character's head slightly lifted above the border.
    var y = fullBody
      ? Math.round(compRect.top - sz + 4)
      : Math.round(compRect.top - clipH + 2);
    return { x: x, y: y, minX: minX, maxX: maxX };
  }

  function computeComposerSnap(rawX, compRect) {
    var sz = rt.sizePx;
    var minX = compRect.left + 8;
    var maxX = Math.max(minX, compRect.right - sz - 8);
    var clampedX = clampNum(rawX, minX, maxX);
    var ratio = maxX > minX ? (clampedX - minX) / (maxX - minX) : 0.86;
    return {
      ratio: ratio,
      guide: {
        left: clampedX + 8,
        top: compRect.top - 3,
        width: Math.max(24, sz - 16),
        height: 5
      }
    };
  }

  function updateGuide(snap) {
    var guide = document.getElementById(GUIDE_ID);
    if (!guide) {
      if (!snap || !rt.dragging || !document.body) return;
      guide = document.createElement("div");
      guide.id = GUIDE_ID;
      guide.setAttribute("data-agy-no-translate", "");
      document.body.appendChild(guide);
    }
    if (!snap || !rt.dragging) {
      guide.classList.remove("show");
      return;
    }
    guide.style.left = Math.round(snap.guide.left) + "px";
    guide.style.top = Math.round(snap.guide.top) + "px";
    guide.style.width = Math.round(snap.guide.width) + "px";
    guide.style.height = Math.round(snap.guide.height) + "px";
    guide.classList.add("show");
  }

  function spawnVisualParticles(clientX, clientY, mode) {
    if (!document.body) return;
    // Strictly pure symbols — zero words or text bubbles
    var glyphs = mode === "combo"
      ? ["✦", "♥", "✨", "♪", "★"]
      : (mode === "work" ? ["✦"] : ["♥", "✦", "✨"]);
    var colors = mode === "work"
      ? ["#60a5fa", "#a78bfa"]
      : ["#f472b6", "#a78bfa", "#60a5fa", "#fbbf24"];
    var count = mode === "combo" ? 6 : (mode === "work" ? 1 : 3);
    for (var i = 0; i < count; i++) {
      var el = document.createElement("span");
      el.className = "agy-pet-particle" + (mode === "work" ? " is-subtle" : "");
      el.setAttribute("data-agy-no-translate", "");
      el.textContent = glyphs[(i + Math.floor(Math.random() * glyphs.length)) % glyphs.length];
      el.style.color = colors[(i + Math.floor(Math.random() * colors.length)) % colors.length];
      el.style.left = Math.round(clientX + (Math.random() - 0.5) * (mode === "work" ? 18 : 36)) + "px";
      el.style.top = Math.round(clientY - 10 + (Math.random() - 0.5) * 14) + "px";
      document.body.appendChild(el);
      (function (node) {
        setTimeout(function () {
          try { if (node.parentNode) node.parentNode.removeChild(node); } catch (_) {}
        }, 940);
      })(el);
    }
  }

  function triggerCelebrate(ms) {
    var dur = ms || 1900;
    rt.celebrateUntil = Date.now() + dur;
    if (rt.celebrateTimer) clearTimeout(rt.celebrateTimer);
    rt.celebrateTimer = setTimeout(function () {
      rt.celebrateTimer = 0;
      renderFrame();
    }, dur + 40);
    renderFrame();
  }

  function triggerPoke(clientX, clientY) {
    var now = Date.now();
    rt.lastActiveAt = now;
    if (now - rt.lastPokeAt <= 1500) {
      rt.pokeCombo += 1;
    } else {
      rt.pokeCombo = 1;
    }
    rt.lastPokeAt = now;

    var isCombo = rt.pokeCombo >= 3;
    if (isCombo) {
      rt.pokeCombo = 0;
      rt.pokeUntil = 0;
      triggerCelebrate(2000);
      spawnVisualParticles(clientX, clientY, "combo");
    } else {
      rt.pokePose = (rt.pokeCombo % 2 === 1) ? "heart" : "jump";
      rt.pokeUntil = now + 1300;
      if (rt.pokeTimer) clearTimeout(rt.pokeTimer);
      rt.pokeTimer = setTimeout(function () {
        rt.pokeTimer = 0;
        renderFrame();
      }, 1340);
      spawnVisualParticles(clientX, clientY, "tap");
    }
    renderFrame();
  }

  function computePose(now, workPhase) {
    if (rt.dragging) return "jump";
    if (now < rt.pokeUntil) return rt.pokePose || "heart";
    if (now < rt.celebrateUntil) return "jump";
    if (workPhase === "stream") return "stream";
    if (workPhase === "think") return "think";
    if (now < rt.errorUntil) return "error";
    if (rt.latestCtxPct >= 88 && (now - rt.lastMetricsAt) < 30000) return "warn";

    // Idle state enhancements:
    // 1) Long inactivity (> 75s) -> cozy sleep
    if (now - rt.lastActiveAt > 75000) return "sleep";
    // 2) Periodic gentle idle peek when genuinely idle (every 22-34s for ~2.4s)
    if (now < rt.idlePeekUntil) return "peek";
    if (now >= rt.nextIdlePeekAt) {
      rt.idlePeekUntil = now + 2400;
      rt.nextIdlePeekAt = now + 22000 + Math.floor(Math.random() * 12000);
      return "peek";
    }
    return "sit";
  }

  function syncWorkTransitions(now, workPhase) {
    var busy = workPhase !== "idle";
    if (!rt.wasBusy && busy) {
      rt.busyStartedAt = now;
      rt.lastActiveAt = now;
      if (rt.ctx) rt.ctx.emit("agent:busy", { source: PLUGIN_ID, phase: workPhase });
    } else if (rt.wasBusy && !busy) {
      var dur = rt.busyStartedAt ? (now - rt.busyStartedAt) : 0;
      rt.lastActiveAt = now;
      if (dur >= 1200) {
        triggerCelebrate(1900);
        var root = document.getElementById(ROOT_ID);
        if (root && root.style.display !== "none") {
          var r = root.getBoundingClientRect();
          spawnVisualParticles(r.left + r.width * 0.5, r.top + r.height * 0.2, "tap");
        }
      }
      if (rt.ctx) {
        rt.ctx.emit("agent:idle", { source: PLUGIN_ID });
        rt.ctx.emit("agent:turn-end", { source: PLUGIN_ID, durationMs: dur });
      }
    }
    rt.wasBusy = busy;
  }

  function renderFrame() {
    if (!rt.mounted) return;
    if (document.hidden) return;
    // Never force synchronous getBoundingClientRect / modal DOM scans during active IME typing
    if (!rt.dragging && (rt.composing || window.__agyTypingActive)) return;
    var root = document.getElementById(ROOT_ID);
    if (!root || !root.isConnected) return;

    var compRect = getComposerRect(rt.dragging);
    // Strictly composer-only: hide cleanly whenever composer is absent or covered by modal/settings
    if (!compRect || (!rt.dragging && isObstructedByModal())) {
      if (rt.lastDisplay !== "none") {
        root.style.display = "none";
        rt.lastDisplay = "none";
      }
      updateGuide(null);
      scheduleNextTick(Date.now(), "idle", "sit", false);
      return;
    }

    var now = Date.now();
    sampleErrors(now);
    var workPhase = getWorkPhase(now);
    syncWorkTransitions(now, workPhase);

    var pose = computePose(now, workPhase);
    if (workPhase !== "idle" || rt.dragging) rt.lastActiveAt = now;

    // Reveal full body (legs + boots) while dragging or jumping/poking; clip neatly behind composer border otherwise
    var fullBody = rt.dragging || pose === "jump" || now < rt.pokeUntil || now < rt.celebrateUntil;
    var sz = rt.sizePx;
    var clipH = getClipHeight(sz);
    var boxH = fullBody ? sz : clipH;

    if (rt.lastDisplay !== "block") {
      root.style.display = "block";
      rt.lastDisplay = "block";
    }
    if (rt.lastSz !== sz) {
      root.style.width = sz + "px";
      var btn = root.querySelector(".agy-gp-btn");
      if (btn) {
        btn.style.width = sz + "px";
        btn.style.height = sz + "px";
      }
      rt.lastSz = sz;
    }
    if (rt.lastBoxH !== boxH) {
      root.style.height = boxH + "px";
      rt.lastBoxH = boxH;
    }

    if (rt.curPose !== pose || root.getAttribute("data-pose") !== pose) {
      rt.curPose = pose;
      root.setAttribute("data-pose", pose);
      var imgs = root.querySelectorAll(".agy-gp-frame");
      for (var i = 0; i < imgs.length; i++) {
        imgs[i].classList.toggle("is-active", imgs[i].getAttribute("data-frame") === pose);
      }
    }

    var drawX = rt.dragX;
    var drawY = rt.dragY;
    if (!rt.dragging) {
      var pos = resolveComposerXY(rt.xRatio, compRect, fullBody);
      drawX = pos.x;
      drawY = pos.y;
    }

    var isSnapping = !rt.dragging && now < rt.snappingUntil;
    var isSleep = pose === "sleep";
    if (rt.lastDragging !== rt.dragging) {
      root.classList.toggle("is-dragging", rt.dragging);
      rt.lastDragging = rt.dragging;
    }
    if (rt.lastFullBody !== fullBody) {
      root.classList.toggle("is-fullbody", fullBody);
      rt.lastFullBody = fullBody;
    }
    if (rt.lastSnapping !== isSnapping) {
      root.classList.toggle("is-snapping", isSnapping);
      rt.lastSnapping = isSnapping;
    }
    if (rt.lastSleep !== isSleep) {
      root.classList.toggle("is-sleep", isSleep);
      rt.lastSleep = isSleep;
    }
    var tf = "translate3d(" + drawX.toFixed(1) + "px," + drawY.toFixed(1) + "px,0)";
    if (rt.lastTransform !== tf) {
      root.style.transform = tf;
      rt.lastTransform = tf;
    }

    scheduleNextTick(now, workPhase, pose, true);
  }

  function scheduleNextTick(now, workPhase, pose, visible) {
    if (!rt.mounted || document.hidden) {
      if (rt.timer) { clearTimeout(rt.timer); rt.timer = 0; }
      return;
    }
    var delay = 0;
    var shortBurst = rt.dragging || now < rt.pokeUntil || now < rt.celebrateUntil || now < rt.snappingUntil || now < rt.errorUntil;
    if (shortBurst) {
      delay = 280;
    } else if (workPhase !== "idle") {
      // Agent turn in progress: check cleanly every 1.5s instead of 280ms
      delay = 1500;
    } else if (!visible) {
      // Composer currently hidden (e.g., Settings/modal open); check slowly
      delay = 2500;
    } else if (pose === "sleep") {
      // Cozy sleep: zero background timer ticks until an event wakes the pet
      if (rt.timer) { clearTimeout(rt.timer); rt.timer = 0; }
      return;
    } else {
      // Idle sit / peek: wake only at the exact next state transition deadline
      var nextAt = rt.lastActiveAt + 75500;
      if (now < rt.idlePeekUntil && rt.idlePeekUntil + 60 < nextAt) nextAt = rt.idlePeekUntil + 60;
      if (rt.nextIdlePeekAt > now && rt.nextIdlePeekAt + 60 < nextAt) nextAt = rt.nextIdlePeekAt + 60;
      delay = Math.max(1000, nextAt - now);
    }
    if (rt.timer) { clearTimeout(rt.timer); rt.timer = 0; }
    rt.timer = setTimeout(function () {
      rt.timer = 0;
      if (!rt.mounted || document.hidden) return;
      if (!document.getElementById(ROOT_ID)) ensureDom();
      renderFrame();
    }, delay);
  }

  function kickPet(delayMs) {
    if (!rt.mounted || document.hidden) return;
    if (rt.kickRaf) return;
    if (delayMs && delayMs > 0) {
      rt.kickRaf = setTimeout(function () {
        rt.kickRaf = 0;
        if (!rt.mounted || document.hidden) return;
        if (!document.getElementById(ROOT_ID)) ensureDom();
        renderFrame();
      }, delayMs);
      return;
    }
    rt.kickRaf = requestAnimationFrame(function () {
      rt.kickRaf = 0;
      if (!rt.mounted || document.hidden) return;
      if (!document.getElementById(ROOT_ID)) ensureDom();
      renderFrame();
    });
  }

  function ensureDom() {
    if (!rt.mounted || !document.body) return;
    var root = document.getElementById(ROOT_ID);
    if (root) return;

    root = document.createElement("div");
    root.id = ROOT_ID;
    root.setAttribute("data-agy-no-translate", "");
    root.setAttribute("data-pose", "sit");
    root.style.width = rt.sizePx + "px";
    root.style.height = getClipHeight(rt.sizePx) + "px";

    var btn = document.createElement("div");
    btn.className = "agy-gp-btn";
    btn.setAttribute("role", "button");
    btn.setAttribute("aria-label", "Gemini Pet");
    btn.style.width = rt.sizePx + "px";
    btn.style.height = rt.sizePx + "px";

    var anim = document.createElement("div");
    anim.className = "agy-gp-anim";

    Object.keys(FRAMES).forEach(function (k) {
      var img = document.createElement("img");
      img.className = "agy-gp-frame" + (k === "sit" ? " is-active" : "");
      img.setAttribute("data-frame", k);
      img.src = FRAMES[k];
      img.alt = "";
      img.decoding = "async";
      img.draggable = false;
      img.onerror = function () {
        if (k !== "sit" && img.src.indexOf("gemini_sit.webp") === -1) {
          img.src = FRAMES.sit;
        }
      };
      anim.appendChild(img);
    });

    btn.appendChild(anim);
    root.appendChild(btn);

    var finishPointer = function (ev, canceled) {
      if (rt.activePointerId !== null && ev && ev.pointerId !== undefined && ev.pointerId !== rt.activePointerId) return;
      try {
        if (ev && ev.pointerId !== undefined && btn.hasPointerCapture && btn.hasPointerCapture(ev.pointerId)) {
          btn.releasePointerCapture(ev.pointerId);
        }
      } catch (_) {}
      rt.activePointerId = null;
      btn.classList.remove("is-pressed");

      if (!rt.dragging) return;
      var wasMoved = rt.moved;
      rt.dragging = false;
      rt.moved = false;
      updateGuide(null);

      if (canceled) {
        renderFrame();
        return;
      }

      if (wasMoved) {
        var compRect = getComposerRect();
        if (compRect) {
          var snap = computeComposerSnap(rt.dragX, compRect);
          rt.xRatio = snap.ratio;
          saveXRatio(rt.xRatio);
        }
        rt.snappingUntil = Date.now() + 280;
        rt.lastActiveAt = Date.now();
        renderFrame();
      } else {
        var r = root.getBoundingClientRect();
        var px = (ev && typeof ev.clientX === "number") ? ev.clientX : (r.left + r.width * 0.5);
        var py = (ev && typeof ev.clientY === "number") ? ev.clientY : (r.top + r.height * 0.25);
        triggerPoke(px, py);
      }
    };

    btn.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      var compRect = getComposerRect();
      if (!compRect) return;
      e.preventDefault();
      e.stopPropagation();
      var cur = resolveComposerXY(rt.xRatio, compRect, false);
      rt.activePointerId = e.pointerId;
      rt.dragging = true;
      rt.moved = false;
      rt.dragX = cur.x;
      rt.dragY = cur.y;
      rt.dragStartX = cur.x;
      rt.dragStartY = cur.y;
      rt.ptrStartX = e.clientX;
      rt.ptrStartY = e.clientY;
      rt.lastActiveAt = Date.now();
      btn.classList.add("is-pressed");
      try { btn.setPointerCapture && btn.setPointerCapture(e.pointerId); } catch (_) {}
      renderFrame();
    });

    btn.addEventListener("pointermove", function (e) {
      if (!rt.dragging) return;
      if (rt.activePointerId !== null && e.pointerId !== rt.activePointerId) return;
      var dx = e.clientX - rt.ptrStartX;
      var dy = e.clientY - rt.ptrStartY;
      if (!rt.moved && Math.hypot(dx, dy) > 6) {
        rt.moved = true;
        btn.classList.remove("is-pressed");
      }
      if (rt.moved) {
        e.preventDefault();
        var compRect = getComposerRect();
        var vw = window.innerWidth || 360;
        var vh = window.innerHeight || 780;
        rt.dragX = clampNum(rt.dragStartX + dx, 4, vw - rt.sizePx - 4);
        // Allow gentle vertical lift while dragging so user sees full body, then always snap back to composer top border
        var maxY = compRect ? (compRect.top - getClipHeight(rt.sizePx) + 4) : (vh - rt.sizePx);
        var minY = compRect ? Math.max(44, compRect.top - rt.sizePx - 90) : 44;
        rt.dragY = clampNum(rt.dragStartY + dy, minY, maxY);
        if (compRect) updateGuide(computeComposerSnap(rt.dragX, compRect));
        renderFrame();
      }
    });

    btn.addEventListener("pointerup", function (e) { finishPointer(e, false); });
    btn.addEventListener("pointercancel", function (e) { finishPointer(e, true); });

    document.body.appendChild(root);
  }

  function bindComposerActivityListeners() {
    rt.composing = false;
    rt.lastInputKickAt = 0;
    rt.lastRoW = 0;
    rt.lastRoH = 0;
    rt.compRoTimer = 0;
    rt.resizeTimer = 0;

    function isInComposer(t) {
      if (!t || !t.closest) return false;
      return !!t.closest("#antigravity\\.agentSidePanelInputBox, [data-testid='agent-input-box']");
    }

    rt.typingEndIdleId = 0;
    rt.typingEndTimer = 0;
    function cancelTypingEndKick() {
      if (rt.typingEndIdleId && typeof window.cancelIdleCallback === "function") {
        try { window.cancelIdleCallback(rt.typingEndIdleId); } catch (_) {}
        rt.typingEndIdleId = 0;
      }
      if (rt.typingEndTimer) {
        clearTimeout(rt.typingEndTimer);
        rt.typingEndTimer = 0;
      }
    }

    rt.compStartHandler = function (e) {
      if (isInComposer(e && e.target)) {
        cancelTypingEndKick();
        rt.composing = true;
        rt.lastActiveAt = Date.now();
        rt.typingUntil = Date.now() + 2800;
      }
    };
    rt.compEndHandler = function () {
      rt.composing = false;
      rt.lastActiveAt = Date.now();
      rt.typingUntil = Date.now() + 2800;
    };
    rt.focusHandler = function (e) {
      if (isInComposer(e && e.target)) {
        rt.lastActiveAt = Date.now();
        rt.typingUntil = Date.now() + 2800;
        // Wait briefly for soft keyboard animation to settle before positioning once
        kickPet(180);
      }
    };
    rt.inputHandler = function (e) {
      if (!isInComposer(e && e.target)) return;
      cancelTypingEndKick();
      var now = Date.now();
      var wasTyping = now < rt.typingUntil;
      rt.lastActiveAt = now;
      rt.typingUntil = now + 2800;
      // NEVER trigger renderFrame/getBoundingClientRect per keystroke or during IME composing;
      // only kick once on non-typing -> typing transition (throttled >= 500ms).
      if (!wasTyping && !rt.composing && !window.__agyTypingActive && (now - rt.lastInputKickAt) >= 500) {
        rt.lastInputKickAt = now;
        kickPet(120);
      }
    };
    rt.typingEndHandler = function () {
      cancelTypingEndKick();
      var run = function () {
        rt.typingEndIdleId = 0;
        rt.typingEndTimer = 0;
        if (rt.composing || window.__agyTypingActive || document.hidden) return;
        rt.typingUntil = 0;
        rt.cachedCompRect = null;
        rt.cachedObstructedAt = 0;
        kickPet(60);
      };
      if (typeof window.requestIdleCallback === "function") {
        rt.typingEndIdleId = window.requestIdleCallback(run, { timeout: 250 });
      } else {
        rt.typingEndTimer = setTimeout(run, 220);
      }
    };
    rt.actionHandler = function () {
      if (rt.composing || window.__agyTypingActive) return;
      rt.cachedCompRect = null;
      rt.cachedObstructedAt = 0;
      kickPet(140);
    };
    rt.keyHandler = function (e) {
      if (e && (e.key === "Enter" || e.key === "Escape")) {
        rt.composing = false;
        rt.typingUntil = 0;
        rt.cachedCompRect = null;
        rt.cachedObstructedAt = 0;
        kickPet(180);
      }
    };
    rt.resizeHandler = function () {
      if (rt.composing || window.__agyTypingActive) return;
      if (rt.resizeTimer) clearTimeout(rt.resizeTimer);
      rt.resizeTimer = setTimeout(function () {
        rt.resizeTimer = 0;
        if (rt.composing || window.__agyTypingActive) return;
        rt.cachedCompRect = null;
        rt.cachedObstructedAt = 0;
        kickPet(0);
      }, 140);
    };
    rt.visHandler = function () {
      if (document.hidden) {
        if (rt.timer) { clearTimeout(rt.timer); rt.timer = 0; }
      } else {
        rt.cachedCompRect = null;
        rt.cachedObstructedAt = 0;
        kickPet(60);
      }
    };
    rt.agentBusyHandler = function () {
      rt.lastActiveAt = Date.now();
      kickPet(0);
    };
    document.addEventListener("compositionstart", rt.compStartHandler, true);
    document.addEventListener("compositionend", rt.compEndHandler, true);
    document.addEventListener("focusin", rt.focusHandler, true);
    document.addEventListener("input", rt.inputHandler, true);
    document.addEventListener("click", rt.actionHandler, true);
    document.addEventListener("keydown", rt.keyHandler, true);
    window.addEventListener("resize", rt.resizeHandler, { passive: true });
    window.addEventListener("agy:host-resume", rt.visHandler);
    window.addEventListener("agy:agent-busy", rt.agentBusyHandler);
    window.addEventListener("agy:agent-idle", rt.agentBusyHandler);
    window.addEventListener("agy:typing-end", rt.typingEndHandler);
    document.addEventListener("visibilitychange", rt.visHandler);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", rt.resizeHandler, { passive: true });
    }
    if (typeof ResizeObserver === "function") {
      try {
        rt.compRO = new ResizeObserver(function (entries) {
          if (rt.composing || window.__agyTypingActive) return;
          var e0 = entries && entries[0];
          if (e0 && e0.contentRect) {
            var w = Math.round(e0.contentRect.width);
            var h = Math.round(e0.contentRect.height);
            if (Math.abs(w - rt.lastRoW) <= 2 && Math.abs(h - rt.lastRoH) <= 2) return;
            rt.lastRoW = w;
            rt.lastRoH = h;
          }
          if (rt.compRoTimer) clearTimeout(rt.compRoTimer);
          rt.compRoTimer = setTimeout(function () {
            rt.compRoTimer = 0;
            if (rt.composing || window.__agyTypingActive) return;
            rt.cachedCompRect = null;
            kickPet(0);
          }, 180);
        });
        var box = document.querySelector("#antigravity\\.agentSidePanelInputBox, [data-testid='agent-input-box']");
        if (box) rt.compRO.observe(box);
      } catch (_) {}
    }
  }

  function unbindComposerActivityListeners() {
    if (rt.compStartHandler) { document.removeEventListener("compositionstart", rt.compStartHandler, true); rt.compStartHandler = null; }
    if (rt.compEndHandler) { document.removeEventListener("compositionend", rt.compEndHandler, true); rt.compEndHandler = null; }
    if (rt.focusHandler) { document.removeEventListener("focusin", rt.focusHandler, true); rt.focusHandler = null; }
    if (rt.inputHandler) { document.removeEventListener("input", rt.inputHandler, true); rt.inputHandler = null; }
    if (rt.typingEndHandler) { window.removeEventListener("agy:typing-end", rt.typingEndHandler); rt.typingEndHandler = null; }
    if (rt.actionHandler) { document.removeEventListener("click", rt.actionHandler, true); rt.actionHandler = null; }
    if (rt.keyHandler) { document.removeEventListener("keydown", rt.keyHandler, true); rt.keyHandler = null; }
    if (rt.resizeHandler) {
      window.removeEventListener("resize", rt.resizeHandler);
      if (window.visualViewport) window.visualViewport.removeEventListener("resize", rt.resizeHandler);
      rt.resizeHandler = null;
    }
    if (rt.visHandler) {
      window.removeEventListener("agy:host-resume", rt.visHandler);
      document.removeEventListener("visibilitychange", rt.visHandler);
      rt.visHandler = null;
    }
    if (rt.agentBusyHandler) {
      window.removeEventListener("agy:agent-busy", rt.agentBusyHandler);
      window.removeEventListener("agy:agent-idle", rt.agentBusyHandler);
      rt.agentBusyHandler = null;
    }
    if (rt.typingEndIdleId && typeof window.cancelIdleCallback === "function") {
      try { window.cancelIdleCallback(rt.typingEndIdleId); } catch (_) {}
      rt.typingEndIdleId = 0;
    }
    if (rt.typingEndTimer) { clearTimeout(rt.typingEndTimer); rt.typingEndTimer = 0; }
    if (rt.compRoTimer) { clearTimeout(rt.compRoTimer); rt.compRoTimer = 0; }
    if (rt.resizeTimer) { clearTimeout(rt.resizeTimer); rt.resizeTimer = 0; }
    if (rt.compRO) {
      try { rt.compRO.disconnect(); } catch (_) {}
      rt.compRO = null;
    }
  }

  var CSS_TEXT = [
    "#" + ROOT_ID + "{position:fixed;left:0;top:0;z-index:2147483510;overflow:hidden;contain:layout style paint;isolation:isolate;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:opacity .25s ease;}",
    "#" + ROOT_ID + ".is-dragging,#" + ROOT_ID + ".is-snapping{will-change:transform;}",
    "#" + ROOT_ID + ".is-fullbody{overflow:visible;contain:layout style;}",
    "#" + ROOT_ID + ".is-snapping{transition:transform .26s cubic-bezier(.22,1,.36,1),opacity .25s ease;}",
    "#" + ROOT_ID + ".is-sleep{opacity:.88;}",
    "#" + ROOT_ID + " .agy-gp-btn{position:relative;touch-action:none;cursor:grab;transform-origin:50% 85%;transition:transform .2s cubic-bezier(.34,1.56,.64,1);}",
    "#" + ROOT_ID + ".is-dragging .agy-gp-btn{cursor:grabbing;transform:scale(1.06) rotate(-2deg);}",
    "#" + ROOT_ID + " .agy-gp-btn.is-pressed{transform:scaleX(1.06) scaleY(0.88) !important;transition:transform .07s ease-out !important;}",
    /* Avoid non-stop 90fps full-screen Mali GPU burn: sit & sleep stay static; think/stream play a crisp 2-cycle burst on pose change; poke/jump/celebrate stay lively */
    "#" + ROOT_ID + " .agy-gp-anim{width:100%;height:100%;position:relative;pointer-events:none;}",
    "html.agy-typing-active #" + ROOT_ID + " .agy-gp-anim,html.agy-bg-paused #" + ROOT_ID + " .agy-gp-anim{animation-play-state:paused!important;}",
    "#" + ROOT_ID + '[data-pose="peek"] .agy-gp-anim{animation:agyPetPeek 1.2s ease-in-out 1;}',
    "#" + ROOT_ID + '[data-pose="think"] .agy-gp-anim{animation:agyPetThink 1.4s ease-in-out 2;}',
    "#" + ROOT_ID + '[data-pose="stream"] .agy-gp-anim{animation:agyPetWork .72s ease-in-out 2;}',
    "#" + ROOT_ID + '[data-pose="jump"] .agy-gp-anim{animation:agyPetJump .56s cubic-bezier(.34,1.56,.64,1) 3;}',
    "#" + ROOT_ID + '[data-pose="heart"] .agy-gp-anim{animation:agyPetHeart .62s ease-in-out 2;}',
    "#" + ROOT_ID + '[data-pose="error"] .agy-gp-anim{animation:agyPetShake .42s ease-in-out 3;}',
    "#" + ROOT_ID + " .agy-gp-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:top center;opacity:0;pointer-events:none;-webkit-user-drag:none;user-select:none;}",
    "#" + ROOT_ID + " .agy-gp-frame.is-active{opacity:1;}",
    "@keyframes agyPetPeek{0%,100%{transform:translateY(0px) rotate(0deg);}30%{transform:translateY(-2.5px) rotate(-2.5deg);}70%{transform:translateY(-2px) rotate(2.5deg);}}",
    "@keyframes agyPetThink{0%,100%{transform:translateY(0px) rotate(-2.2deg);}50%{transform:translateY(-2.5px) rotate(2.2deg);}}",
    "@keyframes agyPetWork{0%,100%{transform:translateY(0px) scale(1,1);}40%{transform:translateY(-3.5px) scale(.98,1.03);}75%{transform:translateY(.5px) scale(1.02,.98);}}",
    "@keyframes agyPetJump{0%,100%{transform:translateY(0px) scale(1,1);}45%{transform:translateY(-7px) scale(.97,1.04);}80%{transform:translateY(1px) scale(1.03,.97);}}",
    "@keyframes agyPetHeart{0%,100%{transform:translateY(-2px) scale(1);}50%{transform:translateY(-5px) scale(1.04);}}",
    "@keyframes agyPetShake{0%,100%{transform:translateX(0px);}25%{transform:translateX(-2.5px);}75%{transform:translateX(2.5px);}}",
    ".agy-pet-particle{position:fixed;z-index:2147483520;pointer-events:none;font-size:13px;font-weight:700;animation:agyPetParticleRise .92s cubic-bezier(.22,1,.36,1) forwards;}",
    ".agy-pet-particle.is-subtle{font-size:10px;opacity:.78;}",
    "@keyframes agyPetParticleRise{0%{opacity:0;transform:translate(-50%,0) scale(.6);}20%{opacity:1;transform:translate(-50%,-8px) scale(1.05);}100%{opacity:0;transform:translate(-50%,-34px) scale(.88);}}",
    "#" + GUIDE_ID + "{position:fixed;z-index:2147483505;pointer-events:none;border-radius:999px;background:var(--primary,#38bdf8);opacity:0;transition:opacity .12s ease;}",
    "#" + GUIDE_ID + ".show{opacity:.78;}"
  ].join("\n");

  var pluginDef = {
    id: PLUGIN_ID,
    name: "Gemini 娘桌面挂件",
    nameEn: "Gemini Girl Pet Widget",
    version: "2.1.0",
    author: "Built-in",
    description: "纯视觉互动挂件（无文字气泡）：仅吸附在发送框顶部边缘，平时扒框不漏脚，拖动与跳起露出全身腿靴；支持待机微动作/打字探头/休眠、思考与流式工作区分动画及完成庆祝。",
    descriptionEn: "Visual-only Gemini Girl pet docked strictly to the chat composer top edge with idle/peek/sleep, thinking/streaming work animations, and turn-end celebration.",
    icon: "✨",
    builtin: true,
    defaultEnabled: true,
    capabilities: ["overlay", "animations", "composer-dock"],
    actions: [
      {
        label: "重置到发送框右侧",
        labelEn: "Reset to right",
        run: function () {
          rt.xRatio = 0.86;
          saveXRatio(rt.xRatio);
          rt.snappingUntil = Date.now() + 260;
          renderFrame();
        }
      }
    ],
    mount: function (ctx) {
      rt.ctx = ctx;
      rt.mounted = true;
      rt.sizePx = resolveSizePx(ctx.getConfig());
      rt.xRatio = loadXRatio();
      rt.lastActiveAt = Date.now();
      rt.nextIdlePeekAt = Date.now() + 14000;
      rt.lastDisplay = "";
      rt.lastSz = 0;
      rt.lastBoxH = 0;
      rt.lastTransform = "";
      rt.lastDragging = null;
      rt.lastFullBody = null;
      rt.lastSnapping = null;
      rt.lastSleep = null;
      preloadFrames();
      ctx.addStyle(CSS_TEXT);
      ensureDom();
      bindComposerActivityListeners();
      rt.offMetrics = ctx.on("metrics:update", function (m) {
        if (!m) return;
        var tps = (typeof m.latestTps === "number" && isFinite(m.latestTps)) ? m.latestTps : (typeof m.tps === "number" ? m.tps : 0);
        rt.latestTps = tps || 0;
        if (typeof m.contextPercent === "number" && isFinite(m.contextPercent)) {
          rt.latestCtxPct = m.contextPercent;
        }
        rt.lastMetricsAt = Date.now();
        kickPet(0);
      });
      renderFrame();
    },
    onConfigChange: function (cfg) {
      rt.sizePx = resolveSizePx(cfg);
      renderFrame();
    },
    unmount: function (ctx) {
      rt.mounted = false;
      unbindComposerActivityListeners();
      if (rt.timer) { clearTimeout(rt.timer); rt.timer = 0; }
      if (rt.kickRaf) { try { cancelAnimationFrame(rt.kickRaf); } catch (_) {} try { clearTimeout(rt.kickRaf); } catch (_) {} rt.kickRaf = 0; }
      if (rt.pokeTimer) { clearTimeout(rt.pokeTimer); rt.pokeTimer = 0; }
      if (rt.celebrateTimer) { clearTimeout(rt.celebrateTimer); rt.celebrateTimer = 0; }
      if (rt.offMetrics) { rt.offMetrics(); rt.offMetrics = null; }
      var root = document.getElementById(ROOT_ID);
      if (root && root.parentNode) root.parentNode.removeChild(root);
      var guide = document.getElementById(GUIDE_ID);
      if (guide && guide.parentNode) guide.parentNode.removeChild(guide);
      ctx.removeStyle();
      rt.ctx = null;
    }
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
