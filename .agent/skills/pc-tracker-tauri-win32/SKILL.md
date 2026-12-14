---
name: pc-tracker-tauri-win32
description: Patterns and safety boundaries for extending Rust Win32 commands, hardware detection, live telemetry, diagnostics, and Tauri 2 capabilities in src-tauri/.
---

# PC Tracker Tauri 2 & Win32 Rust Playbook

## 1. Command Registration & Separation of Concerns
- All Tauri commands are registered in `src-tauri/src/lib.rs` (`tauri::generate_handler![]`).
- Module boundaries:
  - `hardware.rs`: OS hardware inventory detection (`detect_hardware`).
  - `monitoring.rs`: Live telemetry (`get_monitoring_snapshot`, Win32 + NVML + AMD ADL dynamic FFI).
  - `diagnostics.rs`: Structured read-only system facts (`get_system_diagnostics_snapshot`, CfgMgr32, PSAPI, Event Log `wevtapi.dll`, SCM `advapi32.dll`).
  - `windows_tools.rs`: Storage, SMART, security audit, display/audio/network probes, and user-initiated Windows maintenance actions.

## 2. Safety & Human-in-the-Loop Policy
- **Read-only probes** (`detect_hardware`, `get_monitoring_snapshot`, `get_system_diagnostics_snapshot`, `scan_storage_volumes`, `query_*`) must never mutate OS state and must degrade gracefully with explicit `availability` statuses (`available`, `unavailable`, `unsupported`, `permission_error`, `error`).
- **System-mutating or UAC-elevated actions** (`run_ssd_trim`, `empty_recycle_bin`, `set_hibernate_enabled`, `verify_system_files`, `create_restore_point`, `enable_ultimate_performance`, `clean_component_store`, `reboot_to_uefi`) must ONLY be triggered by explicit user confirmation in the UI—never silently by background jobs or external AI agents.
- Every frontend adapter in `src/services/` must check `isDesktopApp()` and provide a clean deterministic Web/Vitest fallback.

## 3. Verification
```powershell
cargo test --manifest-path src-tauri/Cargo.toml
npm run build
npm run audit:privacy
```
