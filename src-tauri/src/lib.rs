pub mod win32_util;
pub mod hardware;
pub mod windows_tools;
pub mod monitoring;
pub mod diagnostics;
pub mod mcp_bridge;
pub mod mcp_server;
pub mod ai_workspace;

use tauri::{Emitter, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_log::Builder::new().build())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .manage(mcp_bridge::McpBridgeState::new())
    .setup(|app| {
      let state = app.state::<mcp_bridge::McpBridgeState>();
      let app_handle = app.handle().clone();
      state.core.set_event_sink(std::sync::Arc::new(move |event_name, payload| {
        let _ = app_handle.emit(event_name, payload);
      }));
      // Bridge startup is controlled by IndexedDB settings.mcpBridgeEnabled via AppShell.
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      hardware::detect_hardware,
      windows_tools::check_system_elevation,
      windows_tools::scan_storage_volumes,
      windows_tools::query_trim_config,
      windows_tools::run_ssd_trim,
      windows_tools::query_recycle_bin,
      windows_tools::empty_recycle_bin,
      windows_tools::get_hibernate_status,
      windows_tools::set_hibernate_enabled,
      windows_tools::open_disk_cleanup,
      windows_tools::verify_system_files,
      windows_tools::check_disk_readonly,
      windows_tools::create_restore_point,
      windows_tools::query_security_audit,
      windows_tools::get_storage_smart_health,
      windows_tools::enable_ultimate_performance,
      windows_tools::clean_gpu_shader_cache,
      windows_tools::clean_component_store,
      windows_tools::reboot_to_uefi,
      windows_tools::check_winget_updates,
      windows_tools::query_startup_apps,
      windows_tools::open_startup_settings,
      windows_tools::run_network_diagnostics,
      windows_tools::query_windows_update_status,
      windows_tools::query_display_diagnostics,
      windows_tools::detect_audio_glitches_or_status,
      windows_tools::open_display_settings,
      windows_tools::open_sound_settings,
      windows_tools::query_network_adapter_details,
      windows_tools::query_wifi_signal_metrics,
      monitoring::get_monitoring_snapshot,
      diagnostics::get_system_diagnostics_snapshot,
      mcp_bridge::mcp_sync_rig_state,
      mcp_bridge::mcp_get_bridge_status,
      mcp_bridge::mcp_set_bridge_enabled,
      mcp_bridge::mcp_list_pending_proposals,
      mcp_bridge::mcp_resolve_patch_proposal,
      mcp_bridge::mcp_resolve_windows_action,
      ai_workspace::ai_workspace_sync,
      ai_workspace::ai_workspace_scan_inbox,
      ai_workspace::ai_workspace_archive_patch,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
