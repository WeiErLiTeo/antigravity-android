# Веб-интерфейс Antigravity: `web/`

> Одностраничное приложение (SPA на базе React), выполняемое в изолированном Android WebView и взаимодействующее с локальным Go/C++ ядром (`language_server`) через loopback HTTPS и нативный Java-мост (`AndroidBridge`).

---

## 1. Архитектурный обзор (Architecture Overview)

Веб-слой Antigravity представляет собой специализированный UI-фронтенд, упакованный в ассеты приложения и оптимизированный для работы на сенсорных экранах Android (ARM64). Вместо загрузки через классическую схему `file:///android_asset/` (блокирующую современные возможности браузера и работу ConnectRPC), интерфейс монтируется в `WebView` через `loadDataWithBaseURL` на доверенный origin loopback-сервера `https://127.0.0.1:<port>/`.

### Архитектурная диаграмма взаимодействий

```mermaid
sequenceDiagram
    autonumber
    participant Host as Android (Activity/AppLoader)
    participant Injector as AppHtmlInjector
    participant WV as WebView (Chromium)
    participant AssetServer as LocalAssetServer
    participant Core as Core Engine (language_server)
    participant Bridge as AndroidBridge (Java)

    Host->>Injector: inject(index.html, bridge, theme)
    Note over Injector: Внедряет CSP, __APP_CONFIG__, __AG_ENDPOINTS__,<br/>__AG_CSRF__, __AG_NATIVE_BRIDGE_TOKEN__ и startup_ready.js
    Injector-->>Host: Patched HTML
    Host->>WV: loadDataWithBaseURL("https://127.0.0.1:port/", HTML, ...)

    critical Загрузка ассетов и скриптов
        WV->>AssetServer: GET /generated/patches/web_optimizations.js
        AssetServer-->>WV: 200 OK (локальный файл из files/web/)
        WV->>AssetServer: GET /generated/main.js
        AssetServer-->>WV: 200 OK (локальный 9.5MB бандл)
    end

    Note over WV: Выполнение скриптов boot, patches и main.js
    
    opt Вызовы RPC / Ядро
        WV->>Core: POST /exa.language_server_pb.LanguageServerService/...
        Note over WV,Core: Fetch-rewrite перенаправляет вызовы на CoreBase<br/>с заголовком x-codeium-csrf-token
        Core-->>WV: ConnectRPC / SSE Stream Response
    end

    opt Готовность UI и синхронизация темы
        WV->>Bridge: onUiReady(token)
        Bridge->>Host: dismissSplash() (Скрытие сплэш-скрина)
        WV->>Bridge: setThemeByUser(theme)
        Bridge->>Host: Обновление цвета статус-бара и шторки
    end
```

---

## 2. Структура файлов и каталогов

```
web/
├── build.sh                      # Баш-оркестратор сборщика фрагментов и патчера
├── src.manifest                  # Декларативный манифест сборки web/generated/**
├── patch_main.py                 # Патчер upstream main.js (Desktop Mode + монохромное Eza)
├── index.html                    # Корневой HTML-шаблон хоста приложения
├── main.js                       # Исходный (upstream) обфусцированный бандл React UI (~9.9 МБ)
├── jetbox.css                    # Стили специфичных контролов и терминала
├── compiled_tailwind.css         # Базовый скомпилированный бандл Tailwind CSS
├── prism_bundle.js               # Бандл подсветки синтаксиса PrismJS (defer)
├── diff_worker.js                # Web Worker для фонового вычисления строковых диффов
├── audio_processor.js            # AudioWorkletProcessor для потокового аудио 16 kHz
├── antigravity-icon.png          # Иконка приложения
├── google_signin.svg             # Векторный ассет кнопки входа
├── symbols-icons/                # Локальный кэш иконок Material Symbols
├── workers/                      # Модули интеграции с PDF.js
│   ├── pdf.min.mjs               # Библиотека PDF.js core
│   ├── pdf.worker.mjs            # Воркер парсинга PDF
│   └── pdfjs_loader.mjs          # Мост между Closure compiler и ESM PDF.js
├── generated/                    # Каталог артефактов сборки (генерируется build.sh)
│   ├── main.js                   # Пропатченный рабочий бандл приложения
│   ├── bridge.core.js            # Ядро моста, полифиллы и рерайтер fetch
│   ├── boot/                     # Скрипты ранней инициализации (<head>)
│   │   ├── custom-elements-guard.js
│   │   └── theme-bootstrap.js
│   └── patches/                  # Мобильные патчи и адаптеры
│       ├── web_optimizations.js
│       ├── touch_model_menu.js
│       ├── theme_sync.js
│       └── startup_ready.js
├── src/                          # Модульные исходники фрагментов бандлов
│   ├── boot/                     # Фрагменты раннего старта
│   ├── core/                     # Фрагменты ядра моста (namespace, csrf, fetch, ...)
│   └── patches/                  # Фрагменты функциональных патчей
└── tests/
    └── selftest.sh               # Тест сборки и проверки целостности исходников
```

