# `generated/main.js` 全部增量补丁清单与跨版本定位指南

> **重要警告**：`generated/main.js` 是经过压缩打包（minified）的 React/Vite 产物。
> 1. **跨版本（如升级到 2.32.1）时，行号与短变量名（如 `Drc`、`Jrc`、`TY`、`XY`、`DJ`、`xK`、`KXb`、`RXb`）都会重新混淆，请用下面的“稳定字符串/结构锚点”搜索定位，切勿直接硬匹配变量名！**
> 2. **多条语句经常挤在同一行**：不要做整行替换，只精准替换目标函数体或对象字段。

---

## 1. Everforest 主题预设（Light & Dark）

本项可通过配套脚本 [`apply_everforest_preset.py`](./apply_everforest_preset.py) 自动按内容特征注入；若新版本结构有微调，请按如下定位手工补入。

### 1.1 语法高亮配色表（本版变量名为 `Drc`）
- **跨版本搜索锚点**：
  - 搜索 `"Default Light":{comment:"slategray"` 或 `"Solarized Light":{comment:"#93A1A1"` 定位 Light 分支末尾。
  - 搜索 `Vesper:{comment:"#7C7C7C"` 或 `"Solarized Dark":{comment:"#586E75"` 定位 Dark 分支末尾。
- **在 Light 分支末尾（`"Solarized Light":{...}` 之后）追加**：
```javascript
,Everforest:{comment:"#939F91",punctuation:"#829181",property:"#3A94C5",deleted:"#F85552",inserted:"#8DA101",tag:"#F57D26",constant:"#DF69BA",number:"#DF69BA",string:"#8DA101",attrName:"#DFA000",builtin:"#35A77C",operator:"#F57D26",variable:"#5C6A72",attrValue:"#8DA101",keyword:"#F85552",function:"#8DA101",className:"#DFA000",regex:"#35A77C"}
```
- **在 Dark 分支末尾（`Vesper:{...}` 之后）追加**：
```javascript
,Everforest:{comment:"#859289",punctuation:"#9DA9A0",property:"#7FBBB3",deleted:"#E67E80",inserted:"#A7C080",tag:"#E69875",constant:"#D699B6",number:"#D699B6",string:"#A7C080",attrName:"#DBBC7F",builtin:"#83C092",operator:"#E69875",variable:"#D3C6AA",attrValue:"#A7C080",keyword:"#E67E80",function:"#A7C080",className:"#DBBC7F",regex:"#83C092"}
```

### 1.2 主题种子颜色表（本版变量名为 `Jrc`）
- **跨版本搜索锚点**：
  - 搜索 `"Solarized Light":{background:"#FAF4E5"` 定位 Light 种子表末尾。
  - 搜索 `Vesper:{background:"#101010",foregroundOverride:"#FFFFFF",primary:"#FFC799"` 定位 Dark 种子表末尾。
  - 注意：`Preset` 下拉菜单通过 `Object.keys(...)` 动态读取该对象生成列表，只要键名与语法高亮表一致（`Everforest`）即可同时出现在下拉菜单与预览中。
- **在 Light 种子表末尾追加**：
```javascript
,Everforest:{background:"#F8F0DC",foregroundOverride:"#5C6A72",primary:"#4E7525"}
```
- **在 Dark 种子表末尾追加**：
```javascript
,Everforest:{background:"#2D353B",foregroundOverride:"#D3C6AA",primary:"#A7C080",primaryForegroundOverride:"#2D353B",codeForegroundOverride:"#A7C080"}
```

---

## 2. 外观与主题模式跟随系统修复（对应本版 L7955–L7975）

> **踩坑警示**：在本版 L7955 同一行中，`const Wqb=...; var RY={...},SY={...}; const Zqb=..., $qb=...;` 就紧挨在 `function TY()` 前面！**千万不能在替换 `TY()` 时把前面的 `RY`/`SY` 等变量删掉**，否则启动会立即抛出 `ReferenceError: SY is not defined`。

### 2.1 `TY()` 补充 `window.Android.getTheme()` 兜底
- **跨版本搜索锚点**：`"(prefers-color-scheme: dark)").matches`（注意选位于 `Xja` / `cj` 主题解析函数 `UY` 前面那一个判断深色模式的函数，不要改错地方）。
- **改前**：
```javascript
function TY(){var a=Fi();return a!==void 0?a==="dark":typeof window!=="undefined"&&window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)").matches:!1}
```
- **改后**：
```javascript
function TY(){var a=Fi();return a!==void 0?a==="dark":typeof window!=="undefined"&&window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)").matches:typeof window!=="undefined"&&window.Android&&typeof window.Android.getTheme==="function"?window.Android.getTheme()==="dark":!1}
```

