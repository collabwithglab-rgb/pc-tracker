use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::win32_util::{
    is_valid_mcp_pipe_name, read_bounded_line, validate_restore_point_description, BoundedLine,
};
use crate::{diagnostics, hardware, monitoring, windows_tools};

pub const MCP_MAX_CONCURRENT_WORKERS: usize = 16;

pub type BridgeEventCallback = Arc<dyn Fn(&str, Value) + Send + Sync>;

pub const MCP_SERVER_NAME: &str = "pc-tracker-mcp";
pub const MCP_MAX_PAYLOAD_BYTES: usize = 1_048_576; // 1 MiB
pub const MCP_MAX_QUEUE_ITEMS: usize = 25;

/// Stato componente sincronizzato dal frontend IndexedDB (read-only cache per MCP).
#[derive(Serialize, Deserialize, Debug, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct McpSyncedComponent {
    pub id: String,
    pub category: String,
    pub brand: String,
    pub name: String,
    pub model: String,
    pub status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub slot_or_location: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub purchase_date: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub purchase_price: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub power_rating: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub events: Option<Vec<Value>>,
}

/// Snapshot compatto sincronizzato dal frontend (senza blob ricevute binarie).
#[derive(Serialize, Deserialize, Debug, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct McpSyncedRigState {
    pub exported_at: String,
    pub rig: Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub financial_summary: Option<Value>,
    #[serde(default)]
    pub components: Vec<McpSyncedComponent>,
    #[serde(default)]
    pub upgrades_count: usize,
    #[serde(default)]
    pub recent_maintenance: Vec<Value>,
    #[serde(default)]
    pub maintenance_routines: Vec<Value>,
    #[serde(default)]
    pub tuning_profiles: Vec<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub health_summary: Option<Value>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct McpPendingPatchProposal {
    pub proposal_id: String,
    pub received_at: String,
    pub agent_name: Option<String>,
    pub summary: Option<String>,
    pub patch_json: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct McpPendingWindowsAction {
    pub action_proposal_id: String,
    pub received_at: String,
    pub agent_name: Option<String>,
    pub action: String,
    pub reason: String,
    pub drive_letter: Option<String>,
    pub description: Option<String>,
    pub enabled: Option<bool>,
    pub requires_elevation: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct McpPendingProposalsBundle {
    pub patches: Vec<McpPendingPatchProposal>,
    pub windows_actions: Vec<McpPendingWindowsAction>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct McpBridgeStatus {
    pub supported: bool,
    pub enabled: bool,
    pub listening: bool,
    pub pipe_name: String,
    pub executable_path: String,
    pub server_name: String,
    pub server_version: String,
    pub pending_proposals_count: usize,
    pub pending_actions_count: usize,
    pub total_requests_served: u64,
    pub last_request_at: Option<String>,
    pub last_error: Option<String>,
    pub rig_state_synced: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PipeIpcRequest {
    pub id: String,
    pub method: String,
    #[serde(default)]
    pub tool: Option<String>,
    #[serde(default)]
    pub arguments: Value,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PipeIpcResponse {
    pub id: String,
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

pub struct McpBridgeCore {
    pub pipe_name: String,
    pub enabled: AtomicBool,
    pub running: AtomicBool,
    pub listening: AtomicBool,
    pub total_requests_served: AtomicU64,
    pub seq_counter: AtomicU64,
    pub last_request_at: Mutex<Option<String>>,
    pub last_error: Mutex<Option<String>>,
    pub rig_state: Mutex<Option<McpSyncedRigState>>,
    pub pending_patches: Mutex<Vec<McpPendingPatchProposal>>,
    pub pending_actions: Mutex<Vec<McpPendingWindowsAction>>,
    pub event_sink: Mutex<Option<BridgeEventCallback>>,
    #[cfg(target_os = "windows")]
    listener_thread: Mutex<Option<std::thread::JoinHandle<()>>>,
    #[cfg(target_os = "windows")]
    active_workers: AtomicUsize,
}

#[derive(Clone)]
pub struct McpBridgeState {
    pub core: Arc<McpBridgeCore>,
}

impl McpBridgeState {
    pub fn new() -> Self {
        Self {
            core: McpBridgeCore::new(default_pipe_name()),
        }
    }
}

impl Default for McpBridgeState {
    fn default() -> Self {
        Self::new()
    }
}

/// Formatta l'istante UTC corrente in ISO-8601 (`YYYY-MM-DDTHH:MM:SSZ`) senza dipendenze esterne.
pub fn utc_now_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    format_unix_secs_iso(secs)
}

pub fn format_unix_secs_iso(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3_600;
    let minute = (rem % 3_600) / 60;
    let second = rem % 60;

    // Howard Hinnant civil-from-days algorithm (UTC)
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + if m <= 2 { 1 } else { 0 };

    format!(
        "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}Z",
        year, m, d, hour, minute, second
    )
}

pub fn sanitize_user_slug(raw: &str) -> String {
    let mut out = String::with_capacity(24);
    let mut prev_underscore = false;
    for ch in raw.chars() {
        if ch.is_ascii_alphanumeric() || ch == '-' {
            out.push(ch.to_ascii_lowercase());
            prev_underscore = false;
        } else if !prev_underscore && !out.is_empty() {
            out.push('_');
            prev_underscore = true;
        }
        if out.len() >= 24 {
            break;
        }
    }
    let trimmed = out.trim_matches('_').to_string();
    if trimmed.is_empty() {
        "local".to_string()
    } else {
        trimmed
    }
}

pub fn default_pipe_name() -> String {
    if let Ok(custom) = std::env::var("PC_TRACKER_MCP_PIPE") {
        let trimmed = custom.trim();
        if is_valid_mcp_pipe_name(trimmed) {
            return trimmed.to_string();
        }
    }
    let user = std::env::var("USERNAME")
        .or_else(|_| std::env::var("USER"))
        .unwrap_or_else(|_| "local".to_string());
    let slug = sanitize_user_slug(&user);
    format!(r"\\.\pipe\pc-tracker-mcp-{}", slug)
}

/// Costruisce una stringa SDDL protetta con Mandatory Integrity Label (Medium) che autorizza
/// esclusivamente il SID dell'utente corrente e SYSTEM.
pub fn build_user_pipe_sddl(user_sid: &str) -> Option<String> {
    let trimmed = user_sid.trim();
    if !trimmed.starts_with("S-1-") || trimmed.len() < 8 {
        return None;
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-')
    {
        return None;
    }
    Some(format!("D:P(A;;GA;;;{})(A;;GA;;;SY)S:(ML;;NW;;;ME)", trimmed))
}

/// Rimuove ricorsivamente chiavi pericolose (CWE-1321 prototype pollution) da qualsiasi JSON in ingresso.
pub fn sanitize_json_value(val: Value) -> Value {
    match val {
        Value::Object(map) => {
            let mut clean = serde_json::Map::new();
            for (k, v) in map {
                if k == "__proto__" || k == "constructor" || k == "prototype" {
                    continue;
                }
                clean.insert(k, sanitize_json_value(v));
            }
            Value::Object(clean)
        }
        Value::Array(arr) => Value::Array(arr.into_iter().map(sanitize_json_value).collect()),
        other => other,
    }
}

#[derive(Debug, Clone, Copy)]
pub struct WindowsActionRule {
    pub action: &'static str,
    pub requires_elevation: bool,
}

pub const ALLOWED_WINDOWS_ACTIONS: &[WindowsActionRule] = &[
    WindowsActionRule { action: "run_ssd_trim", requires_elevation: true },
    WindowsActionRule { action: "clean_gpu_shader_cache", requires_elevation: false },
    WindowsActionRule { action: "verify_system_files", requires_elevation: true },
    WindowsActionRule { action: "check_disk_readonly", requires_elevation: true },
    WindowsActionRule { action: "create_restore_point", requires_elevation: true },
    WindowsActionRule { action: "clean_component_store", requires_elevation: true },
    WindowsActionRule { action: "enable_ultimate_performance", requires_elevation: true },
    WindowsActionRule { action: "empty_recycle_bin", requires_elevation: false },
    WindowsActionRule { action: "set_hibernate_enabled", requires_elevation: true },
    WindowsActionRule { action: "open_disk_cleanup", requires_elevation: false },
    WindowsActionRule { action: "open_display_settings", requires_elevation: false },
    WindowsActionRule { action: "open_sound_settings", requires_elevation: false },
    WindowsActionRule { action: "open_startup_settings", requires_elevation: false },
    WindowsActionRule { action: "reboot_to_uefi", requires_elevation: true },
];

pub fn find_windows_action_rule(action: &str) -> Option<WindowsActionRule> {
    ALLOWED_WINDOWS_ACTIONS
        .iter()
        .copied()
        .find(|r| r.action == action)
}

pub fn normalize_drive_letter(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim().trim_end_matches(':').trim_end_matches('\\');
    if trimmed.len() == 1 {
        let ch = trimmed.chars().next().unwrap();
        if ch.is_ascii_alphabetic() {
            return Ok(ch.to_ascii_uppercase().to_string());
        }
    }
    Err(format!(
        "Invalid driveLetter '{}': expected a single ASCII drive letter like 'C' or 'C:'.",
        raw
    ))
}

const KNOWN_PATCH_KEYS: &[&str] = &[
    "settingsPatch",
    "upsertComponents",
    "addEvents",
    "recordUpgrades",
    "addMaintenance",
    "addTuningProfiles",
    "upsertRoutines",
];

pub fn validate_and_extract_changeset(
    raw_args: Value,
) -> Result<(Value, Option<String>, Option<String>), String> {
    let sanitized_args = sanitize_json_value(raw_args);
    let obj = sanitized_args
        .as_object()
        .ok_or_else(|| "Arguments must be a JSON object.".to_string())?;

    let agent_name = obj
        .get("agentName")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().chars().take(80).collect::<String>())
        .filter(|s| !s.is_empty());

    let mut candidate_val = if let Some(cs) = obj.get("changeSet") {
        if let Some(s) = cs.as_str() {
            let parsed: Value = serde_json::from_str(s)
                .map_err(|e| format!("Invalid JSON inside changeSet string: {}", e))?;
            sanitize_json_value(parsed)
        } else {
            cs.clone()
        }
    } else {
        sanitized_args.clone()
    };

    let cs_obj = candidate_val
        .as_object_mut()
        .ok_or_else(|| "changeSet must be a JSON object conforming to AiChangeSet v1.".to_string())?;

    if cs_obj.contains_key("schemaVersion") {
        return Err(
            "Received a full database backup (schemaVersion) instead of an AiChangeSet v1 patch (patchVersion: 1)."
                .to_string(),
        );
    }

    if let Some(pv) = cs_obj.get("patchVersion") {
        if pv.as_u64() != Some(1) {
            return Err(format!(
                "Unsupported patchVersion '{}': PC Tracker requires patchVersion: 1.",
                pv
            ));
        }
    } else {
        let has_known = KNOWN_PATCH_KEYS.iter().any(|k| cs_obj.contains_key(*k));
        if !has_known {
            return Err(
                "Missing 'patchVersion: 1' and no AiChangeSet operation keys were found."
                    .to_string(),
            );
        }
        cs_obj.insert("patchVersion".to_string(), json!(1));
    }

    let has_operation = KNOWN_PATCH_KEYS.iter().any(|k| match cs_obj.get(*k) {
        Some(Value::Array(a)) => !a.is_empty(),
        Some(Value::Object(m)) => !m.is_empty(),
        _ => false,
    });
    if !has_operation {
        return Err(
            "AiChangeSet contains no operations (expected at least one of settingsPatch, upsertComponents, addEvents, recordUpgrades, addMaintenance, addTuningProfiles, upsertRoutines)."
                .to_string(),
        );
    }

    for array_key in &[
        "upsertComponents",
        "addEvents",
        "recordUpgrades",
        "addMaintenance",
        "addTuningProfiles",
        "upsertRoutines",
    ] {
        if let Some(val) = cs_obj.get(*array_key) {
            if !val.is_array() {
                return Err(format!("Field '{}' must be an array.", array_key));
            }
        }
    }

    if let Some(agent) = agent_name.as_ref() {
        if !cs_obj.contains_key("generatedBy") {
            cs_obj.insert("generatedBy".to_string(), Value::String(agent.clone()));
        }
    }

    let summary = cs_obj
        .get("summary")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().chars().take(240).collect::<String>())
        .filter(|s| !s.is_empty());

    let serialized = serde_json::to_string_pretty(&candidate_val)
        .map_err(|e| format!("Failed to serialize changeSet: {}", e))?;
    if serialized.len() > MCP_MAX_PAYLOAD_BYTES {
        return Err(format!(
            "AiChangeSet payload exceeds maximum allowed size ({} bytes).",
            MCP_MAX_PAYLOAD_BYTES
        ));
    }

    Ok((candidate_val, summary, agent_name))
}

impl McpBridgeCore {
    pub fn new(pipe_name: String) -> Arc<Self> {
        Arc::new(Self {
            pipe_name,
            enabled: AtomicBool::new(false),
            running: AtomicBool::new(false),
            listening: AtomicBool::new(false),
            total_requests_served: AtomicU64::new(0),
            seq_counter: AtomicU64::new(1),
            last_request_at: Mutex::new(None),
            last_error: Mutex::new(None),
            rig_state: Mutex::new(None),
            pending_patches: Mutex::new(Vec::new()),
            pending_actions: Mutex::new(Vec::new()),
            event_sink: Mutex::new(None),
            #[cfg(target_os = "windows")]
            listener_thread: Mutex::new(None),
            #[cfg(target_os = "windows")]
            active_workers: AtomicUsize::new(0),
        })
    }

    pub fn set_event_sink(&self, sink: BridgeEventCallback) {
        if let Ok(mut guard) = self.event_sink.lock() {
            *guard = Some(sink);
        }
    }

    fn emit_bridge_event(&self, event_name: &str, payload: Value) {
        let cb = self.event_sink.lock().ok().and_then(|g| g.clone());
        if let Some(sink) = cb {
            sink(event_name, payload);
        }
    }

    pub fn next_id(&self, prefix: &str) -> String {
        let seq = self.seq_counter.fetch_add(1, Ordering::SeqCst);
        let millis = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis();
        format!("{}-{}-{}", prefix, millis, seq)
    }

    pub fn sync_rig_state(&self, state: McpSyncedRigState) {
        if let Ok(mut guard) = self.rig_state.lock() {
            *guard = Some(state);
        }
    }

    pub fn get_status(&self) -> McpBridgeStatus {
        let exe_path = std::env::current_exe()
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|_| "pc-tracker.exe".to_string());

        let pending_proposals_count = self
            .pending_patches
            .lock()
            .map(|v| v.len())
            .unwrap_or(0);
        let pending_actions_count = self
            .pending_actions
            .lock()
            .map(|v| v.len())
            .unwrap_or(0);
        let last_request_at = self
            .last_request_at
            .lock()
            .ok()
            .and_then(|g| g.clone());
        let last_error = self
            .last_error
            .lock()
            .ok()
            .and_then(|g| g.clone());
        let rig_state_synced = self
            .rig_state
            .lock()
            .map(|g| g.is_some())
            .unwrap_or(false);

        McpBridgeStatus {
            supported: cfg!(target_os = "windows"),
            enabled: self.enabled.load(Ordering::SeqCst),
            listening: self.listening.load(Ordering::SeqCst),
            pipe_name: self.pipe_name.clone(),
            executable_path: exe_path,
            server_name: MCP_SERVER_NAME.to_string(),
            server_version: env!("CARGO_PKG_VERSION").to_string(),
            pending_proposals_count,
            pending_actions_count,
            total_requests_served: self.total_requests_served.load(Ordering::SeqCst),
            last_request_at,
            last_error,
            rig_state_synced,
        }
    }

    pub fn list_pending(&self) -> McpPendingProposalsBundle {
        let patches = self
            .pending_patches
            .lock()
            .map(|v| v.clone())
            .unwrap_or_default();
        let windows_actions = self
            .pending_actions
            .lock()
            .map(|v| v.clone())
            .unwrap_or_default();
        McpPendingProposalsBundle {
            patches,
            windows_actions,
        }
    }

    pub fn resolve_patch_proposal(&self, proposal_id: &str) -> bool {
        let removed = if let Ok(mut list) = self.pending_patches.lock() {
            let before = list.len();
            list.retain(|p| p.proposal_id != proposal_id);
            list.len() < before
        } else {
            false
        };
        if removed {
            self.emit_status_event();
        }
        removed
    }

    pub fn resolve_windows_action(&self, action_proposal_id: &str) -> bool {
        let removed = if let Ok(mut list) = self.pending_actions.lock() {
            let before = list.len();
            list.retain(|a| a.action_proposal_id != action_proposal_id);
            list.len() < before
        } else {
            false
        };
        if removed {
            self.emit_status_event();
        }
        removed
    }

    fn emit_status_event(&self) {
        if let Ok(payload) = serde_json::to_value(self.get_status()) {
            self.emit_bridge_event("mcp://bridge-status-changed", payload);
        }
    }

    /// Gestisce una chiamata IPC in ingresso dalla pipe locale (o in test unitari).
    pub fn handle_ipc_request(&self, req: PipeIpcRequest) -> PipeIpcResponse {
        if !self.enabled.load(Ordering::SeqCst) {
            return PipeIpcResponse {
                id: req.id,
                ok: false,
                result: None,
                error: Some("PC Tracker Live MCP Bridge is currently disabled by user settings.".to_string()),
            };
        }

        self.total_requests_served.fetch_add(1, Ordering::SeqCst);
        if let Ok(mut ts) = self.last_request_at.lock() {
            *ts = Some(utc_now_iso());
        }

        if req.method == "ping" {
            return PipeIpcResponse {
                id: req.id,
                ok: true,
                result: Some(json!({
                    "pong": true,
                    "server": MCP_SERVER_NAME,
                    "version": env!("CARGO_PKG_VERSION"),
                    "pipeName": self.pipe_name,
                })),
                error: None,
            };
        }

        if req.method != "tool_call" {
            return PipeIpcResponse {
                id: req.id,
                ok: false,
                result: None,
                error: Some(format!("Unsupported IPC method: {}", req.method)),
            };
        }

        let tool_name = req.tool.unwrap_or_default();
        match self.dispatch_tool(&tool_name, req.arguments) {
            Ok(val) => PipeIpcResponse {
                id: req.id,
                ok: true,
                result: Some(val),
                error: None,
            },
            Err(err) => PipeIpcResponse {
                id: req.id,
                ok: false,
                result: None,
                error: Some(err),
            },
        }
    }

    pub fn dispatch_tool(&self, tool_name: &str, args: Value) -> Result<Value, String> {
        match tool_name {
            "get_rig_summary" => self.tool_get_rig_summary(args),
            "list_components" => self.tool_list_components(args),
            "run_hardware_detection" => Ok(json!({
                "detectedAt": utc_now_iso(),
                "components": hardware::detect_hardware_sync(),
            })),
            "get_diagnostics_snapshot" => self.tool_get_diagnostics_snapshot(args),
            "get_monitoring_snapshot" => {
                let snap = monitoring::get_monitoring_snapshot_native();
                serde_json::to_value(snap).map_err(|e| e.to_string())
            }
            "propose_changeset" => self.tool_propose_changeset(args),
            "propose_windows_action" => self.tool_propose_windows_action(args),
            other => Err(format!("Unknown MCP tool '{}'.", other)),
        }
    }

    fn tool_get_rig_summary(&self, args: Value) -> Result<Value, String> {
        let include_prices = args
            .get("includePrices")
            .and_then(|v| v.as_bool())
            .unwrap_or(true);

        let guard = self.rig_state.lock().map_err(|_| "State lock poisoned".to_string())?;
        let Some(state) = guard.as_ref() else {
            return Ok(json!({
                "synced": false,
                "message": "PC Tracker rig state has not finished syncing from IndexedDB yet. Ensure the app window is open and retry shortly."
            }));
        };

        let mut in_use_count = 0usize;
        let mut in_storage_count = 0usize;
        let mut installed_summary = Vec::new();
        let mut total_tdp_watts = 0f64;

        for c in &state.components {
            if c.status == "IN_USE" {
                in_use_count += 1;
                if let Some(w) = c.power_rating {
                    if c.category != "psu" && c.category != "monitor" {
                        total_tdp_watts += w;
                    }
                }
                installed_summary.push(json!({
                    "id": c.id,
                    "category": c.category,
                    "brand": c.brand,
                    "name": c.name,
                    "model": c.model,
                    "slotOrLocation": c.slot_or_location,
                    "powerRating": c.power_rating,
                    "purchaseDate": c.purchase_date,
                    "purchasePrice": if include_prices { c.purchase_price } else { None },
                }));
            } else if c.status == "IN_STORAGE" {
                in_storage_count += 1;
            }
        }

        Ok(json!({
            "synced": true,
            "exportedAt": state.exported_at,
            "rig": state.rig,
            "counts": {
                "totalComponents": state.components.len(),
                "inUse": in_use_count,
                "inStorage": in_storage_count,
                "upgrades": state.upgrades_count,
                "recentMaintenance": state.recent_maintenance.len(),
                "maintenanceRoutines": state.maintenance_routines.len(),
                "tuningProfiles": state.tuning_profiles.len(),
            },
            "estimatedInstalledTdpWatts": total_tdp_watts.round(),
            "financialSummary": if include_prices { state.financial_summary.clone() } else { None },
            "installedComponents": installed_summary,
            "maintenanceRoutines": state.maintenance_routines,
            "healthSummary": state.health_summary,
        }))
    }

    fn tool_list_components(&self, args: Value) -> Result<Value, String> {
        let status_filter = args
            .get("status")
            .and_then(|v| v.as_str())
            .map(|s| s.trim().to_uppercase())
            .filter(|s| !s.is_empty());
        let category_filter = args
            .get("category")
            .and_then(|v| v.as_str())
            .map(|s| s.trim().to_lowercase())
            .filter(|s| !s.is_empty());
        let include_events = args
            .get("includeEvents")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);
        let include_prices = args
            .get("includePrices")
            .and_then(|v| v.as_bool())
            .unwrap_or(true);

        let guard = self.rig_state.lock().map_err(|_| "State lock poisoned".to_string())?;
        let Some(state) = guard.as_ref() else {
            return Ok(json!({
                "synced": false,
                "components": [],
                "message": "PC Tracker rig state has not finished syncing from IndexedDB yet."
            }));
        };

        let items: Vec<Value> = state
            .components
            .iter()
            .filter(|c| {
                if let Some(ref st) = status_filter {
                    if c.status.to_uppercase() != *st {
                        return false;
                    }
                }
                if let Some(ref cat) = category_filter {
                    if c.category.to_lowercase() != *cat {
                        return false;
                    }
                }
                true
            })
            .map(|c| {
                let mut obj = json!({
                    "id": c.id,
                    "category": c.category,
                    "brand": c.brand,
                    "name": c.name,
                    "model": c.model,
                    "status": c.status,
                    "slotOrLocation": c.slot_or_location,
                    "purchaseDate": c.purchase_date,
                    "powerRating": c.power_rating,
                    "notes": c.notes,
                });
                if include_prices {
                    if let Some(price) = c.purchase_price {
                        obj["purchasePrice"] = json!(price);
                    }
                }
                if include_events {
                    let events = c.events.clone().unwrap_or_default();
                    let sanitized_events: Vec<Value> = if include_prices {
                        events
                    } else {
                        events
                            .into_iter()
                            .map(|mut ev| {
                                if let Some(ev_obj) = ev.as_object_mut() {
                                    ev_obj.remove("price");
                                    ev_obj.remove("amount");
                                    ev_obj.remove("shippingCost");
                                    ev_obj.remove("fees");
                                }
                                ev
                            })
                            .collect()
                    };
                    obj["events"] = json!(sanitized_events);
                }
                obj
            })
            .collect();

        Ok(json!({
            "synced": true,
            "total": items.len(),
            "components": items,
        }))
    }

    fn tool_get_diagnostics_snapshot(&self, args: Value) -> Result<Value, String> {
        let include_extended = args
            .get("includeExtendedProbes")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);
        let snap = diagnostics::get_system_diagnostics_snapshot_native();
        let mut val = serde_json::to_value(snap).map_err(|e| e.to_string())?;
        if include_extended {
            val["extendedProbes"] = windows_tools::collect_readonly_probes_json();
        }
        Ok(val)
    }

    fn tool_propose_changeset(&self, args: Value) -> Result<Value, String> {
        let (clean_changeset, summary, agent_name) = validate_and_extract_changeset(args)?;
        let patch_json = serde_json::to_string_pretty(&clean_changeset)
            .map_err(|e| format!("Failed to serialize changeSet: {}", e))?;

        let proposal = McpPendingPatchProposal {
            proposal_id: self.next_id("mcp-patch"),
            received_at: utc_now_iso(),
            agent_name,
            summary,
            patch_json,
        };

        {
            let mut list = self
                .pending_patches
                .lock()
                .map_err(|_| "Pending proposals lock poisoned".to_string())?;
            if list.len() >= MCP_MAX_QUEUE_ITEMS {
                list.remove(0);
            }
            list.push(proposal.clone());
        }

        if let Ok(payload) = serde_json::to_value(&proposal) {
            self.emit_bridge_event("mcp://proposal-received", payload);
        }
        self.emit_status_event();

        Ok(json!({
            "status": "staged_for_user_approval",
            "proposalId": proposal.proposal_id,
            "committedToDatabase": false,
            "summary": proposal.summary,
            "message": "Proposal validated and queued inside PC Tracker. Waiting for explicit user confirmation in the Diff Preview modal before atomic IndexedDB commit.",
        }))
    }

    fn tool_propose_windows_action(&self, args: Value) -> Result<Value, String> {
        let clean = sanitize_json_value(args);
        let obj = clean
            .as_object()
            .ok_or_else(|| "Arguments must be a JSON object.".to_string())?;

        let action = obj
            .get("action")
            .and_then(|v| v.as_str())
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .ok_or_else(|| "Missing required 'action' field.".to_string())?;

        let rule = find_windows_action_rule(action).ok_or_else(|| {
            let allowed: Vec<&str> = ALLOWED_WINDOWS_ACTIONS.iter().map(|r| r.action).collect();
            format!(
                "Unsupported action '{}'. Allowed actions: {}",
                action,
                allowed.join(", ")
            )
        })?;

        let reason = obj
            .get("reason")
            .and_then(|v| v.as_str())
            .map(|s| s.trim().chars().take(400).collect::<String>())
            .filter(|s| !s.is_empty())
            .ok_or_else(|| "Missing required 'reason' explaining why this Windows action is recommended.".to_string())?;

        let drive_letter = match obj.get("driveLetter").and_then(|v| v.as_str()) {
            Some(dl) if !dl.trim().is_empty() => Some(normalize_drive_letter(dl)?),
            _ => None,
        };

        let description = match obj.get("description").and_then(|v| v.as_str()) {
            Some(s) if !s.trim().is_empty() => Some(validate_restore_point_description(s)?),
            _ => None,
        };

        let enabled = obj.get("enabled").and_then(|v| v.as_bool());
        let agent_name = obj
            .get("agentName")
            .and_then(|v| v.as_str())
            .map(|s| s.trim().chars().take(80).collect::<String>())
            .filter(|s| !s.is_empty());

        let proposal = McpPendingWindowsAction {
            action_proposal_id: self.next_id("mcp-action"),
            received_at: utc_now_iso(),
            agent_name,
            action: rule.action.to_string(),
            reason,
            drive_letter,
            description,
            enabled,
            requires_elevation: rule.requires_elevation,
        };

        {
            let mut list = self
                .pending_actions
                .lock()
                .map_err(|_| "Pending actions lock poisoned".to_string())?;
            if list.len() >= MCP_MAX_QUEUE_ITEMS {
                list.remove(0);
            }
            list.push(proposal.clone());
        }

        if let Ok(payload) = serde_json::to_value(&proposal) {
            self.emit_bridge_event("mcp://windows-action-proposed", payload);
        }
        self.emit_status_event();

        Ok(json!({
            "status": "staged_for_user_confirmation",
            "actionProposalId": proposal.action_proposal_id,
            "action": proposal.action,
            "requiresElevation": proposal.requires_elevation,
            "executed": false,
            "requiresExplicitUserAction": true,
            "message": "Windows action queued in PC Tracker. Nothing was executed silently; the user must explicitly confirm execution inside PC Tracker.",
        }))
    }
}

// ---------------------------------------------------------------------------
// WINDOWS NAMED PIPE IPC SERVER & CLIENT (Per-User SID DACL + Zero Remote)
// ---------------------------------------------------------------------------

#[cfg(target_os = "windows")]
pub mod windows_pipe {
    use super::*;
    use std::ffi::c_void;
    use std::io::{BufReader, Read, Write};
    use std::ptr::null_mut;

    type Handle = *mut c_void;
    const INVALID_HANDLE_VALUE: Handle = -1isize as Handle;

    const PIPE_ACCESS_DUPLEX: u32 = 0x0000_0003;
    const FILE_FLAG_FIRST_PIPE_INSTANCE: u32 = 0x0008_0000;
    const PIPE_TYPE_BYTE: u32 = 0x0000_0000;
    const PIPE_READMODE_BYTE: u32 = 0x0000_0000;
    const PIPE_WAIT: u32 = 0x0000_0000;
    const PIPE_REJECT_REMOTE_CLIENTS: u32 = 0x0000_0008;
    const PIPE_UNLIMITED_INSTANCES: u32 = 255;

    const ERROR_FILE_NOT_FOUND: u32 = 2;
    const ERROR_BROKEN_PIPE: u32 = 109;
    const ERROR_PIPE_BUSY: u32 = 231;
    const ERROR_PIPE_CONNECTED: u32 = 535;

    const GENERIC_READ: u32 = 0x8000_0000;
    const GENERIC_WRITE: u32 = 0x4000_0000;
    const OPEN_EXISTING: u32 = 3;
    const TOKEN_QUERY: u32 = 0x0008;
    const TOKEN_USER_CLASS: u32 = 1;
    const SDDL_REVISION_1: u32 = 1;

    #[repr(C)]
    struct SecurityAttributes {
        n_length: u32,
        lp_security_descriptor: *mut c_void,
        b_inherit_handle: i32,
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn CreateNamedPipeW(
            lp_name: *const u16,
            dw_open_mode: u32,
            dw_pipe_mode: u32,
            n_max_instances: u32,
            n_out_buffer_size: u32,
            n_in_buffer_size: u32,
            n_default_time_out: u32,
            lp_security_attributes: *const SecurityAttributes,
        ) -> Handle;
        fn ConnectNamedPipe(h_named_pipe: Handle, lp_overlapped: *mut c_void) -> i32;
        fn DisconnectNamedPipe(h_named_pipe: Handle) -> i32;
        fn FlushFileBuffers(h_file: Handle) -> i32;
        fn CreateFileW(
            lp_file_name: *const u16,
            dw_desired_access: u32,
            dw_share_mode: u32,
            lp_security_attributes: *const SecurityAttributes,
            dw_creation_disposition: u32,
            dw_flags_and_attributes: u32,
            h_template_file: Handle,
        ) -> Handle;
        fn WaitNamedPipeW(lp_named_pipe_name: *const u16, n_time_out: u32) -> i32;
        fn ReadFile(
            h_file: Handle,
            lp_buffer: *mut u8,
            n_number_of_bytes_to_read: u32,
            lp_number_of_bytes_read: *mut u32,
            lp_overlapped: *mut c_void,
        ) -> i32;
        fn WriteFile(
            h_file: Handle,
            lp_buffer: *const u8,
            n_number_of_bytes_to_write: u32,
            lp_number_of_bytes_written: *mut u32,
            lp_overlapped: *mut c_void,
        ) -> i32;
        fn CloseHandle(h_object: Handle) -> i32;
        fn GetLastError() -> u32;
        fn GetCurrentProcess() -> Handle;
        fn LocalFree(h_mem: *mut c_void) -> *mut c_void;
    }

    #[link(name = "advapi32")]
    extern "system" {
        fn OpenProcessToken(
            process_handle: Handle,
            desired_access: u32,
            token_handle: *mut Handle,
        ) -> i32;
        fn GetTokenInformation(
            token_handle: Handle,
            token_information_class: u32,
            token_information: *mut c_void,
            token_information_length: u32,
            return_length: *mut u32,
        ) -> i32;
        fn ConvertSidToStringSidW(sid: *const c_void, string_sid: *mut *mut u16) -> i32;
        fn ConvertStringSecurityDescriptorToSecurityDescriptorW(
            string_security_descriptor: *const u16,
            string_sd_revision: u32,
            security_descriptor: *mut *mut c_void,
            security_descriptor_size: *mut u32,
        ) -> i32;
    }

    fn to_wide_null(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn current_user_sid_string() -> Option<String> {
        unsafe {
            let mut token: Handle = null_mut();
            if OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut token) == 0 || token.is_null() {
                return None;
            }
            let mut needed: u32 = 0;
            GetTokenInformation(token, TOKEN_USER_CLASS, null_mut(), 0, &mut needed);
            const MAX_TOKEN_USER_BYTES: u32 = 4096;
            if needed == 0 || needed > MAX_TOKEN_USER_BYTES {
                CloseHandle(token);
                return None;
            }
            let mut buf_u64 = vec![0u64; ((needed as usize) + 7) / 8];
            let buf_bytes = buf_u64.len() * std::mem::size_of::<u64>();
            let ok = GetTokenInformation(
                token,
                TOKEN_USER_CLASS,
                buf_u64.as_mut_ptr() as *mut c_void,
                buf_bytes as u32,
                &mut needed,
            );
            CloseHandle(token);
            if ok == 0 || buf_bytes < std::mem::size_of::<*const c_void>() {
                return None;
            }

            let sid_ptr = *(buf_u64.as_ptr() as *const *const c_void);
            if sid_ptr.is_null() {
                return None;
            }
            let mut str_sid: *mut u16 = null_mut();
            if ConvertSidToStringSidW(sid_ptr, &mut str_sid) == 0 || str_sid.is_null() {
                return None;
            }
            let mut len = 0usize;
            while *str_sid.add(len) != 0 {
                len += 1;
            }
            let slice = std::slice::from_raw_parts(str_sid, len);
            let sid_string = String::from_utf16_lossy(slice);
            LocalFree(str_sid as *mut c_void);
            Some(sid_string)
        }
    }

    struct SecurityDescriptorGuard {
        sd: *mut c_void,
    }

    impl Drop for SecurityDescriptorGuard {
        fn drop(&mut self) {
            if !self.sd.is_null() {
                unsafe {
                    LocalFree(self.sd);
                }
            }
        }
    }

    fn build_per_user_security_descriptor() -> Option<SecurityDescriptorGuard> {
        let sid = current_user_sid_string()?;
        let sddl = build_user_pipe_sddl(&sid)?;
        let sddl_w = to_wide_null(&sddl);
        let mut sd: *mut c_void = null_mut();
        let ok = unsafe {
            ConvertStringSecurityDescriptorToSecurityDescriptorW(
                sddl_w.as_ptr(),
                SDDL_REVISION_1,
                &mut sd,
                null_mut(),
            )
        };
        if ok != 0 && !sd.is_null() {
            Some(SecurityDescriptorGuard { sd })
        } else {
            None
        }
    }

    struct SendableHandle(usize);

    impl SendableHandle {
        fn as_handle(&self) -> Handle {
            self.0 as Handle
        }
    }

    pub struct PipeStream {
        handle: Handle,
        is_server: bool,
    }

    unsafe impl Send for PipeStream {}

    impl PipeStream {
        fn new_server(handle: Handle) -> Self {
            Self {
                handle,
                is_server: true,
            }
        }

        fn new_client(handle: Handle) -> Self {
            Self {
                handle,
                is_server: false,
            }
        }
    }

    impl Drop for PipeStream {
        fn drop(&mut self) {
            if !self.handle.is_null() && self.handle != INVALID_HANDLE_VALUE {
                unsafe {
                    if self.is_server {
                        FlushFileBuffers(self.handle);
                        DisconnectNamedPipe(self.handle);
                    }
                    CloseHandle(self.handle);
                }
            }
        }
    }

    impl Read for PipeStream {
        fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
            let mut bytes_read: u32 = 0;
            let len = buf.len().min(u32::MAX as usize) as u32;
            let ok = unsafe { ReadFile(self.handle, buf.as_mut_ptr(), len, &mut bytes_read, null_mut()) };
            if ok != 0 {
                Ok(bytes_read as usize)
            } else {
                let err = unsafe { GetLastError() };
                if err == ERROR_BROKEN_PIPE {
                    Ok(0)
                } else {
                    Err(std::io::Error::from_raw_os_error(err as i32))
                }
            }
        }
    }

    impl Write for PipeStream {
        fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
            let mut written: u32 = 0;
            let len = buf.len().min(u32::MAX as usize) as u32;
            let ok = unsafe { WriteFile(self.handle, buf.as_ptr(), len, &mut written, null_mut()) };
            if ok != 0 {
                Ok(written as usize)
            } else {
                let err = unsafe { GetLastError() };
                Err(std::io::Error::from_raw_os_error(err as i32))
            }
        }

        fn flush(&mut self) -> std::io::Result<()> {
            unsafe {
                FlushFileBuffers(self.handle);
            }
            Ok(())
        }
    }

    fn create_pipe_instance(pipe_name: &str, first_instance: bool) -> Result<Handle, String> {
        let wide_name = to_wide_null(pipe_name);
        // Fail-closed: refuse to create pipe if per-user security descriptor cannot be built.
        let sd_guard = build_per_user_security_descriptor()
            .ok_or_else(|| "Failed to build per-user pipe security descriptor (fail-closed).".to_string())?;
        let mut sa = SecurityAttributes {
            n_length: std::mem::size_of::<SecurityAttributes>() as u32,
            lp_security_descriptor: sd_guard.sd,
            b_inherit_handle: 0,
        };
        let sa_ptr = &mut sa as *const SecurityAttributes;

        let open_mode = PIPE_ACCESS_DUPLEX
            | if first_instance {
                FILE_FLAG_FIRST_PIPE_INSTANCE
            } else {
                0
            };
        let pipe_mode = PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT | PIPE_REJECT_REMOTE_CLIENTS;

        let handle = unsafe {
            CreateNamedPipeW(
                wide_name.as_ptr(),
                open_mode,
                pipe_mode,
                PIPE_UNLIMITED_INSTANCES,
                65_536,
                65_536,
                0,
                sa_ptr,
            )
        };
        if handle == INVALID_HANDLE_VALUE || handle.is_null() {
            let err = unsafe { GetLastError() };
            Err(format!("CreateNamedPipeW failed with Win32 error {}", err))
        } else {
            Ok(handle)
        }
    }

    struct WorkerPermit {
        core: Arc<McpBridgeCore>,
    }

    impl WorkerPermit {
        fn try_acquire(core: &Arc<McpBridgeCore>) -> Option<Self> {
            let prev = core.active_workers.fetch_add(1, Ordering::SeqCst);
            if prev >= MCP_MAX_CONCURRENT_WORKERS {
                core.active_workers.fetch_sub(1, Ordering::SeqCst);
                None
            } else {
                Some(Self {
                    core: Arc::clone(core),
                })
            }
        }
    }

    impl Drop for WorkerPermit {
        fn drop(&mut self) {
            self.core.active_workers.fetch_sub(1, Ordering::SeqCst);
        }
    }

    fn handle_pipe_connection(core: Arc<McpBridgeCore>, mut stream: PipeStream, _permit: WorkerPermit) {
        {
            let mut reader = BufReader::new(&mut stream);
            loop {
                match read_bounded_line(&mut reader, MCP_MAX_PAYLOAD_BYTES * 2) {
                    Ok(BoundedLine::Eof) => break,
                    Ok(BoundedLine::Overflow) => {
                        let resp = PipeIpcResponse {
                            id: String::new(),
                            ok: false,
                            result: None,
                            error: Some("Payload size limit exceeded.".to_string()),
                        };
                        let _ = serde_json::to_writer(&mut reader.get_mut(), &resp);
                        let _ = reader.get_mut().write_all(b"\n");
                        let _ = reader.get_mut().flush();
                        break;
                    }
                    Ok(BoundedLine::Line(line)) => {
                        let trimmed = line.trim();
                        if trimmed.is_empty() {
                            continue;
                        }
                        let resp = match serde_json::from_str::<PipeIpcRequest>(trimmed) {
                            Ok(req) => core.handle_ipc_request(req),
                            Err(e) => PipeIpcResponse {
                                id: String::new(),
                                ok: false,
                                result: None,
                                error: Some(format!("Invalid IPC request JSON: {}", e)),
                            },
                        };
                        if let Ok(json_line) = serde_json::to_string(&resp) {
                            let writer = reader.get_mut();
                            if writer.write_all(json_line.as_bytes()).is_err()
                                || writer.write_all(b"\n").is_err()
                                || writer.flush().is_err()
                            {
                                break;
                            }
                        }
                    }
                    Err(_) => break,
                }
            }
        }
    }

    pub fn start_server(core: &Arc<McpBridgeCore>) -> Result<(), String> {
        core.enabled.store(true, Ordering::SeqCst);
        if core.running.swap(true, Ordering::SeqCst) {
            return Ok(());
        }

        let first_handle = match create_pipe_instance(&core.pipe_name, true) {
            Ok(h) => h,
            Err(e) => {
                core.running.store(false, Ordering::SeqCst);
                core.listening.store(false, Ordering::SeqCst);
                if let Ok(mut err_guard) = core.last_error.lock() {
                    *err_guard = Some(e.clone());
                }
                return Err(e);
            }
        };

        if let Ok(mut err_guard) = core.last_error.lock() {
            *err_guard = None;
        }
        core.listening.store(true, Ordering::SeqCst);

        let core_clone = Arc::clone(core);
        let initial_send = SendableHandle(first_handle as usize);
        let handle = std::thread::Builder::new()
            .name("pc-tracker-mcp-pipe".to_string())
            .spawn(move || {
                let mut current_opt = Some(initial_send);
                while core_clone.running.load(Ordering::SeqCst) {
                    let h = match current_opt.take() {
                        Some(sh) => sh.as_handle(),
                        None => match create_pipe_instance(&core_clone.pipe_name, false) {
                            Ok(new_h) => new_h,
                            Err(e) => {
                                if let Ok(mut err_guard) = core_clone.last_error.lock() {
                                    *err_guard = Some(e);
                                }
                                std::thread::sleep(std::time::Duration::from_millis(100));
                                continue;
                            }
                        },
                    };

                    let connected = unsafe { ConnectNamedPipe(h, null_mut()) };
                    let ok = connected != 0 || unsafe { GetLastError() } == ERROR_PIPE_CONNECTED;

                    if !core_clone.running.load(Ordering::SeqCst) {
                        unsafe {
                            if ok {
                                DisconnectNamedPipe(h);
                            }
                            CloseHandle(h);
                        }
                        break;
                    }

                    if ok {
                        let stream = PipeStream::new_server(h);
                        if let Some(permit) = WorkerPermit::try_acquire(&core_clone) {
                            let worker_core = Arc::clone(&core_clone);
                            let _ = std::thread::Builder::new()
                                .name("pc-tracker-mcp-conn".to_string())
                                .spawn(move || handle_pipe_connection(worker_core, stream, permit));
                        }
                        // If at worker cap, `stream` drops immediately and closes the connection cleanly.
                    } else {
                        unsafe {
                            CloseHandle(h);
                        }
                    }
                }
                core_clone.listening.store(false, Ordering::SeqCst);
            });

        let handle = match handle {
            Ok(jh) => jh,
            Err(e) => {
                unsafe {
                    CloseHandle(first_handle);
                }
                core.running.store(false, Ordering::SeqCst);
                core.listening.store(false, Ordering::SeqCst);
                let msg = format!("Failed to spawn MCP pipe thread: {}", e);
                if let Ok(mut err_guard) = core.last_error.lock() {
                    *err_guard = Some(msg.clone());
                }
                return Err(msg);
            }
        };

        if let Ok(mut guard) = core.listener_thread.lock() {
            *guard = Some(handle);
        }
        core.emit_status_event();
        Ok(())
    }

    pub fn stop_server(core: &Arc<McpBridgeCore>) {
        core.enabled.store(false, Ordering::SeqCst);
        let was_running = core.running.swap(false, Ordering::SeqCst);
        if was_running {
            // Take the JoinHandle BEFORE joining so we never hold the mutex across join().
            let join_opt = core.listener_thread.lock().ok().and_then(|mut g| g.take());
            let wide_name = to_wide_null(&core.pipe_name);
            // Send wake pulse(s) while the accept thread is still alive (before clearing `listening`).
            for attempt in 0..5 {
                if attempt > 0 && !core.listening.load(Ordering::SeqCst) {
                    break;
                }
                unsafe {
                    let h = CreateFileW(
                        wide_name.as_ptr(),
                        GENERIC_READ | GENERIC_WRITE,
                        0,
                        null_mut(),
                        OPEN_EXISTING,
                        0,
                        null_mut(),
                    );
                    if h != INVALID_HANDLE_VALUE && !h.is_null() {
                        CloseHandle(h);
                    }
                }
                std::thread::sleep(std::time::Duration::from_millis(10));
            }
            if let Some(join_handle) = join_opt {
                let _ = join_handle.join();
            }
        }
        core.listening.store(false, Ordering::SeqCst);
        core.emit_status_event();
    }

    pub fn connect_client(pipe_name: &str) -> Result<PipeStream, String> {
        let wide_name = to_wide_null(pipe_name);
        for attempt in 0..8 {
            let h = unsafe {
                CreateFileW(
                    wide_name.as_ptr(),
                    GENERIC_READ | GENERIC_WRITE,
                    0,
                    null_mut(),
                    OPEN_EXISTING,
                    0,
                    null_mut(),
                )
            };
            if h != INVALID_HANDLE_VALUE && !h.is_null() {
                return Ok(PipeStream::new_client(h));
            }
            let err = unsafe { GetLastError() };
            if err == ERROR_PIPE_BUSY && attempt < 7 {
                unsafe {
                    WaitNamedPipeW(wide_name.as_ptr(), 500);
                }
                continue;
            }
            if err == ERROR_FILE_NOT_FOUND {
                return Err(format!(
                    "PC Tracker desktop app is not running or Live MCP Bridge is disabled (pipe '{}' not found). Please open PC Tracker and ensure Live MCP Bridge is enabled.",
                    pipe_name
                ));
            }
            return Err(format!(
                "Failed to connect to PC Tracker pipe '{}' (Win32 error {}).",
                pipe_name, err
            ));
        }
        Err(format!("Timed out connecting to PC Tracker pipe '{}'.", pipe_name))
    }

    pub fn send_ipc_request(pipe_name: &str, req: &PipeIpcRequest) -> Result<PipeIpcResponse, String> {
        let mut stream = connect_client(pipe_name)?;
        let line = serde_json::to_string(req).map_err(|e| e.to_string())?;
        stream
            .write_all(line.as_bytes())
            .and_then(|_| stream.write_all(b"\n"))
            .and_then(|_| stream.flush())
            .map_err(|e| format!("Failed writing to PC Tracker pipe: {}", e))?;

        let mut reader = BufReader::new(stream);
        let resp_line = match read_bounded_line(&mut reader, MCP_MAX_PAYLOAD_BYTES * 2) {
            Ok(BoundedLine::Line(s)) => s,
            Ok(BoundedLine::Overflow) => {
                return Err("IPC response exceeded maximum allowed size.".to_string());
            }
            Ok(BoundedLine::Eof) => {
                return Err("PC Tracker closed the IPC pipe without sending a response.".to_string());
            }
            Err(e) => return Err(format!("Failed reading from PC Tracker pipe: {}", e)),
        };

        let trimmed = resp_line.trim();
        if trimmed.is_empty() {
            return Err("PC Tracker closed the IPC pipe without sending a response.".to_string());
        }
        serde_json::from_str::<PipeIpcResponse>(trimmed)
            .map_err(|e| format!("Invalid IPC response JSON from PC Tracker: {}", e))
    }
}