---

## 3. Конвейер сборки бандлов (Bundling Pipeline)

Сборка веб-слоя выполняется утилитой [`build.sh`](build.sh) на основе манифеста [`src.manifest`](src.manifest). Пайплайн спроектирован так, чтобы гарантировать **неизменность апстримного файла `main.js`**: все изменения вносятся исключительно в копию в `web/generated/main.js`.

### Синтаксис `src.manifest`
- `bundle iife <path>` — объявляет бандл с оборачиванием в изолированную IIFE `(function(){ ... })();`. Если исходные фрагменты бандла уже имеют собственное замыкание верхнего уровня, `build.sh` автоматически пропускает повторную обертку, предотвращая появление вложенных `(function(){(function(){...})()})();`.
- `bundle <path>` — объявляет бандл с прямой конкатенацией без замыкания.
- `src/<path>` — добавляет фрагмент кода в текущий открытый бандл.
- Строки `#` и `;` считаются комментариями.

### Генерируемые бандлы

| Бандл (`web/generated/...`) | Режим | Размер | Назначение |
|---|---|---|---|
| **`boot/custom-elements-guard.js`** | IIFE | ~514 B | Предотвращает краш при повторной регистрации Custom Elements в overlay-бандлах. |
| **`boot/theme-bootstrap.js`** | IIFE | ~1.3 KB | Мгновенно применяет `light`/`dark` до первого рендера, предотвращая мигание экрана. |
| **`bridge.core.js`** | IIFE | ~12 KB | Полифилл `window.process`, конфигурация, CSRF, discovery эндпоинтов и перехватчик `fetch`. |
| **`patches/web_optimizations.js`** | IIFE | ~2.2 KB | Ликвидация 300мс задержки тапа, фиксация высоты `--agy-vvh` при открытии IME, GPU-композитинг. |
| **`patches/touch_model_menu.js`** | IIFE | ~6.7 KB | Адаптация hover-меню выбора моделей Base UI под сенсорный ввод. |
| **`patches/theme_sync.js`** | IIFE | ~4.7 KB | MutationObserver за классами `<html>`/`<body>` и передача смены темы в нативный Android. |
| **`patches/startup_ready.js`** | IIFE | ~4.7 KB | Детектор первого полезного рендера DOM и перехватчик JS-ошибок для `AndroidBridge`. |
| **`main.js`** | Raw + Patch | ~9.5 MB | Рабочий бандл React UI, пропатченный скриптом `patch_main.py`. |

### Проверка валидности (Verification)
После сборки `build.sh` запускает статический синтаксический анализатор V8 (`node --check`) для каждого сгенерированного файла. Если Node.js не установлен в окружении, проверка пропускается с информационным предупреждением.

---

## 4. Патчинг основного бандла (`patch_main.py`)

Скрипт [`patch_main.py`](patch_main.py) выполняет динамическую модификацию скомпилированного и обфусцированного бандла `main.js`:

