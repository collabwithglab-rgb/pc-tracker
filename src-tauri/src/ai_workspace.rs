use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Component, Path, PathBuf};

pub const MAX_INBOX_FILE_BYTES: u64 = 2 * 1024 * 1024; // 2 MiB
pub const MAX_INBOX_FILES: usize = 100;
pub const MAX_SYNC_FILES: usize = 32;
pub const MAX_SYNC_FILE_BYTES: usize = 2 * 1024 * 1024;

const RESERVED_WINDOWS_NAMES: &[&str] = &[
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AiWorkspaceInboxEntry {
    pub file_name: String,
    pub content: String,
}

fn is_reserved_windows_name(segment: &str) -> bool {
    let stem = segment.split('.').next().unwrap_or(segment);
    let upper = stem.to_ascii_uppercase();
    RESERVED_WINDOWS_NAMES.contains(&upper.as_str())
}

/// Validates a single filename (no directory separators, no `..`, no reserved Windows device names).
pub fn validate_single_file_name(file_name: &str) -> Result<String, String> {
    let trimmed = file_name.trim();
    if trimmed.is_empty()
        || trimmed == "."
        || trimmed == ".."
        || trimmed.contains('/')
        || trimmed.contains('\\')
        || trimmed.contains(':')
        || trimmed.contains('\0')
        || trimmed.ends_with('.')
        || trimmed.ends_with(' ')
    {
        return Err(format!("Invalid workspace file name: '{}'", file_name));
    }
    if is_reserved_windows_name(trimmed) {
        return Err(format!("Reserved Windows device name rejected: '{}'", file_name));
    }
    Ok(trimmed.to_string())
}

/// Validates a relative path inside the AI workspace (forward slashes only, no traversal, no reserved names).
pub fn validate_workspace_relative_path(rel_path: &str) -> Result<PathBuf, String> {
    if rel_path.contains('\0') || rel_path.contains(':') || rel_path.starts_with('/') || rel_path.starts_with('\\') {
        return Err(format!("Invalid workspace relative path: '{}'", rel_path));
    }
    let normalized = rel_path.replace('\\', "/");
    let mut clean = PathBuf::new();
    let mut count = 0usize;

    for comp in Path::new(&normalized).components() {
        match comp {
            Component::Normal(os_seg) => {
                let seg = os_seg
                    .to_str()
                    .ok_or_else(|| format!("Non-UTF-8 path segment in '{}'", rel_path))?;
                if seg.is_empty() || seg.ends_with('.') || seg.ends_with(' ') || is_reserved_windows_name(seg) {
                    return Err(format!("Disallowed path segment '{}' in '{}'", seg, rel_path));
                }
                clean.push(seg);
                count += 1;
            }
            _ => {
                return Err(format!("Traversal or non-normal segment rejected in '{}'", rel_path));
            }
        }
    }

    if count == 0 || count > 4 {
        return Err(format!("Invalid workspace path depth: '{}'", rel_path));
    }
    Ok(clean)
}

fn canonicalize_workspace_root(root_path: &str) -> Result<PathBuf, String> {
    let trimmed = root_path.trim();
    if trimmed.is_empty() {
        return Err("AI workspace path is empty.".to_string());
    }
    let path = PathBuf::from(trimmed);
    let canon = fs::canonicalize(&path)
        .map_err(|e| format!("Failed to resolve AI workspace directory '{}': {}", trimmed, e))?;
    if !canon.is_dir() {
        return Err(format!("AI workspace path is not a directory: '{}'", trimmed));
    }
    Ok(canon)
}

fn ensure_within_root(canon_root: &Path, candidate: &Path) -> Result<(), String> {
    if !candidate.starts_with(canon_root) {
        return Err("Resolved path escapes AI workspace root directory.".to_string());
    }
    Ok(())
}

pub fn sync_workspace_files_impl(root_path: &str, files: &HashMap<String, String>) -> Result<Vec<String>, String> {
    if files.len() > MAX_SYNC_FILES {
        return Err(format!("Too many workspace files (max {}).", MAX_SYNC_FILES));
    }
    let canon_root = canonicalize_workspace_root(root_path)?;

    // Ensure standard workspace directories exist
    for sub in ["schema", "context", "skills", "inbox", "inbox/applied"] {
        let dir = canon_root.join(sub);
        fs::create_dir_all(&dir).map_err(|e| format!("Failed creating '{}': {}", sub, e))?;
        let canon_dir = fs::canonicalize(&dir)
            .map_err(|e| format!("Failed resolving '{}': {}", sub, e))?;
        ensure_within_root(&canon_root, &canon_dir)?;
    }

    let mut written = Vec::with_capacity(files.len());
    for (rel, content) in files {
        if content.len() > MAX_SYNC_FILE_BYTES {
            return Err(format!("Workspace file '{}' exceeds size limit.", rel));
        }
        let clean_rel = validate_workspace_relative_path(rel)?;
        let target = canon_root.join(&clean_rel);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed creating parent directory for '{}': {}", rel, e))?;
            let canon_parent = fs::canonicalize(parent)
                .map_err(|e| format!("Failed resolving parent directory for '{}': {}", rel, e))?;
            ensure_within_root(&canon_root, &canon_parent)?;
        }
        if let Ok(meta) = fs::symlink_metadata(&target) {
            if meta.file_type().is_symlink() {
                return Err(format!("Refusing to overwrite symlink '{}'.", rel));
            }
        }
        fs::write(&target, content.as_bytes())
            .map_err(|e| format!("Failed writing workspace file '{}': {}", rel, e))?;
        written.push(rel.clone());
    }

    written.sort();
    Ok(written)
}

