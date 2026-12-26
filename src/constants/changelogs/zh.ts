import type { ReleaseChangelog } from '../changelog';

export const APP_CHANGELOG_ZH: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — 全新品牌图标、Kernel-Power 41 崩溃修复与 AMD 功耗修正',
    summary:
      '维护补丁：在应用与 Windows 安装程序中启用全新官方 PC Tracker 图标，修复存在 Kernel-Power 41 事件时维护页面崩溃的问题，并修正 AMD Radeon GPU 的功耗换算（ADL Overdrive6）。',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: '全新官方 PC Tracker 图标',
        description:
          '全面更新侧边栏左上角图标、网页 favicon、Tauri 桌面应用图标以及 Windows NSIS 安装程序视觉素材，采用全新三格深色玻璃设计。',
        tag: '界面与品牌',
      },
    ],
    fixed: [
      {
        title: '修复维护页面 Kernel-Power 41 崩溃',
        description:
          'Rust 端 EventPayload 字段现已使用 camelCase 序列化（rename_all_fields），并在 healthEngine 与 diagnosticCorrelationEngine 中增加 bugcheckCode 安全校验。',
        tag: '诊断',
      },
      {
        title: '修复 AMD GPU 功耗缩放（ADL Overdrive6 Q24.8）',
        description:
          '将 ADL_Overdrive6_CurrentPower_Get 返回的 Q24.8 定点数原始值（1/256 W）正确换算为保留一位小数的实际瓦特数。',
        tag: '遥测',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — 制作信息新增个人网站与紫红色 Instagram 图标',
    summary:
      '小型更新：在作者频道弹窗中新增个人网站 giuseppz.vercel.app，并将 Instagram 图标调整为紫红色以区分于 YouTube 的红色。',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '制作信息新增个人网站',
        description:
          '@giuseppz 制作信息弹窗现已加入官方个人网站 giuseppz.vercel.app 的快捷链接，并完成全部 6 种语言的本地化。',
        tag: '制作信息与界面',
      },
    ],
    improved: [
      {
        title: '紫红色 Instagram 图标',
        description:
          '将 Instagram 图标配色由红色调整为紫红色 (#e879f9)，与 YouTube 频道图标形成清晰区分。',
        tag: '界面',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — 安全加固、零遥测本地字体与数据完整性',
    summary:
      '全面落实代码审查结果的综合质量版本：强化 Win32/MCP 安全性、内置本地字体与严格 CSP、完善领域不变量，并全面保障备份与 IndexedDB 的引用完整性。',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '内置本地字体与严格 CSP 策略',
        description:
          'Inter、Outfit 与 JetBrains Mono 现已通过 @fontsource 本地打包，彻底消除对 Google Fonts 的外部请求，并启用严格的 Content Security Policy。',
        tag: '隐私',
      },
      {
        title: '真实 IndexedDB 集成测试与双系统 CI',
        description:
          '新增基于 fake-indexeddb 的真实 IndexedDB 集成测试套件，在 CI 中自动运行 Windows 原生 Rust 测试，并将 GitHub Actions 锁定至已验证的 SHA。',
        tag: '质量',
      },
    ],
    improved: [
      {
        title: 'AI Workspace 文件系统权限最小化',
        description:
          '移除全局通配符 fs:scope 权限；AI Workspace 操作改为通过专属 Rust 命令执行，并进行规范根目录校验与路径穿越防护。',
        tag: '安全',
      },
      {
        title: '本地状态并发控制与持久性',
        description:
          '在 PCContext 中串行化设置与提醒更新，避免刷新闪烁，并将组件、事件与初始凭证合并为单次原子事务提交。',
        tag: '可靠性',
      },
    ],
    fixed: [
      {
        title: 'Win32 FFI、PowerShell UAC、NVML/ADL 与 MCP 管道加固',
        description:
          '仅从 System32 加载系统库，使用 UTF-16LE -EncodedCommand 与 CSPRNG 临时脚本提权，为 MCP 命名管道配置单用户 SID SDDL，并在隐藏价格时彻底剥离金额字段。',
        tag: '安全',
      },
      {
        title: '生命周期、快照与校验器不变量',
        description:
          '修复同日事件排序与快照成本差异检测，新增安全的 http/https URL 校验，并彻底移除 src/domain/ 中的所有反向依赖导入。',
        tag: '领域',
      },
      {
        title: 'JSON 备份引用完整性与 CSV 公式注入防护',
        description:
          '对备份各分区执行深度校验，在删除与 replace_rig_data 时级联清理弱引用，验证原型污染防御，并加固 CSV 转义。',
        tag: '备份',
      },
      {
        title: '凭证保险库、弹窗与 AI 补丁解析器加固',
        description:
          'PDF 预览改用无脚本沙盒 iframe，完善嵌套弹窗 z-index 与滚动锁计数，支持严格的欧/美数字格式解析与多 JSON 块候选提取。',
        tag: '界面与 AI',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — 在制作信息中新增 X 与 GitHub 链接',
    summary:
      '小型更新：在应用制作信息弹窗中，于 YouTube 和 Instagram 旁新增官方 X (@giuseppz_) 与 GitHub (collabwithglab-rgb) 链接。',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '制作信息新增 X 与 GitHub 链接',
        description:
          '侧边栏与设置页中的 @giuseppz 制作信息徽章现已包含官方 X (@giuseppz_) 与 GitHub (collabwithglab-rgb) 快捷链接，并完整支持全部 6 种语言。',
        tag: '制作信息与界面',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — 使用 Ctrl + / Ctrl − 缩放界面',
    summary:
      '维护更新：桌面版新增键盘界面缩放。Ctrl + 放大，Ctrl − 缩小，Ctrl 0 恢复为 100%。所选缩放级别会在重启后保留。',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '键盘界面缩放',
        description:
          'Ctrl + 和 Ctrl −（包括数字小键盘）可按档位在 50% 至 200% 之间缩放整个界面；Ctrl 0 恢复为 100%。缩放比例会被保存，并在启动时自动恢复。',
        tag: '窗口与无障碍',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — 统一清爽设置体验、全新主从分栏更新日志与正式稳定版',
    summary:
      'PC Tracker 首个正式 1.0.0 稳定版（已将 v0.9.0 及之前的所有历史版本规范整合）。全面统一“概览”与“详细”模式下的设置页布局，采用统一的左侧导航栏与跨分类实时搜索；将“新特性”更新日志弹窗重构为简洁的双栏主从布局；并集成了完整本地 AI 生态（AI 中心 + 工作区 + 本地实时 MCP 桥接）、纯 SVG 图表、6 国语言 100% 本地化与原生 F11 全屏。',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '统一的清爽设置界面体验（概览与详细模式同构）',
        description:
          '概览与详细模式现已共享完全一致的左侧栏架构、实时搜索框与半透明行卡片；详细模式在左侧新增独立的“视图”与“提醒”分区，并在外观、备份与数据中补充高级选项。',
        tag: '设置与体验',
      },
      {
        title: '全新主从双栏“新特性”更新日志弹窗',
        description:
          '采用左侧可滚动版本列表 + 右侧详情页的双栏结构（窄屏自动切换为紧凑下拉选择器），配备简洁的顶部摘要区与按类别归组的卡片列表，彻底去除冗余嵌套边框。',
        tag: '更新日志',
      },
    ],
    improved: [
      {
        title: '正式发布 v1.0.0 并规范历史版本编号（v0.6.0–v0.9.0）',
        description:
          '此前的 v1.0.0–v1.0.3 迭代已规范归档为 v0.6.0–v0.9.0，正式确立本构建为涵盖 AI 助手中心、本地实时 MCP 桥接、SVG 图表、6 语言本地化、F11 全屏与暗黑 NSIS 安装包的稳定版 v1.0.0。',
        tag: '版本发布',
      },
      {
        title: '跨分区设置搜索与统一磨砂玻璃质感',
        description:
          '设置搜索栏现可实时检索所有当前可见分区的设置项并显示匹配计数，确保两种界面模式下均保持清晰的层级与可读性。',
        tag: '界面与体验',
      },
    ],
    fixed: [
      {
        title: '消除概览与详细设置模式之间的视觉割裂感',
        description:
          '移除了旧版详细设置中零散的网格大卡片，使从精简模式切换到完整模式的过程完全连贯统一。',
        tag: '界面一致性',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: '原生 F11 全屏模式支持与命令面板快捷操作',
    summary:
      '在 Windows 桌面端（Tauri 2）新增通过 F11 键一键切换原生无边框全屏模式的支持，并在浏览器端自动回退至 Web Fullscreen API，同时在 6 种语言的命令面板（Ctrl+K）中加入全屏切换快捷操作。',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '原生 F11 全屏模式切换',
        description:
          '按下 F11 即可在 Tauri 2 Windows 桌面端即时切换原生无边框全屏（浏览器端自动回退至 DOM Fullscreen API），并内置防长按重复触发保护。',
        tag: '桌面与体验',
      },
      {
        title: '命令面板全屏快捷操作（Ctrl+K）',
        description:
          '在命令面板中新增“切换全屏模式”操作，显示 F11 快捷键提示并支持全部 6 种语言的本地化关键词搜索。',
        tag: '命令面板',
      },
    ],
    improved: [
      {
        title: 'Tauri 2 窗口权限与捕获阶段键盘监听',
        description:
          '启用专用桌面窗口权限（core:window:allow-is-fullscreen 与 core:window:allow-set-fullscreen），并在捕获阶段拦截 F11，确保在弹窗或输入框聚焦时同样稳定生效。',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: '第 3 阶段：本地实时 MCP 桥接、纯 SVG 仪表盘图表与全站 UI/UX 精修',
    summary:
      '正式完成 PC Tracker AI 生态第 3 阶段，推出原生本地实时 MCP 桥接（内置于 pc-tracker.exe --mcp-server 的 JSON-RPC 2.0 stdio 服务 + 按 Windows 用户 SID 隔离的命名管道，零 TCP 端口且无需用户安装 Node.js），全面支持 Antigravity、Claude Code 和 Codex，并严格遵守三层人工确认（Human-in-the-Loop）安全机制。同时带来仪表盘纯 SVG 分析图表以及“我的当前配置”、时光穿梭、电脑养护、组件档案、统计、市场、知识库和设置页面的全面磨砂玻璃界面升级。',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '本地实时 MCP 桥接（pc-tracker.exe --mcp-server + Windows 命名管道）',
        description:
          'AI 助手中心新增“实时 MCP”标签页，支持管道状态实时查看、AI 中心与设置双端开关、Antigravity / Claude Code / Codex 一键注册配置片段及实时提案队列。基于当前用户 SID ACL 隔离，零开放 TCP 端口，开箱即用。',
        tag: 'AI 与 MCP',
      },
      {
        title: '3 层安全架构的 7 个 MCP 工具（强制人工确认）',
        description:
          'Tier 1 只读工具（get_rig_summary、list_components、run_hardware_detection、get_diagnostics_snapshot、get_monitoring_snapshot），Tier 2 propose_changeset（自动弹出差异预览供用户原子写入 IndexedDB），以及 Tier 3 propose_windows_action（显式确认队列，绝不静默执行 UAC 操作）。',
        tag: '安全机制',
      },
      {
        title: '仪表盘纯 SVG 分析图表（财务历史趋势与配置成本分布）',
        description:
          '零第三方图表库依赖的交互式原生 SVG 图表：支持按累计/年度模式查看购入总额、净成本、当前配置价值与二手回血曲线（含升级节点标注），以及当前整机分类成本环形图。',
        tag: '仪表盘',
      },
    ],
    improved: [
      {
        title: '全站磨砂玻璃质感重构与跨页面布局精修',
        description:
          '“我的当前配置”升级为均衡双排结构（焦点概览 + 规格表 + 2x2 工作台与紧凑功耗预算），统一时光穿梭磨砂控制台，电脑养护主卡集成严重度矩阵与去重可展开优化卡片，并打磨详情页、档案、统计、知识库和设置页面布局。',
        tag: '界面与体验',
      },
      {
        title: '6 语言 AI/MCP 知识库指南与扩展测试覆盖',
        description:
          '内置知识库新增支持 6 种语言的 AI 生态与实时 MCP 桥接实战指南（4,189 条 1:1 词条），并补充 Rust 命名管道/JSON-RPC 端到端测试与 Vitest 集成测试。',
        tag: '质量保障',
      },
    ],
    fixed: [
      {
        title: 'KPI 裁切修复、顶栏自适应换行与全站视觉对齐',
        description:
          '修复仪表盘 KPI 卡片裁切问题、优化二手市场顶栏换行与档案页面保修/分类标签对齐，全面移除卡片左侧彩色竖条，统一通透的半透明玻璃边框视觉。',
        tag: '界面与 QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: '6 国语言 100% 完整本地化、原生多语言知识库与浏览器 QA 精修',
    summary:
      '专注多语言体验的质量更新，将 PC Tracker 的 6 种语言支持（IT、EN、ES、FR、DE、ZH）提升至真正 100% 全覆盖：彻底清除全部 535 行历史硬编码意大利语字符串（防回归基线清零至 {}），全面本地化纯领域引擎、JSON/CSV 备份、更新日志“新特性”以及整套内置迷你知识库（12 个分类、31 篇基础文章 + 版本指南），彻底告别英文回退。',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '全原生 6 国语言迷你知识库（零英文回退）',
        description:
          '整套内置知识库（12 个分类、31 篇指南/FAQ/术语表文章及全部自动生成的版本指南）均已补齐地道自然的西班牙语、法语、德语和简体中文原生译文。',
        tag: '知识库',
      },
      {
        title: '6 国语言“新特性”更新日志与更新提醒',
        description:
          '从 v0.1.0 至 v0.7.0 的全部历史版本说明、更新日志弹窗及主动更新提示均已随界面语言即时切换。',
        tag: '更新日志',
      },
    ],
    improved: [
      {
        title: '引擎、存储、CSV 与弹窗 100% 本地化（4,090 条 1:1 词条）',
        description:
          '全面本地化命令面板（Ctrl+K）、功耗预算与电源选型、二手交易文案生成器、配置导出、电脑养护中心（硬件诊断、Windows 工具、调校与维护）、JSON 备份校验、CSV 表头、检查点、升级向导及全部核心弹窗。',
        tag: '多语言',
      },
      {
        title: '防硬编码守护基线归零（{}）与扩展 6 语言一致性测试',
        description:
          'hardcodedStringsBaseline.json 已正式降至 0 文件 / 0 行，并新增覆盖 4,090 条词条、更新日志与知识库的 6 语言自动化一致性测试。',
        tag: '质量保障',
      },
    ],
    fixed: [
      {
        title: '真实浏览器 6 语言 QA 修复与响应式细节优化',
        description:
          '补全仪表盘与侧边栏剩余 ARIA 标签和提示、本地化电脑养护中心回滚/领域/可用性徽章、修正 ES/FR 历史语义偏差，并优化“我的当前配置”操作栏换行与知识库搜索框留白。',
        tag: '界面与 QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — AI 助手中心、编程智能体桥接、双层界面与 6 种语言',
    summary:
      'PC Tracker 1.0 前的重要里程碑版本（已清晰统一历史版本号为 0.1 → 0.5.1 → 0.6.0）。全面引入 100% 本地优先、无需 API Key 的 AI 生态（“询问你的 AI” + AiChangeSet v1 + 面向 Antigravity、Claude Code 和 Codex 的本地 AI 工作区桥接）、全新的双层界面（概览 / 详细）、完整的 6 国语言支持、周期性维护例程以及深度架构加固。后续版本规划中：第 3 阶段 — 本地实时 MCP 桥接（stdio + Windows 命名管道），支持编程智能体直接实时交互。',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '零门槛 AI 助手中心（无需 API Key 的“询问你的 AI”）',
        description:
          '针对 4 大场景（装机配置、硬件升级、诊断养护、偏好与维护例程）一键生成包含精简配置状态与实时硬件扫描信息的上下文提示词。粘贴来自 ChatGPT、Gemini 或 Claude 的回复即可预览确定性差异（AiChangeSet v1），支持逐项勾选、结构自动修复及 IndexedDB ACID 原子提交。',
        tag: 'AI 中心',
      },
      {
        title: '面向 Antigravity、Claude Code 与 Codex 的本地 AI 工作区桥接',
        description:
          '一键同步本地工作区目录，内含 AGENTS.md、CLAUDE.md、动态生成的 JSON Schema、context/rig-state.json、system-facts.json、技能说明以及用于存放 *.pctracker-patch.json 的 inbox/ 目录，支持人工确认审查、全局拖放导入与自动归档。',
        tag: '编程智能体',
      },
      {
        title: '双层界面模式（概览 vs 详细）',
        description:
          '全新清爽“概览”模式（4 大核心板块、极简顶栏与清晰仪表盘）搭配完整的“详细”模式（全部 10 个板块、可折叠侧边栏、半透明层次界面），彻底消除信息过载。',
        tag: '界面',
      },
      {
        title: '完整 6 种语言支持（IT、EN、ES、FR、DE、ZH）',
        description:
          '全量 1:1 键值本地化（每种语言超 3,000 条词条）、实时多币种格式切换以及防硬编码字符串的自动化守护测试。',
        tag: '多语言',
      },
      {
        title: '周期性维护例程与增强提醒计划',
        description:
          '支持自定义周期性维护例程（如防尘网清洁、S.M.A.R.T. 巡检、定期备份），可手动或通过 AI 补丁配置并集成至提醒调度器。',
        tag: '维护',
      },
    ],
    improved: [
      {
        title: '1.0 前历史版本号体系重整（0.1 → 0.5.1 → 0.6.0）',
        description:
          '1.0 之前的版本已统一规范为 v0.1.0 至 v0.6.0（原 v3.1.0–v3.2.1），为正式版 v1.0.0 铺平道路，同时确保所有本地 IndexedDB 数据完好无损。',
        tag: '版本发布',
      },
      {
        title: 'AI 仓库导航地图与工程技能手册',
        description:
          '新增 AGENTS.md、CLAUDE.md、.agent/skills/ 下的 3 份实操手册及 docs/ai-integration.md 架构文档，助力 AI 辅助开发与自动化协作。',
        tag: '文档与 AI',
      },
      {
        title: 'v1.1+ 路线图（进行中）：第 3 阶段 — 实时 MCP 桥接',
        description:
          'AI 集成第 3 阶段已在设计中：通过本地 MCP 服务器（stdio + 通向 Tauri 的 Windows 命名管道），让受权编程智能体实时读取硬件遥测、Win32 诊断并直接准备经过校验的补丁。',
        tag: '路线图',
      },
    ],
    fixed: [
      {
        title: '消除 Domain、Locales 与 Storage 之间的循环导入',
        description:
          '清理纯领域引擎、多语言模块与 backupService 之间潜藏的桶文件循环依赖，所有 Vitest 与 Rust 单元测试 100% 通过。',
        tag: '架构',
      },
      {
        title: '自动更新加固、响应式顶栏与视觉质量审查',
        description:
          '完善超时保护、Tauri 2 更新器 IPC 异常处理、React Hook 顺序、下拉层叠 z-index 及小视口下的快速引导间距。',
        tag: '稳定性',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: '桌面版热修复 — 启动协议与 NSIS 安装包优化',
    summary:
      'Windows 桌面可执行文件修复更新：解决可能导致 localhost 连接错误页面的启动问题，从安装包中清理残留测试程序，并固定 custom-protocol 特性以实现 100% 离线独立运行。',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: '桌面端启动与内置 Custom Protocol',
        description:
          '永久启用 Tauri custom-protocol 特性并将前端资源直接打包进原生可执行文件，彻底消除生产环境下误回退到 localhost:3000 的问题。',
        tag: '桌面端',
      },
      {
        title: '安装包清理与 Windows 快捷方式修正',
        description:
          '从构建目录移除 verify_facts 测试程序，确保桌面和开始菜单快捷方式始终只指向主程序 pc-tracker.exe。',
        tag: '打包',
      },
    ],
    fixed: [
      {
        title: '修复 Localhost 连接失败错误（ERR_CONNECTION_REFUSED）',
        description:
          '修复编译产物缺少 custom-protocol 标志时触发 WebView2 报错页面的问题。',
        tag: '缺陷修复',
      },
      {
        title: '消除启动时 PowerShell 窗口闪现',
        description:
          '移除误被当作主程序启动的测试控制台二进制文件。',
        tag: '缺陷修复',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: '电脑养护中心完整版 — 深度诊断、硬件智能与主动维护全面就绪',
    summary:
      '完成全部 12 个开发阶段的正式稳定版本。电脑养护中心新增 AMD Radeon 显卡遥测（ADL FFI）、CfgMgr32 设备错误检测、提交内存守护、WHEA 与 Kernel-Power 41 原生事件关联、SCM 服务巡检、显示器与 WASAPI 音频诊断、以太网协商速率及原生 Wi-Fi 信号分析。',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'AMD Radeon 遥测与热点温度监控',
        description:
          '通过原生 FFI 集成 AMD Display Library（ADL），实时监测 AMD Radeon 显卡的显存/核心频率、GPU 负载、边缘与热点温度（Tjunction）及风扇转速。',
        tag: 'AMD Radeon',
      },
      {
        title: '核心硬件故障与 CfgMgr32 设备错误检测',
        description:
          '实时 Win32 扫描识别异常驱动及设备错误码（Code 43、Code 10 等），在引发系统不稳定前提前预警。',
        tag: '硬件诊断',
      },
      {
        title: '提交内存守护与电源架构智能识别',
        description:
          '基于 PSAPI 深度监控提交内存（Commit Charge）防止内存耗尽，并自动识别台式机/笔记本电源架构应用智能阈值。',
        tag: '内存与电源',
      },
      {
        title: 'Windows 事件日志深度关联（WHEA、蓝屏、磁盘）',
        description:
          '检查系统日志中的严重 WHEA 硬件错误（Machine Check/PCIe）、Kernel-Power 41 异常断电及 NTFS/磁盘损坏，并智能避免重复扣分。',
        tag: '事件日志',
      },
      {
        title: 'Windows 原生服务目录巡检（SCM）',
        description:
          '核查关键系统服务（SysMain、WSearch、WinDefend、BITS、wuauserv）的运行状态与启动类型，保障系统流畅运行。',
        tag: '系统服务',
      },
      {
        title: '开机启动项分析与 ICMP 网络质量检测',
        description:
          '评估自启动程序（StartupApproved\\Run）对性能的影响，并提供针对 Cloudflare、Google 与 OpenDNS 的按需延迟、抖动与丢包测试。',
        tag: '启动与网络',
      },
      {
        title: '显示器诊断与 WASAPI 音频延迟分析',
        description:
          '识别多显示器配置及刷新率受限问题（如 144Hz 被锁在 60Hz），同时分析 WASAPI 音频采样率与延迟表现。',
        tag: '显示与音频',
      },
      {
        title: '以太网协商速率与原生 Wi-Fi 信号分析',
        description:
          '检测有线网卡降速异常（千兆降级为 100 Mbps）并原生采集 Wi-Fi 无线参数（802.11ax/ac 标准、2.4/5/6 GHz 频段、RSSI dBm 与信号质量）。',
        tag: '网络连接',
      },
      {
        title: '电脑养护中心综合健康报告导出',
        description:
          '一键将完整系统诊断结果导出为结构化 Markdown（.md）或 JSON 报告，始终坚守本地优先理念。',
        tag: '报告导出',
      },
    ],
    improved: [
      {
        title: '正式结束测试阶段（v0.5.0 稳定版）',
        description:
          '所有计算引擎、事件生命周期管理、时光机、检查点、维护建议与硬件诊断均已全部竣工并通过完整验证。',
      },
      {
        title: '设计系统与微交互全面打磨',
        description:
          '统一视觉反馈、支持一键直达处理的响应式诊断横幅，严格践行“反 AI 堆砌”与“少即是多”的设计原则。',
      },
    ],
    fixed: [
      {
        title: '防止指标覆盖与诊断重复扣分',
        description:
          '将原生硬件传感器读数与架构回退逻辑完全隔离，消除健康评分计算中的误报。',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: '电脑养护中心（测试版）— Win32/NVML 实时遥测、健康评分与优化引擎',
    summary:
      'PC Tracker 的重要里程碑：全新推出电脑养护中心，提供原生实时硬件监控（CPU、内存、经由 NVML 的 NVIDIA 显卡及磁盘）、规则驱动的确定性健康评分（0-100）和透明可控的主动优化中心。',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '原生硬件监控与实时遥测',
        description:
          '高性能 Win32 实时采样（GetSystemTimes CPU 负载、GlobalMemoryStatusEx 物理/提交内存与磁盘状态）及动态 NVIDIA NVML 显卡遥测（显存负载、温度、风扇与频率）。',
        tag: '实时遥测',
      },
      {
        title: '确定性健康引擎与健康评分（0-100）',
        description:
          '持续进行确定性健康评估：磁盘 S.M.A.R.T. 状态、内存饱和度、相较个人基线的峰值温度、硅脂与防尘网老化、SFC 完整性及 Secure Boot。',
        tag: '电脑健康',
      },
      {
        title: '优化引擎与个人参考基线',
        description:
          '提供带风险标识且有据可依的优化建议（SSD TRIM、Cleanmgr 清理、系统还原点、SFC 修复、DirectX 着色器缓存与高性能电源方案），并与日常参考配置联动。',
        tag: '系统优化',
      },
      {
        title: '智能暂停与资源守护',
        description:
          '零冗余架构：窗口最小化或切入后台时自动暂停采样轮询，确保游戏期间零 CPU 性能开销。',
        tag: '性能',
      },
      {
        title: '电脑养护中心统一 5 标签页架构',
        description:
          '模块化划分为总览、实时监控、维护日志、Windows 工具与调校记录，支持实时状态指示与深度跳转。',
        tag: '界面',
      },
    ],
    improved: [
      {
        title: '仪表盘健康脉冲提示（“电脑养护与健康”）',
        description:
          '主仪表盘上的动态状态胶囊直观反映整机健康状况，一键直达对应处理入口。',
        tag: '仪表盘',
      },
      {
        title: '命令面板深度导航（Ctrl+K）',
        description:
          '新增直达命令，可瞬间跳转至“电脑养护总览”与“实时硬件监控”。',
        tag: '效率',
      },
    ],
    fixed: [
      {
        title: '零模拟数据架构与优雅回退',
        description:
          '杜绝任何伪造数值：非桌面环境或未配备 NVIDIA 显卡的系统会明确显示“不可用”，绝不编造虚假读数。',
        tag: '可靠性',
      },
      {
        title: '内存洁净与数据库零污染',
        description:
          '实时遥测仅保留在易失的 30 采样环形缓冲区内，保持 IndexedDB 作为单一事实来源的纯粹与高速。',
        tag: '稳定性',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: '全局命令面板（Ctrl+K）、配置对比与深度导航',
    summary:
      '效率与硬件分析的标志性更新：全新通用命令面板支持瞬间搜索与跳转，配置对比引擎支持成本与功耗差值分析，以及三层同步导航基础设施。',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '全局命令面板（Ctrl+K / Cmd+K）',
        description:
          '任意页面皆可唤出的 Spotlight 风格面板，支持快捷指令、子标签直达与真实硬件组件即时搜索。',
        tag: '效率',
      },
      {
        title: '配置对比（Rig Comparison）',
        description:
          '在当前主机、冻结历史检查点或时间线日期之间逐项比对，计算费用差额（金额与百分比）、组件数量增减以及功率预算差值（W）。',
        tag: '分析',
      },
      {
        title: '导航基础架构与深层子标签同步',
        description:
          '响应式导航体系支持强类型目标定位、页面已挂载时的子标签即时同步与上下文返回。',
        tag: '导航',
      },
    ],
    improved: [
      {
        title: '一键互换 ⇄ 对比基准',
        description:
          '点击即可对调 A/B 对比基准，所有成本与功耗差值瞬间镜像重算。',
        tag: '体验',
      },
      {
        title: '配置对比快捷入口',
        description:
          '在“我的当前配置”顶栏加入“对比配置”按钮，并在检查点横幅中直接提供“与当前配置对比”。',
        tag: '界面',
      },
    ],
    fixed: [
      {
        title: '零成本配置的容错计算',
        description:
          '全面杜绝未录入购买价格的配置出现除零错误或 NaN 数值。',
        tag: '可靠性',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: '硬件智能、功耗预算与二手出售中心',
    summary:
      '重磅功能更新：带来完整的 TDP 功耗预算监测、专业二手出售文案生成器以及本地凭证保险箱。',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '功耗预算与 TDP 负载估算',
        description:
          '自动估算整机峰值、典型负载与待机功耗，结合安全余量校验电源（PSU）功率是否充足并给出升级建议。',
        tag: '硬件',
      },
      {
        title: '自动二手出售文案生成器',
        description:
          '一键生成适配 Subito.it、eBay 与 Vinted 的交易说明，包含字数合规标题、真实使用时长及 AI 润色提示词。',
        tag: '二手交易',
      },
      {
        title: '保修追踪与凭证保险箱（Receipt Vault）',
        description:
          '以清晰易读的方式倒数剩余保修期，并在本地 IndexedDB 中安全归档 PDF/图片格式的发票、小票与 RMA 凭证。',
        tag: '安全',
      },
      {
        title: '更新提醒与版本说明系统',
        description:
          '检测到 GitHub 新版本时以脉冲红点提示，并在更新完成后自动弹出新特性摘要窗口。',
        tag: '系统',
      },
    ],
    improved: [
      {
        title: 'Minisign Ed25519 加密签名自动更新器',
        description:
          '直接从 GitHub Releases 安全校验并安装 Windows 桌面新版，完成后自动重启。',
      },
      {
        title: '重组为 4 大核心区域的侧边导航',
        description:
          '重构侧边栏，为库存中待售组件增加动态角标，打造高对比度视觉层次。',
      },
      {
        title: '渲染性能与 IndexedDB 稳定性提升',
        description:
          '通过专用索引与隔离事务优化组件读取，避免内存卡顿。',
      },
    ],
    fixed: [
      {
        title: '修复闰年保修日期计算偏差',
        description:
          '修正跨闰年计算剩余保修月数时可能出现的日历偏移问题。',
      },
      {
        title: '凭证保险箱 PDF 预览渲染优化',
        description:
          '增强跨浏览器对内嵌 PDF 发票预览的兼容性。',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: '时光机、检查点引擎与历史配置回溯',
    summary:
      '推出硬件时光机，支持穿越回任意历史日期，精确重建当天主机内部的完整硬件构成。',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '时光机：任意历史时间点配置重建',
        description:
          '选择过去的任意一天，即可还原当日电脑中实际安装的每一件硬件。',
        tag: '时间线',
      },
      {
        title: '不可变检查点与冻结快照',
        description:
          '主动保存里程碑式配置快照，并在历史事件变动时透明提示差异。',
        tag: '备份',
      },
    ],
    improved: [
      {
        title: '严谨的 4 项核心财务指标引擎',
        description:
          '清晰区分历史总支出、出售回血总额、历史净成本与当前配置总成本。',
      },
    ],
    fixed: [
      {
        title: '同日多事件时间顺序校准',
        description:
          '修复同一日期内连续记录多次安装与拆卸时的先后顺序问题。',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'PC Tracker 首个版本：本地优先基石',
    summary:
      'PC Tracker 首个正式版本，致力于全面追踪个人电脑、硬件组件、开支与升级历程。',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: '基于 IndexedDB 的事件驱动架构',
        description:
          '为每件硬件建立持久身份与有序事件流（购买、安装、拆卸、出售、额外支出）。',
        tag: '核心',
      },
      {
        title: '跨代升级向导',
        description:
          '引导完成旧件替换与新件装入，自动计算本次升级的真实净成本。',
        tag: '硬件',
      },
    ],
    improved: [
      {
        title: '暗黑硬件极客美学设计',
        description:
          '采用青、翠绿与绯红功能色板，100% 原生 Vanilla CSS 打造细腻微交互，无臃肿 UI 框架。',
      },
    ],
    fixed: [
      {
        title: 'JSON 备份校验与安全还原',
        description:
          '提供导入前详细预览与架构版本校验，杜绝误覆盖本地数据。',
      },
    ],
  },
];