1. **Идемпотентность**: Перед патчингом проверяется наличие маркеров `"Desktop Mode"` или `"ag_desktop_mode"`. Если они присутствуют, повторное применение пропускается.
2. **Внедрение Desktop Mode Toggle**:
   - Находится сигнатура хуков компонента Appearance:
     ```python
     hook_pattern = re.compile(r'(var\s+[A-Za-z0-9_$]+=[A-Za-z0-9_$]+!==3,\s*[A-Za-z0-9_$]+=[A-Za-z0-9_$]+!==2,\s*[A-Za-z0-9_$]+=[A-Za-z0-9_$]+=>\s*[A-Za-z0-9_$]+=>\{.*?\};)')
     ```
   - Внедряются React-хуки `useState` и `useCallback`, связывающие состояние с `window.Android.isDesktopMode()` и `localStorage.getItem('ag_desktop_mode')`.
   - Находится вызов `createElement` для секции `{label:"Theme"}` и сразу за ним инжектируется элемент настройки Desktop Mode с переключателем (`Switch`).
3. **Монохроматизация логотипа Eza**:
   - Upstream-логотип Antigravity содержит жестко зашитый многоцветный SVG (`mask0_6153_71`).
   - Патчер заменяет тело компонента `var Eza=...` на монохромный плоский SVG, использующий CSS-токены `text-[#9AA0A6]` (тёмная тема) и `text-[#5F6368]` (светлая тема).

---

## 5. Взаимодействие с нативным Android (`AndroidBridge`)

Веб-приложение выполняется в WebView, где объект `Android` (а также псевдоним `window.AndroidBridge`) зарегистрирован через `addJavascriptInterface`.

### Инъекции во время загрузки (`AppHtmlInjector`)
Перед передачей разметки в движок WebView, Java-класс `AppHtmlInjector` внедряет в `<head>`:
- **Strict Content Security Policy (CSP)**: запрет небезопасных внешних фреймов и объектов, ограничение `worker-src 'self' blob:`.
- **Глобальные параметры конфигурации**:
  - `window.__APP_CONFIG__` — JSON-параметры среды (версия, платформа, пути к воркспейсу).
  - `window.__AG_ENDPOINTS__` — адрес core-сервера (`core`, `core_http`, `enginePort`).
  - `window.__AG_CSRF__` — криптографический CSRF-токен для авторизации в `language_server`.
  - `window.__AG_HOST_THEME__` / `window.__AG_RESOLVED_THEME__` — начальная тема хоста (`dark` / `light` / `system`).
  - `window.__AG_NATIVE_BRIDGE_TOKEN__` — криптографический 32-байтный одноразовый токен для авторизации привилегированных вызовов (сброс сплэша, сохранение блобов).
- **Скрипт сигнала готовности**: `<script src="./generated/patches/startup_ready.js"></script>`.

### Интерфейсы моста `window.Android`

| Метод | Сигнатура | Назначение |
|---|---|---|
| `onUiReady` | `(token: string) => void` | Вызывается скриптом `startup_ready.js` при первом реальном рендере DOM для скрытия нативного сплэш-экрана. |
| `onUiError` | `(token: string, message: string) => void` | Передает критические фатальные ошибки JS в нативный логкат и экран ошибки. |
| `setThemeByUser`| `(theme: string) => boolean` | Передает выбранную пользователем тему (`light`/`dark`) для обновления цвета системных баров Android. |
| `onVisualThemeChanged` | `(theme: string) => void` | Сигнализирует о смене активного CSS-оформления. |
| `getTheme` | `() => string` | Возвращает текущую системную тему устройства. |
| `isDesktopMode` | `() => boolean` | Проверяет, включен ли режим широкого десктопного Viewport. |
| `setDesktopMode`| `(enabled: boolean) => void` | Динамически переключает User-Agent и Viewport WebView между мобильным и десктопным режимами. |
| `openDirectoryPicker` | `() => void` | Запускает системный диалог выбора папки (SAF Document Tree) для открытия проекта. |
| `saveBlob` | `(token, base64, filename, mime) => void` | Безопасное сохранение сгенерированных веб-интерфейсом блобов в хранилище `Downloads`. |
| `printArtifact` | `(token, html, title) => void` | Рендеринг HTML-документа через системный `PrintManager` (экспорт Markdown-файлов и артефактов в PDF через `ERb` / `FRb`). |