### 2.2 主题应用函数（本版 `XY`）同步更新 `document.documentElement` 类名
- **目的**：修复切换浅色模式时 `html.dark` 类残留导致的样式错乱。
- **跨版本搜索锚点**：`document.body.classList.add("theme-standalone")`
- **改前**：
```javascript
document.body.classList.add("theme-standalone");document.body.classList.toggle("dark",a);document.body.classList.toggle("dark-theme",a);document.body.classList.toggle("theme-dark",a);document.body.classList.toggle("theme-light",!a);
```
- **改后**：
```javascript
document.body.classList.add("theme-standalone");document.body.classList.toggle("dark",a);document.body.classList.toggle("dark-theme",a);document.body.classList.toggle("theme-dark",a);document.body.classList.toggle("theme-light",!a);document.documentElement.classList.toggle("dark",a);document.documentElement.classList.toggle("dark-theme",a);document.documentElement.classList.toggle("theme-dark",a);document.documentElement.classList.toggle("theme-light",!a);document.documentElement.classList.toggle("light",!a);
```

### 2.3 系统主题 Hook（本版 `hrb`）兼容旧版 `addListener` 与前台恢复重同步
- **跨版本搜索锚点**：`window.matchMedia("(prefers-color-scheme: dark)");` 且紧邻 `return a?"dark":"light"` 的 React Hook。
- **改前**：
```javascript
var hrb=()=>{var [a,b]=(0,A.useState)(()=>TY());(0,A.useEffect)(()=>{var c=()=>{b(TY())};b(TY());var e=Jja(c);if(typeof window!=="undefined"&&window.matchMedia){var f=window.matchMedia("(prefers-color-scheme: dark)");f.addEventListener("change",c)}return()=>{e();f?.removeEventListener("change",c)}},[]);return a?"dark":"light"};
```
- **改后**：
```javascript
var hrb=()=>{var [a,b]=(0,A.useState)(()=>TY());(0,A.useEffect)(()=>{var c=()=>{b(TY())};b(TY());var e=Jja(c),f=null,g=()=>{document.hidden||c()};if(typeof window!=="undefined"){if(window.matchMedia){f=window.matchMedia("(prefers-color-scheme: dark)");f.addEventListener?f.addEventListener("change",c):f.addListener&&f.addListener(c)}window.addEventListener("focus",c);window.addEventListener("pageshow",c);window.addEventListener("agy:host-resume",c);typeof document!=="undefined"&&document.addEventListener("visibilitychange",g)}return()=>{e();f&&(f.removeEventListener?f.removeEventListener("change",c):f.removeListener&&f.removeListener(c));typeof window!=="undefined"&&(window.removeEventListener("focus",c),window.removeEventListener("pageshow",c),window.removeEventListener("agy:host-resume",c));typeof document!=="undefined"&&document.removeEventListener("visibilitychange",g)}},[]);return a?"dark":"light"};
```

---

## 3. 点击 `@`（Mentions）/ `/`（Actions）按钮插入字符与焦点保活

### 3.1 Lexical 插入文本节点前确保处于有效 ParagraphNode 选区（本版 `DJ`）
- **目的**：无活动选区或选区位于 `RootNode` 时，直接插 `TextNode` 会失败或丢字。
- **跨版本搜索锚点**：`{tag:"skip-scroll-into-view"}` 紧随其后的插入文本工具函数（本版 `var DJ=(a,b)=>{a.update(()=>{var c=aG(b);AI([c])},{discrete:!0})}`）。
  - 注意：`hF()`（`$getSelection`）、`HF()`（`$createRangeSelection`）、`iF()`（`$getRoot`）、`zE()`（`$isElementNode`）、`kWa()`（创建空段落）、`aG()`（`$createTextNode`）、`AI()`（`$insertNodes`）在跨版本中变量名会变，**必须核对新版本对应的 Lexical helper 变量名**。
- **本版改前**：
```javascript
var DJ=(a,b)=>{a.update(()=>{var c=aG(b);AI([c])},{discrete:!0})};
```
- **本版改后**：
```javascript
var DJ=(a,b)=>{a.update(()=>{var c=hF()||HF();if(!c||c.anchor.key==="root"){var f=iF().getLastChild();f&&zE(f)?c=f.selectEnd():(kWa(),c=hF()||HF())}var e=aG(b);c?c.insertNodes([e]):AI([e])},{discrete:!0})};
```

