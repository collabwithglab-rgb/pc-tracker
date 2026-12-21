use serde_json::{json, Value};
use std::io::{self, BufRead, Write};
use std::sync::atomic::{AtomicU64, Ordering};

use crate::mcp_bridge::{
    default_pipe_name, windows_pipe, ALLOWED_WINDOWS_ACTIONS, MCP_MAX_PAYLOAD_BYTES,
    MCP_SERVER_NAME, PipeIpcRequest,
};
use crate::win32_util::{is_valid_mcp_pipe_name, read_bounded_line, BoundedLine};

static IPC_REQ_SEQ: AtomicU64 = AtomicU64::new(1);

const SUPPORTED_PROTOCOL_VERSIONS: &[&str] = &["2025-06-18", "2025-03-26", "2024-11-05"];
const DEFAULT_PROTOCOL_VERSION: &str = "2024-11-05";

pub fn negotiate_protocol_version(client_version: Option<&str>) -> &'static str {
    if let Some(cv) = client_version {
        for &supported in SUPPORTED_PROTOCOL_VERSIONS {
            if cv == supported {
                return supported;
            }
        }
    }
    DEFAULT_PROTOCOL_VERSION
}

pub fn build_tools_catalog() -> Value {
    let allowed_actions: Vec<&str> = ALLOWED_WINDOWS_ACTIONS.iter().map(|r| r.action).collect();

    json!([
        {
            "name": "get_rig_summary",
            "description": "Tier 1 (Read-Only): Returns a compact summary of the user's current PC Tracker build, derived component counts, estimated installed TDP, financial summary, maintenance routines, and optional health snapshot. Binary receipt attachments are never exposed.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "includePrices": {
                        "type": "boolean",
                        "description": "Include purchase prices and financial totals (default: true)."
                    }
                },
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "list_components",
            "description": "Tier 1 (Read-Only): Lists tracked PC components with exact componentIds, brands, models, categories, derived lifecycle statuses (IN_USE, IN_STORAGE, SOLD, GIFTED, DISPOSED), slots, and optional chronological events.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "status": {
                        "type": "string",
                        "enum": ["IN_USE", "IN_STORAGE", "SOLD", "GIFTED", "DISPOSED"],
                        "description": "Optional lifecycle status filter."
                    },
                    "category": {
                        "type": "string",
                        "enum": ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooling", "monitor", "peripherals", "accessories", "other"],
                        "description": "Optional hardware category filter."
                    },
                    "includeEvents": {
                        "type": "boolean",
                        "description": "Include chronological ComponentEvent[] per component (default: false)."
                    },
                    "includePrices": {
                        "type": "boolean",
                        "description": "Include purchasePrice fields (default: true)."
                    }
                },
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "run_hardware_detection",
            "description": "Tier 1 (Read-Only): Runs native Windows hardware inventory detection (CPU, GPU, RAM, Storage, Motherboard) directly via Win32 Registry/OS probes without mutating any state.",
            "inputSchema": {
                "type": "object",
                "properties": {},
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "get_diagnostics_snapshot",
            "description": "Tier 1 (Read-Only): Captures real Windows diagnostics via Win32 FFI (CfgMgr32 device problems, PSAPI memory commit pressure, power architecture, EVTX WHEA/Kernel-Power/NTFS/Disk/Display events, SCM services). Optionally includes storage volumes, SMART health, security audit, display, audio, and network probes.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "includeExtendedProbes": {
                        "type": "boolean",
                        "description": "Also collect read-only storage volumes, SMART health, security audit, Windows Update, display, audio, and Wi-Fi/Ethernet adapter diagnostics (default: false)."
                    }
                },
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "get_monitoring_snapshot",
            "description": "Tier 1 (Read-Only): Captures live hardware telemetry via Win32, NVIDIA NVML, and AMD Radeon ADL (CPU utilization & clocks, RAM usage, GPU clocks/VRAM/edge & hotspot temperatures/fans, storage space, OS uptime).",
            "inputSchema": {
                "type": "object",
                "properties": {},
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "propose_changeset",
            "description": "Tier 2 (Staged Write / Human-in-the-Loop): Validates and stages an AiChangeSet v1 JSON proposal inside the running PC Tracker desktop window, opening/notifying the deterministic Diff Preview modal for explicit user approval and atomic ACID commit to IndexedDB. NEVER modifies IndexedDB silently.",
            "inputSchema": {
                "type": "object",
                "required": ["changeSet"],
                "properties": {
                    "agentName": {
                        "type": "string",
                        "description": "Optional agent identifier shown in PC Tracker (e.g. 'Antigravity', 'Claude Code', 'Codex')."
                    },
                    "changeSet": {
                        "type": "object",
                        "required": ["patchVersion"],
                        "description": "AiChangeSet v1 payload (patchVersion: 1, mode: 'merge' | 'replace_rig_data', upsertComponents, addEvents, recordUpgrades, addMaintenance, addTuningProfiles, upsertRoutines, settingsPatch). Never emit static status fields or fabricate UUIDs.",
                        "properties": {
                            "patchVersion": { "type": "integer", "const": 1 },
                            "mode": { "type": "string", "enum": ["merge", "replace_rig_data"] },
                            "summary": { "type": "string" },
                            "settingsPatch": { "type": "object" },
                            "upsertComponents": { "type": "array" },
                            "addEvents": { "type": "array" },
                            "recordUpgrades": { "type": "array" },
                            "addMaintenance": { "type": "array" },
                            "addTuningProfiles": { "type": "array" },
                            "upsertRoutines": { "type": "array" }
                        }
                    }
                },
                "additionalProperties": true
            },
            "annotations": {
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "propose_windows_action",
            "description": "Tier 3 (System / UAC Human-in-the-Loop): Queues a recommended Windows maintenance or PC Care Center action inside PC Tracker with a technical reason. NEVER executes any system command or UAC elevation silently; the user must explicitly review and run it inside PC Tracker.",
            "inputSchema": {
                "type": "object",
                "required": ["action", "reason"],
                "properties": {
                    "action": {
                        "type": "string",
                        "enum": allowed_actions,
                        "description": "Allowlisted PC Care Center Windows action identifier."
                    },
                    "reason": {
                        "type": "string",
                        "description": "Clear technical explanation shown to the user before confirming."
                    },
                    "driveLetter": {
                        "type": "string",
                        "description": "Optional drive letter (e.g. 'C') for drive-targeted actions like run_ssd_trim or check_disk_readonly."
                    },
                    "description": {
                        "type": "string",
                        "description": "Optional restore point description for create_restore_point."
                    },
                    "enabled": {
                        "type": "boolean",
                        "description": "Optional boolean target for set_hibernate_enabled."
                    },
                    "agentName": {
                        "type": "string",
                        "description": "Optional agent identifier shown in PC Tracker."
                    }
                },
                "additionalProperties": false
            },
            "annotations": {
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        }
    ])
}