---

## 6. Подсистемы веб-слоя

### 6.1. Подсистема тем (Theme Engine)
1. **Ранняя стадия (`theme-bootstrap.js`)**: Выполняется синхронно в `<head>`. Читает `?hostTheme=` или `__AG_HOST_THEME__`. Моментально ставит класс `dark`/`light` на `document.documentElement` и задает `style.colorScheme`. Исключает белый блик при запуске в тёмной теме.
2. **Синхронизация во время работы (`theme_sync.js`)**: 
   - `MutationObserver` отслеживает изменение класса темы (`<html>`, `<body>`) и DOM-мутации, отфильтрованные по `OVERLAY_NODE_SEL` и прямым потомкам `<body>` (игнорируя поток чата и ввод).
   - Слушатель `window.addEventListener('storage')` отслеживает смену темы во вкладках.
   - Слушатель `matchMedia('(prefers-color-scheme: dark)')` реагирует на системное расписание день/ночь.
   - Замер фоновых баров (`sampleBars` -> `notify()`) на кликах объединяется через `180ms` дебаунс (`scheduleBarsOnly`), события `transitionend`/`animationend` фильтруются по оверлеям и откладываются при `window.__agyScrollingActive`, что убирает шторм `elementsFromPoint()` + `getComputedStyle()`.

### 6.2. Мобильные оптимизации (Mobile & Touch Optimizations)
- **`web_optimizations.js`**:
  - Zero-specificity правила `:where(...)` с `touch-action: manipulation` (включая `html`, `body`, кнопки, инпуты, `[role="menuitem"]`, `[role="option"]`, `[contenteditable="true"]`, `code` без перебивания `.touch-none` и зума диаграмм), а также `touch-action: pan-y; overscroll-behavior-y: contain` на скролл-контейнерах убирают задержки маршрутизации касаний в Chromium; для `[data-testid="bottom-sheet"]` правило `touch-action: pan-y` сужено до `overflow-y-auto` / `overflow-auto`, а для горизонтальных блоков с `overflow-x: auto` задано `touch-action: pan-x pan-y`.
  - `contain: style` на `[data-testid="agent-turn"], [data-testid="cascade-step"]` изолирует пересчёт стилей без `contain: layout` (чтобы не ломать `position: fixed` попапы).
  - `visualViewport.addEventListener('resize')` динамически пересчитывает переменную `--agy-vvh` в пикселях, предотвращая дергание поля чата при выезде клавиатуры IME.
  - Выборочный `transform: translateZ(0)` форсирует GPU-слои только для ключевых контейнеров скролла (`chat-container`, `.scrollable`), предотвращая исчерпание видеопамяти и зависания RenderThread на чипах ARM Mali.
- **`touch_model_menu.js` и `provider_model_groups.js`**:
  - Выпадающий список выбора моделей Antigravity в библиотеке Base UI открывает меню уровней размышления (Low / Medium / High) исключительно по hover-событию мыши; патч перехватывает тапы в capture-фазе и эмулирует раскрытие подменю (`70мс`/`260мс`).
  - `touch_model_menu.js` фильтрует мутации через `hasPanelMutation` и пропускает `scheduleScan` при `window.__agyScrollingActive`.
  - `provider_model_groups.js` фильтрует нерелевантные мутации чата через `hasRelevantMutation`, пропускает скрытые/закрытые панели и активный скролл, используя фолбэк-интервал `1800мс`.

