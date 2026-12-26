import type { ReleaseChangelog } from '../changelog';

export const APP_CHANGELOG_EN: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — New Brand Logo, Kernel-Power 41 Crash Fix & AMD GPU Power',
    summary:
      'Maintenance patch introducing the new official PC Tracker logo across the app and Windows installer, fixing the Maintenance page crash on systems with Kernel-Power 41 events, and correcting AMD Radeon power scaling (ADL Overdrive6).',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'New Official PC Tracker Logo',
        description:
          'Updated the top-left sidebar logo, favicon, Tauri desktop icons, and Windows NSIS installer artwork with the new 3-tile visual identity.',
        tag: 'UI & Brand',
      },
    ],
    fixed: [
      {
        title: 'Maintenance Crash Fix for Kernel-Power 41 Events',
        description:
          'Serialized Rust EventPayload struct fields as camelCase (rename_all_fields) and added defensive bugcheckCode guards in healthEngine and diagnosticCorrelationEngine to prevent TypeError crashes on Maintenance.',
        tag: 'Diagnostics',
      },
      {
        title: 'AMD GPU Power Scaling Fix (ADL Overdrive6 Q24.8)',
        description:
          'Properly converted raw ADL_Overdrive6_CurrentPower_Get values from Q24.8 fixed-point (1/256 W) into accurate Watts rounded to one decimal place.',
        tag: 'Telemetry',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — Website Link in Credits & Fuchsia Instagram Badge',
    summary:
      'Small update adding the official giuseppz.vercel.app website to the creator channels popover and giving Instagram a fuchsia accent to distinguish it from YouTube red.',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Website Link in Credits',
        description:
          'The @giuseppz credits popover now includes a quick link to the official website giuseppz.vercel.app, localized across all 6 languages.',
        tag: 'Credits & UI',
      },
    ],
    improved: [
      {
        title: 'Fuchsia Instagram Icon',
        description:
          'Updated the Instagram icon accent from red to fuchsia (#e879f9) so it stands out clearly from the YouTube channel icon.',
        tag: 'UI',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — Security Hardening, Zero-Telemetry Fonts & Data Integrity',
    summary:
      'Consolidated quality release addressing the full code review: Win32/MCP hardening, self-hosted fonts with strict CSP, domain invariants, and full backup and IndexedDB referential integrity.',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Self-Hosted Local Fonts & Strict CSP',
        description:
          'Inter, Outfit, and JetBrains Mono are now bundled locally via @fontsource with zero external Google Fonts requests, backed by a restrictive Content Security Policy.',
        tag: 'Privacy',
      },
      {
        title: 'Real IndexedDB Integration Tests & Dual-OS CI',
        description:
          'Added a real IndexedDB integration suite (fake-indexeddb), automated Windows Rust tests in CI, and pinned GitHub Actions to verified commit SHAs.',
        tag: 'Quality',
      },
    ],
    improved: [
      {
        title: 'Scoped AI Workspace Filesystem Access',
        description:
          'Removed the global wildcard fs:scope permission; AI Workspace operations now run through dedicated Rust commands with canonical root checks and traversal protection.',
        tag: 'Security',
      },
      {
        title: 'Local Store Concurrency & Durability',
        description:
          'Serialized settings/reminder mutations in PCContext, eliminated loading flicker on post-mutation reloads, and committed initial receipts atomically with components and events.',
        tag: 'Reliability',
      },
    ],
    fixed: [
      {
        title: 'Win32 FFI, PowerShell UAC, NVML/ADL & MCP Pipe Hardening',
        description:
          'System32-only DLL loading, UTF-16LE -EncodedCommand elevation with CSPRNG temp scripts, per-SID SDDL security descriptors on the MCP Named Pipe, and strict price stripping when hidden.',
        tag: 'Security',
      },
      {
        title: 'Lifecycle, Checkpoint & Validator Invariants',
        description:
          'Fixed same-day event ordering, checkpoint cost discrepancy detection, safe http/https URL validation, and removed all upward imports from src/domain/.',
        tag: 'Domain',
      },
      {
        title: 'JSON Backup Integrity & CSV Formula Defense',
        description:
          'Deep validation across all backup sections, cascade cleanup of weak references on deletes and replace_rig_data, verified prototype pollution defense, and safe CSV escaping.',
        tag: 'Backup',
      },
      {
        title: 'Receipt Vault, Modals & AI Patch Parser Hardening',
        description:
          'Sandboxed PDF receipt previews without scripts, stacked modal z-index and scroll-lock refcounting, strict EU/US number parsing, and multi-block JSON candidate extraction.',
        tag: 'UI & AI',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — X & GitHub Links in Credits',
    summary:
      'Small update adding official X (@giuseppz_) and GitHub (collabwithglab-rgb) links to the app credits popover alongside YouTube and Instagram.',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'X & GitHub Links in Credits',
        description:
          'The @giuseppz credits badge in the sidebar and Settings now includes quick links to the official X (@giuseppz_) and GitHub (collabwithglab-rgb) profiles, localized across all 6 languages.',
        tag: 'Credits & UI',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — Layout Zoom with Ctrl + / Ctrl −',
    summary:
      'Maintenance update adding keyboard interface zoom to the desktop app: Ctrl + zooms in, Ctrl − zooms out and Ctrl 0 resets to 100%. The chosen level is remembered across launches.',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Keyboard Layout Zoom',
        description:
          'Ctrl + and Ctrl − (numeric keypad included) scale the whole interface in steps from 50% to 200%; Ctrl 0 returns to 100%. The zoom factor is saved and automatically restored on startup.',
        tag: 'Window & Accessibility',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — Unified Calm Settings, Master-Detail Changelog & Stable Release',
    summary:
      'First official 1.0.0 release of PC Tracker (with clean consolidation of pre-1.0 history through v0.9.0). Unifies Overview and Detailed Settings under the same calm left-rail and search layout, redesigns the "What\'s New" modal into a two-column Master-Detail view, and brings together the full AI ecosystem (Hub + Workspace + Live Local MCP Bridge), pure SVG charts, 100% 6-language localization, and native F11 fullscreen.',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Unified Calm Settings Experience (Overview & Detailed)',
        description:
          'Overview and Detailed now share the exact same clean left-rail architecture, live search bar, and frosted row cards. Detailed adds dedicated Views and Reminders rail sections alongside extra options inside Appearance, Backup, and Data.',
        tag: 'Settings & UX',
      },
      {
        title: 'Redesigned Master-Detail "What\'s New" Modal',
        description:
          'New two-column split layout featuring a scrollable version rail on the left, compact picker on smaller viewports, clean editorial header, and grouped category cards without redundant nested borders.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Official v1.0.0 Stable Release & Pre-1.0 Realignment (v0.6.0–v0.9.0)',
        description:
          'Earlier v1.0.0–v1.0.3 builds have been cleanly archived as v0.6.0–v0.9.0, establishing this milestone as official PC Tracker v1.0.0 with AI Assistant Hub, Live Local MCP Bridge, SVG charts, 6 languages, F11 fullscreen, and dark NSIS installer.',
        tag: 'Release',
      },
      {
        title: 'Cross-Section Settings Search & Cohesive Glass Polish',
        description:
          'Settings search now filters in real time across all active sections with a live match count, preserving crisp hierarchy and readability in both UI modes.',
        tag: 'UI & UX',
      },
    ],
    fixed: [
      {
        title: 'Eliminated Layout Discontinuity Between Overview & Detailed Settings',
        description:
          'Removed the fragmented legacy Detailed Settings grid cards so switching between essential and power-user modes feels completely seamless.',
        tag: 'UI Consistency',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: 'Native F11 Fullscreen Support & Command Palette Toggle',
    summary:
      'Adds native borderless fullscreen support via F11 on Windows Desktop (Tauri 2) with automatic Web Fullscreen API fallback in browsers, alongside a localized Command Palette (Ctrl+K) quick action across all 6 languages.',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Native F11 Fullscreen Support',
        description:
          'Pressing F11 immediately toggles native borderless fullscreen on Tauri 2 Windows Desktop (with DOM Fullscreen fallback on web browsers), guarded against key-repeat bursts.',
        tag: 'Desktop & UX',
      },
      {
        title: 'Command Palette Fullscreen Action (Ctrl+K)',
        description:
          'Added "Toggle Fullscreen" to the Command Palette with an F11 shortcut hint and localized keywords across all 6 supported languages.',
        tag: 'Command Palette',
      },
    ],
    improved: [
      {
        title: 'Tauri 2 Window Capabilities & Capture-Phase Listener',
        description:
          'Enabled dedicated desktop window permissions (core:window:allow-is-fullscreen and core:window:allow-set-fullscreen) with a capture-phase F11 listener so toggling works even inside modals or search inputs.',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Phase 3: Live Local MCP Bridge, Pure SVG Dashboard Charts & Full UI/UX Polish',
    summary:
      'Completes Phase 3 of PC Tracker’s AI ecosystem by introducing the native Live Local MCP Bridge (JSON-RPC 2.0 stdio server built directly into pc-tracker.exe --mcp-server + per-user Windows Named Pipe with zero TCP ports and zero Node.js requirement) for Antigravity, Claude Code, and Codex under strict 3-tier Human-in-the-Loop safety. Also delivers pure SVG Dashboard analytics charts and a comprehensive frosted-glass UI/UX redesign across My Current Rig, Time Travel, PC Care, Archive, Stats, Marketplace, Wiki, and Settings.',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Live Local MCP Bridge (pc-tracker.exe --mcp-server + Windows Named Pipe)',
        description:
          'New Live MCP tab in the AI Hub featuring real-time pipe status, enable/disable toggle in both AI Hub and Settings, 1-click registration snippets for Antigravity, Claude Code, and Codex, and a live incoming proposal queue. Enforces per-user SID ACLs with zero open TCP ports and zero external runtime dependencies.',
        tag: 'AI & MCP',
      },
      {
        title: '7 MCP Tools Across 3 Human-in-the-Loop Security Tiers',
        description:
          'Tier 1 read-only tools (get_rig_summary, list_components, run_hardware_detection, get_diagnostics_snapshot, get_monitoring_snapshot), Tier 2 propose_changeset (opens Diff Preview for atomic IndexedDB commit), and Tier 3 propose_windows_action (explicit confirmation queue with zero silent UAC execution).',
        tag: 'Security',
      },
      {
        title: 'Pure SVG Dashboard Analytics Charts (History & Rig Breakdown)',
        description:
          'Interactive zero-dependency SVG visualizations: Cumulative/Yearly financial timeline (Purchased, Net Cost, Rig Value, Sales Recovered) with upgrade milestones, paired with a Current Rig Cost Breakdown donut chart.',
        tag: 'Dashboard',
      },
    ],
    improved: [
      {
        title: 'Translucent Frosted-Glass Redesign & Balanced Multi-Page Layouts',
        description:
          'Balanced 2-row Current Rig deck (spotlight + spec sheet + 2x2 workbench & compact Power Budget), unified frosted-glass Time Travel transport bar, integrated PC Care severity matrix with deduplicated expandable optimization cards, and cross-page visual polish across Detail, Archive, Stats, Wiki, and Settings.',
        tag: 'UI & UX',
      },
      {
        title: 'Native AI/MCP Wiki Guide & Expanded 6-Language Verification Gates',
        description:
          'Added a dedicated 6-language AI & Live MCP Bridge guide to the built-in Mini-Wiki (4,189 1:1 dictionary keys) alongside native Rust Named Pipe/JSON-RPC tests and Vitest integration coverage.',
        tag: 'Quality',
      },
    ],
    fixed: [
      {
        title: 'KPI Alignment, Header Wrapping & Cross-Page Visual QA',
        description:
          'Fixed Dashboard KPI card clipping, refined Marketplace header wrapping, aligned Archive warranty/category pills, and standardized clean translucent card borders without vertical left accent stripes.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: '100% Real 6-Language Localization, Native Mini-Wiki & Browser QA Polish',
    summary:
      'Quality update bringing PC Tracker’s localization to 100% real coverage across all 6 supported languages (IT, EN, ES, FR, DE, ZH): eliminated all 535 historical hardcoded Italian lines (ratchet baseline zeroed to {}), localized every pure domain engine, JSON/CSV backup layer, the What’s New changelog, and the entire Mini-Wiki (12 categories and 31 base articles + release guides) with zero English fallback.',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Full Native 6-Language Mini-Wiki (Zero Fallback)',
        description:
          'Expanded the entire built-in knowledge base (12 categories, 31 guides/FAQ/glossary articles, and all auto-generated release guides) with natural idiomatic translations in Spanish, French, German, and Simplified Chinese, eliminating English fallback.',
        tag: 'Mini-Wiki',
      },
      {
        title: '6-Language What’s New Changelog & Update Prompt',
        description:
          'All historical release notes (from v0.1.0 to v0.7.0), the What’s New modal, and the proactive update prompt now switch instantaneously with the active UI language.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: '100% i18n Coverage across Engines, Storage, CSV & Modals (4,090 Keys 1:1)',
        description:
          'Fully localized Command Palette (Ctrl+K), Power Budget & PSU Sizing, Marketplace Listing Generator, Rig Export, PC Care Center (Diagnostics, Windows Tools, Tuning, Maintenance), JSON backup validations, CSV column headers, Checkpoints, Upgrades, and all core modals.',
        tag: 'i18n',
      },
      {
        title: 'Zeroed Hardcoded String Ratchet ({}) & Expanded Parity Tests',
        description:
          'The hardcodedStringsBaseline.json regression ratchet is now at 0 files / 0 lines, backed by automated 6-locale parity tests covering all 4,090 dictionary keys, changelogs, and Mini-Wiki articles.',
        tag: 'Quality',
      },
    ],
    fixed: [
      {
        title: '6-Language Real Browser QA Fixes & Responsive Polish',
        description:
          'Localized remaining Dashboard/Sidebar ARIA labels and tooltips, PC Care Center rollback/area/availability badges, fixed legacy ES/FR wording issues, improved Current Rig action-bar wrapping, and refined Wiki search input padding.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — AI Assistant Hub, Coding Agent Bridge, Dual-Layer UI & 6 Languages',
    summary:
      'Pre-1.0 milestone of PC Tracker (with clean historical renumbering 0.1 → 0.5.1 → 0.6.0). Introduces the 100% local-first, zero-API-key AI ecosystem ("Ask Your AI" + AiChangeSet v1 + Local AI Workspace Bridge for Antigravity, Claude Code and Codex), the new dual-layer interface (Overview / Detailed), complete 6-language support, recurring maintenance routines, and deep architectural hardening. In progress for upcoming releases: Phase 3 — Local Live MCP Bridge (stdio + Windows Named Pipe) for live interaction directly from coding agents.',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Zero-Friction AI Assistant Hub ("Ask Your AI" without an API Key)',
        description:
          'Generate context-aware prompts for 4 scenarios (PC setup, upgrades, diagnostics/care, preferences & routines) including your compact rig state and live hardware scan. Paste answers from ChatGPT, Gemini, or Claude to inspect a deterministic Diff Preview (AiChangeSet v1) with granular selection, schema auto-repair, and atomic ACID commit to IndexedDB.',
        tag: 'AI Hub',
      },
      {
        title: 'Local AI Workspace Bridge for Antigravity, Claude Code & Codex',
        description:
          '1-click sync of a local workspace folder complete with AGENTS.md, CLAUDE.md, dynamically generated JSON Schema, context/rig-state.json, system-facts.json, skills, and an inbox/ folder for *.pctracker-patch.json files with Human-in-the-Loop review, global drag-and-drop, and automatic archiving.',
        tag: 'Coding Agents',
      },
      {
        title: 'Dual-Layer Interface (Overview vs Detailed)',
        description:
          'New calm Overview mode (4 core sections, minimal header, clean dashboard) alongside the full Detailed mode with all 10 sections, collapsible sidebar, translucent surfaces, and zero cognitive overload.',
        tag: 'Interface',
      },
      {
        title: 'Full 6-Language Support (IT, EN, ES, FR, DE, ZH)',
        description:
          'Complete localization with 1:1 key parity (over 3,000 keys per language), real-time multi-currency formatting, and automated guardrails against hardcoded strings.',
        tag: 'i18n',
      },
      {
        title: 'Recurring Maintenance Routines & Extended Scheduler',
        description:
          'Define and manage custom recurring routines (e.g., filter cleaning, S.M.A.R.T. checks, backups) configurable either manually or via AI patches and integrated into scheduler reminders.',
        tag: 'Maintenance',
      },
    ],
    improved: [
      {
        title: 'Pre-1.0 Chronological Realignment (0.1 → 0.5.1 → 0.6.0)',
        description:
          'Pre-1.0 releases have been cleanly renumbered from v0.1.0 through v0.6.0 (formerly v3.1.0–v3.2.1), paving the way for the official v1.0.0 milestone while keeping all local IndexedDB data intact.',
        tag: 'Release',
      },
      {
        title: 'Repository Maps for AI & Technical Skills',
        description:
          'Added AGENTS.md, CLAUDE.md, 3 operational playbooks in .agent/skills/, and architectural documentation in docs/ai-integration.md to streamline AI-assisted contributions and automation.',
        tag: 'Docs & AI',
      },
      {
        title: 'Roadmap v1.1+ (In Progress): Phase 3 — Live MCP Bridge',
        description:
          'Phase 3 of AI integration is already being designed: a local MCP server (stdio + Windows Named Pipe to Tauri) enabling authorized coding agents to query live telemetry, Win32 diagnostics, and prepare verified patches in real time.',
        tag: 'Roadmap',
      },
    ],
    fixed: [
      {
        title: 'Elimination of Import Cycles across Domain, Locales & Storage',
        description:
          'Removed latent barrel-file circular imports between pure domain engines, localization, and backupService, bringing the verification suite to 100% green across Vitest and Rust unit tests.',
        tag: 'Architecture',
      },
      {
        title: 'Auto-Updater Hardening, Responsive Header & Visual QA',
        description:
          'Hardened timeouts, Tauri 2 updater IPC error handling, React hook ordering, dropdown z-index layering, and Quick Setup spacing on compact viewports.',
        tag: 'Stability',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: 'Desktop Hotfix Release — Startup Protocol & NSIS Packaging Resolution',
    summary:
      'Maintenance hotfix for the Windows desktop binary: resolved a startup issue that could trigger localhost connection errors, removed residual test binaries from the installer package, and consolidated the custom-protocol feature for 100% standalone offline execution.',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Desktop Startup & Embedded Custom Protocol',
        description:
          'Fixed the unintended fallback to localhost:3000 in production by permanently enabling Tauri custom-protocol and embedding web assets directly into the native binary.',
        tag: 'Desktop',
      },
      {
        title: 'Installer Cleanup & Windows Shortcuts',
        description:
          'Removed the verify_facts test binary from the build directory so Desktop and Start Menu shortcuts always point exclusively to the main pc-tracker.exe application.',
        tag: 'Packaging',
      },
    ],
    fixed: [
      {
        title: 'Localhost Connection Error Fix (ERR_CONNECTION_REFUSED)',
        description:
          'Eliminated the WebView2 error screen caused by the missing custom-protocol feature flag in the compiled binary.',
        tag: 'Bugfix',
      },
      {
        title: 'Eliminated PowerShell Flash on Launch',
        description:
          'Removed the stray test console binary that was mistakenly launched instead of the PC Tracker GUI.',
        tag: 'Bugfix',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: 'PC Care Center Full Release — Deep Diagnostics, Hardware Intelligence & Smart Maintenance',
    summary:
      'Full stable release of PC Tracker completing all 12 development phases. PC Care Center adds AMD Radeon GPU telemetry (ADL FFI), CfgMgr32 hardware fault detection, commit-charge memory guard, native WHEA & Kernel-Power 41 event correlation, SCM services inspection, display & WASAPI audio diagnostics, Ethernet link speed checks, and native Wi-Fi signal analysis.',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'AMD Radeon Telemetry & Hotspot Monitoring',
        description:
          'Native FFI integration with AMD Display Library (ADL) to monitor VRAM/Core clocks, GPU load, Edge and Hotspot (Tjunction) temperatures, and fan speed across AMD Radeon graphics cards.',
        tag: 'AMD Radeon',
      },
      {
        title: 'Core Hardware Faults & CfgMgr32 Device Error Detection',
        description:
          'Real-time Win32 scan to spot faulty drivers and device error codes (Code 43, Code 10, etc.) before they trigger system instability.',
        tag: 'Diagnostics',
      },
      {
        title: 'Memory Commit Guard & Architecture Power Intelligence',
        description:
          'Advanced PSAPI commit-charge monitoring to prevent out-of-memory conditions plus power architecture detection (Desktop vs Laptop) with smart power-plan thresholds.',
        tag: 'Memory & Power',
      },
      {
        title: 'Deep Event Log Correlation (WHEA, BSOD, Disk)',
        description:
          'Inspects Windows system logs for critical WHEA hardware errors (Machine Check/PCIe), Kernel-Power 41 unexpected shutdowns, and NTFS/Disk corruption with smart double-penalty prevention.',
        tag: 'Event Log',
      },
      {
        title: 'Native Windows Services SCM Catalog',
        description:
          'Checks runtime state and startup type of essential Windows services (SysMain, WSearch, WinDefend, BITS, wuauserv) to keep the system running smoothly.',
        tag: 'Windows Services',
      },
      {
        title: 'Startup Apps Intelligence & Network ICMP Quality',
        description:
          'Analyzes auto-start applications (StartupApproved\\Run) by performance impact and runs on-demand latency, jitter, and packet-loss tests against Cloudflare, Google, and OpenDNS.',
        tag: 'Startup & Network',
      },
      {
        title: 'Display Diagnostics & Audio Latency Intelligence',
        description:
          'Detects multi-monitor setups and capped refresh rates (e.g., 144Hz stuck at 60Hz) alongside WASAPI audio engine sample rate and latency analysis.',
        tag: 'Display & Audio',
      },
      {
        title: 'Network Adapter Link Speed & Wi-Fi Signal Intelligence',
        description:
          'Detects Ethernet link downgrades (Gigabit falling back to 100 Mbps) and native Wi-Fi radio metrics (802.11ax/ac standard, 2.4/5/6 GHz band, RSSI dBm, and signal quality).',
        tag: 'Connectivity',
      },
      {
        title: 'System Care Center Comprehensive Health Report Export',
        description:
          'One-click export of the complete system diagnostic report in structured Markdown (.md) and JSON formats aligned with the Local-First philosophy.',
        tag: 'Report Export',
      },
    ],
    improved: [
      {
        title: 'Official Graduation from Beta (v0.5.0 Stable)',
        description:
          'All calculation engines, event lifecycle management, Time Travel, Checkpoints, maintenance recommendations, and hardware diagnostics are complete and fully validated.',
      },
      {
        title: 'Refined Design System & Micro-Interactions',
        description:
          'Harmonized visual feedback, reactive diagnostic banners with direct remediation actions, and strict adherence to "Anti AI-Slop" and "Less, but better" principles.',
      },
    ],
    fixed: [
      {
        title: 'Prevention of Metric Overwrites & Double Diagnostic Penalties',
        description:
          'Clean separation between native hardware sensor readings and architectural fallbacks, eliminating false positives in Health Score computation.',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: 'PC Care Center (Beta) — Live Win32/NVML Telemetry, Health & Optimization Engine',
    summary:
      'A major milestone for PC Tracker: introducing the PC Care Center with native real-time hardware monitoring (CPU, RAM, NVIDIA GPU via NVML, and Disks), a deterministic rule-based Health Score (0-100), and a proactive optimization hub with transparent actions.',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Native Hardware Monitoring & Live Telemetry',
        description:
          'High-performance snapshots with Win32 sampling (CPU load via GetSystemTimes, physical & commit memory via GlobalMemoryStatusEx, disks) and dynamic NVIDIA NVML GPU telemetry (VRAM load, temperatures, fans, clocks).',
        tag: 'Telemetry',
      },
      {
        title: 'Deterministic Health Engine & Health Score (0-100)',
        description:
          'Continuous deterministic evaluation of system health: S.M.A.R.T. disk telemetry, RAM saturation, peak temperatures vs Personal Baseline, thermal paste and dust-filter wear, SFC integrity, and Secure Boot.',
        tag: 'PC Health',
      },
      {
        title: 'Optimization Engine & Personal Baseline',
        description:
          'Context-aware optimization recommendations with risk badges (SSD TRIM, Cleanmgr disk cleanup, restore points, SFC repair, DirectX shader cache, and high-performance power plan) paired with your Daily Reference Profile.',
        tag: 'Optimization',
      },
      {
        title: 'Smart Pause & Resource Guard',
        description:
          'Zero-bloat architecture that automatically suspends polling when minimized or in the background, ensuring zero CPU overhead during gaming.',
        tag: 'Performance',
      },
      {
        title: 'Unified 5-Tab PC Care Center Navigation',
        description:
          'Modular layout organized into Overview, Live Monitoring, Maintenance Log, Windows Tools, and Tuning Journal with reactive indicators and deep-link support.',
        tag: 'Interface',
      },
    ],
    improved: [
      {
        title: 'Dashboard Pulse Signal ("PC Care & Health")',
        description:
          'Dynamic status pill on the main dashboard displaying overall PC health at a glance with 1-click navigation to remediation.',
        tag: 'Dashboard',
      },
      {
        title: 'Command Palette Deep Navigation (Ctrl+K)',
        description:
          'Added direct commands to jump straight to "PC Care Overview" and "Live Hardware Monitoring".',
        tag: 'Productivity',
      },
    ],
    fixed: [
      {
        title: 'Zero-Mock Architecture & Graceful Fallbacks',
        description:
          'Strict elimination of placeholder readings: non-desktop environments or systems without NVIDIA GPUs clearly display "Unavailable" instead of fabricated data.',
        tag: 'Reliability',
      },
      {
        title: 'Memory Integrity & Zero Database Pollution',
        description:
          'Live telemetry stays strictly inside a volatile 30-sample ring buffer, keeping IndexedDB clean and fast as the Single Source of Truth.',
        tag: 'Stability',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: 'Global Command Palette (Ctrl+K), Rig Comparison & Deep Navigation',
    summary:
      'A pivotal release for productivity and hardware analysis: a universal Command Palette to search and jump anywhere in an instant, the Rig Comparison diff engine with cost and power deltas, and a synchronized 3-tier Navigation Foundation.',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Global Command Palette (Ctrl+K / Cmd+K)',
        description:
          'Spotlight-style interface accessible from any screen to run quick actions, deep-link into sub-tabs, and search real components instantaneously.',
        tag: 'Productivity',
      },
      {
        title: 'Rig Comparison (Hardware Build Diff)',
        description:
          'Point-by-point diff between your Current Rig, frozen historical Checkpoints, or timeline dates with cost deltas (€ and %), part count changes, and Power Budget deltas in Watts (W).',
        tag: 'Analysis',
      },
      {
        title: 'Navigation Foundation & Deep Tab Navigation',
        description:
          'Reactive navigation layer supporting strongly typed NavigationTargets, instant sub-tab synchronization on mounted pages, and contextual return.',
        tag: 'Navigation',
      },
    ],
    improved: [
      {
        title: '1-Click Swap ⇄ Comparison Button',
        description:
          'Instantly flips the comparison baseline with immediate mirrored recalculation of all cost and wattage differentials.',
        tag: 'UX',
      },
      {
        title: 'Direct Entry Points to Rig Comparison',
        description:
          'Added "Compare Builds" in the Current Rig header and "Compare with Current Rig" directly inside Checkpoint banners.',
        tag: 'Interface',
      },
    ],
    fixed: [
      {
        title: 'Zero-Cost Build Calculation Resilience',
        description:
          'Complete guard against division-by-zero and NaN values on builds with no recorded purchase cost.',
        tag: 'Reliability',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: 'Hardware Intelligence, Power Budget & Sales Hub',
    summary:
      'A major upgrade for PC Tracker introducing complete TDP power-draw monitoring, a professional resale listing generator, and the local Receipt Vault.',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Power Budget & TDP Draw Estimation',
        description:
          'Automatic estimation of peak, typical load, and idle wattage, plus PSU adequacy validation with safety headroom and hardware recommendations.',
        tag: 'Hardware',
      },
      {
        title: 'Automatic Resale Listing Generator',
        description:
          '1-click generation of marketplace-ready listings (Subito.it, eBay, Vinted) with character-compliant titles, verified usage duration, and an AI super-prompt.',
        tag: 'Marketplace',
      },
      {
        title: 'Warranty Tracking & Receipt Vault',
        description:
          'Warranty countdown tracking with human-readable remaining periods and local IndexedDB storage for PDF/image receipts, invoices, and RMA documents.',
        tag: 'Security',
      },
      {
        title: 'Update Notification System & Release Notes',
        description:
          'Pulsing badge when a new release is published on GitHub plus an automatic post-update modal summarizing everything new.',
        tag: 'System',
      },
    ],
    improved: [
      {
        title: 'Auto-Updater with Minisign Ed25519 Cryptographic Verification',
        description:
          'Secure verification and installation of Windows desktop updates straight from GitHub Releases with automatic restart.',
      },
      {
        title: 'Reorganized 4-Area Navigation',
        description:
          'Refreshed sidebar with dynamic badges for stored components ready to sell and high-contrast visual hierarchy.',
      },
      {
        title: 'Rendering Performance & IndexedDB Stability',
        description:
          'Optimized component loading with dedicated indices and isolated transactions to prevent memory stalls.',
      },
    ],
    fixed: [
      {
        title: 'Leap-Year Warranty Date Calculation Fix',
        description:
          'Resolved an off-by-one calendar drift when computing exact remaining warranty months across leap years.',
      },
      {
        title: 'PDF Preview Rendering in Receipt Vault',
        description:
          'Improved cross-browser compatibility for inline PDF invoice previews.',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: 'Time Travel, Checkpoint Engine & Historical Time Machine',
    summary:
      'Introducing the hardware Time Machine to travel back in time and reconstruct your exact PC configuration on any historical date.',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Time Travel Point-in-Time Rig Reconstruction',
        description:
          'Pick any past date on the timeline to inspect the exact set of components installed in your PC on that day.',
        tag: 'Timeline',
      },
      {
        title: 'Immutable Checkpoints with Frozen Snapshots',
        description:
          'Save voluntary historical snapshots of your rig with transparent discrepancy detection against live event history.',
        tag: 'Backup',
      },
    ],
    improved: [
      {
        title: 'Formal 4-Metric Financial Engine',
        description:
          'Clear separation between Historical Spend, Sales Recovered, Net Historical Cost, and Current Rig Cost.',
      },
    ],
    fixed: [
      {
        title: 'Same-Day Micro-Event Chronological Ordering',
        description:
          'Fixed accurate ordering for multiple installs and uninstalls recorded on the same calendar date.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'PC Tracker First Release: Local-First Foundations',
    summary:
      'First official release of PC Tracker for managing the complete lifecycle of your computer, hardware parts, spending, and upgrades.',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Event-Driven Architecture on IndexedDB',
        description:
          'Stable component identities driven by chronological events (Purchase, Install, Uninstall, Sale, Extra Expense).',
        tag: 'Core',
      },
      {
        title: 'Generational Upgrade Wizard',
        description:
          'Guided swap from old to new hardware with automatic net upgrade cost calculation.',
        tag: 'Hardware',
      },
    ],
    improved: [
      {
        title: 'Dark Hardware Enthusiast Design',
        description:
          'Cyan, emerald, and ruby functional palette crafted in 100% Vanilla CSS with crisp micro-interactions and zero external UI frameworks.',
      },
    ],
    fixed: [
      {
        title: 'Backup JSON Validation',
        description:
          'Restore workflow with detailed preview and schema versioning to prevent accidental data overwrites.',
      },
    ],
  },
];
