const { spawnSync } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');

const args = process.argv.slice(2);

function resolveMingwBin() {
  if (process.env.MINGW_BIN && fs.existsSync(process.env.MINGW_BIN)) {
    return process.env.MINGW_BIN;
  }
  // Check if gcc.exe is already available in PATH
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['gcc'], {
    stdio: 'ignore',
  });
  if (probe.status === 0) {
    return null;
  }
  // Dynamically scan WinGet packages under %LOCALAPPDATA%
  const localAppData =
    process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const wingetDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  if (fs.existsSync(wingetDir)) {
    try {
      const entries = fs.readdirSync(wingetDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory() && entry.name.startsWith('BrechtSanders.WinLibs')) {
          const candidate = path.join(wingetDir, entry.name, 'mingw64', 'bin');
          if (fs.existsSync(candidate)) {
            return candidate;
          }
        }
      }
    } catch {
      // Ignore directory read errors
    }
  }
  return null;
}

function findFreeDriveLetter() {
  const candidates = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P'];
  for (const letter of candidates) {
    if (!fs.existsSync(`${letter}:\\`)) {
      return `${letter}:`;
    }
  }
  return null;
}

// Rileva percorsi toolchain MinGW e Cargo
const mingwBin = resolveMingwBin();
const cargoBin = path.join(os.homedir(), '.cargo', 'bin');

const pathParts = [];
if (mingwBin) pathParts.push(mingwBin);
if (fs.existsSync(cargoBin)) pathParts.push(cargoBin);
pathParts.push(process.env.PATH || '');

const env = {
  ...process.env,
  PATH: pathParts.join(path.delimiter),
  ...(process.env.CI
    ? {}
    : { CARGO_TARGET_DIR: process.env.CARGO_TARGET_DIR || path.join(os.tmpdir(), 'pctracker-target') }),
};

const cwd = process.cwd();

// Sanitizzazione o caricamento della chiave privata per la firma auto-updater
if (!env.TAURI_SIGNING_PRIVATE_KEY) {
  const keyFile = path.join(cwd, 'user-backups', 'tauri-updater-private-key.txt');
  if (fs.existsSync(keyFile)) {
    const lines = fs.readFileSync(keyFile, 'utf8').split('\n');
    const keyLine = lines.find((l) => l.trim().startsWith('dW50'));
    if (keyLine) {
      env.TAURI_SIGNING_PRIVATE_KEY = keyLine.trim().replace(/^['"]|['"]$/g, '');
    }
  }
} else {
  // Se passata tramite env/secret, estrai la riga effettiva che inizia con dW50
  const lines = env.TAURI_SIGNING_PRIVATE_KEY.split(/\r?\n/);
  const keyLine = lines.find((l) => l.trim().startsWith('dW50'));
  if (keyLine) {
    env.TAURI_SIGNING_PRIVATE_KEY = keyLine.trim().replace(/^['"]|['"]$/g, '');
  } else {
    env.TAURI_SIGNING_PRIVATE_KEY = env.TAURI_SIGNING_PRIVATE_KEY.trim().replace(/^['"]|['"]$/g, '');
  }
}

if (env.TAURI_SIGNING_PRIVATE_KEY) {
  env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD = env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD || '';
  console.log(`[tauri.cjs] Signing key present (sanitized length: ${env.TAURI_SIGNING_PRIVATE_KEY.length}).`);
} else {
  console.log('[tauri.cjs] No TAURI_SIGNING_PRIVATE_KEY found in env or local backups.');
}
let runCwd = cwd;
let mappedDrive = null;

function cleanupMappedDrive() {
  if (mappedDrive) {
    try {
      spawnSync('subst', [mappedDrive, '/D'], { stdio: 'ignore' });
    } catch {
      // Ignore cleanup failures
    }
    mappedDrive = null;
  }
}

process.on('SIGINT', () => {
  cleanupMappedDrive();
  process.exit(130);
});
process.on('SIGTERM', () => {
  cleanupMappedDrive();
  process.exit(143);
});

// Gestione trasparente percorsi Windows con spazi/parentesi/e-commerciale (&)
if (process.platform === 'win32' && /[ ()&]/.test(cwd)) {
  const freeLetter = findFreeDriveLetter();
  if (freeLetter) {
    try {
      const subRes = spawnSync('subst', [freeLetter, cwd], { stdio: 'ignore' });
      if (subRes.status === 0) {
        mappedDrive = freeLetter;
        runCwd = `${mappedDrive}\\`;
      }
    } catch {
      runCwd = cwd;
    }
  }
}

let exitStatus = 0;
try {
  const tauriCli = path.join(runCwd, 'node_modules', '@tauri-apps', 'cli', 'tauri.js');
  const result = spawnSync('node', [tauriCli, ...args], {
    cwd: runCwd,
    env,
    stdio: 'inherit',
  });
  exitStatus = result.status ?? 0;
} finally {
  cleanupMappedDrive();
}

process.exit(exitStatus);