### 6.3. Мост ядра и транспорт (Core Transport & Fetch Rewrite)
- **`bridge.core.js`**:
  - Создает стаб `window.process` (Linux / ARM64 / renderer) со стандартными методами `cwd()` и `nextTick()`.
  - Переопределяет `window.fetch`. Все запросы к ConnectRPC-маркерам (`exa.language_server_pb.`, `exa.host_bridge_pb.`, `/exa.`) переписываются на целевой origin ядра `https://127.0.0.1:<enginePort>`.
  - Автоматически инжектирует CSRF-заголовок `x-codeium-csrf-token` и параметр `csrf_token`.
  - Содержит логику ретрая `fetchWithStartupRetry` (до 30 попыток с шагом 120мс), что предотвращает сбои первого запроса, если фронтенд стартовал раньше, чем TLS-сокет ядра завершил биндинг.

### 6.4. Воркеры и аудиопроцессинг
- **PDF Pipeline (`workers/`)**: изолированная работа с документами в воркере `pdf.worker.mjs` без блокировки главного потока UI.
- **Diff Calculation (`diff_worker.js`)**: вычисление статистики изменений строк (алгоритм Майерса $O(ND)$ с отсечением совпадающих префиксов и суффиксов) вынесено в Web Worker.
- **Voice / Audio Processor (`audio_processor.js`)**: зарегистрирован как `AudioWorkletProcessor` с именем `audio-streaming-processor`. Осуществляет потоковый даунсемплинг аудиопотока микрофона до 16 кГц PCM (`Int16Array`) для отправки в мультимодальные модели.

### 6.5. Оверлей настроек AGY (Settings Overlay)
Оверлейные скрипты `agy_*.js` / `agy_tools.sh` не входят в бандлы `generated/`, они инжектируются нативным слоем поверх UI настроек:
- **`agy_tools.sh`** — бэкенд «Настройки → Инструменты» (запускается только нативным мостом `AgyTools`). Содержит операции `status/install/remove/upgrade/npm/sdk/ndk/policy/verify`.
  - Все сетевые операции (`pkg update`, `pkg install`, `npm install`, загрузка SDK/NDK) обёрнуты в `pkg_retry` (до 3 попыток с бэкоффом) и используют curl с `--retry-all-errors`: без этого обрывы соединения (curl error 35 «Recv failure: Connection reset by peer», частые в мобильных/VPN-сетях) приводили к сбоям установки с 3–4 попыток.
  - Загрузка NDK (~1 ГБ) докачивается с `-C -` с фолбэком на полную перезагрузку.
- **`agy_providers.js`** — страница «Провайдеры» (Claude/OpenAI/Gemini-совместимые API).
  - «Загрузить модели»: base URL нормализуется (концевые `/`, лишний `/v1` для Anthropic). Если провайдер не реализует список моделей (например, Anthropic-эндпоинт MiMo отвечает 404 на `/v1/models`, хотя `/v1/messages` работает), выполняется фолбэк-запрос OpenAI-совместимого каталога того же хоста (`<origin>/v1/models`).
  - Ручное добавление моделей: поле «ID модели» + кнопка «Добавить» и кнопка удаления (✕) у каждой модели — для провайдеров без каталога моделей.