#[cfg(not(target_os = "windows"))]
pub mod windows_pipe {
    use super::*;

    pub fn start_server(core: &Arc<McpBridgeCore>) -> Result<(), String> {
        core.enabled.store(true, Ordering::SeqCst);
        core.listening.store(false, Ordering::SeqCst);
        Err("Windows Named Pipe MCP bridge is only supported on Windows.".to_string())
    }

    pub fn stop_server(core: &Arc<McpBridgeCore>) {
        core.enabled.store(false, Ordering::SeqCst);
        core.running.store(false, Ordering::SeqCst);
        core.listening.store(false, Ordering::SeqCst);
    }

    pub fn send_ipc_request(_pipe_name: &str, _req: &PipeIpcRequest) -> Result<PipeIpcResponse, String> {
        Err("Windows Named Pipe MCP bridge is only supported on Windows.".to_string())
    }
}

pub fn start_bridge_server(core: &Arc<McpBridgeCore>) -> Result<(), String> {
    windows_pipe::start_server(core)
}

pub fn stop_bridge_server(core: &Arc<McpBridgeCore>) {
    windows_pipe::stop_server(core)
}

// ---------------------------------------------------------------------------
// COMANDI TAURI ESPOSTI AL FRONTEND
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn mcp_sync_rig_state(
    state: tauri::State<'_, McpBridgeState>,
    rig_state: McpSyncedRigState,
) -> Result<(), String> {
    state.core.sync_rig_state(rig_state);
    Ok(())
}