fn jsonrpc_ok(id: Value, result: Value) -> Value {
    json!({
        "jsonrpc": "2.0",
        "id": id,
        "result": result
    })
}

fn jsonrpc_err(id: Value, code: i64, message: &str) -> Value {
    json!({
        "jsonrpc": "2.0",
        "id": id,
        "error": {
            "code": code,
            "message": message
        }
    })
}

pub fn handle_jsonrpc_message<F>(raw_line: &str, dispatch: &F) -> Option<Value>
where
    F: Fn(&str, Value) -> Result<Value, String>,
{
    let parsed: Value = match serde_json::from_str(raw_line) {
        Ok(v) => v,
        Err(e) => {
            return Some(jsonrpc_err(
                Value::Null,
                -32700,
                &format!("Parse error: {}", e),
            ));
        }
    };

    let Some(obj) = parsed.as_object() else {
        return Some(jsonrpc_err(
            Value::Null,
            -32600,
            "Invalid Request: JSON-RPC message must be an object.",
        ));
    };

    if obj.get("jsonrpc").and_then(|v| v.as_str()) != Some("2.0") {
        let id_val = obj.get("id").cloned().unwrap_or(Value::Null);
        return Some(jsonrpc_err(
            id_val,
            -32600,
            "Invalid Request: 'jsonrpc' must be '2.0'.",
        ));
    }

    let id_opt = obj.get("id").cloned();
    let method = match obj.get("method").and_then(|v| v.as_str()) {
        Some(m) => m,
        None => {
            return id_opt.map(|id| jsonrpc_err(id, -32600, "Invalid Request: missing 'method'."));
        }
    };

    // JSON-RPC notifications have no `id` and MUST NOT receive a response.
    let Some(id) = id_opt else {
        return None;
    };

    let params = obj.get("params").cloned().unwrap_or_else(|| json!({}));

    match method {
        "initialize" => {
            let client_ver = params.get("protocolVersion").and_then(|v| v.as_str());
            let negotiated = negotiate_protocol_version(client_ver);
            Some(jsonrpc_ok(
                id,
                json!({
                    "protocolVersion": negotiated,
                    "capabilities": {
                        "tools": {
                            "listChanged": false
                        }
                    },
                    "serverInfo": {
                        "name": MCP_SERVER_NAME,
                        "version": env!("CARGO_PKG_VERSION")
                    },
                    "instructions": "PC Tracker Live Local MCP Bridge. Tier 1 tools are strictly read-only. Tier 2 (propose_changeset) stages AiChangeSet v1 patches for mandatory user Diff Preview & atomic IndexedDB commit. Tier 3 (propose_windows_action) queues Windows actions for explicit in-app confirmation and never executes UAC tools silently."
                }),
            ))
        }
        "ping" => Some(jsonrpc_ok(id, json!({}))),
        "tools/list" => Some(jsonrpc_ok(
            id,
            json!({
                "tools": build_tools_catalog()
            }),
        )),
        "tools/call" => {
            let Some(tool_name) = params.get("name").and_then(|v| v.as_str()) else {
                return Some(jsonrpc_err(id, -32602, "Invalid params: missing tool 'name'."));
            };
            let arguments = params.get("arguments").cloned().unwrap_or_else(|| json!({}));

            match dispatch(tool_name, arguments) {
                Ok(tool_output) => {
                    let pretty = serde_json::to_string_pretty(&tool_output)
                        .unwrap_or_else(|_| tool_output.to_string());
                    Some(jsonrpc_ok(
                        id,
                        json!({
                            "content": [
                                {
                                    "type": "text",
                                    "text": pretty
                                }
                            ],
                            "isError": false
                        }),
                    ))
                }
                Err(err_msg) => Some(jsonrpc_ok(
                    id,
                    json!({
                        "content": [
                            {
                                "type": "text",
                                "text": err_msg
                            }
                        ],
                        "isError": true
                    }),
                )),
            }
        }
        other => Some(jsonrpc_err(
            id,
            -32601,
            &format!("Method not found: {}", other),
        )),
    }
}