- **`agy_shield.js`** — «Настройки → Безопасность»: политики `autoExecutionPolicy` и др. пишутся в `config.json → userSettings`; список разрешений `globalPermissionGrants` (формат `action(target)`, см. https://antigravity.google/docs/permissions) хранится там же. Записи с переводами строк отбрасываются ядром как невалидные — для «не спрашивать» используются правила-уайлдкарды вида `command(*)`. Кэширует кнопку/язык (`cachedShieldBtn`, `cachedShieldLang`), пропускает лишние обновления `MutationObserver` и использует интервал `1600мс` (с пропуском при скрытой вкладке и `window.__agyScrollingActive`).
- **`agy_plugin_bridge.js` & `agy_dashboard_ui.js`** — мост плагинов (`window.__agyPlugins` / `window.__agyLoadDashboardUi`) и оверлей телеметрии Pulse:
  - Рендерит компактный индикатор `#agy-pulse-chip` (`tok/s`) рядом с переключателем модели и bottom-sheet панель `#agy-pulse-sheet` по `/pulse_telemetry.json`.
  - Кэширует привязку DOM, тему и типографику чипа (O(1) ранний выход в `MutationObserver` без `getComputedStyle`), пропускает `JSON.parse()` при неизменном payload.
  - Реализует единый zero-reflow обработчик системного «Назад» (`window.__agyBack.__pulseUnifiedBack` + fallback в `agy_ru.js` / `agy_zh.js`): использует `.textContent` вместо `.innerText`, фильтрует видимые (не `inert`/`hidden`) оверлеи, закрывает попапы/подстраницы настроек/`AuxPane` обратно в экран чата (`/c/$cascadeId`) и не выкидывает в Lobby `/`.
  - Оптимизации UI (`agy_ru.js`, `agy_zh.js`, `agy_i18n.js`, `agy_ru.css`, `agy_brand.js`):
    - **`agy_zh.js`**: глобальный `touchend` копирования inline-кода переведён на `{ passive: true, capture: true }` (быстрый выход через `activeCodeEl` и защита `lastTouchCopyAt` от дубля с `dblclick`), чтобы не блокировать compositor WebView; `pollEnhancements()` использует dirty-флаг вне поля ввода, пропускает скролл/скрытую вкладку и работает раз в `1400мс`; по клику раскрытия `[data-testid="thinking-collapsible-trigger"]` выполняется ленивый батчевый POST-перевод английского блока размышлений через бесплатный `clients5.google.com` (без API-ключа) с сохранением `<code>` узлов, LRU-кэшем (250 записей) и 12-сек бэкоффом при `429`.
    - **`agy_i18n.js`**: откладывает `flush()` во время `window.__agyScrollingActive`, вызывает `mcpCatalog()` только при наличии `[data-testid='add-mcp-screen']` в `pending` и пропускает `isProtected` в `attributes`.
    - **`agy_ru.js` & стили**: отключены лишние синхронные рефлоу и O(DOM)-сканы на скролле (`badgeSheetPresent`, `hasSelectPopup`, `hasCompactCandidate`, `cachedComposerBox` в `isAttachmentMutation`, `hasSheetOrPortalMutation`, `attachSubagentButton` `1500мс` с паузой на скролле, ранний выход в `THINK_ACTIVE`), размытие `backdrop-filter: blur(...)` удалено в пользу сплошного фона (`--agy-glass-blur: none`).
    - **Composer Focus Guard & Send-при-IME (`agy_ru.js`)**: перехватывает и `HTMLElement.prototype.focus`, и `Selection.prototype.addRange` (`3500мс`, учёт kept-mounted `[data-testid='bottom-sheet']`/`[data-select-popup]`, обновление таймера на `pointerdown`+`click`), чтобы выбор модели или закрытие меню не поднимали клавиатуру обратно (сохраняя фокус для самого редактора, `#typeahead-menu`, `Mentions`/`Actions`/`Browser`, вложений и инпутов настроек); для активной `button[data-testid='send-button']` при открытой клавиатуре вызывается `preventDefault()` на `pointerdown`/`mousedown`, чтобы отправка срабатывала с первого нажатия без предварительного скрытия IME.
- **`agy_error_hints.js`** (инжектируется из `agy_plugin_bridge.js` / fallback в `agy_zh.js` и подключается в `index.html`): диагностирует статус `[data-testid="agent-loading"]` (`Model unavailable, retrying...`) и карточки/блоки ошибок (`model output error` / пустой ответ, `429`, `400`, `401/403`, `5xx`), отображает активную модель/провайдера/effort/шлюз (`48158` vs `48159`) и предупреждает о конфликте `anthropic` + `effort` через шлюз `48158`.

---

## 7. Результаты аудита: архитектурные костыли и рекомендации

В ходе аудита веб-слоя выявлен ряд архитектурных нюансов, узких мест и костылей:

| Проблема / Костыль | Локация | Описание риска | Рекомендация по исправлению |
|---|---|---|---|
| **Отсутствие авто-сборки веб-слоя в пайплайне APK** | `modules/builder/05_stage_assets.py` | Скрипт `05_stage_assets.py` проверял и собирал `env`, но для `web/` просто копировал существующий `web/generated/`. Если разработчик правил `web/src/**` и не запустил `web/build.sh` вручную, в APK попадал устаревший бандл. | **[Исправлено]** В `05_stage_assets.py` добавлен автоматический вызов `bash web/build.sh` перед стадированием ассетов. |
| **Утечка `src.manifest` в финальный релизный APK** | `modules/builder/05_stage_assets.py` | В списке игнорируемых файлов `web_ignore` отсутствовал `src.manifest`, из-за чего исходный манифест сборщика попадал в ресурсы продакшн-APK. | **[Исправлено]** `"src.manifest"` добавлен в кортеж исключений `web_ignore`. |
| **Хрупкий Regex-патчинг `main.js`** | `web/patch_main.py` | Патчер завязан на точные сигнатуры обфусцированных переменных React (`var C=g!==3,D=g!==2...`) и содержит захардкоженные запасные имена компонентов (`item_comp="v3"`, `switch_comp="dX"`). При смене версии бандла возможен сбой инъекции или `ReferenceError`. | Реализовать верификацию синтаксиса через AST-парсер либо добавить строгие тесты проверки наличия интерфейса в CI. |
| **Избыточная двойная обертка IIFE** | `web/src.manifest`, `src/boot/theme-bootstrap.js` | Исходник `theme-bootstrap.js` уже имеет собственное замыкание `(function(){...})()`, а в манифесте объявлен как `bundle iife`. В итоге генерировался двойной вложенный IIFE. | **[Исправлено]** В `web/build.sh` добавлена проверка `is_already_iife`, предотвращающая повторное оборачивание уже закрытых фрагментов. |
| **Зависимость от `/tmp` на Android** | `web/build.sh` (строка 28) | Вызов `mktemp "${TMPDIR:-/tmp}/..."` падал на Android при отсутствии `$TMPDIR` в окружении, так как каталога `/tmp` в системе нет. | **[Исправлено]** Заменено на переносимый и безопасный путь `${TMPDIR:-${HOME:-.}/.tmp}` с автоматическим созданием каталога. |
| **Захардкоженный fallback CSRF** | `web/src/core/csrf.js` (строка 13) | Если токен не передан через `__AG_CSRF__` и отсутствует в DOM, используется константа `'agy-standalone-token'`. | Генерировать случайный UUID/Hex fallback-токен при инициализации вместо статической константы. |
| **Несогласованность схемы порта в discovery** | `web/src/core/endpoints.js` (строка 50) | При парсинге URL-параметра `?port=` выставляется `ENDPOINTS.core_http = 'http://127.0.0.1:' + port;`, хотя ядро работает исключительно по HTTPS. | Заменить схему на `https://127.0.0.1:` для единообразия с TLS-транспортом. |
| **Эмуляция событий тача через задержки** | `web/src/patches/touch_model_menu/` | Раскрытие меню моделей опирается на последовательность `setTimeout(..., 70)` и `setTimeout(..., 260)`. При сильной загрузке CPU задержки могут не успеть сработать. | Использовать MutationObserver или события смены фокуса для подтверждения открытия подменю. |

---

## 8. Проверка и тестирование (Verification)

Для проверки целостности и собираемости веб-слоя запустите тест самодиагностики:

```bash
bash web/tests/selftest.sh
```

Тест выполняет:
1. Создание изолированной временной копии директории `web/`.
2. Фиксацию контрольной суммы SHA-256 исходного `main.js`.
3. Запуск сборки `web/build.sh` и патчера `patch_main.py`.
4. Проверку, что исходный `main.js` остался неизменным.
5. Проверку генерации всех файлов и валидность путей в `index.html`.
6. Верификацию отсутствия повторных IIFE-оберток в сгенерированных бандлах.
