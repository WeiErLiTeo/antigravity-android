/**
 * patches/web_optimizations/viewport.js - keep --agy-vvh honest while the
 * soft keyboard opens.
 */
function installViewport(global, doc) {
  try {
    if (global.visualViewport) {
      var lastH = 0;
      var vvRaf = 0;
      function applyVv() {
        vvRaf = 0;
        var vv = global.visualViewport;
        if (!vv || !vv.height || !doc.documentElement) return;
        var h = Math.round(vv.height);
        if (lastH && Math.abs(h - lastH) < 4) return;
        lastH = h;
        doc.documentElement.style.setProperty('--agy-vvh', h + 'px');
      }
      function scheduleVv() {
        var vv = global.visualViewport;
        if (!vv || !vv.height) return;
        var h = Math.round(vv.height);
        if (lastH && Math.abs(h - lastH) < 4) return;
        if (!vvRaf) vvRaf = global.requestAnimationFrame(applyVv);
      }
      global.visualViewport.addEventListener('resize', scheduleVv, { passive: true });
      applyVv();
    }
  } catch (e) {}
}
