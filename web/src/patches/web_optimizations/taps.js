/**
 * patches/web_optimizations/taps.js - kill the 300ms double-tap delay.
 */
'use strict';

function installTaps(doc) {
  try {
    var style = doc.createElement('style');
    style.setAttribute('data-agy', 'web-optimizations');
    style.textContent =
      ':where(html,body,button,a,[role="button"],[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],[role="option"],[role="tab"],input,select,textarea,[contenteditable="true"],[data-testid="agent-input-box"],[data-testid="model-selector-trigger"],code){touch-action:manipulation;}' +
      ':where([data-testid="chat-container"]){touch-action:pan-y;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch;}' +
      ':where(.scrollable,[class*="overflow-y-auto"],[data-testid="bottom-sheet"] [class*="overflow-y-auto"],[data-testid="bottom-sheet"] [class*="overflow-auto"]){touch-action:pan-y;-webkit-overflow-scrolling:touch;}' +
      ':where([data-testid="bottom-sheet"] [style*="overflow-x: auto"],[data-testid="bottom-sheet"] [style*="overflow-x:auto"]){touch-action:pan-x pan-y;}';
    (doc.head || doc.documentElement).appendChild(style);
  } catch (e) {}
}