pub fn scan_workspace_inbox_impl(root_path: &str) -> Result<Vec<AiWorkspaceInboxEntry>, String> {
    let canon_root = canonicalize_workspace_root(root_path)?;
    let inbox_dir = canon_root.join("inbox");
    fs::create_dir_all(&inbox_dir).map_err(|e| format!("Failed creating inbox directory: {}", e))?;
    let canon_inbox = fs::canonicalize(&inbox_dir)
        .map_err(|e| format!("Failed resolving inbox directory: {}", e))?;
    ensure_within_root(&canon_root, &canon_inbox)?;

    let mut results = Vec::new();
    let entries = fs::read_dir(&canon_inbox)
        .map_err(|e| format!("Failed reading inbox directory: {}", e))?;

    for entry_res in entries {
        if results.len() >= MAX_INBOX_FILES {
            break;
        }
        let Ok(entry) = entry_res else { continue };
        let Ok(file_name_os) = entry.file_name().into_string() else { continue };
        if !file_name_os.to_ascii_lowercase().ends_with(".json") {
            continue;
        }
        let Ok(safe_name) = validate_single_file_name(&file_name_os) else { continue };
        let path = canon_inbox.join(&safe_name);
        let Ok(meta) = fs::symlink_metadata(&path) else { continue };
        if meta.file_type().is_symlink() || !meta.is_file() {
            continue;
        }
        if meta.len() > MAX_INBOX_FILE_BYTES {
            continue;
        }
        let Ok(canon_file) = fs::canonicalize(&path) else { continue };
        if ensure_within_root(&canon_inbox, &canon_file).is_err() {
            continue;
        }
        if let Ok(content) = fs::read_to_string(&canon_file) {
            results.push(AiWorkspaceInboxEntry {
                file_name: safe_name,
                content,
            });
        }
    }

    results.sort_by(|a, b| a.file_name.cmp(&b.file_name));
    Ok(results)
}

pub fn archive_workspace_patch_impl(root_path: &str, file_name: &str) -> Result<String, String> {
    let canon_root = canonicalize_workspace_root(root_path)?;
    let safe_name = validate_single_file_name(file_name)?;
    if !safe_name.to_ascii_lowercase().ends_with(".json") {
        return Err("Only .json patch files can be archived.".to_string());
    }

    let inbox_dir = canon_root.join("inbox");
    let applied_dir = inbox_dir.join("applied");
    fs::create_dir_all(&applied_dir)
        .map_err(|e| format!("Failed creating inbox/applied directory: {}", e))?;

    let canon_inbox = fs::canonicalize(&inbox_dir)
        .map_err(|e| format!("Failed resolving inbox directory: {}", e))?;
    let canon_applied = fs::canonicalize(&applied_dir)
        .map_err(|e| format!("Failed resolving inbox/applied directory: {}", e))?;
    ensure_within_root(&canon_root, &canon_inbox)?;
    ensure_within_root(&canon_inbox, &canon_applied)?;

    let src = canon_inbox.join(&safe_name);
    let src_meta = fs::symlink_metadata(&src)
        .map_err(|e| format!("Patch file '{}' not found: {}", safe_name, e))?;
    if src_meta.file_type().is_symlink() || !src_meta.is_file() {
        return Err(format!("Refusing to archive non-regular file '{}'.", safe_name));
    }
    let canon_src = fs::canonicalize(&src)
        .map_err(|e| format!("Failed resolving patch file '{}': {}", safe_name, e))?;
    ensure_within_root(&canon_inbox, &canon_src)?;

    let dst = canon_applied.join(&safe_name);
    if let Ok(meta) = fs::symlink_metadata(&dst) {
        if meta.file_type().is_symlink() {
            return Err("Refusing to overwrite symlink in inbox/applied.".to_string());
        }
    }

    if fs::rename(&canon_src, &dst).is_err() {
        fs::copy(&canon_src, &dst)
            .map_err(|e| format!("Failed copying patch to archive: {}", e))?;
        fs::remove_file(&canon_src)
            .map_err(|e| format!("Failed removing original inbox patch: {}", e))?;
    }

    Ok(dst.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn ai_workspace_sync(
    root_path: String,
    files: HashMap<String, String>,
) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || sync_workspace_files_impl(&root_path, &files))
        .await
        .map_err(|e| format!("AI workspace sync task failed: {}", e))?
}