pub fn serve_stdio<R, W, F>(mut reader: R, mut writer: W, dispatch: F) -> io::Result<()>
where
    R: BufRead,
    W: Write,
    F: Fn(&str, Value) -> Result<Value, String>,
{
    let max_line = MCP_MAX_PAYLOAD_BYTES * 2;
    loop {
        let line = match read_bounded_line(&mut reader, max_line)? {
            BoundedLine::Eof => break,
            BoundedLine::Overflow => {
                let resp = jsonrpc_err(
                    Value::Null,
                    -32600,
                    "Invalid Request: payload size limit exceeded.",
                );
                let serialized = serde_json::to_string(&resp)
                    .map_err(|e| io::Error::new(io::ErrorKind::Other, e))?;
                writer.write_all(serialized.as_bytes())?;
                writer.write_all(b"\n")?;
                writer.flush()?;
                break;
            }
            BoundedLine::Line(s) => s,
        };
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if let Some(resp) = handle_jsonrpc_message(trimmed, &dispatch) {
            let serialized = serde_json::to_string(&resp)
                .map_err(|e| io::Error::new(io::ErrorKind::Other, e))?;
            writer.write_all(serialized.as_bytes())?;
            writer.write_all(b"\n")?;
            writer.flush()?;
        }
    }
    Ok(())
}

pub fn pipe_tool_dispatcher(pipe_name: &str, tool_name: &str, arguments: Value) -> Result<Value, String> {
    let seq = IPC_REQ_SEQ.fetch_add(1, Ordering::Relaxed);
    let req_id = format!("mcp-{}-{}", std::process::id(), seq);
    let req = PipeIpcRequest {
        id: req_id.clone(),
        method: "tool_call".to_string(),
        tool: Some(tool_name.to_string()),
        arguments,
    };
    let resp = windows_pipe::send_ipc_request(pipe_name, &req)?;
    if resp.id != req_id {
        return Err(format!(
            "IPC response ID mismatch (expected '{}', got '{}').",
            req_id, resp.id
        ));
    }
    if resp.ok {
        Ok(resp.result.unwrap_or_else(|| json!({})))
    } else {
        Err(resp
            .error
            .unwrap_or_else(|| "Unknown IPC error from PC Tracker.".to_string()))
    }
}

