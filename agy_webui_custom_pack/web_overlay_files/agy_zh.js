/* Antigravity — Simplified Chinese (zh-CN) Localization & Runtime Enhancements
 * Zero-conflict architecture: hooks into agy_i18n.js without modifying custom panel logic.
 */
(function () {
  "use strict";
  if (window.__agyZhInstalled) return;
  window.__agyZhInstalled = true;

  var ZH_EXACT = {"Download File": "下载文件", "Close Panel": "关闭面板", "Open Blame in Code Search": "在代码搜索中查看归属", "Swarm": "蜂群", "Orchestrator": "编排器", "Orchestrator Settings": "编排器设置", "Orchestrator Model": "编排规划模型", "Executor Model": "执行模型", "The Orchestrator's own planner": "编排器内置规划模型", "Offloads routine steps to a faster executor. Same quality, fewer tokens used.": "将常规步骤交给更快的执行模型处理，保持同等质量并减少 Token 消耗。", "Send message": "发送消息", "Application": "应用程序", "Application Updates": "应用更新", "Antigravity for Android": "Antigravity Android 版", "Automatic GitHub Releases OTA updates enabled.": "已启用 GitHub Releases 自动在线更新。", "Software Updates": "软件更新", "Check for Updates": "检查新版本", "Checking…": "正在检查…", "Checking GitHub Releases for updates…": "正在检查 GitHub Releases 更新…", "Downloading…": "正在下载…", "Restart to Update": "重启更新", "Update": "更新", "Downloaded & verified · keeps all data": "已下载并校验 · 保留全部数据", "Backup & Restore": "备份与恢复", "Portable User Data": "可迁移用户数据", "Check for updates": "检查新版本", "Download & Install Update": "下载并安装更新", "Export Backup": "导出备份", "Restore Backup": "恢复备份", "Exporting…": "正在导出…", "Restoring…": "正在恢复…", "Exporting": "正在导出", "Restoring": "正在恢复", "Conversations & Artifacts": "对话记录与产物", "Skills, Rules & Plugins": "技能、规则与插件", "Projects & Settings": "项目与设置", "OAuth sign-in tokens, private keys (.jks, .netrc, SSH/ADB), and scratch caches are excluded.": "不包含 OAuth 登录令牌、私钥（.jks、.netrc、SSH/ADB）与临时缓存。", "Select at least one category below to export.": "请至少勾选下方一个分类再导出。", "Calculating category sizes…": "正在计算各分类大小…", "Exporting backup…": "正在导出备份…", "Restoring backup…": "正在恢复备份…", "Featured": "精选推荐", "Marketplace": "市场", "Bundles": "扩展包", "Suggested Prompts": "推荐提示词", "Search customizations...": "搜索自定义...", "Built for Android": "专为 Android 打造", "Google Workspace": "Google 办公套件", "Build with Google": "与谷歌一起构建", "Native ARM64 plugins engineered for Android: GPU video production, Ghidra binary analysis, local GitHub MCP, headless Chromium, and Shizuku.": "专为 Android 打造的原生 ARM64 插件：支持 GPU 视频剪辑、Ghidra 二进制逆向分析、本地 GitHub MCP、无头浏览器与 Shizuku 自动化。", "Native ARM64 plugins engineered for Android: Blender 5.0 3D + GPU video studio (Rust), Remotion 4.0 React video studio (Rust), Ghidra binary analysis, ARTEX Dual-Graph AppSec & Blue-Team Defense Suite (Rust + SQLite), Unity 6 Studio + Official CLI, 2D/3D Rust game studio, local GitHub MCP, headless Chromium, persistent ADB bridge, and Shizuku.": "专为 Android 打造的原生 ARM64 插件：涵盖 Blender 5.0 3D 与 GPU 视频工作室、Remotion 4.0 视频制作、Ghidra 二进制分析、ARTEX 安全防御套件、Unity 6、2D/3D Rust 游戏开发、本地 GitHub MCP、无头浏览器、持久 ADB 与 Shizuku。", "Prototype, build & run modern apps that users love with Firebase's backend, AI, and operational infrastructure.": "使用 Firebase 的后端、AI 与运维基础设施，快速构建并运行应用。", "Connect to Google Workspace, including Docs, Sheets, Slides, Drive, and Calendar.": "连接 Google Workspace，涵盖文档、表格、幻灯片、云端硬盘与日历。", "Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.": "基于 Google 开发者平台构建应用，包括 Android、Chrome、Gemini 与 Google Cloud。", "Universal native ARM64 Android video studio: 16:9 YouTube, Vlogs, Split-Screen Podcasts, 9:16 TikTok/Reels & 60fps Keynote trailers via GPU h264_mediacodec, neural ES/EN/PT voiceover, rootless CapCut drafts & Shizuku.": "Android 原生 ARM64 视频工作室：支持横竖屏视频剪辑、GPU 硬件编码、语音配音、免 Root 剪映草稿导出与 Shizuku 自动化。", "302 native ARM64 Rust MCP tools for static software inspection, multi-format binary analysis (ELF, PE, Mach-O, APK/DEX, .NET, WASM, Electron/JS), clean-room rebuilding, and on-demand Android ARM64 Ghidra 12.1.4 decompilation.": "内置 302 个原生 ARM64 Rust 工具：支持多格式二进制静态分析（ELF/PE/APK/DEX/WASM 等）与按需调用 Ghidra 反编译。", "91 native ARM64 GitHub MCP tools (repos, PRs, code review, issues, Actions CI/CD, code search & security) + 1-command Bionic Git/GH OAuth bridge — 100% local on Android without Docker.": "内置 91 个原生 GitHub 工具（仓库、PR、代码审查、Issue、Actions 等），纯本地运行，无需 Docker。", "Android ARM64 headless Chromium automation, DOM/network inspection, and Core Web Vitals debugging via Chrome DevTools MCP.": "Android 原生无头浏览器自动化，支持页面元素、网络请求抓取与性能调试。", "On-device Android CLI (`android` bridge + Shizuku `rish`), official skills & Android Knowledge Base adapted for ARM64.": "本机 Android CLI 命令行工具与 Shizuku 桥接，内置官方开发技能与知识库。", "Curated collection of agent skills for science tasks.": "面向科研任务的精选智能体技能合集。", "Read, draft, and edit docs.": "阅读、起草与编辑 Google 文档。", "Read, write, and format spreadsheets.": "读写与排版 Google 电子表格。", "Read, edit, and export presentations.": "阅读、编辑与导出 Google 幻灯片。", "Search, upload, download, and share files.": "搜索、上传、下载与分享云端硬盘文件。", "Check availability, schedule events, and RSVP.": "查询日程空闲、安排会议与回复邀请。", "Build applications with the Gemini Interactions API and Live API, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.": "使用 Gemini API 构建应用，支持文本、图像、视频、语音生成与实时多模态流式交互。", "Using the Google Antigravity Python SDK to build AI agents": "使用 Google Antigravity Python SDK 构建 AI 智能体。", "Search and retrieve official documentation across Google Cloud, Gemini, Android, Firebase, Flutter, and Web. Requires Google Cloud credentials (ADC) or an API key.": "检索 Google Cloud、Gemini、Android、Firebase、Flutter 与 Web 官方文档。", "Keep your coding agent up to date with the latest web best practices.": "让你的编码代理了解最新的网络最佳实践。", "Integration skill and tools for Google Maps Platform APIs": "Google Maps 平台 API 集成技能与工具。", "Official plugin for Dart and Flutter that installs Flutter/Dart Skills, Rules, Custom Agents, and Dart MCP server for building natively compiled, visually stunning applications for mobile, web, desktop, and embedded devices from a single codebase": "Dart 与 Flutter 官方插件，提供跨平台开发技能、规则、专属代理与 Dart MCP 服务。", "Google Cloud guidance for coding agents: first-project onboarding, authentication and credential selection, and safety-critical validation for gcloud CLI commands. Includes the Google Developer Knowledge MCP server for grounded, up-to-date Google Cloud documentation.": "Google Cloud 开发助手插件，提供项目初始化、凭证配置、gcloud 命令安全校验与实时官方文档查询。", "Keyboard shortcuts for quick navigation and control.": "用于快速导航和控制的键盘快捷键。", "Manage your keybinding scheme and customize shortcuts in VS Code.": "管理快捷键方案，并在 VS Code 中自定义键位。", "Keybinding Scheme": "快捷键方案", "Reset All to Defaults": "全部恢复默认", "No keyboard shortcuts found matching your filter.": "未找到匹配的快捷键。", "Navigation": "导航", "Conversation": "对话", "Layout": "布局", "See less": "收起", "Interface recovered from a view error": "界面已从视图异常中恢复", "Retry View": "重试当前视图", "Reload Interface": "重新加载界面", "Voice Mode": "语音模式", "Overview": "概览", "Modified Files": "已修改文件", "Open File": "打开文件", "Running": "正在运行", "Automations": "自动化任务", "Customizations": "定制", "Interface Layout": "界面布局", "Knowledge Work": "知识工作", "Simplified interface for research, writing, and everyday tasks.": "面向研究、写作与日常任务的精简界面。", "Software Engineering": "软件工程", "Full interface for coding, developer tools, and managing agents.": "面向编程、开发工具与多代理管理的完整界面。", "Configure what the agent can do in local and remote conversations.": "配置代理在本地和远程对话中的可执行权限。", "This Computer": "本机设备", "Remote": "远程环境", "Controls permissions for remote conversations.": "控制远程对话中的代理权限。", "Chat Input": "聊天输入", "Enter to Send": "回车发送", "Send messages with the keyboard's Enter key instead of starting a new line.": "按键盘回车键直接发送消息，而非换行。", "Voice mode": "语音模式", "Voice": "语音音色", "The voice used in Voice mode. Powered by Gemini Live.": "语音模式使用的朗读音色，由 Gemini Live 驱动。", "The voice Jetski speaks with.": "语音助手朗读时使用的音色。", "Not set": "未设置", "Microphone": "麦克风", "Input device for voice mode and dictation.": "用于语音模式和语音听写的输入设备。", "System default": "系统默认", "Search tabs, files and more": "搜索标签页、文件及更多内容", "Search tabs, files and more...": "搜索标签页、文件及更多内容…", "Side Question": "侧边提问", "Side Question Selection": "对选中内容侧边提问", "Move Conversation Up": "向上移动对话", "Move Conversation Down": "向下移动对话", "now": "刚刚", "Providers": "模型服务商", "Providers mode": "启用自定义服务商模式", "Antigravity": "Antigravity（原版）", "Owl": "猫头鹰", "Lynx": "猞猁", "LSX monogram": "LSX 徽标", "Angular X": "棱角 X", "Blue": "蓝色", "Indigo": "靛蓝", "Violet": "紫罗兰", "Pink": "粉色", "Red": "红色", "Orange": "橙色", "Amber": "琥珀色", "Emerald": "祖母绿", "Teal": "青色", "Slate": "石板灰", "Sky": "天蓝", "Lime": "青柠色", "Green": "绿色", "Yellow": "黄色", "App icon & logo": "应用图标与徽标", "Owl, lynx, LSX monogram or angular X. Immediately updates the header logo, login screen, splash screen and home-screen app icon.": "支持原版反重力、猫头鹰、猞猁、LSX 徽标或棱角 X。切换后立即更新顶部徽标、登录页、启动页及桌面图标。", "UI and button colour": "界面与按钮主题色", "Accent colour: sets the tint for buttons, active controls and UI accents.": "强调色：设置按钮、激活控件和界面高亮元素的主题色调。", "Recolor logos and icons": "同步调整徽标与图标颜色", "When on — UI logos (header, login, splash) are tinted with the selected accent color": "开启时，界面内的徽标（顶部、登录页、启动页）会随所选强调色同步着色", "When off — all 4 logos and icons retain original designer colors (matching the launcher icon)": "关闭时，所有徽标与图标保持原始设计配色（与桌面图标一致）", "App icon applied: ": "已切换应用图标：", "Native bridge is unavailable — header logo updated.": "原生桥接不可用，仅更新了顶部徽标。", "Accent colour applied: ": "已应用强调色：", "Logo recoloring enabled": "已开启徽标随主题变色", "Original logo colors restored": "已恢复徽标原始配色", "Security": "安全防护", "Security preset": "安全预设", "Custom": "自定义", "Manually customize individual settings.": "手动自定义各项安全与权限设置。", "Non-workspace file access": "工作区外文件访问权限", "Always ask": "每次询问", "Allow": "允许", "Deny": "拒绝", "Internet access": "网络访问权限", "Enabled": "已开启", "Disabled": "已禁用", "Terminal auto execution": "终端命令自动执行", "Request review": "每次请求确认", "Proceed in sandbox": "在沙盒中自动执行", "Always proceed": "始终自动执行（不询问）", "Sandbox": "沙盒隔离", "Off": "关闭", "Commands run directly. Required for no-approval mode on Android.": "命令直接在原生环境运行。Android 端免确认自动执行模式必须关闭沙盒。", "On": "开启", "Does not work on Android (no bwrap): every command will ask to run outside the sandbox.": "Android 端不支持桌面级 bwrap 沙盒：开启后每条命令都会弹窗询问是否在沙盒外运行。", "Browser JavaScript": "浏览器 JavaScript 执行", "Ask first": "每次询问", "Always run": "始终允许", "Settings are still loading…": "设置正在加载中…", "Apply": "应用", "Close": "关闭", "Close panel": "关闭面板", "Speech recognition": "语音输入识别", "In-chat voice input. For provider models it recognises locally on-device, no API key.": "聊天框语音输入。使用第三方模型时支持本地离线或系统识别，无需 API 密钥。", "Enable voice input": "开启语音输入", "Recognition engine": "识别引擎", "Auto": "自动", "Offline Vosk if available, else system": "优先使用离线 Vosk，不可用时回退系统语音识别", "System recogniser": "系统语音识别", "Offline (Vosk)": "离线识别 (Vosk)", "On-device, no internet, continuous": "本地设备离线运行，无需联网，支持连续听写", "Model is not bundled in this APK": "当前安装包未内置离线语音模型", "System": "系统内置", "Android SpeechRecognizer (one phrase per tap)": "调用 Android 系统语音识别（每次点击识别一句）", "Language": "识别语言", "Follow interface language": "跟随界面语言", "Russian": "俄语", "English": "英语", "Chinese": "简体中文", "简体中文": "简体中文", "In standard mode (non-provider) dictation goes through the core and ignores these settings.": "在标准模式（非自定义服务商）下，语音输入由核心服务处理，不受此处设置影响。", "Providers & API keys": "自定义服务商与 API 密钥", "Custom Providers Integration": "第三方模型服务商接入", "Connect third-party models by API: Claude-, OpenAI- and Gemini-compatible. Works as a mode: on = your providers, off = the standard Google models (the core can't do both at once).": "通过 API 接入第三方大模型：支持 OpenAI、Claude (Anthropic) 与 Gemini 兼容接口。开启后使用你配置的服务商模型，关闭则恢复标准官方模型。", "Enable tools in all models": "为所有模型启用工具调用", "Concise answers": "精简回答模式", "Strict types & tests": "严格类型与测试检查", "No custom providers yet. Add a connection below.": "暂未添加自定义服务商，请在下方添加连接。", "Add connection": "添加服务商连接", "Edit connection": "编辑服务商连接", "Delete connection": "删除连接", "Connection name": "连接名称", "e.g. My Claude": "例如：我的 DeepSeek / Claude", "API type": "接口类型 (API Type)", "OpenAI-compatible": "OpenAI 兼容接口", "Claude-compatible (Anthropic)": "Claude 兼容接口 (Anthropic)", "Gemini-compatible": "Gemini 兼容接口", "OpenAI, DeepSeek, Groq, Together, OpenRouter, Ollama, vLLM, LM Studio…": "支持 OpenAI、DeepSeek、硅基流动、Groq、OpenRouter、Ollama、vLLM 等…", "Anthropic and proxies speaking the Messages API.": "支持 Anthropic 官方及兼容 Messages API 的中转服务。", "Google AI Studio and generateContent proxies.": "支持 Google AI Studio 及兼容 generateContent 的中转服务。", "Base URL": "接口地址 (Base URL)", "API key": "API 密钥 (API Key)", "Key: ••••": "密钥：••••", "not set": "未设置", "not provided": "未提供", "Load models": "获取模型列表", "Loading models…": "正在获取模型列表…", "Loaded models: ": "已加载模型数：", "Added models": "已添加的模型", "If the provider has no model list, add model IDs manually (e.g. mimo-v2.6-pro).": "如果服务商不支持拉取模型列表，请手动输入模型 ID（如 deepseek-chat）。", "Add": "添加", "Remove": "移除", "Remove model": "移除模型", "Model settings": "模型参数配置", "Context (from provider /models)": "上下文窗口（来自服务商 /models）", "Context: ": "上下文：", "Reasoning": "推理思考", "Reasoning mode": "思考强度模式", "Reasoning: ": "思考：", "Effort (manual setting)": "思考强度（手动指定）", "Effort: ": "思考强度：", "Documented levels (comma-separated, if known)": "支持的强度档位（逗号分隔，如 low,medium,high）", "Levels are not invented: leave empty if the provider did not document them. The chosen effort is injected by the gateway for this model only.": "若服务商未说明档位请留空。所选思考强度仅由本地网关针对该模型注入。", "Tool / function calls": "工具与函数调用 (Function Calling)", "Tools: ": "工具：", "Images: ": "图片理解：", "Audio: ": "音频理解：", "Video: ": "视频理解：", "These are model capabilities. App support for each attachment type is separate.": "以上为模型自身能力声明，应用内对各类附件的支持相互独立。", "The selected models are in the chat model selector, \"Custom\" section (with the reasoning mode). If you changed a provider or models, tap \"Apply\" so the core re-reads the settings.": "所选模型会出现在聊天框左下角模型选择器的“自定义”分组下。修改服务商或模型后，请点击“应用并重启核心”使配置生效。", "Apply (restart core)": "应用（重启核心）", "Apply and Restart Core": "应用并重启核心", "Restarting the core to apply changes… (a few seconds)": "正在重启核心服务以应用更改…（约需数秒）", "Save": "保存", "Saved": "已保存", "Cancel": "取消", "yes": "支持", "no": "不支持", "unknown": "未知", "tokens": "词元 (tokens)", "models: ": "模型：", "Configured: images ": "已配置：图片 ", "documented levels: ": "可用档位：", "provider API response": "服务商接口返回", "MCP Servers": "MCP 服务器", "UTCP & OpenAPI": "UTCP 与 OpenAPI", "Forward active MCP tools to external LLM providers (OpenAI, Claude, DeepSeek).": "将已启用的 MCP 工具同步转发给第三方大模型（OpenAI、Claude、DeepSeek 等）。", "Install Complete MCP Stack (1-Click)": "一键安装完整 MCP 运行环境", "Starting full installation of MCP packages...\n": "正在开始安装完整 MCP 软件包环境...\n", "Add Custom MCP Server": "添加自定义 MCP 服务器", "Custom MCP Server": "自定义 MCP 服务器", "Connect any local script (Node.js / Python / Go) or remote SSE server.": "连接任意本地脚本（Node.js / Python / Go）或远程 SSE 服务器。", "Specify server identifier, executable command, arguments and environment variables.": "请填写服务器标识、可执行命令、启动参数及环境变量。", "Server ID": "服务器 ID", "Command": "执行命令", "Arguments (comma-separated)": "启动参数（逗号分隔）", "Env Variables (comma-separated)": "环境变量（逗号分隔，如 KEY=VAL）", "Add Server": "添加服务器", "Delete Server": "删除服务器", "Restore Clean Config": "恢复纯净配置", "Restore clean mcp_config.json without npx/docker?": "确定要恢复不含 npx/docker 的纯净 mcp_config.json 配置吗？", "Search MCP servers (name, tags, description)...": "搜索 MCP 服务器（名称、标签、描述）...", "All": "全部", "Search & Web": "搜索与网页", "Dev & Code": "开发与代码", "Cloud": "云服务", "Universal Tool Calling Protocol (UTCP)": "通用工具调用协议 (UTCP)", "Universal protocol for direct tool and API calling without intermediate proxy servers. Connects OpenAPI/Swagger 3.0 specs and native JSON manuals. The @utcp/mcp-bridge exports tools to Antigravity and custom models (OpenAI, Claude, DeepSeek).": "无需中间代理即可直接调用工具与 API 的通用协议。支持接入 OpenAPI/Swagger 3.0 规范与原生 JSON 手册，并通过桥接器导出给 Antigravity 与第三方模型。", "Install UTCP Stack": "安装 UTCP 协议栈", "Installing full UTCP stack...\n": "正在安装完整 UTCP 协议栈 (@utcp/mcp-bridge, @utcp/sdk, @utcp/http, @utcp/file, @utcp/cli)...\n", "Add UTCP Manual / OpenAPI": "添加 UTCP 手册 / OpenAPI", "Connect any OpenAPI 3.0 specification (URL) or local JSON UTCP manual. Tools become immediately available to Antigravity core and all LLMs.": "接入任意 OpenAPI 3.0 规范链接 (URL) 或本地 JSON 手册，工具将立即对 Antigravity 核心与所有大模型生效。", "Source Type": "来源类型", "HTTP OpenAPI 3.0 / Swagger JSON (URL)": "HTTP OpenAPI 3.0 / Swagger JSON (URL)", "HTTP REST Endpoint (URL)": "HTTP REST 接口地址 (URL)", "Specification URL or file path": "规范 URL 或本地文件路径", "Authorization Header (optional)": "认证请求头 Authorization（可选）", "Connected UTCP Manuals": "已接入的 UTCP 手册", "Ready-to-use UTCP API Catalog": "即用型 UTCP 免费 API 目录", "Popular free APIs without authentication keys, optimized for AI agents.": "无需密钥即可调用的常用免费 API，专为 AI Agent 优化。", "Test Tools": "测试工具", "Running tools discovery via Node.js...": "正在通过 Node.js 扫描可用工具...", "Core restarted. MCP changes applied.": "核心已重启，MCP 配置已生效。", "Please enter server name and command!": "请输入服务器名称和执行命令！", "Please enter manual ID and source URL/path!": "请输入手册 ID 和来源 URL 或路径！", "Safe filesystem access to read, inspect and modify files in storage (/storage/emulated/0).": "安全访问手机共享存储 (/storage/emulated/0) 以读取、检查和修改文件。", "Knowledge graph for long-term memory, entities and relations across sessions.": "跨会话长期记忆知识图谱，持久保存实体与关联信息。", "Deep sequential reasoning, decomposition and planning server.": "深度分步推理、任务拆解与规划服务器。", "Global web search and local queries via the official Brave Search API.": "通过官方 Brave Search API 进行全球网页搜索与本地查询。", "Full GitHub integration: code search, repo management, PRs, branches and issues.": "GitHub 完整集成：代码搜索、仓库管理、PR、分支与 Issue 操作。", "Instant lookup of up-to-date documentation for libraries, frameworks and APIs.": "实时检索各类开源库、框架与 API 的最新官方文档。", "Reference MCP server showcasing tools, prompts, resources and roots.": "展示工具、提示词、资源与根目录能力的参考 MCP 服务器。", "Remote access to Stitch API tools via Google Cloud Proxy.": "通过 Google Cloud 代理远程访问 Stitch API 工具。", "Accurate weather forecast and current temperature by coordinates worldwide without API key.": "无需 API 密钥即可按全球坐标查询精准天气预报与实时气温。", "Comprehensive data on world countries (capitals, currencies, population, languages).": "全球国家综合数据查询（首都、货币、人口、语言等）。", "Live cryptocurrency prices (BTC, ETH, TON, SOL) in USD/EUR/RUB and 24h change.": "实时加密货币行情（BTC、ETH、TON、SOL）及 24 小时涨跌幅。", "Detect country, city, coordinates and ISP for any IP address.": "查询任意 IP 地址所属国家、城市、经纬度坐标与运营商。", "User Customizations & Skills": "自定义扩展与技能中心", "Forward active skills, subagents, rules and tools to third-party LLMs (OpenAI, Claude, DeepSeek).": "将已启用的技能、子代理、全局规则和工具同步注入给第三方大模型。", "Sync All": "全部同步", "Tools, skills, subagents and instructions synchronized with all custom providers!": "工具、技能、子代理与全局指令已同步至所有自定义服务商！", "Skills": "技能 (Skills)", "Rules & Instructions": "规则与指令", "Subagents": "子代理 (Subagents)", "Plugins": "插件 (Plugins)", "Search skills by name or description...": "按名称或描述搜索技能...", "Create Skill": "创建技能", "Create Custom Skill": "创建自定义技能", "Edit Skill": "编辑技能", "Teach the agent custom runbooks, build steps, tests or project guidelines.": "教 Agent 掌握自定义操作手册、构建步骤、测试流程或项目规范。", "Skill ID (lowercase, hyphens, e.g. my-git-flow)": "技能 ID（小写字母与连字符，如 my-git-flow）", "When to use (Agent trigger description)": "触发时机描述（告诉 Agent 何时调用该技能）", "Use this skill when the user asks to...": "当用户要求执行以下操作时使用此技能...", "Skill Title\n\n## Steps:\n1. Check...\n2. Run command...": "技能标题\n\n## 执行步骤：\n1. 检查...\n2. 运行命令...", "Skill is stored in ~/.gemini/config/skills/<name>/SKILL.md and discovered across projects.": "技能保存在 ~/.gemini/config/skills/<名称>/SKILL.md，在所有项目中自动生效。", "Skill successfully saved!": "技能保存成功！", "Please enter skill ID and trigger description!": "请填写技能 ID 和触发时机描述！", "Built-in": "内置", "Built-in Skill": "内置技能", "User Skill": "用户技能", "Plugin Skill": "插件技能", "From Plugins": "来自插件", "Copy to My Skills to Edit": "复制到“我的技能”以编辑", "Copy to user skills for editing": "复制到用户技能以便编辑", "View": "查看", "Edit": "编辑", "Delete": "删除", "Loading skill content...": "正在加载技能内容...", "Global User Instructions (AGENTS.md)": "全局用户指令 (AGENTS.md)", "Instructions (AGENTS.md)": "全局指令 (AGENTS.md)", "These instructions are injected into the agent system prompt for every conversation, applying to standard and custom models.": "这些指令会自动注入到每次对话的系统提示词中，对官方模型与自定义模型均生效。", "Reload from Disk": "从磁盘重新加载", "Restore Default Android Rules": "恢复默认 Android 规则", "Restore AGENTS.md to default Android rules?": "确定要将 AGENTS.md 恢复为默认 Android 环境规则吗？", "Save Instructions": "保存全局指令", "Instructions AGENTS.md saved successfully!": "全局指令 AGENTS.md 保存成功！", "Loading instructions...": "正在加载全局指令...", "Autonomous Subagents": "自主子代理 (Subagents)", "Subagents run in isolated contexts in parallel with the main agent. Supports both built-in subagents and custom roles stored in ~/.gemini/config/agents/.": "子代理在独立上下文中与主 Agent 并行运行，支持系统内置子代理及保存在 ~/.gemini/config/agents/ 下的自定义角色。", "Create Subagent": "创建子代理", "Create Custom Subagent": "创建自定义子代理", "Edit Subagent": "编辑子代理", "Save Subagent": "保存子代理", "Define role ID, model (inherit / pro / flash), tool permissions (write/terminal, MCP) and system prompt.": "定义角色 ID、使用模型、工具权限（文件读写/终端、MCP）及系统提示词。", "Subagent ID (lowercase, hyphens, e.g. code-reviewer)": "子代理 ID（小写字母与连字符，如 code-reviewer）", "Display Title (Role)": "显示名称（角色名）", "Description (when to delegate to this subagent)": "职责描述（何时委派给该子代理）", "Delegate to this subagent when...": "当需要处理以下任务时委派给该子代理...", "Subagent Model": "子代理模型", "inherit — Use current chat model (Recommended)": "inherit — 跟随当前聊天模型（推荐）", "pro — Deep reasoning & complex tasks": "pro — 深度推理与复杂任务", "flash — Fast research, reading & docs": "flash — 快速检索、阅读与文档", "flash_lite — Ultra-light model": "flash_lite — 超轻量快速模型", "Allowed Tool Groups": "允许使用的工具组", "Allow file edits & terminal commands (enable_write_tools)": "允许修改文件与执行终端命令 (enable_write_tools)", "Allow MCP server tools (enable_mcp_tools)": "允许调用 MCP 服务器工具 (enable_mcp_tools)", "Allow spawning nested subagents (enable_subagent_tools)": "允许创建嵌套子代理 (enable_subagent_tools)", "Subagent System Prompt (Markdown)": "子代理系统提示词 (Markdown)", "Subagent System Prompt:": "子代理系统提示词：", "Subagent Role\n\nYou are a specialized subagent...": "子代理角色设定\n\n你是一个专注于...的子代理", "Subagent is saved in ~/.gemini/config/agents/<id>.md and synced with agent rules.": "子代理保存在 ~/.gemini/config/agents/<id>.md 并自动与 Agent 规则同步。", "Please enter subagent ID and description!": "请填写子代理 ID 和职责描述！", "Built-in System Subagents": "系统内置子代理", "Custom Subagents": "自定义子代理", "Subagent Role Catalog (1-Click Install)": "预设子代理角色库（一键安装）", "Pre-configured specialized subagents for code review, Android debugging, security auditing, testing and documentation.": "预配置的专用子代理：涵盖代码审查、Android 调试、安全审计、自动化测试与文档架构。", "Invoke in Chat": "在聊天中调用", "Code Reviewer": "代码审查员", "Deep code review for bugs, data races, memory leaks and architecture issues (read-only).": "深度检查代码缺陷、并发竞态、内存泄漏与架构问题（只读模式）。", "Android Debugger (Logcat & APK)": "Android 调试专家 (Logcat & APK)", "Android crash diagnostics, logcat/stacktrace analysis, Gradle, JNI and jadx-agy/apktool.": "Android 崩溃诊断、logcat/堆栈分析、Gradle、JNI 及 jadx-agy/apktool 逆向分析。", "Security Auditor": "安全审计员", "Test Engineer (QA & Tests)": "测试工程师 (QA & 测试)", "Writing and running unit/integration tests (pytest, vitest, jest, JUnit, go test).": "编写并运行单元与集成测试（pytest、vitest、jest、JUnit、go test）。", "Docs Architect": "文档架构师", "Generating and updating README.md, CHANGELOG.md, Mermaid architecture diagrams and API docs.": "生成与维护 README.md、CHANGELOG.md、Mermaid 架构图及 API 文档。", "DB Architect / Code Reviewer": "数据库架构师 / 代码审查", "Schema design and query tuning for SQLite — the native Android database.": "针对 Android 原生 SQLite 数据库进行表结构设计与查询性能优化。", "Installed Plugins": "已安装插件", "Plugins bundle procedural skills, rules and MCP servers. You can toggle them on or off.": "插件整合了流程技能、规则与 MCP 服务器，可随时开启或关闭。", "Create Plugin": "创建插件", "Create Custom Plugin": "创建自定义插件", "Create custom plugin...": "创建自定义插件...", "Plugin ID (lowercase, hyphens, e.g. my-tools-plugin)": "插件 ID（小写字母与连字符，如 my-tools-plugin）", "Plugin Description": "插件描述", "Bundle of tools and runbooks for...": "用于...的工具与操作手册集合", "Plugin will be scaffolded in ~/.gemini/config/plugins/<id> with plugin.json and skills/ folder.": "将在 ~/.gemini/config/plugins/<id> 下生成包含 plugin.json 与 skills/ 目录的插件脚手架。", "Please enter plugin ID!": "请输入插件 ID！", "Plugin Catalog (1-Click Install)": "插件市场目录（一键安装）", "Curated packs of skills, instructions and workflows ready to install with one click.": "精选技能、规则与工作流扩展包，支持一键安装。", "Uninstall Plugin": "卸载插件", "Restart Core to Apply Plugins": "重启核心以应用插件", "Core restarted. Plugin changes applied.": "核心已重启，插件变更已生效。", "Designing, building and shipping Firebase projects: Auth, Firestore, Functions.": "设计、构建与发布 Firebase 项目：包含 Auth、Firestore 与云函数。", "Integration with Google Workspace: Docs, Sheets, Slides, Drive and Cloud API.": "集成 Google Workspace：操作 Docs、Sheets、Slides、Drive 与 Cloud API。", "Building AI agents with the Python SDK for Antigravity.": "使用 Antigravity Python SDK 构建 AI Agent。", "Semantic conventional commits automation and structured pull request reviews.": "语义化 Git 提交自动生成与结构化 PR 代码审查。", "Data science & machine learning pack with Pandas, NumPy and data visualization skills.": "数据科学与机器学习扩展包：涵盖 Pandas、NumPy 与数据可视化技能。", "Agent skill pack for scientific work: methods, statistics and research formatting.": "科研辅助技能包：涵盖研究方法、统计分析与论文排版规范。", "Write & Terminal": "文件读写与终端", "Read-only": "只读模式", "Trigger:": "触发条件：", "Role:": "角色：", "Category:": "分类：", "Save Changes": "保存更改", "Save & Activate": "保存并启用", "Tools": "开发工具箱", "Tools menu": "工具箱菜单", "Components": "开发环境与组件", "Development components inside the app: Node.js for plugins, Java, Android SDK/NDK, compilers. Installed into the agent environment and available to it right away.": "应用内置开发环境组件：涵盖插件所需的 Node.js、Java、Android SDK/NDK 与各类编译器，安装后立即对 Agent 生效。", "Presets": "一键预设包", "App plugins": "应用插件基础环境", "Android app (Gradle)": "Android 应用开发 (Gradle)", "Native code (NDK)": "原生 C/C++ 开发 (NDK)", "Flutter & Dart": "Flutter & Dart 跨平台开发", "Node.js and JavaScript": "Node.js 与 JavaScript", "Python": "Python 环境", "C / C++ and build": "C / C++ 与构建工具", "Java and Kotlin": "Java 与 Kotlin", "Android: APK build": "Android：APK 编译与签名工具", "Android SDK": "Android SDK 平台与构建工具", "Android NDK": "Android NDK 原生开发套件", "Other languages": "其他编程语言", "Git and utilities": "Git 与终端实用工具", "Archives": "压缩与归档工具", "Recommended. Required by plugins, MCP servers and extensions.": "推荐安装。插件、MCP 服务器及扩展运行所必需。", "Instead of LTS when the newest version is needed. Do not install together with LTS.": "需要最新特性时可代替 LTS 版本。请勿与 LTS 版本同时安装。", "JavaScript package manager.": "JavaScript 包管理器。", "TypeScript compiler via npm -g.": "通过 npm -g 安装的 TypeScript 编译器。", "Python package manager.": "Python 包管理器。", "C/C++ compiler; needed by node-gyp and NDK builds.": "C/C++ 编译器，node-gyp 原生模块与 NDK 编译所必需。", "LLVM linker.": "LLVM 链接器。", "Classic Makefile-based build system.": "经典的 Makefile 构建工具。", "Cross-platform build system generator for C/C++.": "跨平台 C/C++ 构建系统生成器。", "Fast build system used by CMake and NDK.": "CMake 与 NDK 使用的高速构建工具。", "Retrieves compiler flags for installed system libraries.": "查询已安装系统库的编译与链接参数。", "Build and dependency management system for Java.": "Java 与 Android 构建及依赖管理系统。", "Builds Android projects.": "用于构建 Android 项目。", "Kotlin language compiler.": "Kotlin 语言编译器。", "Resource packaging and APK alignment; zipalign is included in aapt.": "Android 资源打包与 APK 对齐工具（aapt 已内置 zipalign）。", "DEX compiler.": "DEX 字节码编译器。", "APK signing v1–v4.": "APK 签名工具（支持 v1–v4 签名方案）。", "Decode and rebuild APKs.": "反编译与回编译 APK 安装包。", "DEX → Java decompiler.": "DEX 转 Java 源码反编译器。", "Debugging over Wi-Fi and via Shizuku.": "通过无线调试或 Shizuku 连接调试。", "Android platforms and build tools.": "Android 平台源码库与构建工具。", "Downloaded from dl.google.com with sdkmanager. Needs OpenJDK (installed automatically). x86 build-tools binaries are replaced with native aapt/aapt2/zipalign.": "通过 sdkmanager 从 Google 官方源下载，自动配置 OpenJDK，并将 x86 构建工具替换为 ARM64 原生 aapt/aapt2/zipalign。", "Android 17 preview platform (API 37.1)": "Android 17 预览版平台 (API 37.1)", "Android 17 preview platform (API 37.0)": "Android 17 预览版平台 (API 37.0)", "Android 16 platform (API 36)": "Android 16 平台 (API 36)", "Android 15 platform (API 35)": "Android 15 平台 (API 35)", "Android 14 platform (API 34)": "Android 14 平台 (API 34)", "Android 17 canary preview. Requires --channel=3 in sdkmanager.": "Android 17 Canary 预览版，需要 sdkmanager 开启 --channel=3。", "Early Android 17 preview. Requires --channel=3 in sdkmanager.": "早期 Android 17 预览版，需要 sdkmanager 开启 --channel=3。", "android.jar for compiling against Android 16.": "用于编译 Android 16 应用的 android.jar。", "android.jar for compilation. Recommended.": "编译 Android 应用所需的 android.jar（推荐）。", "android.jar for compiling against Android 14.": "用于编译 Android 14 应用的 android.jar。", "Build tools for Android 17 preview (canary channel).": "Android 17 预览版构建工具（Canary 通道）。", "Build tools for Android 16.": "Android 16 构建工具。", "Required by Gradle (d8, lib). Recommended.": "Gradle 编译必需（包含 d8 与依赖库，推荐安装）。", "Build tools for Android 14.": "Android 14 构建工具。", "Android headers and libraries for clang.": "供 clang 使用的 Android 系统头文件与基础库。", "Libraries for arm, x86, x86_64.": "适用于 arm、x86、x86_64 的跨架构库文件。", "Full NDK (Termux build)": "完整版 NDK（Termux 适配版）", "Full NDK": "完整版 NDK", "ndk-build and CMake toolchain for Gradle. ~1 GB, from github.com/lzhiyong/termux-ndk.": "适用于 Gradle 的 ndk-build 与 CMake 工具链，约 1 GB（来自 termux-ndk）。", "Cross-platform SDK for Android/Web apps. Automatically patched for Android bionic userspace via agy-fix-flutter.": "跨平台 Android/Web 应用开发 SDK，安装后自动通过 agy-fix-flutter 适配 Android 原生环境。", "Flutter SDK + Dart + bionic libc autopatch.": "包含 Flutter SDK、Dart 与 Bionic libc 自动补丁。", "SDK for Flutter development.": "Flutter 开发套件。", "Rust compiler and cargo package manager.": "Rust 编译器与 cargo 包管理器。", "Go language compiler.": "Go 语言编译器。", "Version control system.": "分布式版本控制系统。", "Manage GitHub repos and releases from the terminal.": "在终端中管理 GitHub 仓库、PR 与版本发布。", "SSH client and key agent for git and remote servers.": "用于 Git 与远程服务器的 SSH 客户端及密钥代理。", "Certificates, PKCS#12/PEM signing keys and cryptography.": "证书生成、PKCS#12/PEM 签名密钥与加密工具。", "File downloads and HTTP requests from the terminal.": "终端文件下载与 HTTP 网络请求工具。", "Recursive file downloads over HTTP/FTP.": "支持 HTTP/FTP 递归下载与断点续传。", "JSON processing and filtering in the terminal.": "终端 JSON 解析、格式化与过滤工具。", "Fast recursive text search across files.": "极速文件内容正则搜索工具 (ripgrep)。", "Fast file search, modern replacement for find.": "快速文件查找工具（find 的现代替代品）。", "Display directory tree in the terminal.": "以树状图展示目录结构。", "Create ZIP archives.": "创建 ZIP 压缩包。", "Extract ZIP archives.": "解压 ZIP 压缩包。", "Extracts RAR archives.": "解压 RAR 压缩包。", "Compresses and extracts .zst.": "压缩与解压 .zst 文件。", "Compresses .lz4.": "压缩与解压 .lz4 文件。", "LHA/LZH archives.": "处理 LHA/LZH 归档文件。", "Long-range .lrz compression.": "高压缩比 .lrz 归档工具。", "Refresh Status": "刷新状态", "Refreshing status": "正在刷新状态", "Checking components…": "正在检查组件状态…", "Package list is not downloaded yet — status is incomplete.": "尚未下载软件包索引，当前状态可能不完整。", "Downloading package list": "正在下载软件包索引", "Downloading package list…": "正在下载软件包索引…", "Install selected": "安装已选组件", "Update & install": "更新索引并安装", "Upgrade all": "全部升级", "Upgrading packages": "正在升级软件包", "Upgrading packages may take 10+ minutes and tens of MB. Continue?": "升级所有软件包可能需要 10 分钟以上并消耗数十 MB 流量，是否继续？", "This may take 10+ minutes. Continue?": "此操作可能需要 10 分钟以上，是否继续？", "Self-test": "环境自检", "Repair": "修复环境", "Installed": "已安装", "Installed ": "已安装 ", "Available ": "可用版本 ", "Not installed": "未安装", "Choose version": "选择版本", "Versions ▼": "版本列表 ▼", "Hide ▲": "收起 ▲", "Install": "安装", "Reinstall": "重新安装", "Installing…": "正在安装…", "Removing…": "正在卸载…", "Preparing…": "正在准备…", "Running…": "正在运行…", "Done": "完成", "Failed — open the log": "执行失败 — 点击查看日志", "Check failed": "检查失败", "Check failed — open the log": "检查失败 — 点击查看日志", "Installation complete": "安装完成", "Installation errors": "安装过程中出现错误", "Installation Terminal": "安装终端输出", "Hide log": "隐藏日志", "Copy": "复制", "Copied": "已复制", "Copy all": "复制全部", "Copy output": "复制输出", "Clear": "清空", "Clear screen": "清屏", "App console": "应用控制台", "This is not the open project terminal: the command runs in the app environment and then exits.": "此处并非项目持久终端：命令在应用内部环境中单次执行完毕后即退出。", "Command for app logs": "输入要执行的诊断或日志命令", "Ready. Try: logcat -d -t 80": "已就绪。可尝试：logcat -d -t 80", "Quick rules:": "快捷命令：", "Error history": "错误记录", "Clear error log": "清空错误日志", "Clear the error log?": "确定要清空错误日志吗？", "Backup && Restore": "备份与恢复", "Export / Import data": "导出 / 导入数据", "Check what to save and set the path. Default folder: Antigravity Backup on the phone. Includes providers, MCP keys, settings and chat history with photos.": "勾选需要保存的数据并设置路径。默认保存在手机存储的 Antigravity Backup 文件夹中，支持包含服务商配置、MCP 密钥、应用设置及带图片的聊天记录。", "What to back up:": "选择备份内容：", "App settings": "应用设置", "Chat history": "聊天记录", "Photos & attachments": "图片与附件", "Path:": "保存路径：", "Export": "导出备份", "Import": "导入恢复", "Saved backups": "已保存的备份", "Choose backup:": "选择要恢复的备份：", "Archive is saved to the Antigravity Backup folder on the phone.": "备份压缩包已保存至手机存储的 Antigravity Backup 文件夹。", "Backup done in ": "备份完成，保存至：", "Data restored. Restart the app.": "数据已恢复，请重启应用生效。", "Delete backup from ": "删除该备份：", "Updates": "更新", "Tap to check for updates.": "点击检查是否有新版本。", "Could not check for updates.": "检查更新失败，请稍后重试。", "Update available: ": "发现新版本：", "Download update": "下载更新", "Downloading APK…": "正在下载安装包…", "Downloading… 0%": "正在下载… 0%", "Download complete! Launching installer…": "下载完成！正在调起系统安装器…", "Launching package installer…": "正在启动安装包安装程序…", "Retry download": "重新下载", "Feedback": "问题反馈", "Bug report": "问题报告 (Bug)", "Suggestion": "功能建议", "Your email for reply (optional):": "用于接收回复的邮箱（选填）：", "Describe a problem or suggestion...": "请详细描述你遇到的问题或改进建议...", "Send": "发送", "Feedback and suggestions go directly to the developer's email. Describe a problem or idea — you'll get a reply within a few days.": "反馈与建议将直接发送至开发者邮箱，通常会在数日内回复。", "About": "关于应用", "About the developer": "关于作者", "Changelog": "更新日志", "Source code": "源代码仓库", "Leostrange build: Russian UI, custom AI providers, security settings, MCP and developer tools.": "中文化增强版：支持完整简体中文界面、自定义 AI 服务商、安全防护、MCP 服务与内置开发工具箱。", "Creating apps for Android and desktop, AI tools and software localization. Building open-source projects to make technology more accessible. Writing a book, passionate about music and photography.": "专注于 Android 与桌面应用开发、AI 工具及软件本地化，致力于通过开源项目降低技术门槛。", "README, CHANGELOG, Mermaid": "编写维护 README、更新日志与架构图", "Confirm the command is safe to run outside of the sandbox with full network and disk access.": "请确认该命令在沙盒外运行是安全的（具备完全网络和磁盘访问权限）。", "Yes, allow this time": "仅允许本次执行", "Yes, allow once": "仅允许本次执行", "Allow once": "仅允许本次执行", "Yes, allow": "允许", "Always allow": "始终允许", "Yes, and always allow": "始终允许", "Yes, and always allow in this conversation": "允许，并在当前会话中始终允许", "Yes, and always allow in this workspace": "允许，并在当前工作区中始终允许", "Yes, and always allow in this project": "允许，并在当前项目中始终允许", "Yes, and always allow when not in a project": "允许，并在非项目环境中始终允许", "Yes, and always allow globally": "允许，并全局始终允许", "No (tell the agent what to do instead)": "拒绝（指示 Agent 执行其他操作）", "(tell the agent what to do instead)": "（指示 Agent 执行其他操作）", "No, tell the agent what to do differently": "拒绝，指示 Agent 执行其他操作", "Tell the agent what to do instead": "告诉 Agent 改做什么", "Tell the agent what to do instead...": "告诉 Agent 改做什么…", "Submit": "提交", "Skip": "跳过", "Dismiss": "忽略", "Approve": "批准", "Reject": "拒绝", "Run": "运行", "Run command": "运行命令", "Run Command": "运行命令", "Running command": "正在运行命令", "Running command...": "正在运行命令…", "Ran command": "已运行命令", "Show details": "显示详情", "Hide details": "隐藏详情", "Waiting for user input": "等待用户输入", "Waiting for user input...": "等待用户输入…", "Waiting for approval": "等待授权确认", "Permission required": "需要权限确认", "Action Required": "需要确认操作", "Interface": "界面显示", "App language": "界面语言 (App language)", "Language of the app interface. Applied immediately.": "设置应用界面显示语言，切换后立即生效。", "System language": "跟随系统语言", "Settings": "设置", "General": "常规", "Appearance": "外观", "Account": "账号", "Keybindings": "快捷键", "Advanced": "高级", "Back": "返回", "Open": "打开", "New Conversation": "新建对话", "New conversation": "新建对话", "New Chat": "新建对话", "History": "历史记录", "Files": "文件", "Terminal": "终端", "Artifacts": "产物", "Modified": "已修改", "Mentions": "提及", "Actions": "操作", "Workflows": "工作流", "Refreshing…": "正在刷新…", " (the provider may block in-app requests — native bridge needed)": "（服务商可能拦截应用内直接请求，需通过原生桥接）", " (via the same server's OpenAI-compatible catalog)": "（通过同一服务器的 OpenAI 兼容目录获取）", " Checking…": " 正在检查…", " min ": " 分 ", " of ": " / ", " s": " 秒", " · size ": " · 大小 ", " · stages queued: ": " · 排队阶段：", "(Empty instructions)": "（暂无指令）", "(Empty prompt)": "（提示词为空）", "(empty so far)": "（暂无内容）", ". If the model list is unavailable, add models manually below.": "。若无法自动拉取模型列表，请在下方手动添加模型 ID。", "7zip (7z, tar, gz, bz2, xz, iso)": "7zip (7z, tar, gz, bz2, xz, iso)", "AGENTS.md rules": "AGENTS.md 全局规则", "AI agent development environment for Android. Work with code, edit files and run tools right on your device.": "Android 端 AI Agent 集成开发环境。直接在手机上编写代码、编辑文件并运行开发工具。", "Active": "已启用", "Based on ": "基于 ", "Binutils": "Binutils 二进制工具集", "Bridge unavailable.": "原生桥接不可用。", "Build-tools 34.0.0": "构建工具 Build-tools 34.0.0", "Build-tools 35.0.0": "构建工具 Build-tools 35.0.0", "Build-tools 36.0.0": "构建工具 Build-tools 36.0.0", "Build-tools 37.0.0": "构建工具 Build-tools 37.0.0", "CMake": "CMake", "Cannot open history: ": "无法打开历史记录：", "Check": "检查", "Check at least one item.": "请至少勾选一项。", "Clang / LLVM": "Clang / LLVM 编译器", "Click Install to run setup.": "点击“安装”开始配置环境。", "Command is too long.": "命令过长。", "Components in this stage: ": "当前阶段组件数：", "Components in this stage: 1": "当前阶段组件数：1", "Connect": "连接", "Connected": "已连接", "Copy failed. Select the log text manually.": "复制失败，请手动长按选择日志文本。", "Copy failed; select the text manually.": "复制失败，请手动选择文本。", "Could not start: ": "无法启动：", "Customization": "自定义扩展", "Download": "下载", "Download error.": "下载出错。", "Download failed to start.": "无法启动下载。", "Download size: ~": "预计下载大小：~", "Downloading ": "正在下载 ", "Downloading · ": "正在下载 · ", "Enter value...": "请输入内容...", "Error ": "错误 ", "Execution log is empty.": "执行日志为空。", "Export error: ": "导出失败：", "Failed to start": "启动失败", "Flutter SDK": "Flutter SDK", "Flutter SDK (stable)": "Flutter SDK（稳定版）", "For Gradle and Android Gradle Plugin 8.x.": "适用于 Gradle 与 Android Gradle Plugin 8.x。", "Git": "Git", "GitHub CLI": "GitHub CLI (gh)", "Go": "Go 语言", "Gradle": "Gradle 构建工具", "Import error: ": "导入失败：", "In preset: ": "包含组件：", "Install: ": "安装：", "Installed with npm -g.": "通过 npm -g 全局安装。", "Installing component: ": "正在安装组件：", "Kotlin (kotlinc)": "Kotlin 编译器 (kotlinc)", "LLD": "LLD 链接器", "Loading history…": "正在加载历史记录…", "Loading subagent configuration...": "正在加载子代理配置...", "Local UTCP JSON Manual (.json path)": "本地 UTCP JSON 手册（.json 路径）", "Log": "日志", "Logo": "徽标", "Logo and home-screen icon updated.": "应用内徽标与桌面图标已更新。", "Logo updated.": "徽标已更新。", "MCP Catalog & Servers": "MCP 服务目录与管理", "MCP server keys": "MCP 服务器密钥", "MCP tools enabled for all custom provider models!": "已为所有自定义服务商模型启用 MCP 工具！", "Main package for opening the remaining archive formats.": "用于解压其余常见压缩格式的主工具包。", "Make": "Make 构建工具", "Manage GitHub repositories and releases from the terminal.": "在终端中管理 GitHub 仓库与版本发布。", "Manage procedural skills, subagents, global agent rules (AGENTS.md) and plugins.": "管理流程技能、子代理、全局规则 (AGENTS.md) 与插件扩展。", "Manual / Service ID": "手册 / 服务 ID", "Manuals: ": "手册数：", "Markdown Instructions (SKILL.md):": "技能 Markdown 指令 (SKILL.md)：", "Markdown Instructions (steps, commands, runbook)": "Markdown 指令（执行步骤、命令与手册）", "Maven": "Maven 构建工具", "Message:": "内容：", "Missing": "缺失", "Missing files": "缺失文件", "Model Context Protocol marketplace: server catalog, runtime components installer, and seamless tool forwarding to custom providers.": "MCP 工具中心：内置常用服务目录、运行环境一键安装，并支持将工具无缝转发给第三方模型。", "Model ID": "模型 ID", "Model added: ": "已添加模型：", "Model not bundled in this build": "当前版本未内置离线语音模型", "Model sees images": "支持图片理解 (Vision)", "Model: ": "模型：", "My Skills": "我的技能", "NDK multilib": "NDK 多架构库 (multilib)", "NDK sysroot": "NDK 系统头文件与库 (sysroot)", "Name": "名称", "Name for copied skill in ~/.gemini/config/skills/:": "复制到 ~/.gemini/config/skills/ 下的技能名称：", "Native AIDL interface compiler.": "Android 原生 AIDL 接口编译器。", "Native AgyTools bridge is not available.": "原生 AgyTools 桥接不可用。", "Native aapt2 — Gradle uses it instead of the x86 build.": "ARM64 原生 aapt2（供 Gradle 替代 x86 版本使用）。", "Native bridge is not available in this build.": "当前构建版本不支持原生桥接。", "Native bridge unavailable — keys are kept only in this session and model loading may be blocked by the provider.": "原生桥接不可用：密钥仅保存在当前会话中，且拉取模型可能被跨域拦截。", "Native build tools": "原生编译工具链", "Needed by node-gyp and many scripts.": "node-gyp 与众多编译脚本运行所必需。", "Nested Subagents": "嵌套子代理", "Neural web search and real-time information gathering from the web.": "神经网络网页搜索与实时互联网信息检索。", "New UTCP Manual / OpenAPI Service": "新建 UTCP 手册 / OpenAPI 服务", "Newer; AGP 8.x works with 17 as well.": "较新版本（AGP 8.x 同样兼容 JDK 17）。", "Ninja": "Ninja 极速构建器", "No UTCP manuals configured. Connect a preset below or add your own OpenAPI URL.": "暂未配置 UTCP 手册，请在下方连接预设服务或添加自定义 OpenAPI 链接。", "No backup files found.": "未找到备份文件。", "No connections yet.": "暂无服务商连接。", "No description": "暂无描述", "No errors yet.": "暂无错误记录。", "No key": "无需密钥", "No model list for this API — trying the same server's catalog…": "该接口未返回模型列表，正在尝试读取同服目录…", "No models returned or response not recognized.": "未返回任何模型，或无法识别响应格式。", "No plugin description": "暂无插件描述", "No plugins found in ~/.gemini/config/plugins": "在 ~/.gemini/config/plugins 下未找到插件", "No role description": "暂无角色描述", "No saved backups yet.": "暂无已保存的备份。", "No servers found matching query.": "未找到匹配的服务器。", "No skills found matching query.": "未找到匹配的技能。", "Node.js (current)": "Node.js（最新当前版）", "Node.js LTS + npm": "Node.js LTS（长期支持版）+ npm", "Node.js LTS, Python, clang, make, openssl": "Node.js LTS、Python、clang、make、openssl", "Node.js — plugins and extensions": "Node.js — 插件与扩展运行环境", "Not in repository": "软件源中未找到", "Nothing to upgrade: all packages are up to date.": "无需升级：所有软件包均已是最新版本。", "OWASP Top 10 security audit, injection checks, Android permissions and secret leak detection.": "OWASP Top 10 安全审计、注入漏洞排查、Android 权限合规与密钥泄露检测。", "OWASP Top 10 vulnerability checks, dependency security scanning and secret leak detection.": "OWASP Top 10 漏洞检查、依赖安全扫描与敏感密钥泄露检测。", "Official Android CLI guidance. A compatible Android CLI is required.": "官方 Android CLI 开发指南（需配合兼容的 Android CLI 使用）。", "Official Google Chrome modern web development guidance.": "Google Chrome 官方现代 Web 开发指南。", "On — your providers work (standard Google models are hidden). Off — the standard models. The core restarts automatically on switch.": "开启后使用你配置的第三方服务商（隐藏默认官方模型）；关闭则恢复官方模型。切换时核心会自动重启。", "OpenAI, DeepSeek, Groq, xAI, Mistral, OpenRouter, local servers.": "支持 OpenAI、DeepSeek、Groq、xAI、Mistral、OpenRouter 及本地模型服务。", "OpenJDK 17": "OpenJDK 17", "OpenJDK 17, Gradle, Kotlin, aapt2, d8, apksigner, apktool, jadx, openssl, SDK 35": "OpenJDK 17、Gradle、Kotlin、aapt2、d8、apksigner、apktool、jadx、openssl、SDK 35", "OpenJDK 21": "OpenJDK 21", "OpenSSH": "OpenSSH", "OpenSSL (openssl)": "OpenSSL (openssl)", "Other": "其他", "Packages to upgrade: ": "可升级软件包：", "Packages: ": "软件包总数：", "Python 3": "Python 3", "Read error: ": "读取失败：", "Ready": "已就绪", "Remove Flutter SDK": "卸载 Flutter SDK", "Remove NDK": "卸载 NDK", "Remove: ": "卸载：", "Reply to: ": "回复邮箱：", "Restart application to apply settings.": "请重启应用以使设置生效。", "Russian language only": "仅限俄语", "Rust (cargo)": "Rust (cargo)", "Save test": "保存并测试", "Saving…": "正在保存…", "Search official Microsoft documentation.": "检索微软官方技术文档 (Microsoft Learn)。", "Source: ": "来源：", "The email will open in your mail app. You can also write directly: ": "将在邮件应用中打开草稿，你也可以直接发信至：", "To install Node.js LTS, remove the other Node.js version and deselect it first. Both versions share npm files.": "要安装 Node.js LTS，请先卸载并取消勾选另一个 Node.js 版本（两个版本共用 npm 文件）。", "To install the other Node.js version, remove Node.js LTS first. Both versions share npm files.": "要安装另一个 Node.js 版本，请先卸载 Node.js LTS（两个版本共用 npm 文件）。", "To install: ": "待安装：", "TypeScript (tsc)": "TypeScript (tsc)", "UTCP ↔ MCP Bridge: ": "UTCP ↔ MCP 桥接状态：", "Update successfully installed!": "更新安装成功！", "Updated! Restart": "已更新！点击重启", "Yarn": "Yarn 包管理器", "aapt + zipalign": "aapt + zipalign", "aapt2": "aapt2", "adb / fastboot": "adb / fastboot 调试工具", "aidl": "aidl 接口编译器", "apksigner": "apksigner 签名工具", "apktool": "apktool 反编译工具", "clang, CMake, Ninja, NDK sysroot/multilib": "clang、CMake、Ninja、NDK sysroot/multilib", "curl": "curl", "d8": "d8 字节码编译器", "fd": "fd 文件查找", "images": "图片", "jadx": "jadx 反编译器", "jq": "jq (JSON 处理)", "lhasa (.lzh)": "lhasa (.lzh)", "lrzip (.lrz)": "lrzip (.lrz)", "lz4": "lz4", "objdump, readelf, strip…": "objdump、readelf、strip 等二进制分析工具…", "official Xiaomi documentation": "小米官方开放文档", "pip": "pip (Python 包管理)", "pkg-config": "pkg-config", "pnpm": "pnpm 包管理器", "reasoning ": "思考 ", "ripgrep (rg)": "ripgrep (rg 文本搜索)", "tools": "工具调用", "tree": "tree 目录树", "unrar (RAR)": "unrar (RAR 解压)", "unzip": "unzip", "wget": "wget", "zip": "zip", "zstd (.zst)": "zstd (.zst)", "Backup": "备份", "Restore": "恢复", "Welcome to Antigravity": "欢迎使用 Antigravity", "Welcome to Antigravity App": "欢迎使用 Antigravity", "Welcome to your Chief of Staff": "欢迎使用你的智能开发总管", "Get started": "开始使用", "Sign in": "登录", "Sign in with Google": "使用 Google 账号登录", "Sign in again": "重新登录", "Sign Out": "退出登录", "Sign out": "退出登录", "Signed-in accounts": "已登录账号", "Switch account": "切换账号", "Add account": "添加账号", "Waiting for you to finish signing in…": "正在等待你完成登录…", "Complete sign-in in the popup window, then click Continue.": "请在弹出窗口中完成登录，然后点击“继续”。", "Continue": "继续", "Continue with SSO": "使用 SSO 继续", "Use advanced SSO config": "使用高级 SSO 配置", "Restart sign-in": "重新开始登录", "Copy sign-in link": "复制登录链接", "Log in to use the agent": "请先登录以使用 Agent", "To use the agent, please login": "请先登录以使用 Agent", "Authenticating...": "正在验证身份…", "Unauthenticated": "未登录", "Permission denied": "权限不足", "Access denied": "拒绝访问", "Verification required": "需要验证", "Verify": "验证", "Validate": "校验", "Confirm": "确认", "Confirm & Save": "确认并保存", "Confirm Selection": "确认选择", "OK": "确定", "Yes": "是", "No": "否", "Retry": "重试", "Try again": "重试", "Reload": "重新加载", "Reload app": "重新加载应用", "Refresh": "刷新", "Restart": "重启", "Reset": "重置", "Reset overrides": "重置覆盖项", "Reset zoom": "重置缩放", "Undo": "撤销", "Redo": "重做", "Cut": "剪切", "Paste": "粘贴", "Paste key": "粘贴密钥", "Select all": "全选", "Select All": "全选", "Find": "查找", "Search": "搜索", "Searching": "正在搜索", "Searched": "已搜索", "Searched files": "已搜索文件", "Searched for files": "已搜索文件", "Searched web": "已搜索网页", "Search results": "搜索结果", "Search files...": "搜索文件…", "Search for files in the project...": "在项目中搜索文件…", "Search conversations, commands, and code...": "搜索对话、命令与代码…", "Search Projects": "搜索项目", "Search Recent Workspaces": "搜索最近的工作区", "Search past workspaces...": "搜索历史工作区…", "Search past worktrees...": "搜索历史工作树…", "Search automations...": "搜索自动化任务…", "Search tasks...": "搜索任务…", "Search in document...": "在文档中搜索…", "Search for content to open": "搜索要打开的内容", "Clear filter": "清除筛选", "Filter": "筛选", "Sort": "排序", "Loading…": "正在加载…", "Loading...": "正在加载…", "Saving...": "正在保存…", "Creating…": "正在创建…", "Creating...": "正在创建…", "Updating…": "正在更新…", "Updating...": "正在更新…", "Deleting": "正在删除", "Removing...": "正在移除…", "Uninstalling...": "正在卸载…", "Uninstall": "卸载", "Starting...": "正在启动…", "Stopping...": "正在停止…", "Initializing...": "正在初始化…", "Finalizing...": "正在完成收尾…", "Processing": "正在处理", "Working": "正在处理", "Working...": "正在工作…", "Worked for": "用时", "Stopped after": "已停止，耗时", "Waiting": "等待中", "Wait for": "等待", "Streaming": "正在流式输出", "(streaming)": "（正在生成…）", "(still loading…)": "（仍在加载…）", "(skipped)": "（已跳过）", "(none)": "（无）", "(no title)": "（无标题）", "(Intent Only)": "（仅意图）", "Thinking": "思考过程", "Thought": "思考完成", "Analyzed": "已分析", "Analyzing content": "正在分析内容", "Analyzed content": "已分析内容", "Analyzing Task Log": "正在分析任务日志", "Analyzed Task Log": "已分析任务日志", "Explored": "已探索", "Exploring": "正在探索", "Read": "已读取", "Reading": "正在读取", "Read page": "已读取页面", "Reading page": "正在读取页面", "Read URL": "已读取链接", "Write": "写入", "Edited": "已编辑", "Editing": "正在编辑", "Created": "已创建", "Creating": "正在创建", "Created outline": "已创建大纲", "Deleted": "已删除", "Added": "已添加", "Adding...": "正在添加…", "Removed": "已移除", "Executed": "已执行", "Executing": "正在执行", "Ran": "已运行", "Building": "正在构建", "Built": "已构建", "Testing": "正在测试", "Tested": "已测试", "Test failed": "测试未通过", "Failed to build": "构建失败", "Failed to edit": "编辑失败", "Failed to execute": "执行失败", "Failed to read": "读取失败", "Errored": "执行出错", "Aborted": "已中止", "Killed": "已终止", "Canceled": "已取消", "Cancelled": "已取消", "Canceling": "正在取消", "Approved": "已批准", "Rejected": "已拒绝", "Manually Rejected": "已手动拒绝", "Manually Captured": "已手动截图", "Auto-Captured": "已自动截图", "Submitted": "已提交", "Asked": "已提问", "Asking": "正在提问", "Checked command status": "已检查命令状态", "Checking command status": "正在检查命令状态", "Used tool": "已调用工具", "Used MCP tool": "已调用 MCP 工具", "Invoked subagent": "已调用子代理", "Subagent Conversation": "子代理对话", "Subagent ended": "子代理已结束运行", "Loading subagent...": "正在加载子代理…", "View child subagents": "查看下级子代理", "Expand subagents": "展开子代理", "Collapse subagents": "收起子代理", "Main Agent": "主代理 (Main Agent)", "Agent Team": "代理协作团队", "Agent Stopped": "Agent 已停止", "User cancelled agent execution.": "用户已停止 Agent 执行。", "Stop Execution": "停止执行", "Stop execution": "停止执行", "Stop Task": "停止任务", "Stop": "停止", "Start": "开始", "Pause": "暂停", "Resume": "继续", "Send immediately": "立即发送", "Queue message": "加入发送队列", "Queued messages": "排队中的消息", "Message queued.": "消息已加入队列。", "Expand queued messages": "展开排队消息", "Collapse queued messages": "收起排队消息", "Add a message...": "输入消息…", "Message input": "消息输入框", "Write a comment...": "写下评论…", "Leave a comment": "添加评论", "Save Comment": "保存评论", "View comments": "查看评论", "View or edit comment": "查看或编辑评论", "Record voice memo": "录制语音消息", "Stop recording": "停止录音", "Cancel recording": "取消录音", "Add context": "添加上下文", "Add attachment": "添加附件", "Add Resource": "添加资源", "Add Workspace": "添加工作区", "Add folder path": "添加文件夹路径", "Add Custom Model": "添加自定义模型", "Edit Custom Model": "编辑自定义模型", "Edit Conversation Title": "修改对话标题", "Edit task title": "修改任务标题", "Edit title": "修改标题", "Archive Conversation": "归档对话", "Archive conversation": "归档对话", "Restore Conversation": "恢复对话", "Fork Conversation": "分支出新对话 (Fork)", "Forked conversation": "已分支的对话", "Pin conversation": "置顶对话", "Unpin conversation": "取消置顶对话", "Pin tab": "固定标签页", "Unpin tab": "取消固定标签页", "Unpin": "取消置顶", "Mark Read": "标为已读", "Mark Unread": "标为未读", "Unread": "未读", "All conversations": "全部对话", "Other Conversations": "其他对话", "No conversation selected": "未选择对话", "No conversations available": "暂无对话记录", "No pinned conversations": "暂无置顶对话", "New Conversation in Project": "在项目中新建对话", "New Conversation in Workspace": "在工作区中新建对话", "Create New Project": "新建项目", "Create project from scratch": "从零创建新项目", "Instantly create a new project and folder to start building.": "立即创建新项目与文件夹并开始构建。", "Unknown Project": "未知项目", "Other Projects": "其他项目", "No folder selected": "未选择文件夹", "No folders added yet.": "暂未添加文件夹。", "Select a folder.": "请选择文件夹。", "Select workspace...": "选择工作区…", "Name workspace...": "输入工作区名称…", "Available workspaces": "可用工作区", "Workspace File Explorer": "工作区文件管理器", "File Explorer": "文件管理器", "File explorer": "文件管理器", "File Viewer": "文件查看器", "Directory Viewer": "目录查看器", "Artifact Viewer": "产物查看器", "All Files": "全部文件", "Directory": "目录", "Directories": "目录", "Folders": "文件夹", "Show in File Explorer": "在文件管理器中显示", "Show in File Manager": "在系统文件管理中显示", "Open Terminal": "打开终端", "Open in Browser": "在浏览器中打开", "Open in New Tab": "在新标签页中打开", "Open link": "打开链接", "Open settings menu": "打开设置菜单", "View File": "查看文件", "Viewing Diff": "正在查看代码变更 (Diff)", "Toggle file diff": "展开/收起文件变更", "Expand Diffs": "展开所有变更", "Collapse Diffs": "收起所有变更", "Expand All": "全部展开", "Collapse All": "全部收起", "Expand": "展开", "Collapse": "收起", "Show All": "显示全部", "Show Less": "收起", "Show less": "收起", "See more": "查看更多", "See more...": "查看更多…", "More options": "更多选项", "More info": "更多信息", "Copy code": "复制代码", "Copy Command": "复制命令", "Copy prompt": "复制提示词", "Copy response": "复制回复", "Copy error": "复制错误信息", "Copy error messages": "复制错误消息", "Copy link": "复制链接", "Copy image": "复制图片", "Copy to clipboard": "复制到剪贴板", "Copied!": "已复制！", "Copied error": "已复制错误信息", "Link copied to clipboard.": "链接已复制到剪贴板。", "Good response": "回答得好", "Bad response": "回答欠佳", "Thanks for your feedback!": "感谢你的反馈！", "Thanks for helping make Gemini better! This is a critical part of evaluating and improving our models.": "感谢你帮助改进模型！你的反馈对评估和提升模型质量至关重要。", "What did you like about this response?": "你喜欢这条回复的哪些方面？", "What did you like? Select any that apply (optional).": "你满意哪些地方？可多选（选填）。", "What was off? Select any that apply (optional).": "哪里不够好？可多选（选填）。", "Tell us anything else here (optional)": "补充其他反馈说明（选填）", "Something else (optional)": "其他原因（选填）", "Submit & Reroll": "提交并重新生成", "Proceed with implementation plan": "按此方案开始执行", "Proceed": "继续执行", "The agent has questions for you:": "Agent 有几个问题想向你确认：", "Click to respond to the question.": "点击回答问题。", "Click to respond to the questions.": "点击回答问题。", "Cancel questionnaire": "取消问卷", "Cancel questionnaire and stop the agent": "取消问卷并停止 Agent", "No answer provided": "未提供回答", "Select an option": "请选择一个选项", "Dark Mode": "深色模式", "Light Mode": "浅色模式", "Switch to Dark Mode": "切换到深色模式", "Switch to Light Mode": "切换到浅色模式", "Select Theme": "选择主题", "Zoom": "缩放", "Zoom In": "放大", "Zoom Out": "缩小", "Zoom in": "放大", "Zoom out": "缩小", "Zoom Level": "缩放比例", "Fullscreen": "全屏", "Enter Fullscreen": "进入全屏", "Exit Fullscreen": "退出全屏", "Enable Text Selection": "开启文本选择", "Disable Text Selection": "关闭文本选择", "Text Selection": "文本选择", "Close Sidebar": "关闭侧边栏", "Close Logs Modal": "关闭日志窗口", "Task Log": "任务日志", "Working Directory:": "工作目录：", "Working directory:": "工作目录：", "Environment Status": "环境状态", "Version": "版本", "Version Info": "版本信息", "Privacy Policy": "隐私政策", "Terms of Service": "服务条款", "Unavailable": "不可用", "Unknown error": "未知错误", "Unknown execution error": "未知执行错误", "Error during tool execution": "工具执行出错", "Error while running command": "运行命令时出错", "Error while running MCP tool": "运行 MCP 工具时出错", "Error while analyzing directory": "分析目录时出错", "Error while searching": "搜索时出错", "Error while searching filesystem": "搜索文件系统时出错", "Error while searching the web": "搜索网页时出错", "Error while semantic searching": "语义搜索时出错", "Too many requests, please try again in a bit!": "请求过于频繁，请稍后再试！", "Resource exhausted": "配额或资源已耗尽", "Deadline exceeded": "请求超时", "Lost connection to the language server. Agent features may not work.": "与语言服务器的连接已断开，Agent 功能可能暂时无法使用。", "Lost connection to the remote instance. Please wait a minute or refresh the page.": "与远程实例断开连接，请稍候一分钟或刷新页面。", "Stage and commit all changes": "暂存并提交所有更改", "Commit staged changes": "提交已暂存的更改", "Amend staged changes into the current commit": "将已暂存更改追加到当前提交 (Amend)", "Staged": "已暂存", "Conflict": "冲突", "Resolve conflicts first": "请先解决冲突", "No commits to push": "没有可推送的提交", "No changes to amend": "没有可追加的更改", "Not on a branch": "当前不在任何分支上", "No branches": "暂无分支", "No remote configured": "未配置远程仓库 (Remote)", "Select Default Branch": "选择默认分支", "Extra": "极高", "Max": "最高 (Max)", "Strong": "强", "High": "高", "Medium": "中", "Low": "低", "Minimal": "极低", "(Optional)": "（选填）", "(Optional, defaults to main)": "（选填，默认为 main）", "(empty)": "（空）", "(excluding product analytics data)": "（不含产品分析数据）", "(subagent)": "（子代理）", "(write-in)": "（自定义输入）", "5-Hour Limit Remaining": "5 小时配额剩余", "A customization failed to load": "加载自定义项失败", "A new version is available.": "发现新版本。", "About embedding": "关于向量嵌入 (Embedding)", "Accent": "强调色", "Accept": "接受", "Accept Step": "接受步骤", "Accept all": "全部接受", "Accept All": "全部接受", "Reject all": "全部拒绝", "Reject All": "全部拒绝", "Access": "访问权限", "Access grants": "权限授权", "Access rules": "访问规则", "Accessibility Debugging": "无障碍调试", "Account connected.": "账号已关联。", "Accounts": "账号管理", "Action required": "需要确认操作", "Actionable": "可执行", "Active Browser page": "当前活跃浏览器页面", "Active Context Start": "活跃上下文起点", "Active Skills": "已启用技能", "Active Tasks & Conversations:": "进行中的任务与对话：", "Activity": "活动状态", "Actual behavior": "实际表现", "Expected behavior": "预期表现", "Steps to reproduce": "复现步骤", "Add Automation": "添加自动化", "Add automation": "添加自动化", "Add Context": "添加上下文", "Add Handler": "添加处理器", "Add Hook Card": "添加 Hook 卡片", "Add MCP": "添加 MCP", "Add MCP Server": "添加 MCP 服务器", "Add MCP Servers": "添加 MCP 服务器", "Add Model": "添加模型", "Add New Handler to": "添加新处理器至", "Add Terminal": "新建终端", "Add inline comment": "添加行内评论", "Add recent remote workspace": "添加最近的远程工作区", "Add to Chat": "添加到对话", "Add to Chat/Quote": "添加到对话/引用", "Add to allowlist": "加入白名单", "Added (Staged)": "已添加（已暂存）", "Added to allowlist": "已加入白名单", "Adding": "正在添加", "Address bar": "地址栏", "Administrator access (UAC)": "管理员权限 (UAC)", "Advanced Command Access": "高级命令访问权限", "Advanced File Access": "高级文件访问权限", "Advanced Settings": "高级设置", "Advanced Web Access": "高级网络访问权限", "After": "之后", "Before": "之前", "Agent": "Agent 代理", "Agents": "Agent 列表", "Agent Auto-Fix Lints": "Agent 自动修复代码检查错误 (Lint)", "Agent Behavior": "Agent 行为设置", "Agent Edits": "Agent 修改项", "Agent Hooks Configuration": "Agent 钩子 (Hooks) 配置", "Agent Host Address": "Agent 主机地址", "Agent ID:": "Agent ID：", "Agent Market Search Results": "Agent 市场搜索结果", "Agent Non-Workspace File Access": "Agent 工作区外文件访问权限", "Agent Script": "Agent 脚本", "Agent Script Command Configuration": "Agent 脚本命令配置", "Agent Security Settings": "Agent 安全设置", "Agent Settings": "Agent 设置", "Agent always asks for review.": "Agent 始终请求人工确认。", "Agent can": "Agent 可以", "Agent can run": "Agent 可运行", "Agent data is not available": "Agent 数据不可用", "Agent is analyzing videos": "Agent 正在分析视频", "Agent needs permission to execute JavaScript": "Agent 需要执行 JavaScript 的权限", "Agent options": "Agent 选项", "Agent response": "Agent 回复", "Agent security mode": "Agent 安全模式", "Agent terminated due to error": "Agent 因错误终止运行", "All Workspaces": "所有工作区", "All changes since the branch point": "自切出分支以来的所有变更", "All tools (*)": "所有工具 (*)", "Allow List Terminal Commands": "终端命令白名单", "Allow Once": "仅允许一次", "Allow checking zip file contents?": "是否允许检查压缩包内容？", "Allow searching directories?": "是否允许搜索目录？", "Alphabetical (A-Z)": "按字母排序 (A-Z)", "Already exists": "已存在", "Alt text:": "替代文本 (Alt)：", "Always Allow": "始终允许", "Always Ask": "每次询问", "Always Proceed": "始终自动执行", "Amend": "追加修改提交 (Amend)", "Amend succeeded": "追加提交成功", "An error occurred": "发生错误", "An error was thrown.": "抛出了错误。", "An unexpected error occurred during creation": "创建过程中发生意外错误", "Analyzing": "正在分析", "Analyzing…": "正在分析…", "Annotation": "批注", "Answer": "回答", "Antigravity App": "Antigravity", "Antigravity failed to start": "Antigravity 启动失败", "Any error messages": "相关报错信息", "Any relevant information": "其他相关信息", "App": "应用", "App version": "应用版本", "Approve this action": "批准此操作", "Approve?": "是否批准？", "Archive": "归档", "Archive / Restore": "归档 / 恢复", "Archive This Conversation": "归档当前对话", "Archive Workspace": "归档工作区", "Archive project": "归档项目", "Archive this conversation": "归档此对话", "Archived": "已归档", "Archived Only": "仅看已归档", "Are you sure you want to delete": "确定要删除", "Arguments Schema": "参数结构 (Schema)", "Artifact": "产物 (Artifact)", "Artifact Comments": "产物评论", "Artifact Name": "产物名称", "Artifact Review Policy": "产物审查策略", "Artifact URL not found": "未找到产物链接", "Artifact updated by agent": "Agent 已更新产物", "Export Artifact": "导出产物", "Export artifact": "导出产物", "Ask": "询问", "Ask anything": "输入任何问题…", "Ask anything, @ to mention": "输入任何问题，输入 @ 引用上下文", "Ask before sensitive operations.": "在执行敏感操作前先询问。", "Attach": "添加附件", "Attach Antigravity server logs": "附带服务器诊断日志", "Attach a screenshot (optional)": "附带截图（选填）", "Audio attachment": "音频附件", "Video attachment": "视频附件", "Image attachment": "图片附件", "Document attachment": "文档附件", "File attachment": "文件附件", "Text attachment": "文本附件", "Markdown attachment": "Markdown 附件", "PDF attachment": "PDF 附件", "JSON attachment": "JSON 附件", "CSV spreadsheet attachment": "CSV 表格附件", "Zip attachment": "ZIP 压缩包附件", "Auth and Billing": "认证与计费", "Auth code": "授权码", "Authenticate": "身份验证", "Authenticated as": "已登录身份：", "Authenticated via Enterprise Gateway": "已通过企业网关验证", "Authentication Required": "需要身份验证", "Authorization Required": "需要授权", "Auto (Preview)": "自动（预览版）", "Auto (detected)": "自动（已检测）", "Auto-Expand Changes Overview": "自动展开变更概览", "Auto-Open Edited Files": "自动打开被修改的文件", "Auto-proceeded with": "已自动继续执行", "Automatic Check for Updates": "自动检查更新", "Automation": "自动化任务", "Automation credentials expired": "自动化任务凭证已过期", "Automation credentials expiring soon": "自动化任务凭证即将过期", "Start Automation": "启动自动化任务", "Edit automation title": "编辑自动化任务标题", "Autonomous Mode": "全自主运行模式", "Autonomous mode active: the agent works independently and does not ask questions or request new permissions.": "自主模式已开启：Agent 将独立完成工作，不再中途提问或请求额外权限。", "Auxiliary Pane": "辅助侧边面板", "Available AI Credits:": "可用 AI 额度：", "AI Credits Used to Generate Response": "生成此回复消耗的 AI 额度", "Your AI credits balance is too low to continue.": "你的 AI 额度余额不足，无法继续。", "Available for": "适用于", "Available licenses": "可用许可证", "Avatar URL": "头像链接", "Awaiting Authentication...": "正在等待身份验证…", "Back 5s (←)": "快退 5 秒 (←)", "Back to": "返回", "Back to Automations": "返回自动化列表", "Back to home": "返回首页", "Back to reference": "返回引用位置", "Back to resource menu": "返回资源菜单", "Background": "后台", "Background Task Output": "后台任务输出", "Background Tasks": "后台任务", "Bad Response": "回答欠佳", "Good Response": "回答得好", "Bad clarification": "澄清问题不合理", "Balanced": "均衡模式", "Baseline model quota reached": "已达到基础模型配额上限", "Basic auth": "基础认证 (Basic Auth)", "Battle Mode Infos": "模型对比模式信息", "Best of N": "N 选优 (Best of N)", "Best of N Models": "N 选优模型列表", "Best of N mode is not available": "N 选优模式不可用", "Best-of-N Ended": "N 选优已结束", "Best-of-N Started": "N 选优已开始", "Billing model": "计费模式", "Binary": "二进制文件", "Binary file": "二进制文件", "Binary file not shown": "二进制文件未显示", "Block": "拦截", "Blocked": "已拦截", "Blocked by organization policy": "已被组织策略禁用", "Disabled by organization policy": "已被组织策略禁用", "Blocked, needs input": "已暂停，等待输入", "Bold": "加粗", "Italic": "斜体", "Underline": "下划线", "Bookmarked": "已收藏书签", "Bookmarking": "正在添加书签", "Removed bookmark": "已移除书签", "Removing bookmark": "正在移除书签", "Bot Name": "机器人名称", "Bounding box": "边界框", "Branch": "分支", "Branch / Ref": "分支 / 引用", "Branch Changes": "分支变更", "Branch actions": "分支操作", "Branch names": "分支名称", "Browse": "浏览", "Browse the Marketplace": "浏览扩展市场", "Find skills, agents, and more in the Marketplace.": "在扩展市场中发现更多技能与子代理。", "Browser": "浏览器", "Browser Subagent Viewer": "浏览器子代理视图", "Browser Task": "浏览器任务", "Browser task": "浏览器任务", "Browser tools are disabled in the Antigravity Android desktop app.": "在 Antigravity Android 端中已禁用内置桌面浏览器工具。", "Browser tools are not available in the Antigravity Android desktop app.": "在 Antigravity Android 端中内置桌面浏览器工具不可用。", "Confirm Browser Interaction": "确认浏览器操作", "Open Browser Setup": "打开浏览器设置", "Deny setting up browser": "拒绝配置浏览器", "Opened browser": "已打开浏览器", "Opened URL in Browser": "已在浏览器中打开链接", "Opening URL in Browser": "正在浏览器中打开链接", "Read Browser Page in Browser": "已读取浏览器页面", "Reading Browser Page in Browser": "正在读取浏览器页面", "Refreshed Browser page": "已刷新浏览器页面", "Refreshing Browser page": "正在刷新浏览器页面", "Clicked": "已点击", "Clicking": "正在点击", "Clicked in Browser": "已在浏览器中点击", "Clicking in Browser": "正在浏览器中点击", "Scrolled": "已滚动", "Scrolled in Browser": "已在浏览器中滚动", "Scrolling in Browser": "正在浏览器中滚动", "Scrolled down in Browser": "已在浏览器中向下滚动", "Scrolling down in Browser": "正在浏览器中向下滚动", "Scrolled up in Browser": "已在浏览器中向上滚动", "Scrolling up in Browser": "正在浏览器中向上滚动", "Typed into Browser": "已在浏览器中输入文本", "Typing into Browser": "正在浏览器中输入文本", "Dragged in Browser": "已在浏览器中拖拽", "Dragging in Browser": "正在浏览器中拖拽", "Moved Mouse in Browser": "已在浏览器中移动指针", "Moving Mouse in Browser": "正在浏览器中移动指针", "Resized Browser window": "已调整浏览器窗口大小", "Resizing Browser window": "正在调整浏览器窗口大小", "Selected Option in Browser": "已在浏览器中选择选项", "Selecting Option in Browser": "正在浏览器中选择选项", "Simulated Key Press in Browser": "已在浏览器中模拟按键", "Simulating Key Press in Browser": "正在浏览器中模拟按键", "Retrieved Browser Pages": "已获取浏览器页面列表", "Retrieving Browser Pages": "正在获取浏览器页面列表", "Retrieved Console Logs from Browser": "已获取浏览器控制台日志", "Retrieving Console Logs from Browser": "正在获取浏览器控制台日志", "Took Screenshot": "已截图", "Taking Screenshot": "正在截图", "Cache": "缓存", "Cancel step": "取消此步骤", "Changes": "变更", "Changes Overview": "变更概览", "Change": "修改", "Open the change": "打开变更详情", "Code search": "代码搜索", "Code snippet": "代码片段", "Code Context Items": "代码上下文项", "Fold code block": "折叠代码块", "Unfold code block": "展开代码块", "Compacting": "正在压缩上下文", "Context Summarization": "上下文摘要压缩", "Summarization": "上下文摘要", "The conversation was compacted while generating this response.": "生成此回复期间已自动压缩对话上下文。", "The conversation was compacted to fit within the context window.": "对话已自动压缩以适应模型上下文窗口限制。", "Configure MCP Server": "配置 MCP 服务器", "No MCP servers yet. Use Add to browse the store.": "暂未添加 MCP 服务器，点击“添加”浏览服务目录。", "Use Add MCP to browse the store, or add a custom server via the MCP config.": "点击“添加 MCP”浏览目录，或通过 MCP 配置文件添加自定义服务器。", "Your administrator has disabled MCP servers for this workspace.": "管理员已在此工作区禁用 MCP 服务器。", "Conversation Telemetry": "对话遥测记录", "Telemetry is off for all conversations.": "已对所有对话关闭遥测记录。", "Telemetry is off for this conversation.": "已对此对话关闭遥测记录。", "Telemetry is turned off in settings": "已在设置中关闭遥测功能", "Cumulative Total": "累计总计", "Grand Total": "总计", "Current Page": "当前页面", "View Page": "查看页面", "Web Preview": "网页预览", "New Preview": "新建预览", "New Browser": "新建浏览器标签", "New tab": "新建标签页", "Open Tabs": "打开的标签页", "Debug": "调试", "View Debug": "查看调试信息", "Debug (Disabled)": "调试模式（已关闭）", "Debug (Enabled)": "调试模式（已开启）", "When debug mode is on, you can see additional information about each steps in the conversation.": "开启调试模式后，可查看对话中每个执行步骤的详细内部信息。", "Default": "默认", "Delete Group": "删除分组", "Create Group": "新建分组", "Drop to add to group": "拖放到此处以加入分组", "Delete command": "删除命令", "Delete side question": "删除旁路提问", "Minimize side question": "最小化旁路提问", "Next side question": "下一个旁路提问", "Previous side question": "上一个旁路提问", "Resize side question panel": "调整旁路提问面板大小", "Resize terminal panes": "调整终端分屏大小", "Standalone terminals": "独立终端窗口", "Insert in terminal": "插入到终端", "Insert": "插入", "Input": "输入", "Output": "输出", "Send command input?": "是否向命令发送输入？", "Dismiss Tip": "关闭提示", "Dismiss error": "关闭错误提示", "Dismiss notification": "关闭通知", "Dismiss toast": "关闭提示条", "Next toast": "下一条提示", "Previous toast": "上一条提示", "Collapse toast": "收起提示条", "Download image": "下载图片", "Download video": "下载视频", "Save Image": "保存图片", "Save Video": "保存视频", "Generated image": "生成的图片", "Generated image preview": "生成图片预览", "User uploaded image": "用户上传的图片", "Image": "图片", "Video": "视频", "Draft": "草稿", "Scratchpad": "临时草稿本", "Empty message": "空消息", "Empty user message": "空用户消息", "Empty system message": "空系统消息", "System Message": "系统消息", "User message": "用户消息", "User": "用户", "User Data": "用户数据", "User Intent": "用户意图", "User Intent Generation": "用户意图识别", "Goal Verification": "目标完成度核验", "Fetched network request": "已获取网络请求", "Fetched network requests": "已获取网络请求列表", "Fetching network request": "正在获取网络请求", "Fetching network requests": "正在获取网络请求列表", "View network request": "查看网络请求", "View network requests": "查看网络请求列表", "Extracted DOM elements": "已提取页面 DOM 元素", "Extracting DOM elements": "正在提取页面 DOM 元素", "Fit Mode": "适应模式", "Fit to Page": "适应页面", "Fit to Width": "适应宽度", "Fill": "填充", "Maximize Pane": "最大化面板", "Maximize Width": "最大化宽度", "Restore Pane": "还原面板", "Restore split view": "恢复分屏视图", "Hide Whitespace Changes": "隐藏空白字符变更", "Show Whitespace Changes": "显示空白字符变更", "Hide Thumbnail Sidebar": "隐藏缩略图侧栏", "Show Thumbnail Sidebar": "显示缩略图侧栏", "Thumbnails": "缩略图", "Table of contents": "目录大纲", "Timeline": "时间线", "Sections": "章节分段", "Results": "结果", "No Results": "无结果", "Not found": "未找到", "Not configured": "未配置", "Required": "必填", "Please fill out all required values to continue.": "请填写所有必填项后再继续。", "Save Configuration": "保存配置", "Saved!": "已保存！", "Your changes were not saved. Please try again.": "更改未能保存，请重试。", "Load older messages": "加载更早的消息", "No more older messages": "没有更早的消息了", "Loading earlier steps…": "正在加载更早的步骤…", "Loading later steps…": "正在加载后续步骤…", "Step details have been cleared": "该步骤的详细输出已清理", "Match case": "区分大小写", "Match whole word": "全词匹配", "Use regular expression": "使用正则表达式", "Use Regular Expression (.*)": "使用正则表达式 (.*)", "Model selector loading": "正在加载模型选择器", "Select a model in the model selector": "请在模型选择器中选择一个模型", "Select a model using the model selector in the input box": "请通过输入框下方的模型选择器选择模型", "Selected model does not support this media type": "当前所选模型不支持此媒体类型", "No models are available for your current project or account. Please check your project settings and IAM permissions.": "当前项目或账号下没有可用模型，请检查项目设置与 IAM 权限。", "Mute (m)": "静音 (m)", "Unmute (m)": "取消静音 (m)", "Muted": "已静音", "Play": "播放", "Play (k)": "播放 (k)", "Pause (k)": "暂停 (k)", "Volume": "音量", "Chime volume": "提示音音量", "When enabled, Antigravity will play a sound when Agent finishes generating a response.": "开启后，当 Agent 完成回复生成时会播放提示音。", "When enabled, sandboxed commands are allowed to make network requests.": "开启后，允许沙盒内的命令发起网络请求。", "When enabled, the Changes Overview toolbar will automatically expand when Agent finishes generating a response.": "开启后，当 Agent 完成回复时会自动展开“变更概览”工具栏。", "When enabled, the agent will be able to access past conversations to inform its responses.": "开启后，Agent 可以参考历史对话记录来提供更贴合的回复。", "When enabled, the agent will include default customizations, including default skills.": "开启后，Agent 将加载默认扩展与内置技能。", "When enabled, Agent is given awareness of lint errors created by its edits and may fix them without explicit user prompting.": "开启后，Agent 会自动感知修改产生的代码检查错误 (Lint) 并主动修复。", "When enabled, Agent will use IDE's shell integration to detect and report terminal command execution.": "开启后，Agent 将使用终端集成来检测并报告命令执行状态。", "When enabled, 'Explain and Fix' actions will continue in the current conversation instead of starting a new one.": "开启后，“解释并修复”操作将在当前对话中继续，而不会新建对话。", "When Turbo mode is on, the agent will automatically capture screenshots in the Browser without explicit user input. You can toggle this setting in Antigravity's settings.": "开启 Turbo 模式后，Agent 会在浏览器中自动截图而无需每次确认。可在设置中随时切换。", "A high-risk mode that disables all safety barriers. The agent operates with full system access, auto-executes all terminal commands, and reads or writes to all local files without review prompts.": "高风险全自动模式：关闭所有安全拦截，Agent 拥有完整系统访问权限，自动执行所有终端命令并读写本地文件，不再弹窗确认。", "The agent never asks for review. This maximizes the autonomy of the agent, but also has the highest risk of the agent operating over unsafe or injected artifact content.": "Agent 从不请求确认。这能发挥最大自主性，但也存在处理不安全内容时的最高风险。", "The agent always asks for review.": "Agent 在执行前始终请求你确认。", "Requires manual confirmation.": "需要手动确认。", "Terminal commands automatically proceed inside the sandbox. A command that needs to leave the sandbox proceeds only if an agent judges it reversible, and otherwise requests review.": "终端命令在沙盒内自动执行；需要脱离沙盒的命令仅在 Agent 判断可逆时自动执行，否则会请求确认。", "Useful for typical development with an emphasis on security. It prioritizes safety over speed by requiring manual approval for all terminal commands and files outside the project directory.": "适合注重安全性的日常开发：所有终端命令及项目目录外的文件操作均需手动批准。", "Useful for tasks that require file access across your full machine. The agent has full read and write access to all local files, but all proposed terminal commands require manual review and approval before running.": "适合需要跨目录访问文件的任务：Agent 可自由读写本地文件，但所有终端命令仍需你手动确认后才会运行。", "Allow the agent to automatically view and edit files outside the current workspace. Use with caution: this gives the agent access to additional potentially-relevant information, but also allows the agent to access credential files, secrets, and other files outside of the workspace that could be targeted in prompt injection attacks or other exploits by malicious actors.": "允许 Agent 自动查看和编辑当前工作区以外的文件。请谨慎开启：这有助于跨目录开发，但也会让 Agent 能够访问工作区外的敏感配置或密钥文件。", "Let the agent use browser tools to open URLs, read web pages, and interact with browser content. This gives the agent access to important (and often critical) knowledge and methods of validation, but any browser integration does increase exposure to external malicious parties for security exploits.": "允许 Agent 使用浏览器工具打开网页、读取内容并进行交互，有助于查阅资料和验证页面效果。", "Modify permissions for file and terminal tools.": "修改文件读写与终端工具的执行权限。", "Next: Review Permissions": "下一步：确认权限设置", "We'll tailor the experience to you.": "我们将为你量身定制开发体验。", "What best describes you?": "以下哪项最符合你的使用场景？", "The full developer experience.": "完整的开发者集成环境体验。", "Semantic": "语义搜索", "Semantic searched": "已完成语义搜索", "Semantic searching": "正在进行语义搜索", "Internal search": "内部检索", "Retrieved findings for": "已检索到相关结果：", "Retrieving findings for": "正在检索相关结果：", "Up": "向上", "Down": "向下", "Left": "左", "Right": "右", "Move Up": "上移", "Move Down": "下移", "Root": "根目录", "Row": "行", "Column": "列", "Line": "行", "Header": "标题栏", "Window": "窗口", "Screen": "屏幕", "Popup": "弹窗", "Widget": "组件", "Notification": "通知", "Get notified when the agent needs your attention or completes a task.": "当 Agent 需要你确认操作或完成任务时发送系统通知。", "Monday": "星期一", "Tuesday": "星期二", "Wednesday": "星期三", "Thursday": "星期四", "Friday": "星期五", "Saturday": "星期六", "Sunday": "星期日", "Daily": "每天", "Weekly": "每周", "Monthly": "每月", "OR": "或", "Save session": "保存会话", "View archived conversations in history.": "查看历史记录中存档的对话。", "View archived conversations in": "查看存档的对话", "history": "历史记录", "Stop Recording": "停止录音", "Remove attachment": "移除附件", "Invalid Media": "无效的媒体文件", "Loading workspace customizations...": "正在加载工作区自定义...", "Loading workspace customizations…": "正在加载工作区自定义...", "Loading token usage data...": "正在加载令牌使用数据...", "Loading token usage data…": "正在加载令牌使用数据...", "Failed to process image": "处理图片失败", "Open Settings": "打开设置", "Theme": "主题", "Open Workspace": "打开工作区", "Open workspace": "打开工作区", "Select Workspace": "选择工作区", "Select Project": "选择项目", "Workspace": "工作区", "Workspaces": "工作区", "Project": "项目", "Projects": "项目", "Open Folder": "打开文件夹", "Open folder": "打开文件夹", "Select Folder": "选择文件夹", "Get Started": "开始使用", "Save & Continue": "保存并继续", "Preview": "预览", "No description available.": "暂无描述。", "Unknown": "未知", "Toggle Sidebar": "切换侧边栏", "Toggle Auxiliary Pane": "切换辅助侧边面板", "Toggle Environment Selector": "切换环境选择器", "Sidebar": "侧边栏", "File": "文件", "Folder": "文件夹", "Copied to clipboard": "已复制到剪贴板", "Copy path": "复制路径", "Copy value": "复制值", "Copy conversation markdown": "复制对话 Markdown", "Close Tab": "关闭标签页", "Conversations": "对话", "Subagent": "子代理", "No subagents": "无子代理", "Model": "模型", "Models": "模型", "Permissions": "权限", "Rules": "规则", "Commands": "命令", "Edit config": "编辑配置", "Details": "详情", "Status": "状态", "Error": "错误", "Warning": "警告", "Step": "步骤", "View Diff": "查看变更 (Diff)", "View Stacked Diff": "上下对比变更", "View Split Diff": "左右对比变更", "Commit": "提交", "No changes": "无变更", "Tokens": "代币", "No results": "无结果", "No results found": "未找到结果", "No conversations yet": "暂无对话", "Select File": "选择文件", "Copy Logs": "复制日志", "Save Logs": "保存日志", "Could not write logs to Downloads": "无法将日志写入下载", "Worktree": "工作树", "No Subtitle": "无字幕", "View Usage": "查看用量", "Queued Messages": "排队中的消息", "Send Immediately": "立即发送", "Security Preset": "安全预设", "Proceed In Sandbox": "在沙盒中自动执行", "Proceed in Sandbox": "在沙盒中自动执行", "Enable Sandbox Mode (Preview)": "启用沙盒 模式 (预览)", "Request Review": "每次请求确认", "Toggle if a confirmation is shown when using the \"Reload Window\" button.": "切换使用“重新加载窗口”按钮时是否显示确认。", "Enable Demo Mode (Beta)": "启用演示模式（测试版）", "Enable Terminal Sandbox": "启用终端 沙盒", "Enable Shell Integration": "启用 Shell 集成", "Enable Sounds for Agent": "为代理启用声音", "Enable Notifications for Agent": "为代理启用通知", "Show browser notifications when your action is needed or execution finishes.": "当需要执行操作或执行完成时显示浏览器通知。", "Open files in the background if the agent creates or edits them": "如果代理创建或编辑文件，则在后台打开文件", "Open Agent on Reload": "重新加载时打开代理", "Open the agent panel on window reload": "在窗口重新加载时打开代理面板", "Enable Browser Tools": "启用浏览器 工具", "Show Selection Actions": "显示选择操作", "Show \"Edit\" and \"Chat\" buttons when selecting text in the editor.": "在编辑器中选择文本时显示“编辑”和“聊天”按钮。", "Open System Preferences": "打开系统偏好设置", "Enable Remote Control": "启用远程控制", "copy link": "复制链接", "Show Remote Control QR code": "显示遥控器二维码", "Open in Remote Control": "在远程控制中打开", "Enable AI Credit Overages": "启用人工智能信用超额", "No quota information available.": "没有可用的配额信息。", "Refresh quota and credits data": "刷新配额和积分数据", "Enable Telemetry": "启用遥测 (Telemetry)", "Loading token usage...": "正在加载词元使用情况...", "No token data available.": "没有可用的令牌数据。", "Delete server": "删除服务器", "Delete agent": "删除代理", "Delete plugin": "删除插件", "Unknown Server": "未知服务器", "Loading custom agents...": "正在加载自定义代理...", "Failed to load custom agents": "无法加载自定义代理", "No Custom Agents or Plugins": "没有自定义代理或插件", "Search MCP servers by name": "按名称搜索 MCP 服务器", "Loading MCP servers...": "正在加载 MCP 服务器...", "Search for MCP servers to add to your configuration": "搜索 MCP 服务器以添加到你的配置中", "No MCP servers installed": "未安装 MCP 服务器", "Loading plugins...": "正在加载插件…", "Loading available plugins...": "正在加载可用的插件...", "Loading installed plugins...": "正在加载已安装的插件...", "Loading plugin...": "正在加载插件…", "Search plugins...": "搜索插件…", "No plugins available.": "暂无可用插件", "Open provider settings": "打开提供商设置", "No Plugins Available": "没有可用的插件", "No plugins available in the marketplace.": "市场上没有可用的插件。", "No plugins match your search.": "没有符合你搜索条件的插件。", "No installed plugins match your search.": "没有安装的插件与你的搜索匹配。", "Failed to load plugins. Please try again.": "无法加载插件。请再试一次。", "Failed to install plugin. Please try again.": "安装插件失败。请再试一次。", "Failed to delete plugin. Please try again.": "删除插件失败。请再试一次。", "Failed to toggle plugin. Please try again.": "无法切换插件。请再试一次。", "Search and retrieve official documentation across Google Cloud, Gemini, Android, and other Google developer products.": "在 Google Cloud、Gemini、Android 和其他 Google 开发者产品中搜索和检索官方文档。", "Open Conversation Picker": "打开对话选择器", "Open File Search": "打开文件 搜索", "Select Previous Conversation": "选择上一个对话", "Select Next Conversation": "选择下一个对话", "Toggle Model Selector": "切换型号选择器", "Toggle Voice Recording": "切换录音", "Toggle Terminal": "切换终端", "Bug Report": "错误报告", "Steps to Reproduce": "复现步骤", "Edit permission target": "编辑权限目标", "allow": "允许", "ask": "询问", "deny": "拒绝", "Failed to resolve permissions. Please try again.": "无法解析权限。请再试一次。", "Failed to update permissions. Please try again.": "更新权限失败。请再试一次。", "Loading models...": "正在加载模型…", "No Models Available": "暂无可用模型", "Add them to allow future interactions": "添加它们以允许将来的交互", "Cancel Step": "取消此步骤", "Close (Esc)": "关闭（Esc）", "Close (Escape)": "关闭（逃脱）", "Close Settings": "关闭设置", "Close Terminal Tab": "关闭终端 标签页", "Close other tabs": "关闭其他选项卡", "Close split view and go to forked conversation": "关闭分割视图并转到分叉对话", "Close tab": "关闭标签页", "Close tabs to the right": "关闭右侧的选项卡", "Code Search": "代码搜索", "Comment": "评论", "Comments": "评论", "Context": "上下文", "Copy Config File Path": "复制配置文件路径", "Copy Content": "复制内容", "Copy Conversation ID": "复制对话 ID", "Copy Conversation Markdown": "复制对话 Markdown", "Copy File Name": "复制文件名", "Copy File Path": "复制文件路径", "Copy Image": "复制图片", "Copy Link": "复制链接", "Copy Path": "复制路径", "Copy Trajectory ID": "复制轨迹 ID", "Copy command": "复制命令", "Copy debug info": "复制调试信息", "Copy description": "复制说明", "Copy email address": "复制电子邮件地址", "Copy error to clipboard": "将错误复制到剪贴板", "Copy full URL to clipboard": "将完整 URL 复制到剪贴板", "Copy raw string value": "复制原始字符串值", "Copy schema JSON": "复制架构 JSON", "Copy section content": "复制部分内容", "Copy the trajectory ID": "复制轨迹ID", "Copy thinking": "复制思考内容", "Copy this subtree JSON": "复制此子树 JSON", "Copy trajectory ID": "复制轨迹 ID", "Could not create project": "无法创建项目", "Couldn't load Google Drive link title": "无法加载 Google 云端硬盘链接标题", "Create Cloud Project": "创建云项目", "Create New": "创建新", "Create Project": "创建项目", "Create a Plugin with the Agent": "使用代理创建插件", "Create a token": "创建令牌", "Create fork in new workspace": "在新工作区中创建 fork", "Create fork in shared workspace": "在共享工作区中创建 fork", "Create with Prompt": "创建提示词", "Creating Chat Bot": "创建聊天机器人", "Creating Cloud Project": "创建云项目", "Creating Sidecar": "创建边车", "Creating projects for your conversations": "正在创建项目 你的 对话", "Creating terminal...": "正在创建终端…", "Delete Conversation": "删除对话", "Delete Data Directory": "删除数据目录", "Delete Handler": "删除处理程序", "Delete Hook": "删除挂钩", "Delete MCP Server": "删除 MCP 服务器", "Delete Permanently": "永久删除", "Delete Skill": "删除技能", "Delete Task": "删除任务", "Delete Terminal": "删除终端", "Delete comment": "删除评论", "Delete workspace": "删除工作区", "Dismiss service announcement": "关闭服务公告", "Documents": "文档", "Download Diagnostics": "下载诊断", "Download PDF": "下载PDF", "Download SVG": "下载 SVG", "Download the bundle manually and share it instead:": "手动下载捆绑包并共享：", "Edit Comment": "编辑评论", "Edit Model": "编辑模型", "Edit comment": "编辑评论", "Empty directory": "空目录", "Empty log": "空日志", "Enable Best-of-2": "启用 2 胜制", "Enable Chat": "启用聊天", "Enable Notifications": "启用通知", "Enable Overages": "启用超额", "Enable Recommended Skills": "启用推荐技能", "Enable fine-grained GitHub permissions and define the org, repository, and resource-level access the agent is allowed to use.": "启用细粒度的 GitHub 权限并定义允许代理使用的组织、存储库和资源级别访问权限。", "Environment": "环境", "Error ID:": "错误ID：", "Error Loading Models": "加载模型时出错", "Error fetching MCP prompt": "获取 MCP 提示时出错", "Error loading Browser recording": "加载浏览器录制时出错", "Error rendering playback": "渲染播放时出错", "Error while editing": "编辑时出错", "Error while editing notebook": "编辑笔记本时出错", "Error while reading notebook": "读取笔记本时出错", "Error while viewing": "查看时出错", "Errors": "错误", "Extension": "扩展", "Extensions": "拓展插件", "Failed to Amend": "修改失败", "Failed to Commit": "提交失败", "Failed to Generate Commit Message": "无法生成提交消息", "Failed to Push": "推送失败", "Failed to continue": "无法继续", "Failed to create CitC clone workspace": "无法创建 CitC 克隆工作区", "Failed to create automation.": "创建自动化.失败", "Failed to create terminal": "创建终端失败", "Failed to create workspace.": "创建工作区.失败", "Failed to create worktree": "创建工作树失败", "Failed to delete conversation": "删除对话失败", "Failed to fetch diffs": "无法获取差异", "Failed to fork conversation": "分叉对话失败", "Failed to load image": "加载图片失败", "Failed to load some diffs": "无法加载一些差异", "Failed to load trajectory": "加载轨迹失败", "Failed to parse settings. Fix and restart.": "无法解析设置。修复并重新启动。", "Failed to proceed": "无法继续", "Failed to read file content": "读取文件内容失败", "Failed to rename conversation": "重命名对话失败", "Failed to save project": "保存项目失败", "Failed to start Best of N mode": "无法启动 Best of N 模式", "Failed to start conversation": "启动对话失败", "Failed to stop agent": "无法停止代理", "Failed to stop conversation": "无法停止通话", "Failed to unarchive project: project management feature not available": "无法取消存档项目：项目管理功能不可用", "Failed to upload HTML artifact to Drive": "无法将 HTML 工件上传到云端硬盘", "Images": "图片", "Insert in Terminal": "插入到终端", "Invalid embed:": "无效嵌入：", "Links": "链接", "Loading Browser recording...": "正在加载浏览器录制...", "Loading Notebook View...": "正在加载笔记本视图...", "Loading customizations...": "正在加载自定义项...", "Loading events...": "正在加载事件...", "Loading hooks...": "正在加载挂钩...", "Loading instances...": "正在加载实例...", "Loading licenses...": "正在加载许可证…", "Loading logs...": "正在加载日志…", "Loading media...": "正在加载媒体...", "Loading skills...": "正在加载技能…", "Loading skills…": "正在加载技能…", "Loading trajectory...": "加载轨迹...", "Loading worktrees...": "正在加载工作树…", "Logs": "日志", "MCP servers": "MCP服务器", "New Tab": "新建标签页", "No Invocation Associated": "没有关联的调用", "No Invocation Metadata": "无调用元数据", "No Javascript Result Output": "无 Javascript 结果输出", "No Model Selected": "未选择模型", "No Project": "无项目", "No Prompt or Tools Data": "无提示或工具数据", "No active terminals": "无活跃 终端", "No automations configured.": "没有配置自动化。", "No background tasks": "没有后台任务", "No browser pages open": "没有打开浏览器页面", "No build files are updated.": "没有更新任何构建文件。", "No bundle found for": "找不到捆绑包", "No cascade ID provided": "未提供级联 ID", "No changes to review": "没有审查的变化", "No content available for this resource": "该资源没有可用的内容", "No conversations found": "未找到对话", "No customizations match your search.": "没有与你的搜索匹配的自定义项。", "No environments found": "未找到环境", "No events recorded": "没有记录任何事件", "No events recorded.": "没有记录任何事件。", "No execution metadata available for this step.": "此步骤没有可用的执行元数据。", "No file changes": "没有文件更改", "No files or folders found": "未找到文件或文件夹", "No handlers configured for": "没有配置处理程序", "No internet. Agent features may not work.": "没有互联网。代理功能可能无法使用。", "No matching": "没有匹配", "No matching customizations found.": "未找到匹配的定制。", "No matching flags": "没有匹配的标志", "No matching plugins found.": "未找到匹配的插件。", "No matching project folders. Apply to use the custom URI.": "没有匹配的项目文件夹。申请使用自定义URI。", "No matching results": "没有匹配结果", "No model specified for Battle Mode, falling back to use current selected model": "没有为战斗模式指定模型，回退到使用当前选择的模型", "No models available": "暂无可用模型", "No plugin found for": "没有找到插件", "No plugins available": "暂无可用插件", "No previous worktrees": "没有以前的工作树", "No project selected": "未选择项目", "No project selected or project management not available.": "未选择项目或项目管理不可用。", "No recommended skills found in workspace": "工作区中未找到推荐技能", "No repositories found. Type to enter a custom path.": "未找到存储库。键入以输入自定义路径。", "No resources available": "暂无可用资源", "No results found.": "未找到结果。", "No skills available": "暂无可用技能", "No skills loaded.": "没有加载技能。", "No step data available": "没有可用的步骤数据", "No steps with timestamps to place on a timeline.": "没有带有时间戳的步骤可以放置在时间线上。", "No trajectory metadata available": "没有可用的轨迹元数据", "No workspaces found": "未找到工作区", "No workspaces open.": "没有打开工作区。", "Not Found": "未找到", "Open Agent panel on window reload": "在窗口重新加载时打开代理面板", "Open Antigravity IDE": "打开反重力 IDE", "Open Command Palette": "打开命令面板", "Open Commit Graph": "开放提交图", "Open Conversation": "打开对话", "Open Conversation History": "打开对话 历史", "Open Diff": "开放式差异", "Open Editor Settings": "打开编辑器设置", "Open Folder (Interactive)": "打开文件夹（交互式）", "Open Google Chrome on the machine running Antigravity.": "在运行 Antigravity 的计算机上打开 Google Chrome。", "Open IDE": "打开IDE", "Open Keyboard Shortcuts": "打开键盘快捷键", "Open Launchpad": "打开启动板", "Open MCP Config": "打开 MCP 配置", "Open Preferences": "打开偏好设置", "Open Preview": "打开预览", "Open SSH connection in setup window. When finished, you will be able to select the workspace in the sidebar.": "在设置窗口中打开 SSH 连接。完成后，你将能够在侧栏中选择工作区。", "Open Search": "打开搜索", "Open Source Code": "开源代码", "Open System Browser": "打开系统浏览器", "Open Trajectory Debug View": "打开轨迹调试视图", "Open URL": "打开网址", "Open Workspace Selector": "打开工作区选择器", "Open allowlist": "打开许可名单", "Open extracted DOM in editor": "在编辑器中打开提取的 DOM", "Open files in the background if Agent creates or edits them": "如果代理创建或编辑文件，则在后台打开文件", "Open in Antigravity IDE": "在反重力 IDE 中打开", "Open in Built-in Browser": "在内置浏览器中打开", "Open in Code Search": "在代码搜索中打开", "Open in Hub": "在集线器中打开", "Open in Notebook View": "在笔记本视图中打开", "Open in Preview Pane": "打开预览 面板", "Open in Preview Tab": "打开预览 标签页", "Open in Side Pane": "在侧窗格中打开", "Open in Tab": "打开标签页", "Open in Trajectory Dashboard": "在轨迹仪表板中打开", "Open in external browser": "在外部浏览器中打开", "Open in new tab": "在新标签页中打开", "Open in new window": "在新窗口中打开", "Open in preview": "打开预览", "Open preview in embedded pane": "在嵌入窗格中打开预览", "Open project settings": "打开项目 设置", "Open side-by-side view": "打开并排视图", "Open with External Browser": "使用外部浏览器打开", "Options": "选项", "Prompt": "提示词", "Refresh MCP servers": "刷新 MCP 服务器", "Refresh Skills": "刷新技能", "Refresh skills paths": "刷新技能路径", "Remove From Split": "从拆分中删除", "Remove from Group": "移除分组", "Remove from Split": "从拆分中删除", "Repositories": "仓库", "Reset Zoom": "重置缩放", "Response": "回复", "Search Conversations": "搜索对话", "Search across files...": "跨文件搜索...", "Search all skills on Agent Market…": "在代理市场上搜索所有技能...", "Search and discover customizations to extend your Agent's capabilities.": "搜索并发现自定义项以扩展代理的功能。", "Search by name or Cascade ID...": "按名称或 Cascade ID 搜索...", "Search conversations (by name or Cascade ID)": "搜索对话（按名称或 Cascade ID）", "Search conversations with": "搜索对话", "Search conversations...": "搜索对话…", "Search file contents...": "搜索文件内容...", "Search flags": "搜索标志", "Search for commands...": "搜索命令...", "Search for conversations...": "搜索对话...", "Search projects...": "搜索项目…", "Search skills…": "搜索技能…", "Search steps...": "搜索步骤…", "Search tabs, files, plugins, subagents, artifacts, tasks...": "搜索标签页, 文件, 插件, 子代理, 产物, 任务…", "Search workspaces...": "搜索工作区…", "Searching Agent Market...": "寻找代理市场...", "Select Billing Model": "选择计费模式", "Select Environment": "选择环境", "Select Environment (": "选择环境 (", "Select Folder(s)": "选择文件夹", "Select License": "选择许可证", "Select Model": "选择模型", "Select Model to Send Message": "选择型号发送消息", "Select Worktree": "选择工作树", "Select a step in the timeline to inspect": "在时间轴中选择要检查的步骤", "Select an option...": "选择选项...", "Select another model": "选择其他型号", "Select branch": "选择分支", "Select one of the": "选择其中一项", "Select or enter a workspace URI": "选择或输入工作区 URI", "Select text in the artifact to add a comment": "选择工件中的文本以添加评论", "Select the latest snapshot from the": "从中选择最新的快照", "Select the workspace type that will be used for new conversations started with the New Workspace option.": "选择将用于通过“新工作区”选项启动的新对话的工作区类型。", "Select workspace": "选择工作区", "Select your license": "选择你的 许可证", "Show more": "显示更多", "Show more (": "显示更多（", "Show more results on Agent Market": "在代理市场上显示更多结果", "Show settings anyway": "仍然显示设置", "Show submitted (": "显示已提交 (", "Show suggestions when typing in the editor": "在编辑器中输入时显示建议", "Show temporary and forked workspaces": "显示临时和分叉工作区", "Sign In": "登录", "Skill": "技能", "Source": "来源", "Sources": "来源", "Standalone Terminals": "独立终端窗口", "Steps": "步骤", "Terminals": "终端", "Toggle Between Light/Dark Themes": "在浅色/深色主题之间切换", "Toggle Editor": "切换编辑器", "Toggle File Viewer": "切换文件查看器", "Toggle Fullscreen": "切换全屏", "Toggle Overview Panel": "切换概览面板", "Toggle Project Selector": "切换项目选择器", "Toggle Thumbnails": "切换缩略图", "Toggle sidebar": "切换侧边栏", "Toggle this on to allow creating new issues.": "启用此选项以允许创建新问题。", "Toggle this on to allow creating new pull requests.": "启用此选项以允许创建新的拉取请求。", "Toggle this on to enable read access on contents.": "打开此选项可启用内容的读取访问权限。", "Tool": "工具", "Try Again": "重试", "Unknown Notebook": "未知笔记本", "Upload Debug Bundle": "上传调试包", "Upload Files": "上传文件", "Uploading to Google Drive…": "正在上传到 Google 云端硬盘...", "Use Advanced SSO Config": "使用高级 SSO 配置", "View archived in the sidebar": "在侧边栏中查看存档", "View could not be opened": "视图无法打开", "View documentation": "查看文档", "Cannot apply patch, path doesn't resolve:": "无法应用补丁，路径无法解析：", "Cannot parse folder URI.": "无法解析文件夹 URI。", "Close skills panel": "关闭技能 面板", "Could not determine MCP config file path": "无法确定 MCP 配置文件路径", "Could not determine MCP config file path. Please check your home directory settings.": "无法确定 MCP 配置文件路径。请检查你的主目录设置。", "Could not determine agent config file path": "无法确定代理配置文件路径", "Could not determine plugin config file path": "无法确定插件配置文件路径", "Couldn't fetch the Google Drive file's title. The link was kept as-is.": "无法获取 Google 云端硬盘文件的标题。该链接保持原样。", "Couldn't load harnesses.": "无法加载线束。", "Couldn't load the suggested plugin.": "无法加载建议的插件。", "Create a new project using normal folders and/or citc workspaces.": "使用普通文件夹和/或 citc 工作区创建新项目。", "Create a project whose conversations run in the cloud.": "创建一个其对话在云中运行的项目。", "Create fork in current workspace": "在当前工作区创建 fork", "Create plugin": "创建插件", "Creating Fork...": "创建叉子...", "Creating environment...": "正在创建环境…", "Delete organization policy": "删除组织策略", "Delete repository policy": "删除仓库 策略", "Dismiss artifact update notice": "关闭产物 更新提示", "Dismiss conversation open elsewhere warning": "关闭在其他地方打开的对话警告", "Dismiss text selection notice": "关闭文本选择通知", "Download this site as an app to get notified when the agent needs your attention or completes a task.": "下载此网站作为应用程序，以便在客服人员需要你的关注或完成任务时收到通知。", "Empty script.": "空脚本。", "Enable recommended skills": "启用推荐技能", "Enable telemetry in Settings before changing per-conversation telemetry.": "在更改每个对话遥测之前，请在“设置”中启用遥测。", "Enable this plugin to use this prompt": "启用此插件以使用此提示", "Error occurred during import.": "导入期间发生错误。", "Failed to delete skill. Please try again.": "删除技能失败。请再试一次。", "Failed to determine plugin ID": "无法确定插件 ID", "Failed to determine plugin install directory": "无法确定插件安装目录", "Failed to download Firebase skill.": "无法下载 Firebase 技能。", "Failed to get all annotations": "无法获取所有注释", "Failed to get annotations": "获取注释失败", "Failed to inspect license for this project": "未能检查该项目的许可证", "Failed to load comments": "加载评论失败", "Failed to load diff contents.": "无法加载差异内容。", "Failed to load media": "无法加载媒体", "Failed to load resources": "加载资源失败", "Failed to load your customizations. Please try again.": "无法加载你的自定义设置。请再试一次。", "Failed to open Google Drive Picker.": "无法打开 Google 云端硬盘选择器。", "Failed to open created workspace": "无法打开创建的工作区", "Failed to render diagram": "渲染图失败", "Failed to render math": "无法渲染数学", "Failed to retrieve Google Drive credentials.": "无法检索 Google 云端硬盘凭据。", "Failed to save token to ~/.env": "无法将令牌保存到 ~/.env", "Failed to start Google Drive sign-in.": "无法启动 Google 云端硬盘登录。", "Failed to validate the saved GitHub token.": "无法验证保存的 GitHub 令牌。", "Hide breakdown": "隐藏故障", "Hide token": "隐藏令牌", "Hide tools": "隐藏工具调用", "Invalid JSON": "无效的 JSON", "Invalid argument": "无效参数", "Invalid notebook JSON.": "笔记本 JSON 无效。", "Invalid tool call": "无效的工具调用", "Link": "链接", "Loading harnesses…": "正在加载线束...", "Missing Folder": "缺失文件夹", "Missing Folders": "缺失文件夹", "Modes": "模式", "Network": "网络", "No commit to amend": "不承诺修改", "No custom agents yet.": "还没有定制代理。", "No custom flag matches your search.": "没有自定义标志与你的搜索相匹配。", "No documents": "无文档", "No links": "无链接", "No method available to open MCP config file": "没有可用的方法打开 MCP 配置文件", "No notebook cells were found.": "未发现笔记本电脑电池。", "No resources added yet.": "尚未添加资源。", "No skills or rules match this filter.": "没有技能或规则与此过滤器匹配。", "No skills or rules yet.": "还没有技能或规则。", "No uploads": "没有上传", "No workspace window available": "没有可用的工作区窗口", "Notebook": "笔记本", "Open a merge request": "打开合并请求", "Open a pull request": "打开拉取请求", "Open search in external browser": "在外部浏览器中打开搜索", "Plugin": "插件", "Refresh custom agents": "刷新自定义代理", "Refresh customizations": "刷新自定义项", "Refresh skills": "刷新技能", "Remove all": "移除所有", "Remove audio": "移除音频", "Remove policy": "移除策略", "Remove resource": "移除资源", "Removing the bundle removes all of its plugins.": "删除捆绑包会删除其所有插件。", "Resources": "资源", "Rule": "规则", "See less in Bundles": "收起扩展包", "See less in Plugins": "在插件中查看较少", "See more in Bundles": "查看更多扩展包", "See more in Plugins": "在插件中查看更多内容", "Select Agent": "选择代理", "Select a workspace to save agent scripts to your workspace.": "选择一个工作区以将代理脚本保存到你的工作区。", "Select category to search...": "选择要搜索的类别...", "Select modes": "选择模式", "Show all resources": "显示全部资源", "Show fewer resources": "收起部分资源", "Show token": "显示令牌", "Toggle Sidebar, conversations need attention": "切换侧边栏，对话需要关注", "Unknown Environment": "未知环境", "Unknown Source": "未知来源", "Unknown edit": "未知编辑", "Unknown file edit": "未知文件编辑", "Upload to Agent": "上传至代理", "Upload to Google Drive": "上传至 Google 云端硬盘", "Uploading to Drive…": "正在上传至云端硬盘...", "View archived in the sidebar (Display options menu).": "在侧边栏中查看存档（显示选项菜单）。", "Downloading": "正在下载", "Checking": "正在检查", "Writing": "正在写入", "Building…": "正在构建…", "Reading…": "正在读取…", "Testing…": "正在测试…", "Executing…": "正在执行…", "Pin": "置顶", "Conversation Name": "对话名称", "Conversation ID": "对话ID", "Conversation Archived": "对话已归档", "Find Antigravity Projects folder": "查找 Antigravity Projects 文件夹", "Invoke a browser agent for web tasks.": "调用浏览器代理来执行 Web 任务。", "Invoke a browser agent for web tasks": "调用浏览器代理来执行 Web 任务", "Stop Recording and Send": "停止录制并发送", "Record Audio": "录制音频", "Preview attachment": "预览附件", "Agent execution terminated due to error.": "代理执行因错误而终止。", "Agent execution terminated due to error": "代理执行因错误而终止", "Project General": "项目概况", "Project Settings": "项目设置", "Project Agent": "项目代理", "Light": "浅色", "Dark": "深色", "New Workspace": "新建工作区", "New workspace": "新建工作区", "New Project": "新建项目", "New project": "新建项目", "Workspace Name": "工作区名称", "Project Folders": "项目文件夹", "Continue Response": "继续回应", "Create": "创建", "Reload Window": "重新加载窗口", "Enable": "启用", "Disable": "禁用", "Installing...": "正在安装...", "Update Available": "更新可用", "Downloading Update": "正在下载更新", "Install Update": "安装更新", "Installing Update": "正在安装更新", "Checking for updates...": "正在检查用于更新...", "Search...": "搜索...", "Select": "选择", "Select...": "选择...", "Remote Debugging Required": "需要远程调试", "Navigate to": "导航至", "\"Allow remote debugging for this browser instance\"": "“允许远程调试此浏览器实例”", "Check again": "再次检查", "Checking...": "正在检查...", "Click to copy URL": "点击复制网址", "Show": "显示", "Hide": "隐藏", "Description": "描述", "Recommended": "推荐", "Developer Mode": "开发者模式", "Desktop Mode": "桌面模式", "Mobile Mode": "移动模式", "Upload": "上传", "Find in conversation": "查找在对话", "Split Terminal": "分体式终端", "Stop Subagent": "停止子代理", "Execution": "执行", "UI Plugins": "用户界面插件", "Scheduled Tasks": "计划任务", "System Prompt": "系统提示词", "Provide feedback": "提供反馈", "Privacy": "隐私", "Choose a model": "选择型号", "Choose a folder": "选择一个文件夹", "Type a message...": "类型消息...", "File system provider not available": "文件系统提供程序不可用", "Network error": "网络错误", "Last Error:": "最后一个错误：", "Share logs": "分享日志", "Logs copied to clipboard": "日志复制到剪贴板", "Group By": "分组按", "Sort Conversations": "对对话进行排序", "Last Updated": "最后更新", "Last Prompt": "最后提示", "Date Added": "添加日期", "Workspace + Worktree": "工作区+工作树", "Project + Worktree": "项目+工作树", "Display Options": "显示选项", "Quick Start": "快速入门", "Shortcuts": "快捷键", "Provide Feedback": "提供反馈", "Configure agent execution, queued message delivery, and permissions.": "配置代理执行、排队消息传递和权限。", "Queue": "队列", "Keyboard shortcuts": "键盘快捷键", "Outside of folders file access policy": "文件夹外文件访问策略", "Terminal Command Auto Execution": "终端命令自动执行", "Tool Permissions": "工具权限", "Modify permissions for file, terminal, and MCP tools.": "修改文件、终端和 MCP 工具的权限。", "Network Permissions": "网络权限", "Network Access Rules": "网络访问规则", "Configure allowed and denied URLs for reading.": "配置允许和拒绝读取的 URL。", "Terminal & Tooling Permissions": "终端和工具权限", "Commands Outside Sandbox": "沙箱外的命令", "Configure allowed commands outside the sandbox.": "配置沙箱外允许的命令。", "Configure the browser subagent. It requires": "配置浏览器子代理。它需要", "to be installed.": "待安装。", "Browser Javascript Execution Policy": "浏览器 Javascript 执行策略", "Browser JavaScript Execution Policy": "浏览器 JavaScript 执行策略", "Browser Actuation Rules": "浏览器启动规则", "Turbo mode": "涡轮增压模式", "Turbo Mode": "涡轮模式", "Deny List Terminal Commands": "拒绝列表终端命令", "Interrupt the agent and send immediately.": "打断代理并立即发送。", "Confirm Window Reload": "确认窗口重新加载", "Strict Mode": "严格模式", "Run terminal commands with sandbox restrictions.": "运行具有沙箱限制的终端命令。", "Sandbox Allow Network": "沙盒允许网络", "Review Policy": "审查政策", "Conversation History": "对话历史", "Browser User Profile Path": "浏览器用户配置文件路径", "File Permissions": "文件权限", "File Reads": "文件读取", "File Writes": "文件写入", "Terminal Commands": "终端命令", "Allow/deny specific terminal commands.": "允许/拒绝特定的终端命令。", "MCP Tools": "MCP 工具", "Read URLs": "读取网址", "File Access Rules": "文件访问规则", "Configure allowed terminal commands.": "配置允许的终端命令。", "Allow/deny agent command execution outside the sandbox.": "允许/拒绝沙箱外部执行代理命令。", "Browser Actuation Permissions": "浏览器启动权限", "Execute URLs": "执行 URL", "Permission Settings": "权限设置", "Configure global allowed and denied resource permissions.": "配置全局允许和拒绝的资源权限。", "Permission Preset": "权限预设", "Local Permissions": "本地权限", "Read Files": "读取文件", "Paths the agent can read.": "代理可以读取的路径。", "Write Files": "写入文件", "Notification Settings": "通知设置", "Device Name": "设备名称", "Chat Settings": "聊天设置", "Conversation Width": "对话宽度", "Light Theme": "浅色主题", "Dark Theme": "深色主题", "Default Light": "默认灯光", "Default Dark": "默认深色", "Reset to preset": "重置为预设", "Models & Usage": "型号及用途", "Manage your model quota and credits.": "管理你的模型配额和积分。", "Your Plan:": "当前方案：", "Model Credits": "模特学分", "Model Quota": "模型配额", "Gemini Models": "双子座模特", "Limit Remaining": "剩余限额", "Welcome to": "欢迎来到", "Sign in with business account": "使用企业帐户登录", "Token Usage": "代币使用", "Installed MCP Servers": "安装的 MCP 服务器", "MCP Error": "MCP错误", "MCP Error, view details": "MCP错误，查看详情", "Mcp Tools": "麦克普工具", "Custom Agents": "定制代理", "Plugin:": "插件:", "Paste auth code": "粘贴授权码", "Click to disable tool": "单击以禁用工具", "Click to enable tool": "单击以启用工具", "Chrome Extensions": "Chrome 扩展程序", "Clear search": "清除搜索", "MCP Install Error:": "MCP 安装错误：", "Installing": "正在安装", "by Google": "通过谷歌", "Build With Google Plugins": "使用 Google 插件构建", "Plugin Operation Error:": "插件操作错误：", "Downloading...": "正在下载...", "plugins available.": "插件可用.", "Browser Settings": "浏览器设置", "Focus Input": "焦点输入", "File Picker": "文件选择器", "Previous Pane Tab": "上一个窗格选项卡", "Next Pane Tab": "下一个窗格选项卡", "Find in Pane": "查找在面板", "Layout Controls": "布局控件", "Feedback Type": "反馈类型", "General Feedback": "一般反馈", "Steps to reproduce the issue": "重现问题的步骤", "Please list the steps to reproduce the issue": "请列出重现问题的步骤", "Describe your auth or billing issue...": "描述你的身份验证或计费问题...", "Waiting for your input": "等待你的输入", "The agent is waiting for your input.": "代理正在等待你的输入。", "Run (unsandboxed)": "运行（未沙盒）", "This command ran in the sandbox.": "此命令已运行在沙盒.", "Yes, save rule in this conversation": "是的，在此对话中保存规则", "Yes, save rule in this workspace": "是的，在此工作区中保存规则", "Yes, save rule in this project": "是的，在该项目中保存规则", "e.g., /path/to/file": "例如，/路径/到/文件", "Your quota for this model is running low.": "你对该型号的配额所剩无几。", "Model quota reached": "车型配额已达", "Workspace Settings": "工作区设置", "Workspace File Access": "工作区文件访问", "Enter file or directory path...": "输入文件或目录路径...", "Workspace Command Access": "工作区命令访问", "A group with this name already exists.": "具有此名称的组已存在。", "A project with this name already exists.": "已存在同名的项目。", "Active token streaming duration from the language model.": "来自语言模型的活动令牌流持续时间。", "Agents created by": "代理创建者", "Browser tools (browser_.*)": "浏览器工具(浏览器.*)", "Built In": "已构建在", "By kind": "按类别", "By phase": "按阶段", "By step type": "按步骤类型", "Cancel All Tasks": "取消全部任务", "Cancel Sending Message": "取消发送消息", "Cancel Task": "取消任务", "Cancel task": "取消任务", "Cascade Config": "级联配置", "Cascade ID": "级联ID", "ID Cascade": "级联ID", "Cascade ID:": "级联 ID：", "ID Cascade:": "级联 ID：", "Child Subagents (": "子代理 (", "Choose a License": "选择许可证", "Clear & concise": "清晰简洁", "Clear Search": "清除搜索", "Clear all": "清除全部", "Clear search (Esc)": "清除搜索 (Esc)", "Cleared Count": "已清除数量", "Click to copy full command": "单击复制完整命令", "Click to view or edit comment": "点击查看或编辑评论", "Code Change Summary": "代码变更摘要", "Code search is not available.": "代码搜索不可用。", "Collapse All Folders": "收起全部文件夹", "Collapse idle": "折叠闲置", "Color": "颜色", "Command Center": "指挥中心", "Command Palette": "命令面板", "Command:": "命令:", "Commands and files these agents can use.": "这些代理可以使用的命令和文件。", "Commands the agent can run outside the sandbox.": "代理可以在沙箱外部运行的命令。", "Comment on Selection": "评论在选择", "Commented on:": "评论：", "Commit succeeded": "提交成功", "Configure Branches": "配置分支", "Configure Worktree Branches": "配置工作树分支", "Configure hooks that run on agent lifecycle events.": "配置在代理生命周期事件上运行的挂钩。", "Configured servers": "配置的服务器", "Confirm Undo": "确认撤消", "Confirmation required to execute this step": "确认必填执行此步骤", "Connect to Remote Workspace": "连接到远程工作区", "Console logs": "控制台日志", "Context Menus": "上下文菜单", "Context usage": "上下文使用", "Conversation 1": "对话1", "Conversation 2": "对话2", "Conversation 3": "对话3", "Conversation Log": "对话日志", "Conversation copied as Markdown to clipboard": "对话以 Markdown 形式复制到剪贴板", "Conversation name": "对话名称", "Conversation unavailable": "对话不可用", "Correct code": "正确的代码", "Count": "数量", "Current workspace": "当前工作区", "Custom Agent Error:": "自定义代理错误：", "Custom View": "自定义视图", "Customizations & Skills": "定制和技能", "Debug Mode": "调试模式", "Debug and fix": "调试并修复", "Debug bundle uploaded!": "调试扩展包已上传!", "Denied Sites": "被拒绝的网站", "Details:": "详情:", "Disabled. Open the plugin page to finish setup.": "残疾人。打开插件页面完成设置。", "Discard unstaged changes": "放弃未暂存的更改", "Document Answers": "文件答案", "Drag to select a region to comment": "拖动选择区域进行评论", "Duration:": "耗时:", "Editor Settings": "编辑器设置", "Elegant code": "优雅的代码", "Encountered an error while running the plugin.": "运行插件时遇到错误。", "Enter a prompt for the agent to run...": "输入代理运行的提示...", "Enter authorization code...": "输入授权码...", "Enter directory path...": "输入目录路径...", "Enter project name...": "输入项目名称...", "Enter tool name or server...": "输入工具名称或服务器...", "Enterprise": "企业", "Error:": "错误:", "Event:": "事件:", "Events": "事件", "Excluded Step": "排除步骤", "Execution ID": "执行ID", "Execution Metadata": "执行元数据", "Expand All Folders": "展开全部文件夹", "Export as PDF": "导出为 PDF", "Extension (Eclipse)": "扩展（Eclipse）", "Extension (VS Code)": "扩展（VS 代码）", "Extension Is Loading": "扩展正在加载", "Fetched network request for page.": "获取页面的网络请求。", "Fetched network requests for page.": "获取页面的网络请求。", "File Access": "文件访问", "File Comments": "文件评论", "File Diff Comments": "文件变更对比评论", "File location": "文件位置", "File not found": "文件未已找到", "Files Changed": "文件已更改", "Files modified by the agent in this conversation": "代理在此对话中修改的文件", "Files to edit:": "文件编辑:", "Filter resources...": "筛选资源...", "Find in Conversation": "查找在对话", "Fix with Agent": "与代理修复", "Folders these agents can access.": "这些代理可以访问的文件夹。", "For": "用于", "For Turn": "对于转弯", "Forgot context": "忘记上下文", "Fork": "分支", "Fork conversation in this folder": "分支对话在此文件夹", "Fork warning": "分支警告", "Found references to": "找到参考文献", "Full Error": "完全错误", "Full Logs": "完整日志", "Full View": "全视图", "GCP Project ID for enterprise features.": "企业功能的 GCP 项目 ID。", "Gemini Enterprise": "双子座企业", "Generation Steps (": "生成步骤（", "GitHub Permissions": "GitHub 权限", "GitHub Policies": "GitHub 政策", "Global Permissions": "全局权限", "Go to": "前往", "Google Privacy Policy": "谷歌隐私政策", "Got it": "明白了", "Group By Project": "分组按项目", "Group By Workspace": "分组按工作区", "Group name": "分组名称", "Harness per response": "每个响应的利用", "Hooks": "钩子", "Host Environment": "主机环境", "Image Answers": "图片答案", "Image URL:": "图片链接:", "Image preview not available": "图片预览未可用", "In Progress": "进行中", "In a rush": "匆忙中", "In this case,": "在这种情况下，", "Include unstaged changes": "包括未暂存的更改", "Inline Actions": "内联操作", "Inline Widget": "内联小部件", "Input required": "输入必填", "Input:": "输入:", "Installed Skills": "已安装技能", "Issue creation": "问题创建", "Issues": "问题", "Launching the browser...": "启动浏览器...", "License:": "许可证:", "List resources:": "列表资源:", "MCP Authentication Error:": "MCP 身份验证错误：", "MCP Configuration Error:": "MCP 配置错误：", "MCP Restart Error:": "MCP 重新启动错误：", "MCP Servers Disabled": "MCP 服务器已禁用", "Manage Hooks": "管理挂钩", "Manage Skills": "管理技能", "Managed by plugin": "由插件管理", "Manifest Changes": "明显的变化", "Mark This Conversation as Read": "将此对话标记为已读", "Mark This Conversation as Unread": "将此对话标记为未读", "Mark as Read": "标记为已读", "Mention Page": "提及页面", "Merge Conflict": "合并冲突", "Message History (": "消息历史(", "Model Label": "模型标签", "Model URL": "模型链接", "Models Tab": "模型标签页", "Modified files:": "已修改文件:", "Modified in": "已修改在", "Mount Directory": "挂载目录", "Move to Group": "移至组", "Multi-conversation view is not available": "多对话视图不可用", "Multi-select": "多选", "New Automation": "新建自动化", "New Group": "新建分组", "New Terminal": "新建终端", "New Terminal Tab": "新建终端标签页", "New Worktree": "新建工作树", "New hook name": "新建钩子名称", "New worktree": "新建工作树", "Next Page": "下一页", "Not available": "未可用", "Not in Project": "未在项目", "Number of responses": "回复数量", "Operating System": "操作系统", "Organization Allowed Domains (Read-Only)": "组织允许的域（只读）", "Other License": "其他许可证", "Output:": "输出:", "Page contents": "页面内容", "Page title:": "页面标题:", "Parent Conversation": "家长对话", "Paste code": "粘贴代码", "Paste code here": "将代码粘贴到此处", "Path copied!": "路径已复制!", "Permanently delete": "永久删除", "Permission Details": "权限详情", "Pin This Conversation": "置顶此对话", "Pinned Actions": "固定操作", "Pinned Conversations": "已置顶对话", "Playback available": "可以播放", "Preview unavailable": "预览不可用", "Previous Page": "上一页", "Previous Worktrees": "以前的工作树", "Privacy Notice": "隐私声明", "Project ID:": "项目编号：", "Project Name": "项目名称", "Project options": "项目选项", "Prompt & Tools": "提示词与工具", "Prompt to execute on schedule...": "提示按计划执行...", "Prompt to run when triggered...": "触发时提示运行...", "Pull requests": "拉取请求", "Pull request": "拉取请求", "Push": "推送", "Push succeeded": "推送成功", "Queue Wait": "队列等待", "Quota": "配额", "Quote Selection": "报价选择", "Read URL rejected": "读取链接已拒绝", "Read access": "读取权限", "Read resource:": "读取资源:", "Recent Events": "近期活动", "Recent Files": "最近的文件", "Recent files": "最近的文件", "Recommended Skills": "推荐技能", "Reject Step": "拒绝步骤", "Reload this window.": "重新加载此窗口。", "Remote branches": "远程分支机构", "Remount workspace": "重新安装工作区", "Rename Conversation": "重命名对话", "Rename Group": "重命名组", "Rename This Conversation": "重命名此对话", "Replace With New": "替换含新建", "Reset NUX": "重置NUX", "Reset Onboarding": "重置入职", "Reset State": "复位状态", "Reset zoom (0)": "重置变焦 (0)", "Resolving permissions...": "正在解决权限...", "Revert file changes": "回滚文件变更", "Review Changes": "审查变更", "Root Conversation": "根对话", "Run in a new worktree": "运行在新建工作树", "Run in your current workspace": "在当前工作区中运行", "Scanning skills config file...": "正在扫描技能配置文件...", "Screen Recording": "屏幕录制", "Searching...": "正在搜索...", "Searching…": "正在搜索…", "Security agent decides if commands run.": "安全代理决定命令是否运行。", "Selection Actions": "选择动作", "Send Feedback": "发送反馈", "Send Now": "立即发送", "Send feedback as": "发送反馈为", "Sender Agent": "发件人代理", "Sent Message": "已发送消息", "Sent to Chief of Staff": "发送给参谋长", "Sent!": "已发送!", "Session Summary": "会议总结", "Settings -": "设置-", "Settings Unavailable": "设置不可用", "Setup required": "需要设置", "Share Conversation (Preview)": "分享对话（预览）", "Sidebar Updates": "侧边栏更新", "Sidebar grouped by project": "按项目分组的侧边栏", "Sidebar grouped by workspace": "按工作区分组的侧边栏", "Sign in with a different account": "使用不同的帐户登录", "Sign-in required": "需要登录", "Size": "大小", "Skills & Rules": "技能与规则", "Skills Configuration Error:": "技能配置错误:", "Sort By": "排序依据", "Source:": "来源:", "Stacked layout": "堆叠式布局", "Stage change": "暂存变更", "Staged Changes": "已暂存变更", "Stale info": "过时的信息", "Standalone Conversation": "独立对话", "Start (": "启动(", "Start Best-of-": "开始最佳-", "Start Snapshot": "开始快照", "Start it again.": "重新开始吧。", "Starting": "正在启动", "Status:": "状态:", "Step Details": "步骤详情", "Step Preview": "步骤预览", "Step Timing": "步骤计时", "Step Type": "步骤类型", "Stop All Subagents": "停止全部子代理", "Stop subagent": "停止子代理", "Stopped": "已停止", "Stream and control": "流媒体和控制", "Streaming Generation": "流媒体一代", "Submit comment": "提交评论", "Successfully imported project:": "成功导入项目：", "Suggested plugin:": "建议插件：", "Switch to the": "切换到", "System Instruction": "系统说明", "System Prompt Sections (": "系统提示部分（", "Tab Speed": "标签速度", "Tab to Import": "标签页导入", "Tab to Jump": "Tab 跳转", "Table options": "表选项", "Task Logs": "任务日志", "Task not found": "任务未已找到", "Telemetry": "遥测数据", "Telemetry is disabled in Settings": "在“设置”中禁用遥测", "Terminal commands the agent can execute.": "代理可以执行的终端命令。", "Terminal: Add to Chat": "终端：添加到聊天", "Terms and Privacy:": "条款和隐私：", "This chat is archived.": "该聊天记录已存档。", "This project was created for": "该项目是为", "This skill is installed in your workspace": "该技能已安装在你的工作区中", "Thorough testing": "彻底测试", "Time": "时间", "Time to First Token (TTFT)": "第一个令牌的时间 (TTFT)", "Timeout:": "超时:", "To provide feedback": "提供反馈", "To update:": "更新:", "Tokens:": "令牌:", "Tool Call ID:": "工具调用 ID：", "Tool Calls": "工具调用", "Tool Calls (": "工具调用 (", "Tool Defs": "工具定义", "Tool Execution": "工具执行", "Tool Output": "工具输出", "Tool arguments": "工具参数", "Tools (": "工具(", "Total": "总计", "Total:": "总计:", "Trajectory Debug View": "轨迹调试视图", "Trajectory ID": "轨迹ID", "Trajectory ID:": "轨迹ID：", "Trigger Type": "触发类型", "Type": "类型", "Type absolute path or navigate folders...": "输入绝对路径或导航文件夹...", "Type to search for code across your workspace.": "键入以在整个工作区中搜索代码。", "UI Extensions": "用户界面扩展", "UI extensions": "用户界面扩展", "Unable to resolve audio source URL": "无法解析音频源 URL", "Unmount workspace": "卸载工作区", "Unpin This Conversation": "取消置顶此对话", "Unstage change": "取消暂存变更", "Untracked (Unstaged)": "未追踪（未暂存）", "Updated sidebar grouping": "更新了侧边栏分组", "Updates to your sidebar": "更新你的侧边栏", "Use the": "使用", "Use theme to be imported with settings": "使用要导入的主题和设置", "User Type": "用户类型", "Variant Name": "变体名称", "Vetted (Preview)": "已审核（预览）", "WIF Config": "无线接口配置", "What's in this bundle": "这个捆绑包里有什么", "Workspace Creation": "工作区创建", "Workspace setup warning": "工作区设置警告", "Write and edit docs": "编写和编辑文档", "Zoom in (+)": "放大 (+)", "Canceled bookmark of": "已取消书签", "Canceled creation of": "已取消创建", "Canceled deletion of": "已取消删除", "Canceled edit to": "已取消编辑", "Canceled removal of bookmark": "取消删除书签", "Collapse string": "折叠字符串", "Comments unavailable at this screen size": "评论不可用在此页面大小", "Created a new branch on GitHub.": "在 GitHub 上创建了一个新分支。", "Created a new branch on Origin.": "在 Origin 上创建了一个新分支。", "Customizations views": "自定义视图", "Dark preview": "深色预览", "Debug view layout": "调试视图布局", "Default harness": "默认线束", "Enterprise Gateway": "企业网关", "Event fired": "事件已触发", "Excluded & Hidden Step": "排除和隐藏步骤", "File path breadcrumbs": "文件路径面包屑", "Fork Environment Notice": "Fork环境公告", "From Event": "来自事件", "Fullscreen (f)": "全屏 (f)", "Harnesses are unavailable from this language server.": "该语言服务器无法提供线束。", "Hidden Active Step": "已隐藏当前活跃步骤", "Hook": "钩子", "Identifier": "标识符", "In review": "审核中", "Included by": "包含者", "Installed in": "已安装在", "Issue actions": "发出行动", "Issue numbers": "发行数量", "JavaScript execution disabled in strict mode": "在严格模式下禁用 JavaScript 执行", "Label": "标签", "Layout Algorithm:": "布局算法：", "Layout Option:": "布局选项:", "Layout Type:": "布局类型:", "License Required": "许可证必填", "Light preview": "浅色预览", "MCP server": "MCP服务器", "Manage License": "管理许可证", "Marked 1 conversation as read": "将 1 个对话标记为已读", "Mermaid diagram": "美人鱼图", "Model URL info": "模型链接信息", "More feedback options": "更多反馈选项", "Notebook cell output": "笔记本电池输出", "Outside of Project": "项目外", "Plugin details": "插件详情", "Plugin metadata": "插件元数据", "Preview is not available for this file type.": "此文件类型无法预览。", "Preview unavailable due to a notebook parsing error.": "由于笔记本解析错误，预览不可用。", "Project Required": "项目必填", "QR code": "二维码", "Repository name cannot start with a dash": "存储库名称不能以破折号开头", "Resolving link…": "正在解析链接...", "Run in a new git worktree": "在新的 git 工作树中运行", "Scheduled Task": "计划任务", "Selected region": "选定区域", "Set Project Name": "设置项目名称", "Skill deletion is not available.": "技能删除不可用。", "Skills and Rules Settings": "技能与规则设置", "Start Extension": "启动扩展", "Stream transport error": "流传输错误", "Submit Appeal": "提交申诉", "Text": "文本", "The branch was pushed to GitLab.": "该分支已推送到 GitLab。", "The change was pushed to Gerrit.": "更改被推送给 Gerrit。", "The remote shared a link for this push.": "遥控器共享了此推送的链接。", "This conversation is in a different workspace.": "这次对话是在不同的工作区中进行的。", "This option is disabled by your organization.": "你的组织已禁用此选项。", "This project is associated with a different workspace.": "该项目与不同的工作区关联。", "This setting is managed by your organization.": "此设置由你的组织管理。", "Update Anyway": "仍然更新", "What counts as a document": "什么算作文档", "Workflow files": "工作流程文件", "Working copy": "工作副本", "Workspace URI not found": "未找到工作区 URI", "Workspace URI to switch to": "要切换到的工作区 URI", "Workspace folder suggestions": "工作区文件夹建议", "Workspace name cannot start with a dash": "工作区名称不能以破折号开头", "Workspaces are not available for this project": "工作区不适用于该项目", "Worktrees are available for Git repositories": "工作树可用于 Git 存储库", "Worktrees are not available for this project": "工作树不适用于该项目", "via email.": "通过电子邮件。", "Yes, save rule when not in a project": "是的，不在项目中时保存规则", "Questions": "问题", "Unpacking": "正在解压", "Extracting": "正在提取", "Cloning": "正在克隆", "Resolving": "正在解析依赖", "Fetching": "正在获取", "Patching": "正在修补", "Indexing": "正在建立索引", "Generating": "正在生成", "Configuring": "正在配置", "Initializing": "正在初始化", "Connecting": "正在连接", "Verifying": "正在验证", "Importing": "正在导入", "Migrating": "正在迁移", "Launching": "正在启动", "Restarting": "正在重启", "Refreshing": "正在刷新", "Scanning": "正在扫描", "Parsing": "正在解析", "Rendering": "正在渲染", "Synchronizing": "正在同步", "Compiling": "正在编译", "Deploying": "正在部署", "Upgrading": "正在升级", "Copying": "正在复制", "Updating": "正在更新", "Preparing": "正在准备", "Cleaning": "正在清理", "Removing": "正在移除", "Extracting…": "正在提取…", "Fetching…": "正在获取…", "Patching…": "正在修补…", "Scanning…": "正在扫描…", "Verifying…": "正在验证…", "Initializing…": "正在初始化…", "Connecting…": "正在连接…", "Generating…": "正在生成…", "Configuring…": "正在配置…", "Indexing…": "正在建立索引…", "Importing…": "正在导入…", "Rendering…": "正在渲染…", "Parsing…": "正在解析…", "Waiting…": "正在等待…", "Dictation": "语音听写", "Locate Antigravity Projects Folder": "定位 Antigravity Projects 文件夹", "Requires manual review for all terminal commands and file accesses outside of the working folders.": "需要手动检查工作文件夹之外的所有终端命令和文件访问。", "All terminal commands require review. The agent can read or write to any file in the machine.": "所有终端命令都需要审查。代理可以读取或写入计算机中的任何文件。", "Disables all safety barriers for maximal iteration velocity.": "禁用所有安全屏障以获得最大迭代速度。", "Install android-tools finished": "android-tools安装完成", "Sign verbose finished": "详细标志已完成", "Media": "媒体文件", "Run until the specified goal is completely finished.": "运行直到完全完成指定的目标。", "Run until the specified goal is completely finished": "运行直到完全完成指定的目标", "Run an instruction on a recurring schedule or as a one-time timer.": "按循环计划或一次性计时器运行指令。", "Run an instruction on a recurring schedule or as a one-time timer": "按循环计划或一次性计时器运行指令", "Interview me to align on a plan.": "采访我以调整计划。", "Interview me to align on a plan": "采访我以调整计划", "Invoke a team of agents to autonomously tackle large projects.": "召集代理团队自主处理大型项目。", "Invoke a team of agents to autonomously tackle large projects": "召集代理团队自主处理大型项目", "Reflect on recent successes or corrections to capture reusable skills.": "反思最近的成功或纠正，以获取可重复使用的技能。", "Reflect on recent successes or corrections to capture reusable skills": "反思最近的成功或纠正以捕获可重复使用的技能", "Reflect on recent successes or corrections to capture reusable skills or rules.": "反思最近的成功或纠正，以捕获可重复使用的技能或规则。", "Reflect on recent successes or corrections to capture reusable skills or rules": "反思最近的成功或纠正，以捕获可重复使用的技能或规则", "Recording": "正在录音…", "Finalizing transcription...": "正在转换语音文本…", "Voice recording is unavailable while the Concierge mic is on": "礼宾麦克风打开时无法录音", "Node.js required": "需要 Node.js", "Node.js is required for plugins to work.": "插件需要 Node.js 才能工作。", "Maximum number of attachments reached": "已达到附件数量上限", "Unsupported file format": "不支持的文件格式", "Email": "邮箱账号", "Follow system language": "跟随系统语言", "New Editor Window": "新建编辑器窗口", "Recent": "最近", "Home": "首页", "Next": "下一步", "Previous": "上一页", "Finish": "完成", "Rename": "重命名", "To use browser tools, you need to enable remote debugging:": "要使用浏览器工具，需要启用远程调试：", "Proceed Anyway": "无论如何都要继续", "DevTools port is still closed. Please make sure Chrome is running with remote debugging enabled.": "DevTools 端口仍然关闭。请确保 Chrome 正在运行且启用了远程调试。", "More": "更多", "Unnamed": "未命名", "None": "无", "Split Conversation Vertically": "垂直分割对话", "Split Conversation Horizontally": "水平分割对话", "Editor": "编辑", "Fast": "快", "Plan": "计划", "Planning": "规划", "Review": "评论", "Loading": "加载中", "Completed": "已完成", "Failed": "失败", "Needs attention": "需要注意", "Pending": "待定", "Checkpoint": "检查站", "Usage": "用途", "Profile": "公司简介", "Help": "帮助", "Documentation": "文档", "Notifications": "通知", "Previous match (Shift+Enter)": "上一场比赛（Shift+Enter）", "Next match (Enter)": "下一场比赛（输入）", "What can I help you with?": "我能为你提供什么帮助？", "Ask anything, @ to mention, / for actions": "输入任何问题，输入 @ 提及，/ 选择操作", "Describe what you want to build": "描述你想要构建的内容", "Drag and drop files here": "将文件拖放到此处", "Something went wrong": "出了点问题", "Try again later": "稍后再试", "Retrying...": "正在重试...", "Restarting Antigravity": "正在重启 Antigravity", "Not now": "现在不行", "Learn more": "了解更多", "Pinned Chats Only": "仅固定聊天", "Subtitles": "字幕", "Only Unread": "仅未读", "State": "状态", "Leaving Soon": "即将离开", "Notice": "通知", "Configure when follow-up messages are sent.": "配置何时发送后续消息。", "Controls the actions the agent can take.": "控制代理可以采取的操作。", "Learn more about": "了解更多关于", "Configures how the agent tries to access files outside of its working folders.": "配置代理如何尝试访问其工作文件夹之外的文件。", "Controls whether terminal commands require your approval before running.": "控制终端命令在运行前是否需要你的批准。", "Restricts agent tools to a secure, isolated local sandbox.": "将代理工具限制在安全、隔离的本地沙箱中。", "Whether the agent asks you to review its documents.": "代理人是否要求你查看其文件。", "Configure the browser subagent. It requires Google Chrome to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.": "配置浏览器子代理。它需要安装谷歌浏览器。可以通过在对话输入框中键入 /browser 来调用浏览器子代理。", "to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.": "待安装。可以通过在对话输入框中键入 /browser 来调用浏览器子代理。", "The browser subagent can be invoked by typing /browser in the conversation input box.": "可以通过在对话输入框中键入 /browser 来调用浏览器子代理。", "Controls whether the agent can run custom JavaScript to automate complex browser actions.": "控制代理是否可以运行自定义 JavaScript 以自动执行复杂的浏览器操作。", "Configure allowed and denied URLs for browser actuation.": "配置浏览器启动允许和拒绝的 URL。", "Full machine": "整机", "Full Machine": "整机", "Require Review": "需要审核", "Block all browser JavaScript execution.": "阻止所有浏览器 JavaScript 执行。", "Prompt for approval before running browser scripts.": "在运行浏览器脚本之前提示批准。", "Allow full browser script execution without prompting.": "允许在没有提示的情况下完整执行浏览器脚本。", "The agent auto-executes commands matched by an allow list entry.": "代理自动执行与允许列表条目匹配的命令。", "The agent asks for permission before executing commands matched by a deny list entry.": "代理在执行与拒绝列表条目匹配的命令之前会请求许可。", "Give the agent awareness of lint errors created by its edits so it can fix them without explicit prompting.": "让代理了解其编辑所产生的 lint 错误，以便它可以在没有明确提示的情况下修复这些错误。", "Queue until after the current turn.": "排队直到当前回合之后。", "Explain and Fix in Current Conversation": "在当前对话中进行解释和修复", "Continue \"Explain and Fix\" actions in the current conversation instead of starting a new one.": "继续当前对话中的“解释和修复”操作，而不是开始新的对话。", "Command Setup Script": "命令设置脚本", "A shell setup script run before every command the agent executes.": "shell 设置脚本在代理执行每个命令之前运行。", "Allow sandboxed commands to make network requests.": "允许沙盒命令发出网络请求。", "Use the IDE's shell integration to detect and report terminal command execution. When disabled, the agent uses its own shell. Restart the application for this to take effect.": "使用 IDE 的 shell 集成来检测和报告终端命令执行情况。禁用后，代理将使用自己的 shell。重新启动应用程序使其生效。", "The agent never asks for confirmation before executing terminal commands (except those in the Deny list). This provides the agent with the maximum ability to operate over long periods without intervention, but also has the highest risk of the agent executing an unsafe terminal command.": "代理在执行终端命令（拒绝列表中的命令除外）之前从不要求确认。这为代理提供了在无需干预的情况下长时间运行的最大能力，但代理执行不安全终端命令的风险也最高。", "The agent always asks for confirmation before executing terminal commands (except those in the Allow list).": "代理在执行终端命令（允许列表中的命令除外）之前始终要求确认。", "Terminal command automatically proceeds if the command runs inside the sandbox. Otherwise, it requests review.": "如果命令在沙箱内运行，终端命令会自动继续。否则，要求复审。", "Specifies the agent's behavior when asking for review on artifacts, which are documents it creates to enable a richer conversation experience.": "指定代理在请求审查工件时的行为，工件是它为实现更丰富的对话体验而创建的文档。", "Agent never asks for review. This maximizes the autonomy of the Agent, but also has the highest risk of the Agent operating over unsafe or injected Artifact content.": "代理从不要求审查。这最大化了代理的自主权，但也使代理对不安全或注入的工件内容进行操作的风险最高。", "Play a sound when the agent finishes generating a response.": "当代理完成生成响应时播放声音。", "Automatically expand the Changes Overview toolbar when the agent finishes generating a response.": "当代理完成生成响应后，自动展开“更改概述”工具栏。", "Let the agent access past conversations to inform its responses.": "让代理访问过去的对话以告知其响应。", "Knowledge": "知识", "Let the agent access its knowledge base to inform its responses and automatically generate knowledge items in the background. Turning this off prevents the agent from accessing existing knowledge items, but doesn't delete them.": "让代理访问其知识库以告知其响应并在后台自动生成知识项。关闭此功能会阻止代理访问现有知识项目，但不会删除它们。", "Chrome Binary Path": "Chrome 二进制路径", "Browser CDP Port": "浏览器 CDP 端口", "Port number for Chrome DevTools Protocol remote debugging. Leave empty for default (9222).": "Chrome DevTools 协议远程调试的端口号。默认为空 (9222)。", "Allow/deny agent read access to specific files or directories.": "允许/拒绝代理对特定文件或目录的读取访问权限。", "Allow/deny agent write access to specific files or directories.": "允许/拒绝代理对特定文件或目录的写访问。", "External tools the agent can call via Model Context Protocol.": "代理可以通过模型上下文协议调用外部工具。", "Allow/deny agent read access to specific URLs or domains.": "允许/拒绝代理对特定 URL 或域的读取访问权限。", "Configure allowed and denied paths for file reads and writes.": "配置文件读写的允许和拒绝路径。", "Allow/deny agent browser actuation access to specific URLs.": "允许/拒绝代理浏览器驱动访问特定 URL。", "Inherit General": "继承将军", "Inherits your General settings when working in this project.": "在此项目中工作时继承你的常规设置。", "Full access": "完全访问权限", "Agents have full access to your machine and external resources.": "代理可以完全访问你的计算机和外部资源。", "Sandboxed": "沙盒化", "Agents run in a secure sandbox that restricts access to external resources outside of your trusted folders.": "代理在安全沙箱中运行，该沙箱限制对受信任文件夹之外的外部资源的访问。", "Strict": "严格", "Terminal commands always require review and the agent cannot access files outside of its given workspaces.": "终端命令始终需要审查，并且代理无法访问其给定工作区之外的文件。", "Paths the agent can modify.": "代理可以修改的路径。", "URLs the agent can read or open in the browser.": "代理可以在浏览器中读取或打开的 URL。", "URLs the agent can actuate on using the browser.": "代理可以使用浏览器启动的 URL。", "The browser subagent has been disabled by your administrator. Contact your administrator to enable browser use.": "浏览器子代理已被你的管理员禁用。请联系你的管理员以启用浏览器使用。", "Manage Antigravity App app settings.": "管理 Antigravity 应用设置。", "Prevent Sleep": "防止睡眠", "Prevent the computer from sleeping while the app is running.": "防止计算机在应用程序运行时进入睡眠状态。", "Keep In Menu Bar": "保留在菜单栏中", "Keep the app accessible from the menu bar and running in the background when all windows are closed.": "保持应用程序可从菜单栏访问，并在所有窗口关闭时在后台运行。", "To modify notification settings, open your operating system's system preferences.": "要修改通知设置，请打开操作系统的系统首选项。", "Remote Control": "远程控制", "Work with local agents from another device.": "从另一台设备与本地代理合作。", "Manage your conversations from the companion website.": "从配套网站管理你的对话。", "These settings can only be changed on the computer running the app, not from a remote session.": "这些设置只能在运行应用程序的计算机上更改，而不能从远程会话中更改。", "Enter device name...": "输入设备名称...", "A label for this computer when you connect from another device. Changing it reconnects.": "当你从其他设备连接时此计算机的标签。更改它会重新连接。", "Scan the code to open this device in Remote Control, or": "扫描代码以在远程控制中打开此设备，或者", "Continue your work from another device with Remote Control. Scan the QR code or open the link below.": "使用远程控制从另一台设备继续你的工作。扫描二维码或打开下面的链接。", "Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu.": "当有新更新可用时，自动提示你重新启动应用程序。禁用后，你可以从应用程序菜单手动检查更新。", "Configure the agent's visual theme and display preferences.": "配置代理的视觉主题和显示首选项。", "Verbose Agent Chat": "显示详细思考过程", "Display and preserve intermediate thinking steps.": "在对话中显示并保留中间思考推理步骤。", "Configure the maximum width of the conversation panel.": "配置对话面板的最大宽度。", "Narrow": "窄", "Wide": "宽", "Use desktop viewport and user agent for the workspace": "对工作区使用桌面视口和用户代理", "Preset": "预设", "Foreground": "前景", "Inherit Editor": "继承编辑器", "Upgrade": "升级", "You can upgrade to a Google AI Ultra plan to receive higher rate limits.": "您可以升级到 Google AI Ultra 方案以获得更高的速率上限。", "When toggled on, Antigravity App will use your AI credits to fulfill model requests once you're out of model quota. Antigravity App will always use your model quota first before using AI credits.": "开启后，一旦超出模型配额，Antigravity将使用你的 AI 额度来满足模型请求。Antigravity将始终先使用你的模型配额，然后再使用 AI 额度。", "See Activity": "查看使用记录", "Get More AI Credits": "获取更多 AI 额度", "For Antigravity Business consumption options, see": "有关反重力商业消费选项，请参阅", "Manage your notification preferences.": "管理你的通知首选项。", "This account is ineligible for higher rate limits through a Google AI plan at this time.": "此帐户目前没有资格通过 Google AI 计划获得更高的调用配额。", "Claude and GPT models": "Claude和 GPT 模型", "Weekly Limit Remaining": "本周剩余配额", "Daily Limit Remaining": "今日剩余配额", "Monthly Limit Remaining": "本月剩余配额", "Five Hour Limit Remaining": "5 小时剩余配额", "Continue with Google": "使用 Google 账号继续", "Use business account": "使用企业帐户", "Use Google Cloud project instead": "请改用 Google Cloud 项目", "Having trouble? Let us know": "有麻烦吗？让我们知道", "Success, Continuing...": "成功，继续...", "Changes to third-party model access": "第三方模型访问的更改", "Opus 5.5 and Sonnet 5.5 are available on paid Pro and Ultra plans.": "Opus 5.5 和 Sonnet 5.5 可在付费 Pro 和 Ultra 计划中使用。", "Third-party model access will no longer be available on your current plan starting on November 2, 2026.": "从 2026 年 11 月 2 日开始，你当前的套餐将不再提供第三方模型访问权限。", "Manage your plan, credentials, and general preferences.": "管理您的方案、凭据及常规偏好。", "When toggled on, Antigravity App collects usage data to help Google enhance performance and features.": "开启后，Antigravity会收集使用数据，以帮助 Google 增强性能和功能。", "Marketing Emails": "营销与资讯邮件", "Receive product updates, tips, and promotions from Google Antigravity App via email.": "通过电子邮件接收来自 Google Antigravity 的产品更新、提示和促销信息。", "Manage": "管理", "Signing Out...": "正在退出登录…", "Not Signed In": "未登录", "By using this app, you agree to its": "使用本应用即表示您同意其", "Configure default behaviors, skills, and MCP servers.": "配置默认行为、技能和 MCP 服务器。", "The breakdown below shows token usage from customizations like skills, rules, and MCP. If the budget is exceeded, large customizations will be truncated automatically.": "下面的细分显示了技能、规则和 MCP 等自定义项中的词元使用情况。如果超出预算，大型定制将被自动截断。", "Customization token budget exceeded. Large customizations will be truncated.": "超出定制词元配额。大型定制将被截断。", "There are no customizations enabled.": "没有启用自定义功能。", "Core tools and knowledge required to develop for Android.": "Android 开发所需的核心工具和知识。", "Android CLI": "Android CLI", "Uses Chrome DevTools via MCP for efficient debugging, troubleshooting and browser automation.": "通过 MCP 使用 Chrome DevTools 进行高效调试、故障排除和浏览器自动化。", "Chrome DevTools": "Chrome DevTools", "Official developer tools and knowledge for Google Gemini API and SDK integrations.": "有关 Google Gemini API 和 SDK 集成的官方开发人员工具和知识。", "Gemini API": "Gemini API", "Design, implement, and debug autonomous AI agents and multi-agent systems using the Google Antigravity (AGY) SDK.": "使用 Google Antigravity (AGY) SDK 设计、实现和调试自主 AI 代理和多代理系统。", "Google Antigravity SDK": "Google Antigravity SDK", "Searches, retrieves, and synthesizes official Google developer documentation across Google Cloud, AI/Gemini, Android, Chrome, Web, Flutter, Go, Firebase, and other Google developer platforms.": "跨 Google Cloud、AI/Gemini、Android、Chrome、Web、Flutter、Go、Firebase 和其他 Google 开发者平台搜索、检索和综合 Google 官方开发者文档。", "Developer Knowledge": "开发者知识", "A collection of skills for architecting and implementing production-ready code using Google Maps Platform APIs and SDKs.": "使用 Google Maps Platform API 和 SDK 构建和实现生产就绪代码的技能集合。", "Google Maps Platform": "Google Maps Platform", "Best practices and guidance for modern web development and Chrome Extensions.": "现代 Web 开发和 Chrome 扩展程序的最佳实践和指南。", "Modern Web Guidance": "现代网络指南", "Build and publish Chrome Extensions using Manifest V3 best practices.": "使用 Manifest V3 最佳实践构建和发布 Chrome 扩展程序。", "Provides instructions for installing and using the android CLI.": "提供有关安装和使用 android CLI 的说明。", "Android CLI Guide": "Android CLI 指南", "Uses Chrome DevTools MCP for accessibility (a11y) debugging and auditing based on web.dev guidelines.": "根据 web.dev 指南，使用 Chrome DevTools MCP 进行辅助功能 (a11y) 调试和审核。", "Guides debugging and optimizing Largest Contentful Paint (LCP) using Chrome DevTools MCP tools.": "指导使用 Chrome DevTools MCP 工具调试和优化 Largest Contentful Paint (LCP)。", "Optimize LCP": "优化LCP", "Diagnoses and resolves memory leaks in JavaScript/Node.js applications.": "诊断并解决 JavaScript/Node.js 应用程序中的内存泄漏。", "Memory Leak Debugging": "内存泄漏调试", "Query the ChEMBL database for bioactive molecules, drug targets, bioactivity data, approved drugs, and chemical structures.": "查询 ChEMBL 数据库中的生物活性分子、药物靶点、生物活性数据、批准的药物和化学结构。", "Retrieve and analyze AlphaFold predicted structures for a protein.": "检索并分析 AlphaFold 预测的蛋白质结构。", "Use when you want to look up, map, and search for short genetic variants (SNPs, indels) in NCBI's dbSNP database.": "当你想要在 NCBI 的 dbSNP 数据库中查找、映射和搜索短遗传变异（SNP、插入缺失）时使用。", "Interactive 3D biomolecular structure viewer via Mol*.": "通过 Mol* 的交互式 3D 生物分子结构查看器。", "Guide for setting up and using Firebase Authentication.": "设置和使用 Firebase 身份验证的指南。", "Sets up, manages, queries, and configures Cloud Firestore databases.": "设置、管理、查询和配置 Cloud Firestore 数据库。", "Comprehensive guide for Firebase Crashlytics, including provisioning and SDK usage.": "Firebase Crashlytics 综合指南，包括配置和 SDK 使用。", "Provides BigQuery SQL query optimization techniques, execution best practices, and performance tuning rules.": "提供 BigQuery SQL 查询优化技术、执行最佳实践和性能调优规则。", "Discovers and inspects data assets within Google Cloud.": "发现并检查 Google Cloud 中的数据资产。", "Expert guidance for creating, modifying, and optimizing dbt pipelines for BigQuery.": "有关为 BigQuery 创建、修改和优化 dbt 管道的专家指南。", "Expertise in generating clean, correct, and efficient Dataform pipeline code for BigQuery ELT.": "拥有为 BigQuery ELT 生成干净、正确且高效的 Dataform 管道代码的专业知识。", "Write and organize unit tests for functions, methods, and classes using package:test.": "使用 package:test 编写和组织函数、方法和类的单元测试。", "Execute dart analyze to identify warnings and errors, and use dart fix to resolve mechanical lint issues.": "执行 dart 分析以识别警告和错误，并使用 dart 修复来解决机械 lint 问题。", "Implement a component-level test using WidgetTester to verify UI rendering and user interactions.": "使用 WidgetTester 实施组件级测试来验证 UI 渲染和用户交互。", "Use LayoutBuilder, MediaQuery, or Expanded/Flexible to create a layout that adapts to different screen sizes.": "使用 LayoutBuilder、MediaQuery 或 Expanded/Flexible 创建适应不同屏幕尺寸的布局。", "You don't have any custom agents or plugins configured. Create agent scripts in the agents/ directory or add plugins to the plugins/ directory inside your Gemini configuration folder.": "你没有配置任何自定义代理或插件。在agents/目录中创建代理脚本或将插件添加到Gemini配置文件夹内的plugins/目录中。", "Use Add MCP to browse the store.": "使用添加 MCP 浏览商店。", "Browse and enable plugins from the Build With Google catalog.": "从 Build With Google 目录中浏览并启用插件。", "Customize": "定制", "Plugins are packaged collections of skills and MCPs to help the Agent": "插件是技能和 MCP 的打包集合，可帮助 Agent", "Plugins are packaged collections of skills and MCPs to help the Agent in": "插件是技能和 MCP 的打包集合，可帮助代理", "work with Google developer products. You can always change your choices in Settings.": "使用 Google 开发者产品。你可以随时在“设置”中更改你的选择。", "Refreshing...": "清爽...", "Plugins are not available with the current auth method. Switch the core (provider) in settings to enable plugins.": "当前的身份验证方法无法使用插件。在设置中切换核心（提供程序）以启用插件。", "Deleting...": "正在删除...", "There are currently no Build with": "目前没有构建", "Core tools and knowledge required to develop for Android": "Android 开发所需的核心工具和知识", "Using the Antigravity Python SDK to build AI agents": "使用Antigravity Python SDK构建AI代理", "Curated collection of agent skills for science.": "精心策划的科学代理技能集合。", "Prototype, build & run modern apps users love with Firebase's backend, AI, and operational tools.": "使用 Firebase 的后端、AI 和操作工具制作、构建和运行用户喜爱的现代应用程序。", "Reliable automation, in-depth debugging, and performance analysis in Chrome using Chrome DevTools.": "使用 Chrome DevTools 在 Chrome 中实现可靠的自动化、深入调试和性能分析。", "Skills providing tailored instructions for happy path Dart and Flutter development.": "为 Dart 和 Flutter 开发的快乐之路提供定制说明的技能。", "Build and prototype location-aware applications with Google Maps Platform.": "使用 Google Maps Platform 构建位置感知应用程序并制作原型。", "Specialized suite of skills for data engineers and database practitioners.": "面向数据工程师和数据库从业人员的专业技能套件。", "Build applications with the Gemini Interactions API and Live API.": "使用 Gemini Interactions API 和 Live API 构建应用程序。", "Global": "全球", "Comprehensive guide and reference for the Antigravity Customization System. Use to explain how customizations work, their loading priority, discovery mechanisms, and to guide the creation of skills, rules, plugins, hooks, and MCP servers.": "反重力定制系统综合指南和参考。用于解释自定义的工作原理、加载优先级、发现机制，并指导技能、规则、插件、挂钩和 MCP 服务器的创建。", "Provides a comprehensive guide, quick reference, and sitemap for Google Antigravity (AGY), including the Antigravity CLI (agy), Antigravity 2.0, Antigravity IDE, Python SDK, slash commands, keybindings, and customizations (skills, rules, MCP, sidecars). Activate this skill when the user asks questions about how to use, configure, or customize Antigravity, AGY, the agy CLI, the Antigravity IDE, or Antigravity 2.0.": "提供 Google Antigravity (AGY) 的全面指南、快速参考和站点地图，包括 Antigravity CLI (agy)、Antigravity 2.0、Antigravity IDE、Python SDK、slash 命令、键绑定和自定义（技能、规则、MCP、sidecar）。当用户询问有关如何使用、配置或自定义 Antigravity、AGY、agy CLI、Antigravity IDE 或 Antigravity 2.0 的问题时，激活此技能。", "Interactive guide to design and create a scheduled background automation. Use this skill when the user wants to create an automated or recurring scheduled task (e.g. \"summarize my emails every morning\", \"every Monday send me a to-do list\"). Also triggered by the /automation slash command.": "设计和创建预定后台自动化的交互式指南。当用户想要创建自动或重复的计划任务时（例如“每天早上总结我的电子邮件”、“每周一向我发送待办事项列表”），请使用此技能。也由 /automation 斜杠命令触发。", "How to render rich interactive HTML widgets inline in the chat or as standalone artifacts. Use this skill when you want to show the user diagrams, data visualizations, interactive controls, educational walkthroughs, or any rich visual content beyond plain text and markdown.": "如何在聊天中内联渲染丰富的交互式 HTML 小部件或作为独立的工件。当你想要显示用户图表、数据可视化、交互式控件、教育演练或纯文本和 Markdown 之外的任何丰富的视觉内容时，请使用此技能。", "Automatically migrate legacy workflows to modern skills across global and workspace configurations. Scans for existing workflows, creates target SKILL.md files, and safely archives old workflow files.": "自动将遗留工作流程跨全局和工作区配置迁移到现代技能。扫描现有工作流程、创建目标 SKILL.md 文件并安全归档旧工作流程文件。", "Guidelines for interacting with GitHub and request permissions from the user when commands fail due to restrictions in the agent environment.": "当命令由于代理环境的限制而失败时，与 GitHub 交互并请求用户权限的准则。", "How to manage and create plugins — namespaced bundles of skills, agents, rules, MCP servers and hooks that install, enable and disable as a single unit.": "如何管理和创建插件 — 技能、代理、规则、MCP 服务器和挂钩的命名空间捆绑包，可作为单个单元安装、启用和禁用。", "Build, package, run, and debug UI extensions for Antigravity: interactive web panels that render in the side pane, served by a Node.js sidecar using the built-in Sidecar SDK.": "构建、打包、运行和调试 Antigravity 的 UI 扩展：在侧窗格中呈现的交互式 Web 面板，由使用内置 Sidecar SDK 的 Node.js sidecar 提供服务。", "Discover UI plugin panels relevant to the current task and surface a one-click pill in chat to open (toggle) them in the side pane. Use when a running UI plugin's panel would help with what the user is doing, or right after the user enables a new UI plugin pane and a shortcut to open it is handy.": "发现与当前任务相关的 UI 插件面板，并在聊天中显示一键式药丸，以在侧窗格中打开（切换）它们。当正在运行的 UI 插件面板有助于用户正在执行的操作时使用，或者在用户启用新的 UI 插件面板并且打开它的快捷方式很方便之后使用。", "Browser settings have moved": "浏览器设置已移动", "Browser settings have moved to the Browser section of General settings.": "浏览器设置已移至常规设置的浏览器部分。", "Go to General settings": "转到常规设置", "Feature Request": "功能请求", "Remote Control Issue": "远程控制问题", "Please describe the issue in detail. The more actionable your feedback, the quicker our team can address your request. Some helpful information includes:": "请详细描述问题。你的反馈越具有可操作性，我们的团队就能越快地满足你的请求。一些有用的信息包括：", "Describe the bug you encountered...": "描述一下你遇到的错误...", "Submitting...": "正在提交...", "Screenshot must be under 10 MB": "屏幕截图必须小于 10 MB", "Attaching logs requires an email address": "附加日志需要电子邮件地址", "We recommend attaching logs. Attaching logs will help the Antigravity team act on and prioritize your feedback.": "我们建议附加日志。附加日志将有助于反重力团队根据你的反馈采取行动并确定优先级。", "Thank you! Your feedback has been submitted successfully.": "谢谢你！你的反馈已成功提交。", "An error occurred while submitting your feedback. Please try again.": "提交反馈时发生错误。请再试一次。", "Please describe the feature you'd like to see. The more detailed the requirements, the easier it will be for our team to incorporate your ideas. Some helpful information includes:": "请描述你希望看到的功能。要求越详细，我们的团队就越容易采纳你的想法。一些有用的信息包括：", "What is missing in your workflow": "你的工作流程中缺少什么", "What you would like to see to address this gap in your workflow": "你希望看到什么来解决工作流程中的这一差距", "How this feature would help you and other users": "此功能将如何帮助你和其他用户", "Describe the feature you would like to see...": "描述你希望看到的功能...", "Please describe your auth or billing issue. More details will help our support team resolve your issue quicker. Some helpful information includes:": "请描述你的身份验证或计费问题。更多详细信息将帮助我们的支持团队更快地解决你的问题。一些有用的信息包括：", "What quota or feature is being incorrectly limited": "哪些配额或功能被错误限制", "What functionality you expect your account tier to have available that is missing": "你期望你的帐户层具有哪些功能却缺失", "Any error messages seen when trying to log in": "尝试登录时看到的任何错误消息", "Use this form if you cannot connect to Remote Control. If your instance is already connected and you are experiencing issues in the browser, report directly from the Remote Control web page so that relevant logs are included. Some helpful information includes:": "如果你无法连接到远程控制，请使用此表格。如果你的实例已连接并且你在浏览器中遇到问题，请直接从远程控制网页报告，以便包含相关日志。一些有用的信息包括：", "Whether it never connects or is intermittent/flaky": "是否从未连接或断断续续/不稳定", "Did restarting the desktop app help?": "重新启动桌面应用程序有帮助吗？", "Describe your Remote Control issue...": "描述你的远程控制问题...", "For any feedback that does not fit into the above categories.": "对于任何不属于上述类别的反馈。", "Enter your feedback here...": "在此输入你的反馈...", "Thought Process": "思考过程", "Thinking...": "想着……", "Yes, save rule globally": "是的，全局保存规则", "e.g., npm test": "例如，npm 测试", "e.g., curl": "例如，卷曲", "e.g., https://example.com": "例如，https://example.com", "Configure workspace-specific permissions, resources, and customizations.": "配置工作区特定的权限、资源和自定义。", "Paths the agent can read inside this workspace.": "代理可以在此工作区中读取的路径。", "Paths the agent can modify inside this workspace.": "代理可以在此工作区中修改的路径。", "Terminal commands the agent can execute in this workspace.": "代理可以在此工作区中执行的终端命令。", "Enter command (e.g., git, blaze)...": "输入命令（例如 git、blaze）...", "Commands the agent can run outside the sandbox in this workspace.": "代理可以在此工作区的沙箱外部运行的命令。", "Workspace Web Access": "工作区网络访问", "URLs the agent can read or open in this workspace.": "代理可以在此工作区中读取或打开的 URL。", "Enter URL pattern...": "输入 URL 模式...", "URLs the agent can actuate on in this workspace.": "代理可以在此工作区中启动的 URL。", "(Optional) Tell us more or type your reason...": "（可选）告诉我们更多信息或输入你的原因...", "(Specific to this client's truncation and pagination)": "（具体针对该客户端的截断和分页）", "A chunk is a section of the page. Long pages are chunked so that only the sections that are relevant to your query are read.": "块是页面的一部分。长页面会被分块，以便仅读取与你的查询相关的部分。", "A comma-separated list like org-a, org-b, or * for all.": "以逗号分隔的列表，如 org-a、org-b 或 * 表示全部。", "A comma-separated list like repo-a, repo-b, or * for all.": "以逗号分隔的列表，例如 repo-a、repo-b 或 * 表示全部。", "A nickname for identifying this application in the companion website. Changing this will restart the connection.": "用于在配套网站中识别此应用程序的昵称。更改此设置将重新启动连接。", "A permanent Chief of Staff conversation in the sidebar that manages your other conversations: delegate tasks, check status, and read results from one place.": "侧边栏中的永久参谋长对话可管理你的其他对话：委派任务、检查状态并从一个位置读取结果。", "A shell setup script run before every command the agent executes in this project. Overrides the global script.": "shell 设置脚本在代理在此项目中执行的每个命令之前运行。覆盖全局脚本。", "Absolute path to the Chrome/Chromium executable": "Chrome/Chromium 可执行文件的绝对路径", "Address CLs needing attention": "解决需要注意的 CL", "Adds an Autonomous Mode switch to the modes dropdown below the input box. Turns sent with it on run non-interactively: the agent does not ask questions or request new permissions.": "将自主模式开关添加到输入框下方的模式下拉列表中。随其发送的轮流以非交互方式运行：代理不会提出问题或请求新权限。", "Agent can retrieve console logs from the browser and return it for further processing.": "代理可以从浏览器检索控制台日志并将其返回以进行进一步处理。", "Agent can scroll on browser pages to access more content.": "代理可以滚动浏览器页面以访问更多内容。", "Agent cannot modify files outside of the workspace in strict mode.": "在严格模式下，代理无法修改工作区之外的文件。", "Agent will always ask to review in strict mode.": "代理总是会要求以严格模式进行审查。", "Allow Tab to view and edit the files in .gitignore. Use with caution if your .gitignore lists files containing credentials, secrets, or other sensitive information.": "允许 Tab 查看和编辑 .gitignore 中的文件。如果你的 .gitignore 列出了包含凭据、机密或其他敏感信息的文件，请谨慎使用。", "Allow creating issues and grant access to specific issues.": "允许创建问题并授予对特定问题的访问权限。", "Allow opening pull requests and grant access to specific PRs.": "允许打开拉取请求并授予对特定 PR 的访问权限。", "Allow reading workflow runs (list, view, watch) across the whole repository.": "允许读取整个存储库中的工作流程运行（列表、查看、监视）。", "Allows the agent to access files outside of your current workspace.": "允许代理访问当前工作区之外的文件。", "Android (main)": "安卓（主要）", "Antigravity Interactive HTML": "反重力交互式 HTML", "Antigravity would like to use the browser.": "想用反重力浏览器。", "Are you sure you want to delete the workspace": "你确定要删除工作区吗", "Are you sure you want to delete this conversation? This action cannot be undone.": "你确定要删除此对话吗？此操作无法撤消。", "Artifacts are created when the agent performs more complex, longer running tasks while in Planning mode.": "当代理在计划模式下执行更复杂、运行时间更长的任务时，就会创建工件。", "Artifacts are files the agent creates during a conversation to help perform longer running tasks and allow the user to provide high-level feedback. Click to open in editor.": "工件是代理在对话期间创建的文件，用于帮助执行长时间运行的任务并允许用户提供高级反馈。单击以在编辑器中打开。", "Artifacts like Google Docs, PDFs, Office documents (Word, Excel, PowerPoint), etc. Everything else the agent creates is under Artifacts.": "Google 文档、PDF、Office 文档（Word、Excel、PowerPoint）等工件。代理创建的其他所有内容都在工件下。", "Ask a quick question without interrupting the main conversation.": "快速提问，不要打断主要对话。", "Ask about your code or any topic, get clear answers.": "询问你的代码或任何主题，获得明确的答案。", "Ask the agent to diagnose and fix this server": "请求代理诊断并修复此服务器", "Attach the trajectory ID to the feedback form": "将轨迹 ID 添加到反馈表中", "Automatically decide if commands run.": "自动决定命令是否运行。", "Automatically reproduce bugs, trace causes, test fixes.": "自动重现错误、追踪原因、测试修复。", "Backoff": "退避", "Build new features": "构建新功能", "Business Account Sign In": "企业帐户登录", "Bytes": "字节", "Cache:": "缓存：", "Can't open the Drive link?": "无法打开云端硬盘链接？", "Capture console logs": "捕获控制台日志", "Capture screenshot": "截屏", "Captured DOM tree for": "捕获的 DOM 树", "Change VCS in General settings, under Advanced": "在常规设置中的高级下更改 VCS", "Chat anyways": "无论如何聊天", "Chief of Staff": "参谋长", "Chief of Staff Dashboard": "参谋长仪表板", "Chief of Staff voice message failed": "参谋长语音留言失败", "Chief of Staff voice mode is active": "参谋长语音模式已激活", "Chief of Staff voice mode stopped": "参谋长语音模式已停止", "Choose Region": "选择地区", "Choose between the Default and Project 4K experience.": "在“默认”和“Project 4K”体验之间进行选择。", "Choose the experience that fits how you work.": "选择适合你工作方式的体验。", "Click to Open Docs": "点击打开文档", "Click to go there, drag to select a range, drag an edge to resize": "单击以转到那里，拖动以选择范围，拖动边缘以调整大小", "Click to view more": "点击查看更多", "Clone current workspace into a new independent workspace": "将当前工作区克隆到新的独立工作区", "Command Spec (JSON)": "命令规范 (JSON)", "Communication": "通讯", "Complete Onboarding Step": "完成入职步骤", "Complete Setup": "完成设置", "Complete verification": "完成验证", "Configure": "配置", "Configure GitHub access policies.": "配置 GitHub 访问策略。", "Configure editor-specific behaviors and shortcuts.": "配置特定于编辑器的行为和快捷方式。", "Configure external tools via Model Context Protocol.": "通过模型上下文协议配置外部工具。", "Configure tab completion, suggestions, and navigation behavior.": "配置选项卡完成、建议和导航行为。", "Configure the default width of markdown artifacts.": "配置 Markdown 工件的默认宽度。", "Connect Google Drive": "连接 Google 云端硬盘", "Contact your administrator to set up Gemini Enterprise for this project": "请联系你的管理员为此项目设置 Gemini Enterprise", "Contents": "内容", "Continue with Google Cloud": "继续使用 Google Cloud", "Continue with different account": "使用不同的帐户继续", "Contrast": "对比", "Core AI Systems is hiring!": "核心人工智能系统正在招聘！", "Correctness": "正确性", "Couldn't mark conversations as read": "无法将对话标记为已读", "Critique": "批评", "Cron expression e.g. 0 */6 * * *": "Cron 表达式例如0 */6 * * *", "Current parameter:": "当前参数：", "Custom Context Menus": "自定义上下文菜单", "Custom Flags": "定制旗帜", "Custom Order": "定制订单", "Custom agents are not available in Best of N mode.": "自定义代理在“Best of N”模式下不可用。", "Custom models are only supported on Linux machines.": "自定义模型仅在 Linux 计算机上受支持。", "Custom path for the browser user profile directory. Leave empty for default (~/.gemini/antigravity-browser-profile).": "浏览器用户配置文件目录的自定义路径。默认留空（~/.gemini/antigravity-browser-profile）。", "Customize Global Skills": "定制全球技能", "Customize Sections": "自定义部分", "DO NOT share": "请勿分享", "Danger Zone": "危险区", "Decline": "拒绝", "Decorations": "装饰品", "Default Customizations": "默认定制", "Default Workspace VCS": "默认工作区 VCS", "Definition:": "定义：", "Deprecated": "已弃用", "Determines the markup language of the output.": "确定输出的标记语言。", "Dev mode: Localhost server automatically detected": "开发模式：自动检测本地主机服务器", "Developer": "开发商", "Developer-only tools. These settings are stored locally in this browser and do not affect other users.": "仅供开发人员使用的工具。这些设置存储在该浏览器本地，不会影响其他用户。", "Did what I wanted": "做了我想做的事", "Discard": "丢弃", "Discover helpful skills & plugins": "发现有用的技能和插件", "Display": "显示", "Displaying raw protobuf object (failed to format as JSON). Enums and timestamps are shown in their internal numeric/binary format.": "显示原始 protobuf 对象（无法格式化为 JSON）。枚举和时间戳以其内部数字/二进制格式显示。", "Domains:": "域名：", "Don't enter corp passwords": "不要输入公司密码", "Don't show this for 2 days": "2天内不要显示该内容", "Double-click to reset panel sizes": "双击重置面板尺寸", "Draft documents, emails, and notes that sound like you.": "起草听起来像你的文档、电子邮件和笔记。", "Drag to resize, double-click to reset": "拖动可调整大小，双击可重置", "E.g. locations/global/workforcePools...": "例如地点/全球/劳动力池...", "Each plugin can be managed on its own.": "每个插件都可以单独管理。", "Embedded web preview": "嵌入式网页预览", "Embedding Limitations": "嵌入限制", "Emphasize": "强调", "End": "结束", "End (": "结束（", "End Snapshot": "结束快照", "Enforce settings that prevent the agent from autonomously running targeted exploits and require human review for all agent actions. Visit antigravity.google/docs/strict-mode for details.": "强制执行设置，防止代理自动运行有针对性的攻击，并要求对所有代理操作进行人工审核。有关详细信息，请访问 antigravity.google/docs/strict-mode。", "Enter Google Cloud Project Details": "输入 Google Cloud 项目详细信息", "Enter avatar URL (optional)": "输入头像网址（可选）", "Enter bot name (optional)": "输入机器人名称（可选）", "Enter workspace name (e.g., my-cog-feature)": "输入工作区名称（例如 my-cog-feature）", "Enter workspace name (e.g., my-feature)": "输入工作区名称（例如 my-feature）", "Equalize Split Panes": "均衡分割窗格", "Error: No artifact URI provided in URL parameters.": "错误：URL 参数中未提供工件 URI。", "Europe": "欧洲", "Every command requires approval.": "每个命令都需要批准。", "Every step packed into a lane per kind — no rows, no scrolling": "每一步都打包成每种类型的通道 - 没有行，没有滚动", "Excellent tool usage": "优秀的工具使用", "Exceptional work": "出色的工作", "Excluded": "排除", "Exec": "执行者", "Execution duration for this tool call (including pre/post-tool hooks and user approval prompts).": "此工具调用的执行持续时间（包括工具前/工具后挂钩和用户批准提示）。", "Explore the plugin marketplace": "探索插件市场", "Extension (Visual Studio)": "扩展（Visual Studio）", "External": "外部", "Failed target:": "失败目标：", "Fallback Summary Used": "使用的后备摘要", "Feature Environment Override": "功能环境覆盖", "Features": "特点", "File Tree Component is not loaded.": "文件树组件未加载。", "Find plugins - bundles of skills, agents, MCP servers, UI extensions and more, and install them in one click.": "查找插件 - 技能、代理、MCP 服务器、UI 扩展等捆绑包，然后一键安装。", "First": "第一", "Fit the whole trajectory": "拟合整个轨迹", "Follow the guide at": "请按照指南操作", "For a full list of available locations and deployment endpoints, please refer to the": "有关可用位置和部署端点的完整列表，请参阅", "Forward": "前进", "Forward 5s (→)": "前进 5 秒 (→)", "Full output written to": "完整输出写入", "General work": "一般工作", "Generate personalized rules": "生成个性化规则", "Generations": "几代人", "Generator Metadata": "生成器元数据", "Generator metadata is present but does not contain ChatModelMetadata.": "生成器元数据存在，但不包含 ChatModelMetadata。", "Get Anything Done with": "完成任何事情", "Getting scripts...": "正在获取脚本...", "GitHub Personal Access Token": "GitHub 个人访问令牌", "Go Back": "返回", "Go Back in Pane": "返回窗格", "Go Forward": "前进", "Go Forward in Pane": "在窗格中前进", "Go to Home": "回到首页", "Go to Latest Invocation": "转到最新调用", "Go to Next Invocation": "转到下一个调用", "Go to global settings": "转到全局设置", "Go to the machine you are controlling and quit Antigravity. It installs pending updates the next time it starts.": "前往你正在控制的机器并退出反重力。它会在下次启动时安装挂起的更新。", "Goal": "目标", "Goals": "目标", "Good questions": "好问题", "Google Docs": "谷歌文档", "Google Drive": "谷歌云端硬盘", "Google Sheets": "谷歌表格", "Google Slides": "谷歌幻灯片", "Grant create, update, or delete access to specific branches.": "授予对特定分支的创建、更新或删除访问权限。", "Grant read access to workflow runs and allow dispatching workflows on specific files and refs.": "授予对工作流运行的读取权限，并允许在特定文件和引用上分派工作流。", "Grant the selected actions on the listed branch names — a comma-separated list like main, dev, prod (glob patterns like fix-* allowed), or * for all.": "授予对列出的分支名称的选定操作 - 逗号分隔的列表，如 main、dev、prod（允许使用诸如 fix-* 之类的全局模式）或 * 表示所有分支名称。", "Grant the selected actions on the listed issue numbers — a comma-separated list like 1, 2, 3, or * for all.": "授予对列出的问题编号的选定操作 - 逗号分隔的列表，例如 1、2、3 或 * 表示所有问题。", "Grant the selected actions on the listed pull request numbers — a comma-separated list like 1, 2, 3, or * for all.": "授予对列出的拉取请求编号的选定操作 - 逗号分隔的列表，例如 1、2、3 或 * 代表所有。", "Grasped nuance": "把握细微差别", "Hacky/lazy code": "Hacky/懒惰的代码", "Hallucinated": "产生幻觉", "Hand off a feature and come back to working code.": "移交功能并返回工作代码。", "Having trouble signing in?": "登录时遇到问题？", "Helpful explanation": "有用的解释", "Highlight After Accept": "接受后突出显示", "Highlight newly inserted text after accepting a Tab completion.": "接受 Tab 补全后突出显示新插入的文本。", "Highly independent": "高度独立", "Hold": "保持", "Hook will only trigger if the tool name starts with browser_.": "仅当工具名称以 browser_ 开头时，Hook 才会触发。", "Hook will trigger if any tool is executed.": "如果执行任何工具，就会触发 Hook。", "Host": "主持人", "Host Endpoint": "主机端点", "Hourly": "每小时", "How long a quiet interval must be before it collapses": "安静的间隔要多久才会崩溃", "Hub": "枢纽", "I prefer an immediate single response to prioritize productivity right now.": "我现在更喜欢立即单一响应来优先考虑生产力。", "IDE (editor)": "IDE（编辑器）", "Idle": "空闲", "Ignored": "被忽略", "Image rendering blocked (strict mode enabled)": "图像渲染被阻止（启用严格模式）", "Import AI Studio Project": "导入AI Studio项目", "Importing shared conversation...": "正在导入共享对话...", "Include default customizations, such as default skills.": "包括默认自定义，例如默认技能。", "Incomplete / Gave up": "不完整/放弃", "Install this plugin to see the commands it adds, along with its skills, agents and MCP servers.": "安装此插件即可查看它添加的命令以及其技能、代理和 MCP 服务器。", "Installing Chat Bot": "安装聊天机器人", "Instances": "实例", "Insufficient AI Credits": "AI 额度不足", "Intended primarily for previewing local development servers (e.g.,": "主要用于预览本地开发服务器（例如，", "Intent understanding": "意图理解", "Invocation": "祈求", "JavaScript Result": "JavaScript 结果", "Keeps working in this folder. Nothing is copied.": "继续在此文件夹中工作。没有任何内容被复制。", "Knowledge Generation": "知识生成", "Labs": "实验室", "Lacked initiative": "缺乏主动性", "Lanes": "车道", "Last": "最后", "Last 7 days": "过去 7 天", "Last Used": "最后使用", "Laziness": "懒惰", "Learn more.": "了解更多。", "Legal Help": "法律帮助", "Limit the number of macro expansions to the specified number, to prevent e.g. infinite macro loops. If set to Infinity, the macro expander will try to fully expand as in LaTeX.": "将宏扩展的数量限制为指定数量，以防止例如无限宏循环。如果设置为 Infinity，宏展开器将尝试像 LaTeX 中那样完全展开。", "Local": "本地", "Local Windows environment": "本地Windows环境", "Location": "地点", "Location:": "地点：", "Manage fine-grained permissions for GitHub.": "管理 GitHub 的细粒度权限。", "Managed by Enterprise Gateway": "由企业网关管理", "Many external websites (such as Google Search, GitHub, or Wikipedia) restrict iframe embedding via": "许多外部网站（例如 Google 搜索、GitHub 或 Wikipedia）通过以下方式限制 iframe 嵌入", "Mark All as Read": "全部标记为已读", "Mark as Unread": "标记为未读", "Markdown Artifact Width": "Markdown 工件宽度", "Marketplace Gallery URL": "市场图库 URL", "Marketplace Item URL": "市场项目 URL", "Match Case (Aa)": "火柴盒 (Aa)", "Match Whole Word (ab)": "匹配整个单词 (ab)", "Matcher:": "匹配器：", "Max Tokens Until Compaction": "压缩前的最大令牌数", "Maximize": "最大化", "Mention": "提及", "Metadata": "元数据", "Minimize": "最小化", "Misunderstood": "被误解", "Model Summarization Failed": "模型总结失败", "More Actions": "更多行动", "More actions": "更多行动", "Move to New Group": "移至新组", "Need help? Reach out in the": "需要帮助吗？伸出手来", "Needs Attention": "需要注意", "Needs re-auth": "需要重新授权", "New": "新", "New Agent Script": "新代理脚本", "New Window": "新窗口", "New conversations in CitC will be grouped by distinct workspace.": "CitC 中的新对话将按不同的工作区进行分组。", "New models have been enabled for you!": "新模型已为你启用！", "Next (→)": "下一页 (→)", "Next Aux Pane Tab": "下一个辅助窗格选项卡", "Next Match (Enter)": "下一场比赛（输入）", "Next match": "下一场比赛", "Next question": "下一个问题", "Nickname": "昵称", "Non-model response token counts are estimations. The model API does not return per-message token counts.": "非模型响应标记计数是估计值。模型 API 不返回每条消息的令牌计数。", "Not referenced by any feature (": "没有被任何功能引用（", "Not scheduled": "未安排", "Not shared automatically—share with": "不自动共享 - 共享给", "Not suitable for Best-of-N": "不适合 N 中最佳", "Notification Preferences": "通知首选项", "Now": "现在", "One lane per kind of step, or one per step type": "每种台阶一条车道，或每种台阶类型一条车道", "One row per step, in order — scroll to move through the run": "按顺序每步一行 — 滚动以在运行中移动", "Opens in the in-app preview pane. Some sites don't support iframe embedding and may not load.": "在应用程序内预览窗格中打开。有些网站不支持 iframe 嵌入，可能无法加载。", "Organizations": "组织机构", "Other (write your answer)": "其他（写下你的答案）", "Overfixated": "过度注视", "Override feature environment": "覆盖功能环境", "Pages currently open in Antigravity's Browser instance are shown below.": "当前在 Antigravity 的浏览器实例中打开的页面如下所示。", "Pairs (arm order may be shuffled)": "成对（手臂顺序可以打乱）", "Paste the code shown after you sign in.": "粘贴登录后显示的代码。", "Path to the Chrome/Chromium executable. Leave empty for auto-detection.": "Chrome/Chromium 可执行文件的路径。留空以供自动检测。", "Pay As You Go": "即用即付", "Payload:": "有效负载：", "Pick a suggestion below to get started, or ask me anything.": "选择下面的建议来开始，或者问我任何问题。", "Plan Review Policy": "计划审查政策", "Please sign in using the Antigravity sidebar panel to view this page.": "请使用反重力侧边栏面板登录才能查看此页面。", "Please verify your account to continue using": "请验证你的帐户以继续使用", "Please verify your account, then sign in again to continue. Learn more by visiting our": "请验证你的帐户，然后重新登录以继续。通过访问我们的网站了解更多信息", "Predict the location of your next edit and navigate you there with a tab keypress.": "预测下一次编辑的位置，并通过按 Tab 键将你导航到那里。", "Preview disabled (experiment off)": "预览已禁用（实验关闭）", "Previous (←)": "上一页 (←)", "Previous Aux Pane Tab": "上一个辅助窗格选项卡", "Previous Match (Shift+Enter)": "上一场比赛（Shift+Enter）", "Previous match": "上一场比赛", "Previous question": "上一个问题", "Pricing is based on public API pricing": "定价基于公共 API 定价", "Proactive solution": "主动解决方案", "Proceed with Plan": "继续计划", "Prompt and tools metadata for this invocation has been cleared to save space. Full details are only preserved for the latest invocation.": "此调用的提示和工具元数据已被清除以节省空间。仅保留最新调用的完整详细信息。", "Prompt too simple": "提示太简单", "Provide Google Cloud Project": "提供谷歌云项目", "Pull request creation": "拉取请求创建", "Purchase Credits": "购买积分", "Python Coming Soon": "Python 即将推出", "Python Script": "Python脚本", "Quality": "品质", "Quickly add and update imports with a tab keypress.": "通过按 Tab 键快速添加和更新导入。", "Quote": "报价", "Re-open sign-in popup": "重新打开登录弹出窗口", "Read access to code, refs, commits, and other repository contents.": "对代码、参考、提交和其他存储库内容的读取访问权限。", "Recent Remote Workspaces": "最近的远程工作区", "Remote Control link": "远程控制链接", "Renamed": "更名", "Render display math flush left.": "渲染显示数学向左对齐。", "Render display math in leqno style (left-justified tags).": "以 leqno 样式渲染显示数学（左对齐标签）。", "Rendering playback": "渲染回放", "Renew": "更新", "Reopen Locally": "本地重新开放", "Reopen sign-in page": "重新打开登录页面", "Replace the default browser right-click menu with quick actions.": "用快速操作替换默认的浏览器右键菜单。", "Research & Codenav": "研究与代码导航", "Research anything": "研究任何东西", "Research, writing, and everyday tasks, without code.": "研究、写作和日常任务，无需代码。", "Restart Main Language Server": "重启主语言服务器", "Revert and redo turn, best of N:": "恢复并重做回合，N 次最佳：", "Review pending conversations": "查看待处理的对话", "Run all commands without restrictions.": "不受限制地运行所有命令。", "Run the app against a Linux environment. Connecting relaunches the app into the selected WSL distro.": "针对 Linux 环境运行应用程序。连接会将应用程序重新启动到选定的 WSL 发行版中。", "Run the command in your workstation terminal, then reload this page:": "在工作站终端中运行命令，然后重新加载此页面：", "Saves to your global ~/.gemini/antigravity/agents/ directory. This script will be available across all your workspaces.": "保存到你的全局 ~/.gemini/antigravity/agents/ 目录。该脚本将在你的所有工作区中可用。", "Schedule": "时间表", "Scopes:": "适用范围：", "Screenshot": "截图", "Section header:": "节标题：", "Security Notice & Data Use": "安全通知和数据使用", "See Plans": "查看计划", "See all": "查看全部", "See all (": "查看全部（", "See more results": "查看更多结果", "See our open roles": "查看我们的空缺职位", "Seek": "寻找", "Sending transcribed message...": "正在发送转录的消息...", "Sends after agent finishes working": "代理完成工作后发送", "Services this plugin connects to on your behalf. Credentials stay on this machine and are only sent to the domains listed.": "该插件代表你连接的服务。凭据保留在此计算机上，并且仅发送到列出的域。", "Set the speed of tab suggestions": "设置选项卡建议的速度", "Set the volume of agent sounds.": "设置座席声音的音量。", "Set up authentication": "设置身份验证", "Setup": "设置", "Setup may take over 5 minutes. Please keep this screen open during setup.": "设置可能需要 5 分钟以上。请在设置过程中保持此屏幕打开。", "Setup script failed.": "安装脚本失败。", "Setup script ran successfully.": "安装脚本成功运行。", "Share": "分享", "Side Question:": "附带问题：", "Side-by-Side": "并排", "Side-by-side layout": "并排布局", "Skill Custom Paths": "技能自定义路径", "Skills are instructions that extend what Agent can do.": "技能是扩展代理可以执行的操作的指令。", "Skipped": "跳过", "Some non-image binary content was truncated.": "一些非图像二进制内容被截断。", "Something went wrong!": "出了问题！", "Sorry, this account is ineligible to use": "抱歉，该帐户不符合使用资格", "Sound": "声音", "Split": "斯普利特", "Split Down": "分裂", "Split Right": "右分割", "Staged index changes and working tree changes": "分阶段索引更改和工作树更改", "Standalone": "独立式", "Start Voice Recording": "开始录音", "Steps and containers shorter than this fade back": "比这个短的台阶和容器会淡出", "Stop Voice Recording": "停止录音", "Suggestions": "建议", "Suggestions in Editor": "编辑器中的建议", "Switch IDE Workspace": "切换IDE工作区", "Switch Roles": "切换角色", "Tab Gitignore Access": "标签 Gitignore 访问", "Taking longer than usual to load": "加载时间比平时更长", "Target text in PDF...": "PDF 中的目标文本...", "Team of subagents to do long running work": "子代理团队执行长期运行的工作", "Termination": "终止", "Terms of Service & Data Use": "服务条款和数据使用", "The Agent attempted to interact with some sites that are not allowlisted": "代理尝试与某些未列入白名单的网站进行交互", "The agent was prevented from accessing some sites": "代理被阻止访问某些网站", "The agent will wait for you to install the browser extension.": "代理将等待你安装浏览器扩展。", "The agent works with autonomy-enhancing features and does not ask questions or request new permissions.": "该代理具有自主增强功能，不会提出问题或请求新权限。", "The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.": "下面的细分显示了规则、技能和 MCP 等自定义的词元使用情况。如果超出预算，大型规则将降级为路径指针，并自动排除大型自定义。", "The current trigger rate is too high.": "当前触发率太高。", "The debug view loads the trajectory in pages. Click the marker at either end of the overview, or keep panning past that end, to load more.": "调试视图在页面中加载轨迹。单击概述任一端的标记，或继续平移越过该端，以加载更多内容。", "The full developer experience with code and tooling.": "完整的开发人员代码和工具体验。", "There was an unexpected issue setting up your account.": "设置你的帐户时出现意外问题。", "These MCP allowlist rules are enforced by your organization's administrator.": "这些 MCP 允许列表规则由组织管理员强制执行。", "These allowed domain rules are set by your organization's administrator and cannot be removed.": "这些允许的域规则由组织的管理员设置，无法删除。", "This Google Cloud project is not supported. Input a different project, or sign in with another account.": "不支持此 Google Cloud 项目。输入不同的项目，或使用其他帐户登录。", "This bundle has no plugins yet.": "该捆绑包还没有插件。", "This cannot be undone.": "此操作无法撤消。", "This conversation grew too large, so the history before this point may be missing or incomplete.": "这次对话规模太大，因此在此之前的历史记录可能会丢失或不完整。", "This extension has no declared permissions requiring user input.": "此扩展没有声明需要用户输入的权限。", "This may take a few minutes": "这可能需要几分钟", "This migration may mess up your settings, chats, and sidebar.": "此迁移可能会弄乱你的设置、聊天和侧边栏。", "This page is going away soon": "该页面即将消失", "This page is taking longer than expected to load, or it may be blocking embedded views (via X-Frame-Options or CSP). We'll keep waiting, or you can open it directly in a new tab.": "此页面的加载时间比预期长，或者它可能阻止嵌入视图（通过 X-Frame-Options 或 CSP）。我们将继续等待，或者你可以直接在新选项卡中打开它。", "This plugin requires authentication before the agent can use its tools.": "该插件需要在代理可以使用其工具之前进行身份验证。", "This project uses Firebase. Do you want to download the Firebase skill?": "该项目使用 Firebase。你想下载 Firebase 技能吗？", "This prompt is straightforward and does not need alternative comparisons.": "这个提示很简单，不需要替代比较。", "This request is not well-suited for parallel Best-of-N generation.": "此请求不太适合并行 Best-of-N 生成。", "This skill came from the marketplace, so you can add it again whenever you need it.": "该技能来自市场，因此你可以在需要时再次添加它。", "This step is not associated with an invocation.": "此步骤与调用无关。", "This step is visible in the standard conversation view, but was excluded from the messages sent to the model.": "此步骤在标准对话视图中可见，但从发送到模型的消息中排除。", "This subagent was killed and can no longer be messaged.": "该子代理已被杀死，无法再发送消息。", "This tool output was truncated (cut off) because it exceeded the single-step limits. Details are visible in the Inspector.": "该工具输出被截断（截断），因为它超出了单步限制。详细信息在检查器中可见。", "This will permanently delete": "这将永久删除", "Thorough research": "深入研究", "Time spent by the language model generating and streaming the tool call.": "语言模型生成和流式传输工具调用所花费的时间。", "Time spent waiting in queue for previous tools to complete or move to background before execution began.": "在执行开始之前在队列中等待先前工具完成或移至后台所花费的时间。", "Time waiting before the first token was received.": "收到第一个令牌之前等待的时间。", "Tip": "提示", "Tip: Complex tasks get better results with multiple responses.": "提示：复杂的任务通过多种响应可以获得更好的结果。", "Too many surveys": "调查太多", "Tool Call Generation": "工具调用生成", "Trajectory Metadata": "轨迹元数据", "Trajectory Stats": "轨迹统计", "Trigger": "触发", "Trigger multiple response variants from the same prompt.": "从同一提示触发多个响应变体。", "Triggered": "已触发", "True changes vs the parent workspace": "与父工作区相比的真实变化", "Try out early-stage features before they ship. These may be changed or removed at any time. These features are experimental, and we make no guarantees about performance or functionality.": "在发布之前尝试早期阶段的功能。这些可能随时更改或删除。这些功能是实验性的，我们不保证性能或功能。", "Turbo": "涡轮", "Turn on a flag you don't have": "打开你没有的标志", "UI Actions": "用户界面操作", "UI view does not exist.": "UI 视图不存在。", "Unable to load PDF:": "无法加载 PDF：", "Unable to resolve PDF source URL": "无法解析 PDF 源 URL", "Uncommitted": "未承诺", "Under-researched": "研究不足", "Undercommunicated": "沟通不足", "Understanding Intent": "了解意图", "Undo To Here": "撤消到此处", "United States": "美国", "Unused": "未使用", "Unused Capacity": "未使用容量", "Updater": "更新程序", "Uploaded to Google Drive": "已上传至 Google 云端硬盘", "Uploads": "上传", "Uploads logs, settings, and conversation summaries to your Drive.": "将日志、设置和对话摘要上传到你的云端硬盘。", "Uptime": "正常运行时间", "Use Business Account": "使用企业帐户", "Use Existing": "使用现有的", "Use Global Settings": "使用全局设置", "Use full Git clones for Best of N": "使用完整的 Git 克隆进行 Best of N", "Use full VCS clones for Best of N": "使用完整的 VCS 克隆进行 Best of N", "Use this if your admin gave you a WIF config. Paste it below to sign in.": "如果你的管理员为你提供了 WIF 配置，请使用此选项。将其粘贴到下面以登录。", "Used context well": "很好地利用了上下文", "Using this option will attempt to revert all changes in this turn and redo the turn using N parallel trajectories. This will discard any changes made in this turn in order to redo it.": "使用此选项将尝试恢复本回合中的所有更改，并使用 N 个平行轨迹重做本回合。这将放弃本回合中所做的任何更改，以便重做。", "VCS used when creating a new workspace, including workspaces generated based off your initial prompt.": "创建新工作区时使用 VCS，包括根据初始提示生成的工作区。", "Validating setup script…": "正在验证安装脚本...", "Verify that these licenses were provided by your administrator and that you trust the project ID before proceeding. Account activity and data may be logged by your organization.": "在继续之前，请验证这些许可证是否由你的管理员提供，并且你信任该项目 ID。你的组织可能会记录帐户活动和数据。", "Visit": "参观", "Want to re-group your old conversations by workspace? They can be": "想要按工作区重新分组你的旧对话吗？他们可以是", "We opened a popup for you to authorize adding the bot to your chat. Please copy the code from it and paste it below:": "我们打开了一个弹出窗口，供你授权将机器人添加到你的聊天中。请从中复制代码并将其粘贴到下面：", "Web search prioritized results from": "网络搜索优先结果来自", "What the step bars are coloured by": "台阶条的颜色是什么", "When enabled, the values below replace the auto-detected OS, host, binary, and user type used for feature gating.": "启用后，以下值将替换用于功能门控的自动检测操作系统、主机、二进制文件和用户类型。", "Why are you opting out of auto-triggered Best-of-N?": "你为什么选择退出自动触发的 Best-of-N？", "Workflow runs": "工作流程运行", "Workflows are changing on October 19th—stay tuned for updates. You can use the agent to migrate your workflows.": "工作流程将于 10 月 19 日发生变化，敬请关注更新。你可以使用代理来迁移工作流程。", "Yes, I agree to help improve": "是的，我同意帮助改进", "Yes, I'd like to receive product updates, tips, and promotions from Google": "是的，我想接收来自 Google 的产品更新、提示和促销信息", "You can opt-out temporarily using": "你可以使用以下方式暂时选择退出", "You don't have any projects created. Please create a project first.": "你还没有创建任何项目。请先创建一个项目。", "Your Antigravity use will be associated with provided project.": "你的反重力使用将与提供的项目相关联。", "Your Antigravity use will be associated with provided project. Make sure you trust the project ID before proceeding. Account activity and data may be logged by your organization.": "你的反重力使用将与提供的项目相关联。在继续之前，请确保你信任该项目 ID。你的组织可能会记录帐户活动和数据。", "Your agent’s ability to execute commands is also controlled by enterprise security policies.": "你的代理执行命令的能力也由企业安全策略控制。", "Your feedback directly improves Gemini. See": "你的反馈会直接改善双子座。参见", "Zoom out (-)": "缩小 (-)", "A Google Cloud project is required to use Antigravity.": "使用 Antigravity 需要 Google Cloud 项目。", "A copy of the workspace snapshot recorded at this step.": "在此步骤中记录的工作区快照的副本。", "A folder in this project could not be loaded because its location is invalid.": "无法加载此项目中的文件夹，因为其位置无效。", "A license or project selection is required to use Antigravity.": "使用反重力需要许可证或项目选择。", "Both staged and unstaged changes are being committed.": "分阶段和非分阶段的改变都在进行中。", "Click to learn more about sources": "点击了解更多来源", "Click to open docs": "点击打开文档", "Collapse (shift+click to collapse every level below)": "折叠（Shift+单击可折叠下面的每个级别）", "Confirming this undo action will make the following changes:": "确认此撤消操作将进行以下更改：", "Connect your Google Drive account to attach Docs, Sheets, Slides, files, and folders.": "连接你的 Google 云端硬盘帐户以附加文档、表格、幻灯片、文件和文件夹。", "Custom flag to turn on": "要打开的自定义标志", "Data loss": "数据丢失", "Declaration": "声明", "Diff contents are no longer available.": "差异内容不再可用。", "Directory not shown": "目录未显示", "Enabling...": "启用...", "Enlarged Mermaid diagram": "放大的美人鱼图", "Events and stdout streams will appear here as they occur.": "事件和标准输出流发生时将出现在此处。", "Exit fullscreen (f)": "退出全屏 (f)", "Expand (shift+click to expand every level below)": "展开（Shift+单击可展开下面的每个级别）", "Expand long string": "展开长字符串", "Failed precondition": "前提条件失败", "Fires after a tool step completes.": "工具步骤完成后触发。", "Fires after tool calls finish.": "工具调用完成后触发。", "Fires before a tool step executes.": "在执行工具步骤之前触发。", "Fires before the model is called.": "在调用模型之前触发。", "Fires when the execution loop terminates.": "当执行循环终止时触发。", "Folder doesn't exist": "文件夹不存在", "Generate a commit message for the following file changes, which are likely relevant to this conversation.": "为以下文件更改生成提交消息，这些更改可能与此对话相关。", "Generic": "通用", "Grant administrator access for": "授予管理员访问权限", "Highlight": "亮点", "Idle Guard Warning": "怠速防护警告", "Inherit Global": "继承全球", "Inherits your Global Permissions when working in this project.": "在此项目中工作时继承你的全局权限。", "Inline PDF preview is not available in this environment.": "在此环境中，内联 PDF 预览不可用。", "Inspector": "督察", "Intent": "意图", "Internal": "内部", "Keeps working in this workspace. Nothing is copied.": "继续在此工作区工作。没有任何内容被复制。", "Learn from my conversation history to write a personalized set of rules for future agentic interactions.": "从我的对话历史中学习，为未来的代理交互编写一套个性化的规则。", "Machine": "机器", "Manager": "经理", "Max tokens until compaction info": "压缩信息之前的最大令牌数", "Media actions": "媒体行动", "More toolbar actions": "更多工具栏操作", "Mouse button pressed": "鼠标按钮被按下", "Mouse button released": "释放鼠标按钮", "Notebook execution not implemented": "笔记本执行未实现", "Only staged changes are being committed.": "仅进行分阶段的更改。", "Opening...": "开幕...", "Other Customizations": "其他定制", "Out of range": "超出范围", "Page was short enough to be read as a single document.": "页面足够短，可以作为单个文档阅读。", "Parent workspace not found for this battle.": "未找到此战斗的父工作区。", "Pay only for the tokens you use, billed through Agent Platform (formerly Vertex AI).": "只需为你使用的代币付费，通过 Agent Platform（以前称为 Vertex AI）计费。", "Post": "邮政", "Post Invocation": "调用后", "Post Tool Use": "后期工具使用", "Posting...": "发布...", "Pre Invocation": "预调用", "Pre Tool Use": "工具使用前", "Pressed": "按下", "Pressing": "压制", "Profiler": "分析器", "Project 4K interface without developer tooling.": "无需开发人员工具的 Project 4K 界面。", "Project already exists": "项目已经存在", "Pull request actions": "拉取请求操作", "Pull request numbers": "拉取请求数量", "Reason for opting out": "选择退出的原因", "Redact": "编辑", "Regular": "常规", "Render failed": "渲染失败", "Repository name can only contain letters, numbers, underscores, dashes, dots, and slashes": "存储库名称只能包含字母、数字、下划线、破折号、点和斜杠", "Requesting a one-time administrator (UAC) elevation": "请求一次性管理员 (UAC) 提升", "Resolving...": "解决...", "Rewinds the conversation only. Files in this folder stay as they are now.": "仅倒回对话。此文件夹中的文件保持原样。", "Rewinds the conversation only. Files in this workspace stay as they are now.": "仅倒回对话。此工作区中的文件保持原样。", "Saves to the .agent/agents/ directory in your current workspace. This script can be version controlled and shared with your team.": "保存到当前工作区中的 .agent/agents/ 目录。该脚本可以进行版本控制并与你的团队共享。", "Scheduled": "预定", "Scope": "适用范围", "Scroll position": "滚动位置", "Settings for this session are managed by the CLI and can't be changed in the browser.": "此会话的设置由 CLI 管理，无法在浏览器中更改。", "Slow": "慢", "The agent made no code changes, but other files may still be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.": "代理没有进行任何代码更改，但如果你的工作区同时因其他原因（例如同步）发生更改，其他文件可能仍会受到影响。", "The conversation could not be loaded because its data was not found.": "无法加载对话，因为找不到其数据。", "The files below were changed by the agent and will be reverted, but other files may also be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.": "以下文件已由代理更改，并将被还原，但如果你的工作区同时因其他原因（例如同步）发生更改，其他文件也可能会受到影响。", "The suggested plugin isn't in the marketplace.": "建议的插件不在市场上。", "There was an error with your authentication. To log in, click": "你的身份验证出现错误。要登录，请单击", "These servers need you to sign in before the agent can use their tools.": "这些服务器需要你登录，代理才能使用其工具。", "This automation is currently stopped. Events and stdout streams will appear here once started.": "该自动化目前已停止。启动后，事件和标准输出流将出现在此处。", "This client was started with no custom flags.": "该客户端启动时没有自定义标志。", "This conversation is also open in another app. Sending messages from both may cause conflicts.": "此对话也在另一个应用程序中打开。从两者发送消息可能会导致冲突。", "This conversation is not on disk. Delete it to remove it from your sidebar.": "此对话不在磁盘上。删除它以将其从侧边栏中删除。", "This error is likely temporary. You can prompt the model to try again after some time.": "此错误可能是暂时的。你可以提示模型在一段时间后重试。", "This extension is currently stopped. Events and stdout streams will appear here once started.": "此扩展目前已停止。启动后，事件和标准输出流将出现在此处。", "This notebook has no renderable cells.": "此笔记本没有可渲染单元。", "This option is disabled while strict mode is enabled.": "当启用严格模式时，此选项被禁用。", "This server needs you to sign in before the agent can use its tools.": "该服务器需要你登录，代理才能使用其工具。", "This step was excluded from the messages sent to the model and is hidden in the conversation view.": "此步骤已从发送到模型的消息中排除，并隐藏在对话视图中。", "This step was sent to the model, but it is hidden in the standard conversation view.": "此步骤已发送到模型，但隐藏在标准对话视图中。", "Time spent deciding a checkpoint was needed and generating the context summary.": "决定需要检查点并生成上下文摘要所花费的时间。", "Time spent generating the initial user intent summary for this conversation.": "生成此对话的初始用户意图摘要所花费的时间。", "Timed out fetching the Google Drive file's title. The link was kept as-is.": "获取 Google 云端硬盘文件标题超时。该链接保持原样。", "Toggle": "切换", "Unimplemented": "未实现", "Unsupported patch operation:": "不支持的补丁操作：", "Updating will restart the server and apply the latest changes.": "更新将重新启动服务器并应用最新更改。", "Use": "使用", "Use my conversation history to tell me which skills and plugins would be helpful for me.": "使用我的对话历史记录告诉我哪些技能和插件对我有帮助。", "Validation failed. Please verify requirements and try again.": "验证失败。请验证要求并重试。", "Validation timed out.": "验证超时。", "Virtual File Viewer": "虚拟文件查看器", "Watermark": "水印", "Why did you choose this response?": "你为什么选择这个回应？", "Workflow": "工作流程", "Workspace name can only contain letters, numbers, underscores, and dashes": "工作区名称只能包含字母、数字、下划线和破折号", "Worktrees are a git feature. This folder is shared as is.": "工作树是 git 的一项功能。该文件夹按原样共享。", "You can also add or remove each plugin below.": "你还可以添加或删除下面的每个插件。", "You cannot sign out from Remote Control. Please sign out on your local application.": "你无法从远程控制注销。请在你的本地应用程序上注销。", "You don't have access to this Google Drive file, so its title couldn't be added. The link was kept as-is.": "你无权访问此 Google 云端硬盘文件，因此无法添加其标题。该链接保持原样。", "You have a conversation in progress. Updating will cancel it and you'll need to manually restart it.": "你们正在进行对话。更新将取消它，你需要手动重新启动它。", "You have a conversation in progress. Updating will interrupt it, and it will automatically resume once the update completes.": "你们正在进行对话。更新会中断，更新完成后会自动恢复。", "You've reached the maximum number of turns for this battle. End battle mode to continue.": "你已达到本场战斗的最大回合数。结束战斗模式继续。", "Your environment has expired. Please renew it to continue.": "你的环境已过期。请更新它以继续。", "Your environment is active, but you can renew it if needed.": "你的环境处于活动状态，但你可以根据需要更新它。", "Your environment will expire soon. Please renew it to continue.": "你的环境即将过期。请更新它以继续。", "by allowing Google to collect and use my Interactions data, subject to the": "允许 Google 收集和使用我的互动数据，但须遵守", ". I understand I can choose to opt out later whenever I want via my settings.": "。我了解我以后可以随时通过我的设置选择退出。", "AI coding agents are known to have certain security limitations. Users should be aware of potential risks, including data exfiltration and possible code execution. Avoid processing highly sensitive data and verify all the actions taken by the agent.": "众所周知，人工智能编码代理具有一定的安全限制。用户应该意识到潜在的风险，包括数据泄露和可能的代码执行。避免处理高度敏感的数据并验证代理采取的所有操作。", "does not collect any of your prompts, content, or model responses but will still collect general usage patterns (e.g., feature adoption, active user counts).": "不会收集你的任何提示、内容或模型响应，但仍会收集一般使用模式（例如功能采用、活跃用户计数）。", "Message subagent, @ to mention": "向子代理发送消息，@ 引用上下文", "Message subagent, @ to mention, / for actions": "向子代理发送消息，@ 引用上下文，/ 调用指令", "Your Plan: Google AI Pro": "当前套餐：Google AI Pro", "Your Plan: Google AI Ultra": "当前套餐：Google AI Ultra", "Your Plan: Free": "当前套餐：免费版", "App icon applied:": "已切换应用图标：", "Accent colour applied:": "已应用强调色：", "Loaded models:": "已加载模型数：", "Context:": "上下文：", "Reasoning:": "思考：", "Effort:": "思考强度：", "Tools:": "工具：", "Images:": "图片理解：", "Audio:": "音频理解：", "Video:": "视频理解：", "models:": "模型：", "Configured: images": "已配置：图片", "documented levels:": "可用档位：", "Starting full installation of MCP packages...": "正在开始安装完整 MCP 软件包环境...", "Installing full UTCP stack...": "正在安装完整 UTCP 协议栈 (@utcp/mcp-bridge, @utcp/sdk, @utcp/http, @utcp/file, @utcp/cli)...", "Available": "可用版本", "Backup done in": "备份完成，保存至：", "Delete backup from": "删除该备份：", "Update available:": "发现新版本：", "(the provider may block in-app requests — native bridge needed)": "（服务商可能拦截应用内直接请求，需通过原生桥接）", "(via the same server's OpenAI-compatible catalog)": "（通过同一服务器的 OpenAI 兼容目录获取）", "min": "分", "of": "/", "s": "秒", "· size": "· 大小", "· stages queued:": "· 排队阶段：", "Based on": "基于", "Cannot open history:": "无法打开历史记录：", "Components in this stage:": "当前阶段组件数：", "Could not start:": "无法启动：", "Downloading ·": "正在下载 ·", "Export error:": "导出失败：", "Import error:": "导入失败：", "In preset:": "包含组件：", "Install:": "安装：", "Installing component:": "正在安装组件：", "Manuals:": "手册数：", "Model added:": "已添加模型：", "Model:": "模型：", "Packages to upgrade:": "待升级软件包：", "Packages:": "软件包：", "Read error:": "读取错误：", "Remove:": "卸载：", "Reply to:": "接收回复邮箱：", "The email will open in your mail app. You can also write directly:": "将在系统邮件应用中打开草稿，你也可以直接发信至：", "To install:": "待安装：", "UTCP ↔ MCP Bridge:": "UTCP ↔ MCP 桥接状态：", "reasoning": "推理思考", "启用Telemetry": "启用遥测 (Telemetry)", "Your Plan: ": "当前方案：", "Your Plan": "当前方案", "Switch Account": "切换账号", "By using this app, you agree to its ": "使用本应用即表示您同意其 ", "Receive product updates, tips, and promotions from Google Antigravity via email.": "通过电子邮件接收来自 Google Antigravity 的产品动态、使用技巧与优惠资讯。", "and": "和", "Original Antigravity": "原版 Antigravity", "Original Antigravity, owl, lynx, LSX monogram or angular X. Immediately updates the header logo, login screen, splash screen and home-screen app icon.": "支持原版 Antigravity、猫头鹰、猞猁、LSX 徽标或棱角 X。切换后立即更新顶部徽标、登录页、启动页及桌面图标。", "When off — all 5 logos and icons retain original designer colors (matching the launcher icon)": "关闭时，所有 5 套徽标与图标保持原始设计配色（与桌面图标一致）", "Manual setting, not claimed by the provider": "手动调节，非服务商官方声明", "Approve / Continue": "允许 / 继续", "Logo: ": "徽标：", "Colour: ": "主题色：", "Interface font": "界面字体", "Open-source interface fonts with full Latin, Cyrillic, and code coverage (SIL OFL / Apache 2.0 / Ubuntu).": "开源免费字体，支持拉丁文、中文回退与编程等宽排版（SIL OFL / Apache 2.0 / Ubuntu）。", "Live preview": "实时预览", "smart agent for Android.": "Android 智能开发助手。", "Font applied: ": "已应用字体：", "Font: ": "字体：", "System (Default)": "系统默认", "Roboto / MiSans / UI": "Roboto / MiSans / 系统 UI", "Antigravity — Action Required": "Antigravity — 需要确认操作", "Antigravity — Agent Reply": "Antigravity — 代理回复", "Popup & panel style": "弹窗与面板样式", "Choose the background of popups, menus and dialogs: frosted glass with blur or solid colour without blur and transparency to save battery.": "选择弹窗、菜单与对话框的背景风格：带模糊的磨砂玻璃，或去除磨砂玻璃与透明的纯色省电模式。", "Frosted glass": "磨砂玻璃", "Blurred backdrop (default)": "背景模糊（默认）", "Solid (power saving)": "纯色省电", "No blur or transparency": "去除磨砂玻璃与透明，降低 GPU 耗电", "Popup style applied: ": "已切换弹窗样式：", "Popups: ": "弹窗样式：", "Photos & Videos": "照片/视频", "When on — in-app logos and icons are tinted with the selected accent colour": "开启时，界面内的徽标（顶部、登录页、启动页）会随所选强调色同步着色"};
  window.__AGY_ZH_EXACT__ = ZH_EXACT;

  var VERB_PREFIX_MAP = {
    "Searching": "正在检索",
    "Fetching": "正在获取",
    "Reading": "正在读取",
    "Checking": "正在检查",
    "Running": "正在运行",
    "Executing": "正在执行",
    "Analyzing": "正在分析",
    "Writing": "正在写入",
    "Updating": "正在更新",
    "Installing": "正在安装",
    "Building": "正在构建",
    "Creating": "正在创建",
    "Editing": "正在编辑",
    "Deleting": "正在删除",
    "Listing": "正在列出",
    "Viewing": "正在查看",
    "Inspecting": "正在检查",
    "Scanning": "正在扫描",
    "Testing": "正在测试",
    "Compiling": "正在编译",
    "Deploying": "正在部署",
    "Downloading": "正在下载",
    "Extracting": "正在提取",
    "Unpacking": "正在解压",
    "Cloning": "正在克隆",
    "Patching": "正在修补",
    "Verifying": "正在验证",
    "Connecting": "正在连接",
    "Initializing": "正在初始化",
    "Configuring": "正在配置",
    "Generating": "正在生成",
    "Indexing": "正在建立索引",
    "Exploring": "正在探索",
    "Modifying": "正在修改",
    "Removing": "正在移除",
    "Renaming": "正在重命名",
    "Moving": "正在移动",
    "Copying": "正在复制",
    "Formatting": "正在格式化",
    "Linting": "正在检查代码",
    "Debugging": "正在调试",
    "Starting": "正在启动",
    "Stopping": "正在停止",
    "Restarting": "正在重启",
    "Querying": "正在查询",
    "Parsing": "正在解析",
    "Validating": "正在校验",
    "Uploading": "正在上传",
    "Syncing": "正在同步"
  };

  var PAST_VERB_MAP = {
    "Searched": "已检索",
    "Fetched": "已获取",
    "Read": "已读取",
    "Checked": "已检查",
    "Ran": "已运行",
    "Executed": "已执行",
    "Analyzed": "已分析",
    "Wrote": "已写入",
    "Updated": "已更新",
    "Installed": "已安装",
    "Built": "已构建",
    "Created": "已创建",
    "Edited": "已编辑",
    "Deleted": "已删除",
    "Listed": "已列出",
    "Viewed": "已查看",
    "Inspected": "已检查",
    "Scanned": "已扫描",
    "Tested": "已测试",
    "Compiled": "已编译",
    "Deployed": "已部署",
    "Downloaded": "已下载",
    "Extracted": "已提取",
    "Cloned": "已克隆",
    "Patched": "已修补",
    "Verified": "已验证",
    "Connected": "已连接",
    "Initialized": "已初始化",
    "Configured": "已配置",
    "Generated": "已生成",
    "Explored": "已探索"
  };

  var lastKnownModelName = "";

  function getCurrentModelName() {
    try {
      var btn = document.querySelector('[data-testid="model-selector-trigger"]');
      if (btn) {
        var aria = btn.getAttribute("data-agy-orig-aria-label") || btn.getAttribute("aria-label") || "";
        var m = aria.match(/current:\s*(.+)$/i);
        if (m && m[1] && m[1].trim()) {
          lastKnownModelName = m[1].trim();
          return lastKnownModelName;
        }
        var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
        if (txt && txt.length < 60) {
          lastKnownModelName = txt;
          return lastKnownModelName;
        }
      }
    } catch (e) {}
    return lastKnownModelName;
  }

  function getModelPrefix() {
    return "";
  }

  function formatZhDuration(durStr) {
    if (!durStr) return "";
    var s = durStr.trim();
    s = s.replace(/(\d+(?:\.\d+)?)\s*ms\b/gi, "$1 毫秒");
    s = s.replace(/(\d+)\s*d\b/gi, "$1 天");
    s = s.replace(/(\d+)\s*h\b/gi, "$1 小时");
    s = s.replace(/(\d+)\s*m\b/gi, "$1 分钟");
    s = s.replace(/(\d+(?:\.\d+)?)\s*s\b/gi, "$1 秒");
    return s;
  }

  function translateActionPhrase(phrase) {
    if (!phrase) return phrase;
    var p = phrase.trim();
    if (ZH_EXACT[p]) return ZH_EXACT[p];
    var m = p.match(/^([A-Z][a-z]+ing)\s+(.+)$/);
    if (m && VERB_PREFIX_MAP[m[1]]) {
      var rest = ZH_EXACT[m[2]] || m[2];
      return VERB_PREFIX_MAP[m[1]] + " " + rest;
    }
    var mLower = p.match(/^([a-z]+ing)\s+(.+)$/);
    if (mLower) {
      var cap = mLower[1].charAt(0).toUpperCase() + mLower[1].slice(1);
      if (VERB_PREFIX_MAP[cap]) {
        var restL = ZH_EXACT[mLower[2]] || mLower[2];
        return VERB_PREFIX_MAP[cap] + " " + restL;
      }
    }
    return p;
  }

  window.__agyTranslateZhRegex = function (core, leading, trailing) {
    var m;

    // 1. Permission Dialog Titles & Options
    m = core.match(/^(?:Allow|Разрешить)\s+(.+)\?$/i);
    if (m) return leading + "是否允许" + translateActionPhrase(m[1]) + "？" + trailing;

    m = core.match(/^(?:Save rule to always allow|Сохранить правило и всегда разрешать)\s+(.+)\?$/i);
    if (m) return leading + "保存规则并始终允许" + translateActionPhrase(m[1]) + "？" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]\s+in this conversation$/i);
    if (m) return leading + "允许，并在当前会话中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]\s+in this workspace$/i);
    if (m) return leading + "允许，并在当前工作区中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]\s+in this project$/i);
    if (m) return leading + "允许，并在当前项目中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]\s+when not in a project$/i);
    if (m) return leading + "允许，并在非项目环境中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]\s+globally$/i);
    if (m) return leading + "允许，并全局始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*and always allow\s+['"«»“”](.+)['"«»“”]$/i);
    if (m) return leading + "始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]\s+in this conversation$/i);
    if (m) return leading + "保存规则：在当前会话中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]\s+in this workspace$/i);
    if (m) return leading + "保存规则：在当前工作区中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]\s+in this project$/i);
    if (m) return leading + "保存规则：在当前项目中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]\s+when not in a project$/i);
    if (m) return leading + "保存规则：在非项目环境中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]\s+globally$/i);
    if (m) return leading + "保存规则：全局始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Yes,\s*save rule for\s+['"«»“”](.+)['"«»“”]$/i);
    if (m) return leading + "保存规则：始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Да,\s*и всегда разрешать\s+[«"'](.+)[»"']\s+в этом диалоге$/i);
    if (m) return leading + "允许，并在当前会话中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Да,\s*и всегда разрешать\s+[«"'](.+)[»"']\s+в этом рабочем пространстве$/i);
    if (m) return leading + "允许，并在当前工作区中始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Да,\s*и всегда разрешать\s+[«"'](.+)[»"']\s+глобально$/i);
    if (m) return leading + "允许，并全局始终允许“" + m[1] + "”" + trailing;

    m = core.match(/^Да,\s*и всегда разрешать\s+[«"'](.+)[»"']$/i);
    if (m) return leading + "始终允许“" + m[1] + "”" + trailing;

    if (/^No\s*\(tell the agent what to do instead\)$/i.test(core)) {
      return leading + "拒绝（指示 Agent 执行其他操作）" + trailing;
    }

    // 2. Worked for / Thought for / Relative Timestamps with Model Prefix
    m = core.match(/^(?:Worked for|Работал)\s+(.+)$/i);
    if (m) {
      return leading + getModelPrefix() + "用时 " + formatZhDuration(m[1]) + trailing;
    }

    m = core.match(/^(?:Stopped after|Остановлено через)\s+(.+)$/i);
    if (m) {
      return leading + getModelPrefix() + formatZhDuration(m[1]) + "后停止" + trailing;
    }

    m = core.match(/^(?:Thought for|Размышлял|Thinking for|Размышляет|Размышление\s*[—–-])\s*(\d+(?:\.\d+)?)\s*(?:s|с|c|сек)?\.?$/i);
    if (m) {
      return leading + getModelPrefix() + "思考了 " + m[1] + " 秒" + trailing;
    }
    m = core.match(/^Размышление\s*[—–-]\s*(.+)$/i);
    if (m) {
      return leading + getModelPrefix() + "思考过程 · " + m[1] + trailing;
    }

    if (/^(?:just now|now)$/i.test(core)) {
      return leading + getModelPrefix() + "刚刚" + trailing;
    }

    m = core.match(/^(\d+)\s*(s|m|h|d|w|mo|y)\s+ago$/i);
    if (m) {
      var unitMap = { s: "秒", m: "分钟", h: "小时", d: "天", w: "周", mo: "个月", y: "年" };
      var u = unitMap[m[2].toLowerCase()] || m[2];
      return leading + getModelPrefix() + m[1] + " " + u + "前" + trailing;
    }

    // 3. Dynamic Progressive Verb Phrases (Chat Tool Step Cards)
    m = core.match(/^([A-Z][a-z]+ing)\s+(.+)$/);
    if (m && VERB_PREFIX_MAP[m[1]]) {
      var restObj = ZH_EXACT[m[2]] || m[2];
      return leading + VERB_PREFIX_MAP[m[1]] + " " + restObj + trailing;
    }

    m = core.match(/^([A-Z][a-z]+ed|Ran|Read|Wrote|Built)\s+(.+)$/);
    if (m && PAST_VERB_MAP[m[1]]) {
      var restPast = ZH_EXACT[m[2]] || m[2];
      return leading + PAST_VERB_MAP[m[1]] + " " + restPast + trailing;
    }

    m = core.match(/^(?:Fetch|Fetching)\s+(.+)$/i);
    if (m) return leading + "获取 " + m[1] + trailing;

    m = core.match(/^Waiting for user input\.{0,3}$/i);
    if (m) return leading + "等待用户输入…" + trailing;

    // 4. Custom Panels Dynamic Strings (Customizations, Tools, MCP, Providers)
    m = core.match(/^(?:Skills|Навыки)\s*\((\d+)\)$/);
    if (m) return leading + "技能 (" + m[1] + ")" + trailing;

    m = core.match(/^(?:Rules & Instructions|Инструкции)\s*\((\d+)\)$/);
    if (m) return leading + "规则与指令 (" + m[1] + ")" + trailing;

    m = core.match(/^(?:Subagents|Субагенты)\s*\((\d+)\)$/);
    if (m) return leading + "子代理 (" + m[1] + ")" + trailing;

    m = core.match(/^(?:Plugins|Плагины)\s*\((\d+)\)$/);
    if (m) return leading + "插件 (" + m[1] + ")" + trailing;

    m = core.match(/^(?:Installed|Установлено)\s+([0-9][0-9A-Za-z._+-]*)$/);
    if (m) return leading + "已安装 " + m[1] + trailing;

    m = core.match(/^(?:Available|Доступно)\s+([0-9][0-9A-Za-z._+-]*)$/);
    if (m) return leading + "可用版本 " + m[1] + trailing;

    m = core.match(/^(?:Update available:|Доступно обновление:)\s*v?([^\s(]+)\s*\((?:current|текущая)\s*v?([^)]+)\)$/i);
    if (m) return leading + "发现新版本：v" + m[1] + "（当前 v" + m[2] + "）" + trailing;

    m = core.match(/^v?([0-9.]+)\s*(?:is the latest version\.|— актуальная версия\.)$/i);
    if (m) return leading + "当前已是最新版本 (v" + m[1] + ")。" + trailing;

    m = core.match(/^(?:Downloading…|Скачивание…)\s*(\d+%)$/);
    if (m) return leading + "正在下载… " + m[1] + trailing;

    m = core.match(/^(?:Components in this stage:|Компонентов на этом этапе:)\s*(\d+)$/);
    if (m) return leading + "当前阶段组件数：" + m[1] + trailing;

    m = core.match(/^(?:Loaded models:|Загружено моделей:)\s*(\d+)$/);
    if (m) return leading + "已加载模型数：" + m[1] + trailing;

    m = core.match(/^(?:Packages:|Пакетов:)\s*(\d+)\s*\|\s*(?:Installed:|Установлено:)\s*(\d+)(.*)$/);
    if (m) return leading + "软件包：" + m[1] + " | 已安装：" + m[2] + m[3] + trailing;

    m = core.match(/^(?:Packages to upgrade:|К обновлению:)\s*(\d+)$/);
    if (m) return leading + "可升级软件包：" + m[1] + trailing;

    m = core.match(/^(\d+)\s*(?:servers?|сервер|сервера|серверов)$/i);
    if (m) return leading + m[1] + " 个服务器" + trailing;

    m = core.match(/^(\d+)\s*MCP\s*(?:servers?|сервер|сервера|серверов)\s*(?:installed|установлен|установлено)?$/i);
    if (m) return leading + "已配置 " + m[1] + " 个 MCP 服务器" + trailing;

    m = core.match(/^Turn:\s*(.+)$/i);
    if (m) return leading + "本轮：" + m[1] + trailing;

    m = core.match(/^Tot:\s*(.+)$/i);
    if (m) return leading + "总计：" + m[1] + trailing;

    // 4b. Updater, Backup & Restore, Smart Marketplace V3 Dynamic Strings
    m = core.match(/^Update\s+v?([^\s]+)\s+ready$/i);
    if (m) return leading + "新版本 v" + m[1] + " 已就绪" + trailing;

    m = core.match(/^Update\s+v?([^\s]+)\s+is downloaded and ready to install\.$/i);
    if (m) return leading + "版本 v" + m[1] + " 已下载完成，随时可以安装。" + trailing;

    m = core.match(/^Downloading update\s+v?([^\s]+)\s+in background(?:\.\.\.|…)?$/i);
    if (m) return leading + "正在后台下载更新 v" + m[1] + "…" + trailing;

    m = core.match(/^Conversations & Artifacts\s*\(([^)]+)\)$/i);
    if (m) return leading + "对话记录与产物 (" + m[1] + ")" + trailing;

    m = core.match(/^Skills, Rules & Plugins\s*\(([^)]+)\)$/i);
    if (m) return leading + "技能、规则与插件 (" + m[1] + ")" + trailing;

    m = core.match(/^Projects & Settings\s*\(([^)]+)\)$/i);
    if (m) return leading + "项目与设置 (" + m[1] + ")" + trailing;

    m = core.match(/^Selected:\s*(.+?)\s+uncompressed\s*\((\d+)\s+files?\)\s*·\s*compressed into \.zip on save\.$/i);
    if (m) return leading + "已选：" + m[1] + "（共 " + m[2] + " 个文件）· 保存时将自动打包为 .zip。" + trailing;

    m = core.match(/^See all\s*\((\d+)\)$/i);
    if (m) return leading + "查看全部 (" + m[1] + ")" + trailing;

    if (/^Native ARM64 plugins engineered for Android:/i.test(core)) {
      return leading + "专为 Android 打造的原生 ARM64 插件：支持 3D/视频创作、二进制分析、安全检测、游戏开发、本地 GitHub MCP、无头浏览器与 Shizuku。" + trailing;
    }

    m = core.match(/^(\d+)\s+herramientas MCP nativas en Rust ARM64/i);
    if (m) return leading + "内置 " + m[1] + " 个原生 ARM64 Rust MCP 工具（含视频渲染与媒体处理）。" + trailing;

    if (/^Remotion\s+[\d.]+.*(?:video|React|Rust|ARM64)/i.test(core)) {
      return leading + "基于 Remotion 与 React 的原生 ARM64 视频制作插件，支持代码化渲染视频。" + trailing;
    }

    if (/^ARTEX\b/i.test(core) && /(?:AppSec|Blue-Team|SQLite|seguridad|defensa)/i.test(core)) {
      return leading + "ARTEX 双图应用安全审计与蓝队防御套件（Rust + SQLite 原生 ARM64）。" + trailing;
    }

    if (/^Unity\s+\d+.*(?:Studio|CLI|Android|ARM64)/i.test(core)) {
      return leading + "Unity 移动开发套件与官方命令行工具（原生 ARM64 适配）。" + trailing;
    }

    if (/^(?:Motor|Estudio|Studio).*(?:2D\/3D|Rust|juegos|game)/i.test(core)) {
      return leading + "原生 ARM64 Rust 2D/3D 游戏开发工具套件。" + trailing;
    }

    if (/^Puente\s+ADB|^Persistent ADB/i.test(core)) {
      return leading + "Android 本机持久化 ADB 与 Shizuku 调试桥接插件。" + trailing;
    }

    
    // 5. Additional patterns from agy_i18n.js (lines 50-217)
    m = core.match(/^Are you sure you want to delete (.+)\?$/i);
    if (m) return leading + "确定要删除“" + m[1] + "”吗？" + trailing;

    m = core.match(/^Canceled edit to (.+)$/i);
    if (m) return leading + "已取消对文件 " + m[1] + " 的修改" + trailing;

    m = core.match(/^(\d+)\s+results?$/i);
    if (m) return leading + m[1] + " 个结果" + trailing;

    m = core.match(/^\(([\d\s.,]+)\s+tokens?\)\s*(.*)$/i);
    if (m) return leading + "(" + m[1] + " 词元)" + (m[2] ? " " + m[2] : "") + trailing;

    m = core.match(/^(\d+)\s+files?\s+changed$/i);
    if (m) return leading + "已修改 " + m[1] + " 个文件" + trailing;

    m = core.match(/^(\d+)\s+tasks?\s+running$/i);
    if (m) return leading + "正在运行 " + m[1] + " 个任务" + trailing;

    m = core.match(/^(\d+)\s+tools?\s+enabled$/i);
    if (m) return leading + "已启用 " + m[1] + " 个工具" + trailing;

    m = core.match(/^(\d+)\s+tools?\s+disabled$/i);
    if (m) return leading + "已禁用 " + m[1] + " 个工具" + trailing;

    m = core.match(/^Auth code for (.+)$/i);
    if (m) return leading + m[1] + " 的授权码" + trailing;

    m = core.match(/^(Disable|Enable)\s+(.+)\s+tool for\s+(.+)$/i);
    if (m) return leading + "为 " + m[3] + (m[1].toLowerCase() === "disable" ? " 禁用 " : " 启用 ") + m[2] + " 工具" + trailing;

    m = core.match(/^Run\s+export\s+PATH=(.+)$/);
    if (m) return leading + "执行 PATH=" + m[1] + trailing;

    m = core.match(/^Run\s+(.+)$/);
    if (m) return leading + "运行 " + m[1] + trailing;

    m = core.match(/^(.+)\s+finished$/i);
    if (m) return leading + "已完成：" + m[1] + trailing;

    m = core.match(/^Manage\s+(.+)\s+app settings\.$/i);
    if (m) return leading + "管理 " + m[1] + " 应用设置。" + trailing;

    m = core.match(/^([\d.,]+)%\s+of the customization budget is available\.$/i);
    if (m) return leading + "剩余 " + m[1] + "% 的自定义扩展上下文配额可用。" + trailing;

    m = core.match(/^Send feedback as\s+(.+)$/i);
    if (m) return leading + "以 " + m[1] + " 身份发送反馈" + trailing;

    m = core.match(/^Your Plan:\s+(.+)$/i);
    if (m) return leading + "当前套餐：" + m[1] + trailing;

    m = core.match(/^When toggled on,\s+(.+)\s+collects usage data to help Google enhance performance and features\.$/i);
    if (m) return leading + "开启后，" + m[1] + " 会收集使用数据以帮助 Google 改进性能与功能。" + trailing;

    m = core.match(/^Receive product updates, tips, and promotions from Google\s+(.+)\s+via email\.$/i);
    if (m) return leading + "通过电子邮件接收来自 Google " + m[1] + " 的产品更新、技巧与优惠信息。" + trailing;

    m = core.match(/^Sign in to use\s+(.+)!$/i);
    if (m) return leading + "请登录以使用 " + m[1] + "！" + trailing;

    m = core.match(/^Available AI Credits:\s+(.+)$/i);
    if (m) return leading + "可用 AI 额度：" + m[1] + trailing;

    m = core.match(/^Show\s+(\d+)\s+breakdowns?$/i);
    if (m) return leading + "显示明细 (" + m[1] + ")" + trailing;

    m = core.match(/^No MCP servers found for\s+"(.+)"$/i);
    if (m) return leading + "未找到与“" + m[1] + "”匹配的 MCP 服务器" + trailing;

    m = core.match(/^Build with\s+(.+)\s+Plugins$/i);
    if (m) return leading + "使用 " + m[1] + " 插件构建" + trailing;

    var zhQuotaDur = function (v) {
      return v
        .replace(/(\d+)\s+days?/gi, "$1 天")
        .replace(/(\d+)\s+hours?/gi, "$1 小时")
        .replace(/(\d+)\s+minutes?/gi, "$1 分钟")
        .replace(/[.,]\s*$/, "")
        .replace(/\s+/g, " ")
        .trim();
    };

    m = core.match(/^You have hit your weekly limit, it refreshes in (.+?)\. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier\.?$/i);
    if (m) return leading + "本周配额已用尽，将在 " + zhQuotaDur(m[1]) + " 后重置。若使用付费套餐，期间可使用 AI 额度或升级至更高套餐。" + trailing;

    m = core.match(/^You have hit your weekly limit, the (?:5-hour|five-hour) limit does not currently apply\. Your weekly limit will fully refresh in (.+?)\.?$/i);
    if (m) return leading + "本周配额已用尽（5 小时配额当前不适用），将在 " + zhQuotaDur(m[1]) + " 后完全重置。" + trailing;

    m = core.match(/^If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier\.?$/i);
    if (m) return leading + "若使用支持的付费套餐，期间可使用 AI 额度或升级至更高套餐。" + trailing;

    m = core.match(/^You have hit your weekly limit, the (?:5-hour|five-hour) limit does not currently apply\.?$/i);
    if (m) return leading + "本周配额已用尽，5 小时配额当前不适用。" + trailing;

    m = core.match(/^You have hit your (weekly|5-hour|five-hour) limit, it refreshes in (.+?)\.?$/i);
    if (m) return leading + (m[1].toLowerCase() === "weekly" ? "本周配额已用尽，将在 " : "5 小时配额已用尽，将在 ") + zhQuotaDur(m[2]) + " 后重置。" + trailing;

    m = core.match(/^You have used some of your weekly limit, it will fully refresh in (.+)\.$/i);
    if (m) return leading + "已使用部分本周配额，将在 " + zhQuotaDur(m[1]) + " 后完全重置。" + trailing;

    m = core.match(/^Your weekly limit will fully refresh in (.+)\.$/i);
    if (m) return leading + "本周配额将在 " + zhQuotaDur(m[1]) + " 后完全重置。" + trailing;

    m = core.match(/^You have used some of your (?:5-hour|five hour) limit, it will fully refresh in (.+)\.$/i);
    if (m) return leading + "已使用部分 5 小时配额，将在 " + zhQuotaDur(m[1]) + " 后完全重置。" + trailing;

    if (core.indexOf("Opus 4.5 and Sonnet 4.5 are available on paid Pro and Ultra plans") >= 0 ||
        core.indexOf("Opus 5.5 and Sonnet 5.5 are available on paid Pro and Ultra plans") >= 0) {
      return leading + "付费 Pro 与 Ultra 套餐可使用高级第三方模型。当前套餐的第三方模型访问权限即将调整。" + trailing;
    }

    m = core.match(/^Third-party model access will no longer be available on your current plan starting on (.+)\.$/i);
    if (m) return leading + "自 " + m[1] + " 起，你当前的套餐将不再提供内置第三方模型访问。" + trailing;

    if (core.indexOf("Prototype, build & run modern apps users love with Firebase") === 0) {
      return leading + "使用 Firebase 后端服务、AI 与工具快速设计、构建和运行现代应用。" + trailing;
    }
    if (core.indexOf("Reliable automation, in-depth debugging, and performance analysis in Chrome") === 0) {
      return leading + "通过 Chrome DevTools 在 Chrome 中进行可靠的自动化操作、深度调试与性能分析。" + trailing;
    }
    if (core.indexOf("Skills providing tailored instructions for happy path Dart and Flutter development") === 0) {
      return leading + "提供针对 Dart 与 Flutter 开发的最佳实践指令与技能集。" + trailing;
    }
    if (core.indexOf("Build and prototype location-aware applications with Google Maps Platform") === 0) {
      return leading + "使用 Google Maps Platform 构建和设计基于位置的应用。" + trailing;
    }
    if (core.indexOf("Specialized suite of skills for data engineers and database practitioners") === 0) {
      return leading + "面向数据工程师与数据库开发者的专用技能套件。" + trailing;
    }
    if (core.indexOf("Build applications with the Gemini Interactions API and Live API") === 0) {
      return leading + "使用 Gemini Interactions API 与 Live API 构建多模态实时应用。" + trailing;
    }
    if (core.indexOf("Search and retrieve official documentation across Google Cloud, Gemini, Android") === 0) {
      return leading + "检索 Google Cloud、Gemini、Android 等 Google 开发者官方技术文档。" + trailing;
    }
    if (core.indexOf("# Antigravity Android Agent Rules & Environment Guidelines") === 0) {
      return leading + "# Antigravity Android Agent 环境规则与开发指南（默认使用简体中文交流）…" + trailing;
    }
    if (core.indexOf("Reflect on recent successes or corrections to capture reusable skills") === 0) {
      return leading + "总结近期的成功经验与修正记录，提炼为可复用的技能与规则。" + trailing;
    }
    if (core.indexOf("How to manage and create plugins") === 0) {
      return leading + "创建与管理插件扩展包（整合技能、子代理、规则、MCP 服务器与钩子）。" + trailing;
    }
    if (core.indexOf("Checks whether the uv Python package manager is installed") === 0) {
      return leading + "检查是否已安装 Python 包管理器 uv，并在需要时自动安装配置到 PATH。" + trailing;
    }
    if (core.indexOf("Distills a completed user workflow or interaction into a reusable") === 0) {
      return leading + "将已完成的工作流或交互过程提炼为可复用的 Agent 技能。" + trailing;
    }
    if (core.indexOf("MANDATORY specialist subagent for Cloud Firestore Security Rules") === 0) {
      return leading + "用于编写与验证 Cloud Firestore 安全规则的专用子代理。" + trailing;
    }
    if (core.indexOf("Expert at reviewing Flutter code for accessibility") === 0) {
      return leading + "专注于审查 Flutter 代码无障碍体验 (Accessibility) 的专家子代理。" + trailing;
    }

    return null;
  };

  window.__agyZhTranslate = function (value) {
    if (typeof value !== "string" || !value) return null;
    var leading = value.match(/^\s*/)[0];
    var trailing = value.match(/\s*$/)[0];
    var core = value.slice(leading.length, value.length - trailing.length);
    if (!core) return null;
    var normalized = core.replace(/\s+/g, " ");
    if (Object.prototype.hasOwnProperty.call(ZH_EXACT, core)) return leading + ZH_EXACT[core] + trailing;
    if (Object.prototype.hasOwnProperty.call(ZH_EXACT, normalized)) return leading + ZH_EXACT[normalized] + trailing;
    if (typeof window.__agyTranslateZhRegex === "function") {
      var reg = window.__agyTranslateZhRegex(normalized, leading, trailing);
      if (reg) return reg;
    }
    return null;
  };

  /* --------------------------------------------------------------------------
   * Scroll Frame-Rate Protection (120Hz Smoothness + Battery Saving)
   * Pauses non-essential DOM observer work while touch-scrolling is active.
   * -------------------------------------------------------------------------- */
  var scrollIdleTimer = 0;
  var lastTouchMoveAt = 0;
  window.__agyScrollingActive = false;
  function markScrolling() {
    window.__agyScrollingActive = true;
    if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(function () {
      window.__agyScrollingActive = false;
      try { window.dispatchEvent(new Event("agy:scroll-end")); } catch (e) {}
    }, 140);
  }
  window.addEventListener("touchmove", function () {
    lastTouchMoveAt = Date.now();
    markScrolling();
  }, { passive: true, capture: true });
  window.addEventListener("scroll", function () {
    if (Date.now() - lastTouchMoveAt < 350) {
      markScrolling();
    }
  }, { passive: true, capture: true });

  /* --------------------------------------------------------------------------
   * Double-Tap / Double-Click Quick Copy on Yellow Inline <code>
   * -------------------------------------------------------------------------- */
  var toastEl = null;
  var toastTimer = 0;
  function showCopyToast(text) {
    try {
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.setAttribute("data-agy-no-translate", "1");
        toastEl.style.cssText =
          "position:fixed;left:50%;bottom:calc(82px + env(safe-area-inset-bottom, 0px));" +
          "transform:translateX(-50%) translateY(6px) scale(0.96);" +
          "background:var(--popover, #18181c);" +
          "color:var(--popover-foreground, #f4f4f5);" +
          "border:1px solid var(--border, rgba(127,127,127,0.22));" +
          "backdrop-filter:none;-webkit-backdrop-filter:none;" +
          "box-shadow:0 10px 28px rgba(0,0,0,0.24);" +
          "padding:7px 12px;border-radius:12px;font-size:12.5px;line-height:1.3;" +
          "z-index:2147483647;pointer-events:none;opacity:0;" +
          "transition:opacity 0.16s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);" +
          "max-width:86vw;display:inline-flex;align-items:center;gap:7px;";
        (document.body || document.documentElement).appendChild(toastEl);
      }
      var preview = text.replace(/\s+/g, " ").trim();
      if (preview.length > 26) preview = preview.slice(0, 26) + "…";
      var lang = "zh";
      try { lang = (window.__agyI18n && window.__agyI18n.getLanguage()) || document.documentElement.getAttribute("data-agy-language") || "zh"; } catch (e) {}
      var label = lang === "zh" ? "已复制" : "Copied";
      var safePreview = String(preview || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      toastEl.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--primary, #0b84ff);flex-shrink:0"><path d="M20 6L9 17l-5-5"/></svg>' +
        '<span style="font-weight:600;flex-shrink:0">' + label + '</span>' +
        '<code style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--muted-foreground, #9ca3af);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:52vw;background:transparent;padding:0;margin:0">' + safePreview + '</code>';
      requestAnimationFrame(function () {
        if (!toastEl) return;
        toastEl.style.opacity = "1";
        toastEl.style.transform = "translateX(-50%) translateY(0) scale(1)";
      });
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        if (!toastEl) return;
        toastEl.style.opacity = "0";
        toastEl.style.transform = "translateX(-50%) translateY(6px) scale(0.96)";
      }, 1400);
    } catch (e) {}
  }

  function copyTextToClipboard(str) {
    if (!str) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(str).catch(function () {
          fallbackCopy(str);
        });
        return true;
      }
    } catch (e) {}
    return fallbackCopy(str);
  }

  function fallbackCopy(str) {
    try {
      var ta = document.createElement("textarea");
      ta.value = str;
      ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function findInlineCodeTarget(target) {
    if (!target || !target.closest) return null;
    var code = target.closest("code");
    if (!code) return null;
    if (code.closest("pre, .monaco-editor, .xterm, textarea, input, [contenteditable='true']")) return null;
    return code;
  }

  function triggerInlineCodeCopy(codeEl) {
    if (!codeEl) return;
    var txt = (codeEl.textContent || "").trim();
    if (!txt) return;
    copyTextToClipboard(txt);
    try {
      var sel = window.getSelection && window.getSelection();
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
    } catch (e) {}
    var prevShadow = codeEl.style.boxShadow;
    var prevBg = codeEl.style.backgroundColor;
    var prevRadius = codeEl.style.borderRadius;
    var prevTransition = codeEl.style.transition;
    codeEl.style.transition = "background-color 0.16s ease, box-shadow 0.16s ease";
    if (!prevRadius) codeEl.style.borderRadius = "5px";
    codeEl.style.boxShadow = "0 0 0 1px color-mix(in srgb, var(--primary, #0b84ff) 55%, transparent)";
    codeEl.style.backgroundColor = "color-mix(in srgb, var(--primary, #0b84ff) 16%, transparent)";
    setTimeout(function () {
      codeEl.style.boxShadow = prevShadow;
      codeEl.style.backgroundColor = prevBg;
      setTimeout(function () {
        codeEl.style.borderRadius = prevRadius;
        codeEl.style.transition = prevTransition;
      }, 170);
    }, 300);
    showCopyToast(txt);
  }

  var lastTouchCopyAt = 0;

  document.addEventListener("dblclick", function (ev) {
    if (Date.now() - lastTouchCopyAt < 650) return;
    var codeEl = findInlineCodeTarget(ev.target);
    if (!codeEl) return;
    ev.preventDefault();
    ev.stopPropagation();
    triggerInlineCodeCopy(codeEl);
  }, true);

  var lastTapCode = null;
  var lastTapTime = 0;
  var activeCodeEl = null;
  var touchStartX = 0;
  var touchStartY = 0;
  var touchMoved = false;

  document.addEventListener("touchstart", function (ev) {
    if (!ev.touches || ev.touches.length !== 1) {
      activeCodeEl = null;
      touchMoved = true;
      return;
    }
    activeCodeEl = findInlineCodeTarget(ev.target);
    if (!activeCodeEl) {
      touchMoved = true;
      return;
    }
    touchMoved = false;
    touchStartX = ev.touches[0].clientX;
    touchStartY = ev.touches[0].clientY;
  }, { passive: true, capture: true });

  document.addEventListener("touchmove", function (ev) {
    if (!activeCodeEl || touchMoved || !ev.touches || ev.touches.length !== 1) return;
    var dx = Math.abs(ev.touches[0].clientX - touchStartX);
    var dy = Math.abs(ev.touches[0].clientY - touchStartY);
    if (dx > 18 || dy > 18) touchMoved = true;
  }, { passive: true, capture: true });

  document.addEventListener("touchend", function (ev) {
    var codeEl = activeCodeEl;
    activeCodeEl = null;
    if (touchMoved || !codeEl) return;
    var now = Date.now();
    if (lastTapCode === codeEl && (now - lastTapTime) < 330) {
      lastTapCode = null;
      lastTapTime = 0;
      lastTouchCopyAt = now;
      triggerInlineCodeCopy(codeEl);
    } else {
      lastTapCode = codeEl;
      lastTapTime = now;
    }
  }, { passive: true, capture: true });

  /* --------------------------------------------------------------------------
   * Translate native alert / confirm / prompt when language is "zh"
   * -------------------------------------------------------------------------- */
  function translateDialogMessage(msg) {
    if (typeof msg !== "string" || !msg) return msg;
    try {
      if (window.__agyI18n && window.__agyI18n.getLanguage() !== "zh") return msg;
    } catch (e) {}
    var s = msg.trim();
    if (ZH_EXACT[s]) return ZH_EXACT[s];
    var reg = window.__agyTranslateZhRegex(s, "", "");
    if (reg) return reg;
    var m = s.match(/^Delete\s+(.+)\?$/i) || s.match(/^Удалить\s+(.+)\?$/i);
    if (m) return "确定要删除 " + m[1] + " 吗？";
    return msg;
  }

  var origAlert = window.alert;
  var origConfirm = window.confirm;
  if (typeof origAlert === "function") {
    window.alert = function (msg) {
      return origAlert.call(window, translateDialogMessage(msg));
    };
  }
  if (typeof origConfirm === "function") {
    window.confirm = function (msg) {
      return origConfirm.call(window, translateDialogMessage(msg));
    };
  }

  /* --------------------------------------------------------------------------
   * Upstream Compatibility Wrappers (Back button, Shade Approve, STT, Sheets)
   * -------------------------------------------------------------------------- */
  function installUpstreamHooks() {
    // 1. Wrap window.__agyBack to recognize Chinese "返回" and root settings ("常规" + "外观")
    // unless the unified Pulse handler already handles all overlays & languages directly.
    if (typeof window.__agyBack === "function" && !window.__agyBack.__zhWrapped && !window.__agyBack.__pulseUnifiedBack) {
      var origBack = window.__agyBack;
      var wrappedBack = function () {
        if (window.__agyBack.__pulseUnifiedBack) {
          return origBack.apply(this, arguments);
        }
        try {
          if (window.__agyI18n && window.__agyI18n.getLanguage() === "zh") {
            var sheets = document.querySelectorAll("[data-testid='bottom-sheet']");
            var sheet = null;
            for (var si = sheets.length - 1; si >= 0; si--) {
              var cand = sheets[si];
              if (!cand.hidden && !cand.hasAttribute("data-closed") && !cand.hasAttribute("data-ending-style") &&
                  !(cand.closest && cand.closest("[hidden],[inert],[aria-hidden='true']"))) {
                sheet = cand;
                break;
              }
            }
            if (sheet) {
              var tx = (sheet.textContent || "").slice(0, 800);
              if (tx.indexOf("常规") >= 0 && tx.indexOf("外观") >= 0) {
                return origBack.apply(this, arguments);
              }
              var bs = sheet.querySelectorAll("button");
              for (var i = 0; i < bs.length; i++) {
                var t = (bs[i].textContent || "").trim();
                var al = (bs[i].getAttribute("aria-label") || "").trim();
                if (/(^|\s|chevron_left|arrow_back)返回$/.test(t) || /^返回$/.test(al)) {
                  bs[i].click();
                  return true;
                }
              }
            }
          }
        } catch (e) {}
        return origBack.apply(this, arguments);
      };
      wrappedBack.__zhWrapped = true;
      window.__agyBack = wrappedBack;
    }

    // 2. Wrap window.__agyOnShadeReply to recognize Chinese approval buttons
    if (typeof window.__agyOnShadeReply === "function" && !window.__agyOnShadeReply.__zhWrapped) {
      var origShade = window.__agyOnShadeReply;
      var wrappedShade = function (payload) {
        try {
          if (payload && (payload.type === "approve" || payload.text === "__AGY_APPROVE__")) {
            var btns = Array.from(document.querySelectorAll("button"));
            var zhApprove = btns.find(function (b) {
              if (!b.offsetParent) return false;
              var t = (b.textContent || "").trim();
              return /^(允许|仅允许本次执行|始终允许|运行|运行命令|执行|继续|接受|批准|提交)$/.test(t);
            });
            if (zhApprove) {
              zhApprove.click();
              return;
            }
          }
        } catch (e) {}
        return origShade.apply(this, arguments);
      };
      wrappedShade.__zhWrapped = true;
      window.__agyOnShadeReply = wrappedShade;
    }

    // 3. Wrap AgySTT.start so "auto" dictation language uses "zh-CN" in Chinese UI mode
    if (window.AgySTT && typeof window.AgySTT.start === "function" && !window.AgySTT.start.__zhWrapped) {
      var origSttStart = window.AgySTT.start;
      var wrappedSttStart = function (engine, lang) {
        try {
          var dcRaw = localStorage.getItem("agy_dictation") || localStorage.getItem("agyDictation");
          var dcCfg = dcRaw ? JSON.parse(dcRaw) : null;
          var prefLang = (dcCfg && dcCfg.lang) || "auto";
          var uiLang = document.documentElement.getAttribute("data-agy-language") || "zh";
          if (prefLang === "auto" && uiLang === "zh") {
            lang = "zh-CN";
          }
        } catch (e) {}
        return origSttStart.call(this, engine, lang);
      };
      wrappedSttStart.__zhWrapped = true;
      window.AgySTT.start = wrappedSttStart;
    }
  }


  /* --------------------------------------------------------------------------
   * Thinking Block Fallback Localization (via native /__agy_translate proxy)
   * Primary Chinese thinking & dispatch rules are synced natively by AgyLang.
   * -------------------------------------------------------------------------- */
  var THINKING_PHRASES = {
    "Initial hypothesis:": "初步假设：",
    "Hypothesis:": "分析假设：",
    "Thinking Process:": "思考推理过程：",
    "Thought Process:": "思考推理过程：",
    "User intent:": "用户意图：",
    "The user is asking for": "用户希望实现：",
    "The user wants to": "用户想要：",
    "Let's check": "我们先检查",
    "Let's analyze": "分析如下：",
    "First step:": "第一步：",
    "Next step:": "下一步：",
    "Key constraints:": "核心约束：",
    "Plan:": "执行方案："
  };

  function translateThinkingText(txt) {
    if (!txt) return txt;
    var res = txt;
    for (var k in THINKING_PHRASES) {
      if (res.indexOf(k) >= 0) {
        res = res.split(k).join(THINKING_PHRASES[k]);
      }
    }
    return res;
  }

  var THINK_BLOCK_SEL = "p, li, h1, h2, h3, h4, blockquote";
  var THINK_TRIGGER_SEL = "[data-testid='thinking-collapsible-trigger']";
  var THINK_LABEL_RE = /^(?:Thought\s+(?:for\s+\d+|Process)|Thinking(?:\.{3}|…)?|思考了\s*\d+|思考过程|思考中)/i;
  var GT_CACHE_MAX = 300;
  var gtCache = Object.create(null);
  var gtCacheKeys = [];
  var gtBackoffUntil = 0;
  var thBlockState = typeof WeakMap === "function" ? new WeakMap() : null;

  function isThinkingTrigger(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.getAttribute("data-testid") === "thinking-collapsible-trigger") return true;
    if (el.tagName !== "BUTTON" || !el.hasAttribute("aria-expanded")) return false;
    var aria = (el.getAttribute("aria-label") || "").trim();
    if (aria && THINK_LABEL_RE.test(aria)) return true;
    var txt = (el.textContent || "").trim();
    if (txt && txt.length <= 48 && THINK_LABEL_RE.test(txt)) return true;
    return false;
  }

  function getThinkingBox(trig) {
    if (!trig) return null;
    var p = trig.parentElement;
    if (!p) return null;
    // When l2 renders a `trailing` slot, button is wrapped in `<div class="flex min-w-0 items-center">`
    if (p.parentElement && p.classList && p.classList.contains("flex") &&
        !p.querySelector(".cursor-edit, [data-testid='thinking-content'], .border-l.border-border, .bleed-contain")) {
      return p.parentElement;
    }
    return p;
  }

  function getThinkingContentRoot(trig, box) {
    if (!box) return null;
    var r = box.querySelector(".cursor-edit, [data-testid='thinking-content']");
    if (r && (!trig || !r.contains(trig))) return r;
    r = box.querySelector(".border-l.border-border");
    if (r && (!trig || !r.contains(trig))) return r;
    var panel = box.querySelector(".bleed-contain, .overflow-y-auto");
    if (panel && (!trig || !panel.contains(trig))) return panel;
    return null;
  }

  function findExpandedThinkingTriggers() {
    var btns = document.querySelectorAll("button[aria-expanded='true'], " + THINK_TRIGGER_SEL + "[aria-expanded='true']");
    var out = [];
    for (var i = 0; i < btns.length; i++) {
      if (isThinkingTrigger(btns[i])) out.push(btns[i]);
    }
    return out;
  }

  function gtCacheGet(key) {
    return Object.prototype.hasOwnProperty.call(gtCache, key) ? gtCache[key] : null;
  }
  function gtCacheSet(key, val) {
    if (!Object.prototype.hasOwnProperty.call(gtCache, key)) {
      gtCacheKeys.push(key);
      if (gtCacheKeys.length > GT_CACHE_MAX) {
        var oldest = gtCacheKeys.shift();
        if (oldest !== undefined) delete gtCache[oldest];
      }
    }
    gtCache[key] = val;
  }

  function cloneAtomOrInline(node, atoms, plainParts) {
    if (!node) return "";
    if (node.nodeType === 3) {
      var txt = node.nodeValue || "";
      plainParts.push(txt);
      return txt;
    }
    if (node.nodeType !== 1) return "";
    var tag = node.tagName;
    if (tag === "CODE" || tag === "PRE" || tag === "KBD" || tag === "SVG" ||
        (tag === "A" && node.querySelector && node.querySelector("code, svg")) ||
        (node.classList && node.classList.contains("katex"))) {
      var idx = atoms.length;
      atoms.push(node.cloneNode(true));
      return " [[A" + idx + "]] ";
    }
    if (tag === "BR") return "\n";
    var out = "";
    var kids = node.childNodes;
    for (var i = 0; i < kids.length; i++) {
      out += cloneAtomOrInline(kids[i], atoms, plainParts);
    }
    return out;
  }

  function extractBlockWithAtoms(el) {
    var atoms = [];
    var plainParts = [];
    var raw = cloneAtomOrInline(el, atoms, plainParts);
    var text = raw.replace(/[ \t\r\n]+/g, " ").trim();
    var plain = plainParts.join(" ").replace(/[ \t\r\n]+/g, " ").trim();
    return { text: text, plain: plain, atoms: atoms };
  }

  function snapshotChildNodes(el) {
    var list = [];
    if (!el || !el.childNodes) return list;
    for (var i = 0; i < el.childNodes.length; i++) {
      list.push(el.childNodes[i].cloneNode(true));
    }
    return list;
  }

  function needsEnglishTranslate(plain) {
    if (!plain) return false;
    var enWords = plain.match(/[A-Za-z]{2,}/g);
    if (!enWords || enWords.length < 2) return false;
    var enLen = 0;
    for (var i = 0; i < enWords.length; i++) enLen += enWords[i].length;
    var zhChars = plain.match(/[\u4e00-\u9fff]/g);
    var zhLen = zhChars ? zhChars.length : 0;
    return enLen >= 6 && (zhLen === 0 || enLen >= zhLen * 1.1);
  }

  function applyTranslatedNodes(el, translated, atoms) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var re = /\[\[\s*A\s*(\d+)\s*\]\]/gi;
    var lastIdx = 0;
    var m;
    while ((m = re.exec(translated)) !== null) {
      if (m.index > lastIdx) {
        var seg = translated.slice(lastIdx, m.index);
        if (seg) el.appendChild(document.createTextNode(seg));
      }
      var atomIdx = parseInt(m[1], 10);
      if (!isNaN(atomIdx) && atoms[atomIdx]) {
        el.appendChild(atoms[atomIdx].cloneNode(true));
      }
      lastIdx = re.lastIndex;
    }
    if (lastIdx < translated.length) {
      el.appendChild(document.createTextNode(translated.slice(lastIdx)));
    }
  }

  function renderBlockWithAtoms(el, translated, atoms, origNodes) {
    if (!el || !el.isConnected) return;
    if (thBlockState && !thBlockState.has(el)) {
      thBlockState.set(el, {
        origNodes: origNodes || snapshotChildNodes(el),
        translated: translated,
        atoms: atoms
      });
    } else if (thBlockState && thBlockState.has(el)) {
      var prev = thBlockState.get(el);
      prev.translated = translated;
      prev.atoms = atoms;
    }
    applyTranslatedNodes(el, translated, atoms);
    el.setAttribute("data-agy-gt-done", "1");
    el.setAttribute("data-agy-gt-translated", "1");
    el.setAttribute("data-agy-th-translated", "1");
  }

  function ensureThinkingToggle(trig, container) {
    if (!container || !container.isConnected) return;
    var root = getThinkingContentRoot(trig, container);
    if (!root) return;
    if (root.querySelector("[data-agy-th-toggle='1']")) return;
    var bar = document.createElement("div");
    bar.setAttribute("data-agy-no-translate", "1");
    bar.setAttribute("data-agy-th-toggle-wrap", "1");
    bar.style.cssText = "display:flex;justify-content:flex-end;margin:0 0 4px 0;";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("data-agy-th-toggle", "1");
    btn.setAttribute("data-agy-no-translate", "1");
    btn.textContent = "查看原文";
    btn.style.cssText =
      "font-size:11px;line-height:1.2;padding:2px 8px;border-radius:999px;" +
      "border:1px solid var(--border, rgba(127,127,127,0.28));" +
      "background:transparent;color:var(--muted-foreground, #8e8e93);cursor:pointer;";
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      ev.preventDefault();
      var mode = container.getAttribute("data-agy-th-mode") === "orig" ? "zh" : "orig";
      container.setAttribute("data-agy-th-mode", mode);
      btn.textContent = mode === "orig" ? "恢复中文" : "查看原文";
      var els = root.querySelectorAll("[data-agy-gt-translated='1']");
      for (var i = 0; i < els.length; i++) {
        var st = thBlockState && thBlockState.get(els[i]);
        if (!st) continue;
        if (mode === "orig") {
          while (els[i].firstChild) els[i].removeChild(els[i].firstChild);
          for (var k = 0; k < st.origNodes.length; k++) {
            els[i].appendChild(st.origNodes[k].cloneNode(true));
          }
        } else {
          applyTranslatedNodes(els[i], st.translated, st.atoms);
        }
      }
    });
    bar.appendChild(btn);
    root.insertBefore(bar, root.firstChild);
  }

  function parseGoogleTranslateResponse(data) {
    if (data && typeof data === "object" && !Array.isArray(data)) {
      if (data.ok && typeof data.text === "string" && data.text) return data.text;
      return null;
    }
    if (Array.isArray(data)) {
      if (typeof data[0] === "string") return data[0];
      if (Array.isArray(data[0])) {
        if (typeof data[0][0] === "string") return data[0][0];
        var joined = "";
        for (var i = 0; i < data[0].length; i++) {
          var part = data[0][i];
          if (Array.isArray(part) && typeof part[0] === "string") joined += part[0];
        }
        if (joined) return joined;
      }
    }
    return null;
  }

  function fetchGoogleTranslateChunk(texts) {
    if (!texts.length || Date.now() < gtBackoffUntil || typeof fetch !== "function") {
      return Promise.resolve(null);
    }
    var payload = "";
    if (texts.length === 1) {
      payload = texts[0];
    } else {
      var parts = [];
      for (var i = 0; i < texts.length; i++) {
        if (i > 0) parts.push("\n<<<P" + i + ">>>\n");
        parts.push(texts[i]);
      }
      payload = parts.join("");
    }

    var ac = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ac ? setTimeout(function () { try { ac.abort(); } catch (_) {} }, 8000) : null;
    var url = "/__agy_translate?sl=en&tl=zh-CN&q=" + encodeURIComponent(payload);

    return fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: ac ? ac.signal : undefined
    }).then(function (resp) {
      if (timer) clearTimeout(timer);
      if (!resp || !resp.ok) {
        if (resp && resp.status === 429) gtBackoffUntil = Date.now() + 15000;
        return null;
      }
      return resp.json();
    }).then(function (json) {
      var combined = parseGoogleTranslateResponse(json);
      if (!combined) return null;
      if (texts.length === 1) return [combined.trim()];
      var segs = new Array(texts.length);
      var markerRe = /\s*<<<P(\d+)>>>\s*/g;
      var last = 0;
      var curIdx = 0;
      var m;
      while ((m = markerRe.exec(combined)) !== null) {
        if (curIdx < texts.length) {
          segs[curIdx] = combined.slice(last, m.index).trim();
        }
        curIdx = parseInt(m[1], 10);
        last = markerRe.lastIndex;
      }
      if (curIdx < texts.length) {
        segs[curIdx] = combined.slice(last).trim();
      }
      return segs;
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return null;
    });
  }

  function collectPendingBlocks(trig, container) {
    var root = getThinkingContentRoot(trig, container);
    if (!root) return [];
    var nodes = root.querySelectorAll(THINK_BLOCK_SEL);
    var pending = [];
    var translatedAny = false;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest && el.closest("[data-agy-th-toggle-wrap='1'], pre, code")) continue;
      if (el.getAttribute("data-agy-gt-done") === "1") continue;
      if (el.tagName === "LI" && el.querySelector("p, li")) continue;
      var origNodes = snapshotChildNodes(el);
      var ext = extractBlockWithAtoms(el);
      if (!needsEnglishTranslate(ext.plain)) {
        el.setAttribute("data-agy-gt-done", "1");
        el.setAttribute("data-agy-th-translated", "1");
        continue;
      }
      var cached = gtCacheGet(ext.text);
      if (cached) {
        renderBlockWithAtoms(el, cached, ext.atoms, origNodes);
        translatedAny = true;
        continue;
      }
      pending.push({ el: el, text: ext.text, atoms: ext.atoms, origNodes: origNodes });
    }
    if (translatedAny) ensureThinkingToggle(trig, container);
    return pending;
  }

  function translateExpandedThinking(trig, container) {
    if (!container || !container.isConnected || container.__agyGtBusy) return;
    if (container.getAttribute("data-agy-th-mode") === "orig") return;
    var isZh = !window.__agyI18n || window.__agyI18n.getLanguage() === "zh";
    if (!isZh) return;
    var pending = collectPendingBlocks(trig, container);
    if (!pending.length) return;

    container.__agyGtBusy = true;
    var chunks = [];
    var cur = [];
    var curLen = 0;
    for (var i = 0; i < pending.length; i++) {
      var item = pending[i];
      if (cur.length && (cur.length >= 8 || curLen + item.text.length > 1050)) {
        chunks.push(cur);
        cur = [];
        curLen = 0;
      }
      cur.push(item);
      curLen += item.text.length;
    }
    if (cur.length) chunks.push(cur);

    var chain = Promise.resolve();
    var didTranslate = false;
    chunks.forEach(function (batch) {
      chain = chain.then(function () {
        if (!container.isConnected || container.getAttribute("data-agy-th-mode") === "orig") return;
        var texts = [];
        for (var j = 0; j < batch.length; j++) texts.push(batch[j].text);
        return fetchGoogleTranslateChunk(texts).then(function (outs) {
          if (container.getAttribute("data-agy-th-mode") === "orig") return;
          if (!outs) {
            // Offline fallback: apply light local phrase substitution without marking gt-done
            for (var f = 0; f < batch.length; f++) {
              var b = batch[f];
              if (!b.atoms.length && b.el && b.el.isConnected) {
                var quick = translateThinkingText(b.text);
                if (quick !== b.text) b.el.textContent = quick;
              }
            }
            return;
          }
          for (var j = 0; j < batch.length; j++) {
            var tr = outs[j];
            if (tr && typeof tr === "string") {
              gtCacheSet(batch[j].text, tr);
              renderBlockWithAtoms(batch[j].el, tr, batch[j].atoms, batch[j].origNodes);
              didTranslate = true;
            }
          }
          if (didTranslate) ensureThinkingToggle(trig, container);
        });
      });
    });

    chain.finally(function () {
      container.__agyGtBusy = false;
    });
  }

  function scheduleExpandedThinkingTranslate(trig, container, delayMs) {
    if (!container) return;
    if (container.__agyGtTimer) clearTimeout(container.__agyGtTimer);
    container.__agyGtTimer = setTimeout(function () {
      container.__agyGtTimer = null;
      if (trig && trig.isConnected && trig.getAttribute("aria-expanded") === "true") {
        translateExpandedThinking(trig, container);
      }
    }, delayMs || 80);
  }

  document.addEventListener("click", function (e) {
    var t = e && e.target;
    if (!t || !t.closest) return;
    var trig = t.closest("button[aria-expanded], " + THINK_TRIGGER_SEL);
    if (!trig || !isThinkingTrigger(trig)) return;
    var isZh = !window.__agyI18n || window.__agyI18n.getLanguage() === "zh";
    if (!isZh) return;
    var box = getThinkingBox(trig);
    if (!box) return;
    setTimeout(function () {
      if (!trig.isConnected || trig.getAttribute("aria-expanded") !== "true") return;
      box.setAttribute("data-agy-gt-user-open", "1");
      translateExpandedThinking(trig, box);
    }, 90);
  }, true);

  function monitorThinkingBlocks() {
    try {
      var triggers = findExpandedThinkingTriggers();
      for (var i = 0; i < triggers.length; i++) {
        var trig = triggers[i];
        var box = getThinkingBox(trig);
        if (!box || box.__agyGtBusy) continue;
        if (box.getAttribute("data-agy-th-mode") === "orig") continue;
        var root = getThinkingContentRoot(trig, box);
        if (!root) continue;
        var hasNew = false;
        var kids = root.querySelectorAll(THINK_BLOCK_SEL);
        for (var j = 0; j < kids.length; j++) {
          if (kids[j].closest && kids[j].closest("[data-agy-th-toggle-wrap='1'], pre, code")) continue;
          if (kids[j].getAttribute("data-agy-gt-done") !== "1" && !(kids[j].tagName === "LI" && kids[j].querySelector("p, li"))) {
            hasNew = true;
            break;
          }
        }
        if (hasNew) scheduleExpandedThinkingTranslate(trig, box, 260);
      }
    } catch (e) {}
  }

  var zhEnhanceDirty = true;
  var zhEnhanceTimer = 0;
  var zhEnhanceObsInstalled = false;
  function scheduleZhEnhance(delayMs) {
    if (document.hidden || zhEnhanceTimer) return;
    zhEnhanceTimer = setTimeout(function () {
      zhEnhanceTimer = 0;
      pollEnhancements();
    }, delayMs || 320);
  }
  function installZhEnhanceObserver() {
    if (zhEnhanceObsInstalled || !document.body || typeof MutationObserver !== "function") return;
    zhEnhanceObsInstalled = true;
    try {
      new MutationObserver(function (list) {
        if (document.hidden) return;
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          var t = m.target;
          if (t && t.nodeType === 1 && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "INPUT")) {
            continue;
          }
          if (m.type === "attributes") {
            if (m.attributeName === "aria-expanded") {
              zhEnhanceDirty = true;
              if (!window.__agyTypingActive) scheduleZhEnhance(200);
              return;
            }
            if (t && t.nodeType === 1 && t.classList && t.classList.contains("agy-compact-sheet")) {
              zhEnhanceDirty = true;
              if (!window.__agyTypingActive) scheduleZhEnhance(120);
              return;
            }
            continue;
          }
          if (!m.addedNodes || !m.addedNodes.length) continue;
          if (t && t.nodeType === 1 && t.closest && t.closest("[data-testid='agent-input-box'] [contenteditable='true']")) {
            continue;
          }
          zhEnhanceDirty = true;
          if (!window.__agyTypingActive) scheduleZhEnhance(320);
          return;
        }
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "aria-expanded"]
      });
    } catch (e) {}
  }

  // Event-driven enhancements & thinking monitor (no idle 1.2s timer churn)
  function pollEnhancements() {
    installZhEnhanceObserver();
    if (!window.__agyDashboardUiInstalled && typeof window.__agyLoadDashboardUi === "function") {
      window.__agyLoadDashboardUi();
    }
    if (!window.__agyErrorHintsInstalled && typeof window.__agyLoadErrorHints === "function") {
      window.__agyLoadErrorHints();
    }
    if (document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
    installUpstreamHooks();
    try {
      var prevModel = lastKnownModelName;
      var curModel = getCurrentModelName();
      if (curModel && curModel !== prevModel) {
        zhEnhanceDirty = true;
        if (typeof window.__agyRefreshModelTimestamps === "function") {
          window.__agyRefreshModelTimestamps();
        }
      }
      var isZh = !window.__agyI18n || window.__agyI18n.getLanguage() === "zh";
      if (!isZh) return;
      if (zhEnhanceDirty) {
        zhEnhanceDirty = false;
        var sheets = document.querySelectorAll("[data-testid='bottom-sheet'].agy-compact-sheet");
        for (var i = 0; i < sheets.length; i++) {
          var st = (sheets[i].textContent || "").slice(0, 300).trim();
          if (sheets[i].querySelector(".agy-brand-host, .agy-customizations-host, select, input[type='range']") ||
              /^(?:(?:返回|Back)\s*)?(设置|外观|子智能体|子代理|文件|终端|历史|产物|已修改)/.test(st)) {
            sheets[i].classList.remove("agy-compact-sheet");
          }
        }
        monitorThinkingBlocks();
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pollEnhancements);
  } else {
    pollEnhancements();
  }
  window.addEventListener("agy:host-resume", function () {
    zhEnhanceDirty = true;
    scheduleZhEnhance(180);
  });
  var zhTypingEndIdleId = 0;
  var zhTypingEndTimer = 0;
  window.addEventListener("agy:typing-end", function () {
    if (zhTypingEndIdleId && typeof window.cancelIdleCallback === "function") {
      try { window.cancelIdleCallback(zhTypingEndIdleId); } catch (_) {}
      zhTypingEndIdleId = 0;
    }
    if (zhTypingEndTimer) { clearTimeout(zhTypingEndTimer); zhTypingEndTimer = 0; }
    if (!zhEnhanceDirty || document.hidden) return;
    var run = function () {
      zhTypingEndIdleId = 0;
      zhTypingEndTimer = 0;
      if (window.__agyTypingActive || document.hidden || !zhEnhanceDirty) return;
      scheduleZhEnhance(60);
    };
    if (typeof window.requestIdleCallback === "function") {
      zhTypingEndIdleId = window.requestIdleCallback(run, { timeout: 300 });
    } else {
      zhTypingEndTimer = setTimeout(run, 240);
    }
  });
})();