#[tauri::command]
pub async fn ai_workspace_scan_inbox(root_path: String) -> Result<Vec<AiWorkspaceInboxEntry>, String> {
    tauri::async_runtime::spawn_blocking(move || scan_workspace_inbox_impl(&root_path))
        .await
        .map_err(|e| format!("AI workspace inbox scan task failed: {}", e))?
}

#[tauri::command]
pub async fn ai_workspace_archive_patch(root_path: String, file_name: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || archive_workspace_patch_impl(&root_path, &file_name))
        .await
        .map_err(|e| format!("AI workspace archive task failed: {}", e))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_single_file_name_blocks_traversal_and_reserved() {
        assert_eq!(validate_single_file_name("patch-1.pctracker-patch.json").unwrap(), "patch-1.pctracker-patch.json");
        assert!(validate_single_file_name("../evil.json").is_err());
        assert!(validate_single_file_name("sub/evil.json").is_err());
        assert!(validate_single_file_name("sub\\evil.json").is_err());
        assert!(validate_single_file_name("CON.json").is_err());
        assert!(validate_single_file_name("nul").is_err());
        assert!(validate_single_file_name("COM1.pctracker-patch.json").is_err());
        assert!(validate_single_file_name("LPT9.json").is_err());
        assert!(validate_single_file_name("bad:stream.json").is_err());
        assert!(validate_single_file_name("").is_err());
    }

    #[test]
    fn test_validate_workspace_relative_path() {
        assert!(validate_workspace_relative_path("context/rig-state.json").is_ok());
        assert!(validate_workspace_relative_path("AGENTS.md").is_ok());
        assert!(validate_workspace_relative_path("../escape.json").is_err());
        assert!(validate_workspace_relative_path("context/../escape.json").is_err());
        assert!(validate_workspace_relative_path("/abs/path.json").is_err());
        assert!(validate_workspace_relative_path("C:\\abs\\path.json").is_err());
        assert!(validate_workspace_relative_path("inbox/CON.json").is_err());
    }

    #[test]
    fn test_sync_scan_limit_and_archive_roundtrip() {
        let base = std::env::temp_dir().join(format!("pctracker_ws_test_{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        fs::create_dir_all(&base).unwrap();

        let mut files = HashMap::new();
        files.insert("AGENTS.md".to_string(), "# Test".to_string());
        files.insert("context/rig-state.json".to_string(), "{}".to_string());
        let written = sync_workspace_files_impl(&base.to_string_lossy(), &files).unwrap();
        assert_eq!(written.len(), 2);

        // Place one valid patch and one oversized patch in inbox/
        let inbox = base.join("inbox");
        fs::write(inbox.join("ok.pctracker-patch.json"), r#"{"patchVersion":1}"#).unwrap();
        let big = vec![b'a'; (MAX_INBOX_FILE_BYTES as usize) + 10];
        fs::write(inbox.join("huge.pctracker-patch.json"), big).unwrap();

        let scanned = scan_workspace_inbox_impl(&base.to_string_lossy()).unwrap();
        assert_eq!(scanned.len(), 1);
        assert_eq!(scanned[0].file_name, "ok.pctracker-patch.json");

        assert!(archive_workspace_patch_impl(&base.to_string_lossy(), "../escape.json").is_err());
        let archived = archive_workspace_patch_impl(&base.to_string_lossy(), "ok.pctracker-patch.json").unwrap();
        assert!(archived.contains("applied"));
        assert!(base.join("inbox").join("applied").join("ok.pctracker-patch.json").exists());

        let _ = fs::remove_dir_all(&base);
    }
}