### 3.2 插入 `/` 或 `@` 后保持编辑器焦点（本版 `Ea` 回调）
- **跨版本搜索锚点**：`label:"Actions"` / `label:"Mentions"` 附近使用 `useCallback` 调用 `DJ(..., Ma)` 插入 `"/"` 或 `"@"` 的回调。
- **本版改前**：
```javascript
var Ea=(0,A.useCallback)(Ma=>{q.current?.focus();Ma=c?Ma:` ${Ma}`;q.current&&DJ(q.current,Ma)},[q,c])
```
- **本版改后**：
```javascript
var Ea=(0,A.useCallback)(Ma=>{const Fa=q.current;if(!Fa)return;Fa.focus();Ma=c?Ma:` ${Ma}`;DJ(Fa,Ma);const Ga=()=>{try{const Ha=Fa.getRootElement?.();Ha&&typeof Ha.focus==="function"&&document.activeElement!==Ha&&Ha.focus();Fa.focus()}catch{}};queueMicrotask(Ga);setTimeout(Ga,60)},[q,c])
```

---

## 4. 底部抽屉（`bottom-sheet`）滑动手势与底部裁切修复

### 4.1 向上回溯查找可滚动 HTMLElement 祖先（本版 `xK`）
- **目的**：从 `<svg>` 等非 `HTMLElement` 节点开始触摸时，避免直接判 `null` 导致内部无法滚动。
- **跨版本搜索锚点**：`c="vertical"` 后紧跟着 `"use client";` 的祖先滚动查找函数。
- **改前**：
```javascript
function xK(a,b,c="vertical"){for(a=zu(a)?a:null;a&&a!==b;){if(wK(a,c))return a;a=a.parentElement}return wK(b,c)?b:null};"use client";
```
- **改后**：
```javascript
function xK(a,b,c="vertical"){for(;a&&!zu(a);)a=a.parentElement||a.parentNode;for(;a&&a!==b;){if(wK(a,c))return a;a=a.parentElement}return wK(b,c)?b:null};"use client";
```

### 4.2 Base UI Drawer 防止顶部微抖后锁死反向向上滑动（本版 L5196）
- **跨版本搜索锚点**：`allowSwipe?` 与 `{passive:!1,capture:!0}` 附近（计算 `max:Ja` 与 `ta=yYa(n,M)` 处）。
- **改前**：
```javascript
max:Ja}=xYa(ta,M);ta=yYa(n,M);Ca=ta!==null&&(ta?Ca>0:Ca<0)?ta?Fa<=0:Fa>=Ja:!1;na.allowSwipe?Ea.cancelable&&Ea.preventDefault():Ea.cancelable?Ca?(na.allowSwipe=!0,Ea.preventDefault()):na.allowSwipe=!1:na.allowSwipe=!1}}na.lastX=Aa.clientX;na.lastY=Aa.clientY}}}
```
- **改后**：
```javascript
max:Ja}=xYa(ta,M),dAxis=N?Aa.clientY-na.startY:Aa.clientX-na.startX;ta=yYa(n,M);Ca=ta!==null&&(ta?Ca>0:Ca<0)?ta?Fa<=0:Fa>=Ja:!1;na.allowSwipe?ta!==null&&(ta?dAxis<=0:dAxis>=0)&&Ja>0?na.allowSwipe=!1:Ea.cancelable&&Ea.preventDefault():Ea.cancelable?Ca&&(ta?dAxis>4:dAxis<-4)?(na.allowSwipe=!0,Ea.preventDefault()):na.allowSwipe=!1:na.allowSwipe=!1}}na.lastX=Aa.clientX;na.lastY=Aa.clientY}}}
```

### 4.3 底部抽屉 `bottom-sheet` 安全底边距（本版 L5205）
- **跨版本搜索锚点**：`"data-testid":"bottom-sheet"` 与 `env(safe-area-inset-bottom)`。
- **改前**：`paddingBottom:"max(0px, env(safe-area-inset-bottom))"`
- **改后**：`paddingBottom:"max(10px, env(safe-area-inset-bottom))"`

### 4.4 Flex 滚动容器补充 `min-h-0`（本版 `KL`，L5379）
- **跨版本搜索锚点**：`className:b?"flex-1 overflow-y-auto overscroll-contain":"overflow-hidden"`
- **改前**：`b?"flex-1 overflow-y-auto overscroll-contain":"overflow-hidden"`
- **改后**：`b?"flex-1 min-h-0 overflow-y-auto overscroll-contain":"overflow-hidden"`