#[tauri::command]
pub fn mcp_get_bridge_status(state: tauri::State<'_, McpBridgeState>) -> McpBridgeStatus {
    state.core.get_status()
}

#[tauri::command]
pub fn mcp_set_bridge_enabled(
    state: tauri::State<'_, McpBridgeState>,
    enabled: bool,
) -> Result<McpBridgeStatus, String> {
    if enabled {
        let _ = start_bridge_server(&state.core);
    } else {
        stop_bridge_server(&state.core);
    }
    Ok(state.core.get_status())
}

#[tauri::command]
pub fn mcp_list_pending_proposals(
    state: tauri::State<'_, McpBridgeState>,
) -> McpPendingProposalsBundle {
    state.core.list_pending()
}

#[tauri::command]
pub fn mcp_resolve_patch_proposal(
    state: tauri::State<'_, McpBridgeState>,
    proposal_id: String,
) -> bool {
    state.core.resolve_patch_proposal(&proposal_id)
}

#[tauri::command]
pub fn mcp_resolve_windows_action(
    state: tauri::State<'_, McpBridgeState>,
    action_proposal_id: String,
) -> bool {
    state.core.resolve_windows_action(&action_proposal_id)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_pipe_name(suffix: &str) -> String {
        let pid = std::process::id();
        format!(r"\\.\pipe\pc-tracker-mcp-test-{}-{}", pid, suffix)
    }

    #[test]
    fn test_sddl_builder_and_user_slug() {
        assert_eq!(sanitize_user_slug("Giuseppe Z."), "giuseppe_z");
        assert_eq!(sanitize_user_slug("   "), "local");

        assert_eq!(
            build_user_pipe_sddl("S-1-5-21-100-200-300-1001").as_deref(),
            Some("D:P(A;;GA;;;S-1-5-21-100-200-300-1001)(A;;GA;;;SY)S:(ML;;NW;;;ME)")
        );
        assert_eq!(build_user_pipe_sddl("invalid-sid"), None);
        assert_eq!(build_user_pipe_sddl("S-1-5-21;bad"), None);
    }

    #[test]
    fn test_prototype_pollution_stripped_and_full_backup_rejected_in_propose_changeset() {
        let core = McpBridgeCore::new(test_pipe_name("sec"));

        let backup_err = core.dispatch_tool(
            "propose_changeset",
            json!({
                "changeSet": {
                    "schemaVersion": 1,
                    "components": []
                }
            }),
        );
        assert!(backup_err.is_err());
        assert!(backup_err.unwrap_err().contains("schemaVersion"));

        let polluted_raw: Value = serde_json::from_str(
            r#"{
                "agentName": "Claude Code",
                "changeSet": {
                    "patchVersion": 1,
                    "summary": "Add PSU",
                    "__proto__": { "polluted": true },
                    "constructor": { "bad": 1 },
                    "upsertComponents": [{
                        "ref": "psu-1",
                        "category": "psu",
                        "name": "Focus GX-850",
                        "prototype": "strip-me"
                    }]
                }
            }"#,
        )
        .unwrap();

        let res = core
            .dispatch_tool("propose_changeset", polluted_raw)
            .expect("valid patch should stage");
        assert_eq!(res["status"], "staged_for_user_approval");
        assert_eq!(res["committedToDatabase"], false);

        let pending = core.list_pending();
        assert_eq!(pending.patches.len(), 1);
        assert!(!pending.patches[0].patch_json.contains("__proto__"));
        assert!(!pending.patches[0].patch_json.contains("constructor"));
        assert!(!pending.patches[0].patch_json.contains("prototype"));
        assert_eq!(pending.patches[0].agent_name.as_deref(), Some("Claude Code"));

        assert!(core.resolve_patch_proposal(&pending.patches[0].proposal_id));
        assert_eq!(core.list_pending().patches.len(), 0);
    }

    #[test]
    fn test_propose_windows_action_enforces_allowlist_and_never_executes_silently() {
        let core = McpBridgeCore::new(test_pipe_name("uac"));

        let bad_action = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "format_c_drive",
                "reason": "malicious"
            }),
        );
        assert!(bad_action.is_err());

        let bad_drive = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "run_ssd_trim",
                "driveLetter": "C; whoami",
                "reason": "Trim SSD"
            }),
        );
        assert!(bad_drive.is_err());

        let ok_action = core
            .dispatch_tool(
                "propose_windows_action",
                json!({
                    "action": "run_ssd_trim",
                    "driveLetter": "c:",
                    "reason": "Optimize NVMe SSD blocks",
                    "agentName": "Antigravity"
                }),
            )
            .expect("valid action should stage");

        assert_eq!(ok_action["status"], "staged_for_user_confirmation");
        assert_eq!(ok_action["executed"], false);
        assert_eq!(ok_action["requiresExplicitUserAction"], true);
        assert_eq!(ok_action["requiresElevation"], true);

        let pending = core.list_pending();
        assert_eq!(pending.windows_actions.len(), 1);
        assert_eq!(pending.windows_actions[0].drive_letter.as_deref(), Some("C"));
        assert!(core.resolve_windows_action(&pending.windows_actions[0].action_proposal_id));
    }

    #[test]
    fn test_rig_summary_and_list_components_respect_filters_and_price_privacy() {
        let core = McpBridgeCore::new(test_pipe_name("rig"));
        core.sync_rig_state(McpSyncedRigState {
            exported_at: "2026-12-14T20:00:00Z".to_string(),
            rig: json!({ "name": "Test Rig", "currency": "EUR" }),
            financial_summary: Some(json!({ "currentRigCost": 1500 })),
            components: vec![
                McpSyncedComponent {
                    id: "cpu-1".to_string(),
                    category: "cpu".to_string(),
                    brand: "AMD".to_string(),
                    name: "Ryzen 7 9800X3D".to_string(),
                    model: "9800X3D".to_string(),
                    status: "IN_USE".to_string(),
                    slot_or_location: Some("AM5".to_string()),
                    purchase_date: Some("2026-01-10".to_string()),
                    purchase_price: Some(499.0),
                    power_rating: Some(120.0),
                    notes: None,
                    events: Some(vec![
                        json!({ "type": "INSTALL", "date": "2026-01-11" }),
                        json!({ "type": "PURCHASE", "date": "2026-01-10", "price": 499.0, "amount": 10.0, "shippingCost": 5.0, "fees": 2.0 }),
                    ]),
                },
                McpSyncedComponent {
                    id: "gpu-old".to_string(),
                    category: "gpu".to_string(),
                    brand: "NVIDIA".to_string(),
                    name: "RTX 3080".to_string(),
                    model: "FE".to_string(),
                    status: "IN_STORAGE".to_string(),
                    slot_or_location: None,
                    purchase_date: Some("2022-05-01".to_string()),
                    purchase_price: Some(750.0),
                    power_rating: Some(320.0),
                    notes: None,
                    events: None,
                },
            ],
            upgrades_count: 1,
            recent_maintenance: vec![],
            maintenance_routines: vec![],
            tuning_profiles: vec![],
            health_summary: None,
        });

        let summary_no_prices = core
            .dispatch_tool("get_rig_summary", json!({ "includePrices": false }))
            .unwrap();
        assert_eq!(summary_no_prices["synced"], true);
        assert!(summary_no_prices["financialSummary"].is_null());
        assert_eq!(summary_no_prices["counts"]["inUse"], 1);
        assert_eq!(summary_no_prices["counts"]["inStorage"], 1);
        assert!(summary_no_prices["installedComponents"][0]["purchasePrice"].is_null());

        let filtered = core
            .dispatch_tool(
                "list_components",
                json!({ "status": "IN_USE", "includeEvents": true, "includePrices": false }),
            )
            .unwrap();
        assert_eq!(filtered["total"], 1);
        assert_eq!(filtered["components"][0]["id"], "cpu-1");
        let events = filtered["components"][0]["events"].as_array().unwrap();
        assert_eq!(events.len(), 2);
        assert!(events[1].get("price").is_none());
        assert!(events[1].get("amount").is_none());
        assert!(events[1].get("shippingCost").is_none());
        assert!(events[1].get("fees").is_none());
    }

    #[test]
    fn test_propose_windows_action_rejects_injection_description() {
        let core = McpBridgeCore::new(test_pipe_name("desc_sec"));
        let err1 = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "create_restore_point",
                "reason": "Safety snapshot",
                "description": "$(calc)"
            }),
        );
        assert!(err1.is_err());

        let err2 = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "create_restore_point",
                "reason": "Safety snapshot",
                "description": "\"; whoami"
            }),
        );
        assert!(err2.is_err());

        let err3 = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "create_restore_point",
                "reason": "Safety snapshot",
                "description": "A".repeat(65)
            }),
        );
        assert!(err3.is_err());

        let ok = core.dispatch_tool(
            "propose_windows_action",
            json!({
                "action": "create_restore_point",
                "reason": "Safety snapshot",
                "description": "Before Driver Update 2026-12"
            }),
        );
        assert!(ok.is_ok());
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn test_windows_named_pipe_round_trip_and_toggle_off() {
        let pipe_name = test_pipe_name("ipc");
        let core = McpBridgeCore::new(pipe_name.clone());
        core.sync_rig_state(McpSyncedRigState {
            exported_at: "2026-12-14T20:00:00Z".to_string(),
            rig: json!({ "name": "Pipe Rig" }),
            ..Default::default()
        });

        start_bridge_server(&core).expect("Named Pipe server should start");
        assert!(core.get_status().listening);

        let resp = windows_pipe::send_ipc_request(
            &pipe_name,
            &PipeIpcRequest {
                id: "1".to_string(),
                method: "tool_call".to_string(),
                tool: Some("get_rig_summary".to_string()),
                arguments: json!({}),
            },
        )
        .expect("Named Pipe client should communicate");

        assert!(resp.ok);
        let result = resp.result.unwrap();
        assert_eq!(result["rig"]["name"], "Pipe Rig");

        stop_bridge_server(&core);
        assert!(!core.get_status().listening);

        let after_stop = windows_pipe::send_ipc_request(
            &pipe_name,
            &PipeIpcRequest {
                id: "2".to_string(),
                method: "ping".to_string(),
                tool: None,
                arguments: json!({}),
            },
        );
        assert!(after_stop.is_err());
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn test_current_user_sid_and_bridge_event_sink() {
        let sid = windows_pipe::current_user_sid_string();
        assert!(sid.is_some(), "current user SID should resolve on Windows");
        let sddl = build_user_pipe_sddl(sid.as_deref().unwrap());
        assert!(sddl.is_some());

        let core = McpBridgeCore::new(test_pipe_name("sink"));
        let captured = Arc::new(Mutex::new(Vec::<(String, Value)>::new()));
        let captured_clone = Arc::clone(&captured);
        core.set_event_sink(Arc::new(move |evt, payload| {
            captured_clone.lock().unwrap().push((evt.to_string(), payload));
        }));

        core.dispatch_tool(
            "propose_changeset",
            json!({ "changeSet": { "patchVersion": 1, "settingsPatch": { "rigName": "Sink Rig" } } }),
        )
        .unwrap();
        core.dispatch_tool(
            "propose_windows_action",
            json!({ "action": "open_disk_cleanup", "reason": "Free space" }),
        )
        .unwrap();

        let events = captured.lock().unwrap();
        assert!(events.iter().any(|(name, _)| name == "mcp://proposal-received"));
        assert!(events.iter().any(|(name, _)| name == "mcp://windows-action-proposed"));
        assert!(events.iter().any(|(name, _)| name == "mcp://bridge-status-changed"));
    }

    #[test]
    fn test_validation_rejects_bad_patch_version_and_empty_ops() {
        let core = McpBridgeCore::new(test_pipe_name("val"));
        assert!(core
            .dispatch_tool("propose_changeset", json!({ "changeSet": { "patchVersion": 2, "settingsPatch": { "rigName": "X" } } }))
            .is_err());
        assert!(core
            .dispatch_tool("propose_changeset", json!({ "changeSet": { "patchVersion": 1 } }))
            .is_err());
        assert!(core
            .dispatch_tool("propose_windows_action", json!({ "action": "run_ssd_trim", "reason": "   " }))
            .is_err());
    }
}
