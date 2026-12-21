use std::io::BufRead;

pub const MCP_PIPE_PREFIX: &str = r"\\.\pipe\pc-tracker-mcp-";
pub const MAX_MCP_PIPE_SUFFIX_LEN: usize = 64;

/// Encodes a PowerShell script as UTF-16LE Base64 for `-EncodedCommand`.
/// This completely eliminates double-quote interpolation and variable expansion.
pub fn encode_utf16le_base64(script: &str) -> String {
    let mut bytes = Vec::with_capacity(script.len() * 2);
    for unit in script.encode_utf16() {
        bytes.extend_from_slice(&unit.to_le_bytes());
    }
    base64_encode(&bytes)
}

/// Pure RFC 4648 Base64 encoder (zero extra crate dependencies).
pub fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((input.len() + 2) / 3 * 4);
    let mut i = 0;
    while i < input.len() {
        let b0 = input[i];
        let b1 = if i + 1 < input.len() { input[i + 1] } else { 0 };
        let b2 = if i + 2 < input.len() { input[i + 2] } else { 0 };

        out.push(TABLE[(b0 >> 2) as usize] as char);
        out.push(TABLE[(((b0 & 0x03) << 4) | (b1 >> 4)) as usize] as char);
        if i + 1 < input.len() {
            out.push(TABLE[(((b1 & 0x0F) << 2) | (b2 >> 6)) as usize] as char);
        } else {
            out.push('=');
        }
        if i + 2 < input.len() {
            out.push(TABLE[(b2 & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        i += 3;
    }
    out
}

/// Validates a Windows Restore Point description against a strict allowlist:
/// `[A-Za-z0-9 _.:-]{1,64}`.
pub fn validate_restore_point_description(desc: &str) -> Result<String, String> {
    let trimmed = desc.trim();
    if trimmed.is_empty() {
        return Err("Restore point description cannot be empty.".to_string());
    }
    if trimmed.chars().count() > 64 {
        return Err("Restore point description must be at most 64 characters.".to_string());
    }
    if !trimmed.chars().all(|c| {
        c.is_ascii_alphanumeric() || matches!(c, ' ' | '_' | '.' | ':' | '-')
    }) {
        return Err(
            "Restore point description contains disallowed characters. Allowed: A-Z, a-z, 0-9, space, _, ., :, -."
                .to_string(),
        );
    }
    Ok(trimmed.to_string())
}

/// Validates a custom MCP Named Pipe name.
/// Requires prefix `\\.\pipe\pc-tracker-mcp-` and suffix `[A-Za-z0-9_-]{1,64}` with no NUL bytes.
pub fn is_valid_mcp_pipe_name(pipe: &str) -> bool {
    if pipe.contains('\0') {
        return false;
    }
    let Some(suffix) = pipe.strip_prefix(MCP_PIPE_PREFIX) else {
        return false;
    };
    if suffix.is_empty() || suffix.len() > MAX_MCP_PIPE_SUFFIX_LEN {
        return false;
    }
    suffix
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

/// Outcome of reading a single newline-delimited line with a strict upper bound.
pub enum BoundedLine {
    Eof,
    Line(String),
    Overflow,
}

/// Reads a line from `reader` without allowing unbounded memory allocation.
/// Returns `BoundedLine::Overflow` if more than `max_bytes` are read before `\n`.
pub fn read_bounded_line<R: BufRead>(reader: &mut R, max_bytes: usize) -> std::io::Result<BoundedLine> {
    let limit = (max_bytes as u64).saturating_add(1);
    let mut buf = String::new();
    let n = std::io::Read::take(&mut *reader, limit).read_line(&mut buf)?;
    if n == 0 {
        return Ok(BoundedLine::Eof);
    }
    if buf.len() > max_bytes || (n as u64 == limit && !buf.ends_with('\n')) {
        return Ok(BoundedLine::Overflow);
    }
    Ok(BoundedLine::Line(buf))
}

#[cfg(target_os = "windows")]
pub mod windows {
    use std::ffi::c_void;
    use std::path::PathBuf;
    use std::ptr::null_mut;
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::sync::OnceLock;
    use std::time::{SystemTime, UNIX_EPOCH};

    const LOAD_LIBRARY_SEARCH_SYSTEM32: u32 = 0x0000_0800;
    const BCRYPT_USE_SYSTEM_PREFERRED_RNG: u32 = 0x0000_0002;
    const SW_SHOWNORMAL: i32 = 1;

    static SYSTEM32_DIR: OnceLock<PathBuf> = OnceLock::new();
    static NONCE_COUNTER: AtomicU64 = AtomicU64::new(1);

    #[link(name = "kernel32")]
    extern "system" {
        fn LoadLibraryExW(lpLibFileName: *const u16, hFile: *mut c_void, dwFlags: u32) -> *mut c_void;
        fn GetSystemDirectoryW(lpBuffer: *mut u16, uSize: u32) -> u32;
    }

    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: *mut c_void,
            lpOperation: *const u16,
            lpFile: *const u16,
            lpParameters: *const u16,
            lpDirectory: *const u16,
            nShowCmd: i32,
        ) -> isize;
    }

    #[link(name = "bcrypt")]
    extern "system" {
        fn BCryptGenRandom(
            hAlgorithm: *mut c_void,
            pbBuffer: *mut u8,
            cbBuffer: u32,
            dwFlags: u32,
        ) -> i32;
    }

    fn to_wide_null(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    /// Loads a system DLL strictly from `%SystemRoot%\System32` using `LOAD_LIBRARY_SEARCH_SYSTEM32`.
    /// Prevents DLL hijacking from CWD or application directory.
    pub unsafe fn load_system_library(dll_name: &str) -> *mut c_void {
        let wide = to_wide_null(dll_name);
        LoadLibraryExW(wide.as_ptr(), null_mut(), LOAD_LIBRARY_SEARCH_SYSTEM32)
    }

    /// Resolves and caches the Windows `System32` directory via `GetSystemDirectoryW`.
    pub fn get_system32_dir() -> &'static PathBuf {
        SYSTEM32_DIR.get_or_init(|| {
            let mut buf = [0u16; 512];
            let len = unsafe { GetSystemDirectoryW(buf.as_mut_ptr(), buf.len() as u32) };
            if len > 0 && (len as usize) < buf.len() {
                let s = String::from_utf16_lossy(&buf[..len as usize]);
                if !s.is_empty() {
                    return PathBuf::from(s);
                }
            }
            PathBuf::from(r"C:\Windows\System32")
        })
    }

    /// Returns the absolute path to an executable inside `System32` (e.g. `fsutil.exe`).
    pub fn system32_exe(exe_name: &str) -> PathBuf {
        get_system32_dir().join(exe_name)
    }

    /// Returns the absolute path to Windows PowerShell 5.1 inside `System32\WindowsPowerShell\v1.0`.
    pub fn powershell_exe() -> PathBuf {
        get_system32_dir()
            .join("WindowsPowerShell")
            .join("v1.0")
            .join("powershell.exe")
    }

    /// Opens an URI (such as `ms-settings:*`) directly via `ShellExecuteW` without spawning `cmd.exe`.
    pub fn shell_execute_open(target: &str) -> Result<(), String> {
        let verb = to_wide_null("open");
        let file = to_wide_null(target);
        let result = unsafe {
            ShellExecuteW(
                null_mut(),
                verb.as_ptr(),
                file.as_ptr(),
                null_mut(),
                null_mut(),
                SW_SHOWNORMAL,
            )
        };
        if result > 32 {
            Ok(())
        } else {
            Err(format!("ShellExecuteW failed with code {} for '{}'", result, target))
        }
    }

    /// Generates a 32-char hexadecimal random nonce using `BCryptGenRandom` (CSPRNG),
    /// with a monotonic PID+time+counter fallback if the API unexpectedly fails.
    pub fn generate_random_hex_nonce() -> String {
        let mut buf = [0u8; 16];
        let status = unsafe {
            BCryptGenRandom(
                null_mut(),
                buf.as_mut_ptr(),
                buf.len() as u32,
                BCRYPT_USE_SYSTEM_PREFERRED_RNG,
            )
        };
        if status != 0 {
            let nanos = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos() as u64)
                .unwrap_or(0);
            let seq = NONCE_COUNTER.fetch_add(1, Ordering::Relaxed);
            let pid = std::process::id() as u64;
            buf[..8].copy_from_slice(&(nanos ^ pid.rotate_left(17)).to_le_bytes());
            buf[8..].copy_from_slice(&seq.to_le_bytes());
        }
        let mut hex = String::with_capacity(buf.len() * 2);
        for b in &buf {
            hex.push_str(&format!("{:02x}", b));
        }
        hex
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn test_utf16le_base64_roundtrip_known_vector() {
        // "Write-Output 'ok'" encoded as UTF-16LE Base64 matches PowerShell [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes(...))
        let encoded = encode_utf16le_base64("abc");
        assert_eq!(encoded, "YQBiAGMA");
        let empty = encode_utf16le_base64("");
        assert_eq!(empty, "");
    }

    #[test]
    fn test_validate_restore_point_description_allowlist() {
        assert_eq!(
            validate_restore_point_description("  PC Tracker Pre-Maintenance 2026.12:1_ok  ").unwrap(),
            "PC Tracker Pre-Maintenance 2026.12:1_ok"
        );
        // Reject injection vectors
        assert!(validate_restore_point_description("$(calc)").is_err());
        assert!(validate_restore_point_description("\"; whoami").is_err());
        assert!(validate_restore_point_description("test`whoami").is_err());
        assert!(validate_restore_point_description("test;dir").is_err());
        assert!(validate_restore_point_description("test\nline2").is_err());
        assert!(validate_restore_point_description("a'b").is_err());
        assert!(validate_restore_point_description("").is_err());
        assert!(validate_restore_point_description("   ").is_err());
        assert!(validate_restore_point_description(&"A".repeat(65)).is_err());
        assert!(validate_restore_point_description(&"A".repeat(64)).is_ok());
    }

    #[test]
    fn test_is_valid_mcp_pipe_name() {
        assert!(is_valid_mcp_pipe_name(r"\\.\pipe\pc-tracker-mcp-user_1-test"));
        assert!(!is_valid_mcp_pipe_name(r"\\.\pipe\other-pipe"));
        assert!(!is_valid_mcp_pipe_name(r"\\.\pipe\pc-tracker-mcp-"));
        assert!(!is_valid_mcp_pipe_name(r"\\.\pipe\pc-tracker-mcp-bad\name"));
        assert!(!is_valid_mcp_pipe_name(r"\\.\pipe\pc-tracker-mcp-.."));
        assert!(!is_valid_mcp_pipe_name("\\\\.\\pipe\\pc-tracker-mcp-a\0b"));
        assert!(!is_valid_mcp_pipe_name(&format!(
            r"\\.\pipe\pc-tracker-mcp-{}",
            "a".repeat(65)
        )));
    }

    #[test]
    fn test_read_bounded_line() {
        let mut ok_reader = Cursor::new(b"hello\nworld\n".to_vec());
        match read_bounded_line(&mut ok_reader, 10).unwrap() {
            BoundedLine::Line(s) => assert_eq!(s, "hello\n"),
            _ => panic!("expected Line"),
        }
        match read_bounded_line(&mut ok_reader, 10).unwrap() {
            BoundedLine::Line(s) => assert_eq!(s, "world\n"),
            _ => panic!("expected Line"),
        }
        match read_bounded_line(&mut ok_reader, 10).unwrap() {
            BoundedLine::Eof => {}
            _ => panic!("expected Eof"),
        }

        let mut overflow_reader = Cursor::new(b"123456789012345\n".to_vec());
        match read_bounded_line(&mut overflow_reader, 8).unwrap() {
            BoundedLine::Overflow => {}
            _ => panic!("expected Overflow"),
        }
    }
}
