// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
  let args: Vec<String> = std::env::args().collect();
  if args.iter().any(|a| a == "--mcp-server") {
    let code = pc_tracker_lib::mcp_server::run_stdio_server_from_args(&args);
    std::process::exit(code);
  }
  pc_tracker_lib::run();
}