/// Entrypoint eseguito quando `pc-tracker.exe` viene avviato con `--mcp-server`.
/// Comunica esclusivamente su `stdin`/`stdout` (newline-delimited JSON-RPC 2.0) e inoltra
/// le chiamate al processo GUI tramite Windows Named Pipe locale.
pub fn run_stdio_server_from_args(args: &[String]) -> i32 {
    let mut pipe_name = default_pipe_name();
    let mut iter = args.iter();
    while let Some(arg) = iter.next() {
        if arg == "--pipe" {
            if let Some(val) = iter.next() {
                let trimmed = val.trim();
                if is_valid_mcp_pipe_name(trimmed) {
                    pipe_name = trimmed.to_string();
                } else {
                    let _ = writeln!(io::stderr(), "[pc-tracker-mcp] invalid --pipe argument rejected");
                    return 2;
                }
            }
        }
    }

    let stdin = io::stdin();
    let stdout = io::stdout();
    let reader = io::BufReader::new(stdin.lock());
    let writer = io::BufWriter::new(stdout.lock());

    match serve_stdio(reader, writer, |tool, params| {
        pipe_tool_dispatcher(&pipe_name, tool, params)
    }) {
        Ok(()) => 0,
        Err(err) => {
            let _ = writeln!(io::stderr(), "[pc-tracker-mcp] stdio error: {}", err);
            1
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::mcp_bridge::{
        start_bridge_server, stop_bridge_server, McpBridgeCore, McpSyncedComponent,
        McpSyncedRigState,
    };
    use std::io::Cursor;

    #[test]
    fn test_mcp_jsonrpc_handshake_tools_list_and_notifications() {
        let input = [
            r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","clientInfo":{"name":"claude-code"}}}"#,
            r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#,
            r#"{"jsonrpc":"2.0","id":2,"method":"ping"}"#,
            r#"{"jsonrpc":"2.0","id":3,"method":"tools/list"}"#,
            r#"{"jsonrpc":"2.0","id":4,"method":"unknown/method"}"#,
        ]
        .join("\n");

        let mut output = Vec::new();
        serve_stdio(Cursor::new(input.as_bytes()), &mut output, |_, _| {
            Ok(json!({ "ok": true }))
        })
        .unwrap();

        let text = String::from_utf8(output).unwrap();
        let lines: Vec<Value> = text
            .lines()
            .map(|l| serde_json::from_str::<Value>(l).unwrap())
            .collect();

        // Only 4 responses because notifications/initialized MUST NOT produce output
        assert_eq!(lines.len(), 4);

        assert_eq!(lines[0]["id"], 1);
        assert_eq!(lines[0]["result"]["protocolVersion"], "2025-03-26");
        assert_eq!(lines[0]["result"]["serverInfo"]["name"], MCP_SERVER_NAME);

        assert_eq!(lines[1]["id"], 2);
        assert_eq!(lines[1]["result"], json!({}));

        assert_eq!(lines[2]["id"], 3);
        let tools = lines[2]["result"]["tools"].as_array().unwrap();
        assert_eq!(tools.len(), 7);
        let names: Vec<&str> = tools.iter().map(|t| t["name"].as_str().unwrap()).collect();
        assert_eq!(
            names,
            vec![
                "get_rig_summary",
                "list_components",
                "run_hardware_detection",
                "get_diagnostics_snapshot",
                "get_monitoring_snapshot",
                "propose_changeset",
                "propose_windows_action",
            ]
        );

        assert_eq!(lines[3]["id"], 4);
        assert_eq!(lines[3]["error"]["code"], -32601);
    }

    #[test]
    fn test_mcp_invalid_json_returns_parse_error() {
        let mut output = Vec::new();
        serve_stdio(Cursor::new(b"{not-json\n"), &mut output, |_, _| Ok(json!({}))).unwrap();
        let resp: Value = serde_json::from_slice(&output).unwrap();
        assert_eq!(resp["error"]["code"], -32700);
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn test_end_to_end_stdio_to_named_pipe_all_three_tiers() {
        let pipe_name = format!(r"\\.\pipe\pc-tracker-mcp-e2e-{}", std::process::id());
        let core = McpBridgeCore::new(pipe_name.clone());
        core.sync_rig_state(McpSyncedRigState {
            exported_at: "2026-12-14T21:00:00Z".to_string(),
            rig: json!({ "name": "E2E Rig", "currency": "EUR" }),
            components: vec![McpSyncedComponent {
                id: "comp-1".to_string(),
                category: "gpu".to_string(),
                brand: "NVIDIA".to_string(),
                name: "RTX 4080".to_string(),
                model: "FE".to_string(),
                status: "IN_USE".to_string(),
                power_rating: Some(320.0),
                ..Default::default()
            }],
            ..Default::default()
        });

        start_bridge_server(&core).expect("Named pipe server starts");

        let requests = [
            json!({
                "jsonrpc": "2.0", "id": 10, "method": "tools/call",
                "params": { "name": "get_rig_summary", "arguments": {} }
            }),
            json!({
                "jsonrpc": "2.0", "id": 11, "method": "tools/call",
                "params": { "name": "list_components", "arguments": { "category": "gpu" } }
            }),
            json!({
                "jsonrpc": "2.0", "id": 12, "method": "tools/call",
                "params": { "name": "run_hardware_detection", "arguments": {} }
            }),
            json!({
                "jsonrpc": "2.0", "id": 13, "method": "tools/call",
                "params": { "name": "get_diagnostics_snapshot", "arguments": {} }
            }),
            json!({
                "jsonrpc": "2.0", "id": 14, "method": "tools/call",
                "params": { "name": "get_monitoring_snapshot", "arguments": {} }
            }),
            json!({
                "jsonrpc": "2.0", "id": 15, "method": "tools/call",
                "params": {
                    "name": "propose_changeset",
                    "arguments": {
                        "agentName": "Codex",
                        "changeSet": {
                            "patchVersion": 1,
                            "summary": "Add cooling",
                            "upsertComponents": [{ "ref": "cool-1", "category": "cooling", "name": "NH-D15" }]
                        }
                    }
                }
            }),
            json!({
                "jsonrpc": "2.0", "id": 16, "method": "tools/call",
                "params": {
                    "name": "propose_windows_action",
                    "arguments": {
                        "action": "clean_gpu_shader_cache",
                        "reason": "Clear stale DirectX cache after driver update",
                        "agentName": "Antigravity"
                    }
                }
            }),
        ]
        .iter()
        .map(|v| serde_json::to_string(v).unwrap())
        .collect::<Vec<_>>()
        .join("\n");

        let mut output = Vec::new();
        serve_stdio(Cursor::new(requests.as_bytes()), &mut output, |tool, args| {
            pipe_tool_dispatcher(&pipe_name, tool, args)
        })
        .unwrap();

        let responses: Vec<Value> = String::from_utf8(output)
            .unwrap()
            .lines()
            .map(|l| serde_json::from_str::<Value>(l).unwrap())
            .collect();
        assert_eq!(responses.len(), 7);
        for resp in &responses {
            assert_eq!(resp["result"]["isError"], false, "unexpected error: {:?}", resp);
        }

        // Verify Tier 2 & Tier 3 items landed in the pending human-in-the-loop queues
        let pending = core.list_pending();
        assert_eq!(pending.patches.len(), 1);
        assert_eq!(pending.windows_actions.len(), 1);
        assert_eq!(pending.patches[0].agent_name.as_deref(), Some("Codex"));
        assert_eq!(pending.windows_actions[0].action, "clean_gpu_shader_cache");

        stop_bridge_server(&core);
    }

    #[test]
    fn test_tools_call_offline_pipe_returns_clean_mcp_tool_error() {
        let missing_pipe = format!(r"\\.\pipe\pc-tracker-mcp-missing-{}", std::process::id());
        let req = json!({
            "jsonrpc": "2.0",
            "id": 99,
            "method": "tools/call",
            "params": { "name": "get_rig_summary", "arguments": {} }
        })
        .to_string();

        let mut output = Vec::new();
        serve_stdio(Cursor::new(req.as_bytes()), &mut output, |tool, args| {
            pipe_tool_dispatcher(&missing_pipe, tool, args)
        })
        .unwrap();

        let resp: Value = serde_json::from_slice(&output).unwrap();
        assert_eq!(resp["id"], 99);
        assert_eq!(resp["result"]["isError"], true);
        assert!(!resp["result"]["content"][0]["text"]
            .as_str()
            .unwrap()
            .is_empty());
    }

    #[test]
    fn test_jsonrpc_version_validation_and_bounded_stdio() {
        let bad_ver = json!({ "jsonrpc": "1.0", "id": 1, "method": "ping" }).to_string();
        let mut out = Vec::new();
        serve_stdio(Cursor::new(bad_ver.as_bytes()), &mut out, |_, _| Ok(json!({}))).unwrap();
        let resp: Value = serde_json::from_slice(&out).unwrap();
        assert_eq!(resp["error"]["code"], -32600);

        let oversized = "x".repeat(MCP_MAX_PAYLOAD_BYTES * 2 + 128);
        let mut out2 = Vec::new();
        serve_stdio(Cursor::new(oversized.as_bytes()), &mut out2, |_, _| Ok(json!({}))).unwrap();
        let resp2: Value = serde_json::from_slice(&out2).unwrap();
        assert_eq!(resp2["error"]["code"], -32600);
        assert!(resp2["error"]["message"].as_str().unwrap().contains("size limit"));
    }
}