### 4.5 底部弹窗设置页内层留白与避免嵌套双滚动（本版 `G_` / `ECb`，L9882）
- **跨版本搜索锚点**：`createContext(!1)` + `useContext(...)` + `aj("w-full bg-transparent",e?"h-full overflow-y-auto":"")`
- **改前**：`e=aj("w-full bg-transparent",e?"h-full overflow-y-auto":"");`
- **改后**：`e=aj("w-full bg-transparent",h?"pb-8":e?"h-full overflow-y-auto":"");`

### 4.6 语法预览组件禁止纵向溢出误判（本版 `Hrc`，L16698）
- **跨版本搜索锚点**：`whiteSpace:"pre",overflowX:"auto"`（位于语法高亮预览块内）。
- **改前**：`whiteSpace:"pre",overflowX:"auto"`
- **改后**：`whiteSpace:"pre",overflowX:"auto",overflowY:"hidden"`

---

## 5. 【11-16 ~ 11-18 新增】自定义模型中继显示名剥离与思考强度（`effort`）按钮增强

> 仅在配合 `web_overlay_files/agy_providers.js` 与 `agy_relay_backend/` 使用多服务商同名模型中继（`__agyr__<connId>__` 路由键）时合入本节。

### 5.1 模型选择器按钮标题剥离中转前缀（本版 `KXb`，L11334）
- **跨版本搜索锚点**：`{name:b.base,effort:c.effort}:{name:a.label}`（位于 `ModelSelectorButton` 之前）。
- **改前**：
```javascript
return b&&c?{name:b.base,effort:c.effort}:{name:a.label}
```
- **改后**：
```javascript
return b&&c?{name:b.base,effort:c.effort}:{name:window.__agyDisplayModelName?window.__agyDisplayModelName(a.label):a.label}
```

### 5.2 模型列表项显示人类可读名称 & 动态渲染思考强度按钮（本版 `RXb`，L11340–L11341）
- **跨版本搜索锚点**：`"data-testid":"model-selector-item","data-model-label":a.label`（以及紧随其后的 `a.isCustom&&A.createElement(...)` 与 `__agySetCustomEffort`）。
- **5.2a 列表项文本剥离 `__agyr__` 前缀**（保持 `data-model-label` 为原始 `a.label` 供分组脚本匹配）：
  - **改前**：`A.createElement("span",{className:"truncate text-xs text-left"},a.label)`
  - **改后**：`A.createElement("span",{className:"truncate text-xs text-left"},window.__agyDisplayModelName?window.__agyDisplayModelName(a.label):a.label)`
- **5.2b 思考强度按钮组增强**（优先采用 `a.efforts`，默认列表补齐 `minimal` 并仅在无 `none`/`off`/`disabled` 时补充 `none`）：
  ```javascript
  a.isCustom&&A.createElement("div",{className:"flex flex-wrap items-center gap-1 px-2 py-1"},A.createElement("span",{className:"text-xs opacity-50"},(window.__agyI18n&&window.__agyI18n.getLanguage()==="zh"?"思考强度:":window.__agyI18n&&window.__agyI18n.getLanguage()==="ru"?"Режим:":"Effort:")),(function(){var base=Array.isArray(a.efforts)&&a.efforts.length?a.efforts.slice():["minimal","low","medium","high","xhigh","max"];if(base.indexOf("none")<0&&base.indexOf("off")<0&&base.indexOf("disabled")<0)base.unshift("none");if(a.effort&&base.indexOf(a.effort)<0)base.push(a.effort);return base})().map(eff=>A.createElement("button",{key:eff,type:"button",title:window.__agyI18n&&window.__agyI18n.getLanguage()==="zh"?(Array.isArray(a.efforts)&&a.efforts.length?"供应商或模型实际支持的档位（含 none 关闭思考）":"手动调节，支持 none 关闭思考"):window.__agyI18n&&window.__agyI18n.getLanguage()==="ru"?"Уровень рассуждения (none — без размышления)":"Reasoning effort (none = disable thinking)",onClick:ev=>{ev.stopPropagation();try{window.__agySetCustomEffort&&window.__agySetCustomEffort(a.label,eff)}catch(_){}},className:"text-xs px-1.5 py-0.5 rounded "+(a.effort===eff?"bg-secondary font-medium":"hover:bg-secondary")},eff)),a.effort&&A.createElement("button",{key:"__agyClear",type:"button",onClick:ev=>{ev.stopPropagation();try{window.__agySetCustomEffort&&window.__agySetCustomEffort(a.label,null)}catch(_){}},className:"text-xs px-1.5 py-0.5 rounded hover:bg-secondary"},"×")),
  ```
