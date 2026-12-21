/**
 * Privacy & Data-Leak Audit Gate for PC Tracker
 * 
 * Verifies that the public distribution package contains ZERO personal data,
 * no development seed dataset, and no unauthorized JSON/CSV files in production assets.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const pcContextFile = path.join(rootDir, 'src', 'store', 'PCContext.tsx');

const allowMissingDist = process.argv.includes('--allow-missing-dist');
const scriptsDir = path.join(rootDir, 'scripts');
const srcDir = path.join(rootDir, 'src');

const ALLOWED_PLACEHOLDER_USERS = new Set([
  'demo',
  'testuser',
  'example',
  'user',
  'username',
  '<username>',
  '<user>',
]);

// Matches hardcoded C:\Users\<name>\ (single or double backslash)
const WINDOWS_USER_PATH_RE = /C:(?:\\\\|\\)Users(?:\\\\|\\)([^\\/"'\s`<>]+)/gi;

const FORBIDDEN_STRINGS = [
  'i5-14500',
  'comp-gpu-rtx-4070',
  'Thermaltake',
  'AliExpress',
  'Peerless Assassin',
  'userRigSeed',
  'userRigData',
  'pc-tracker-backup-user'
];

let errors = [];

console.log('\n🔒 [Privacy Audit] Avvio controllo sicurezza & assenza dati personali...\n');

// 1. Controllo cartella public/
if (fs.existsSync(publicDir)) {
  const publicFiles = fs.readdirSync(publicDir);
  for (const file of publicFiles) {
    if (file.endsWith('.json') || file.endsWith('.csv')) {
      errors.push(`File non consentito in public/: ${file}`);
    }
  }
}

// 2. Controllo cartella dist/
if (fs.existsSync(distDir)) {
  function scanDir(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.json' || ext === '.csv') {
          errors.push(`File di dati non consentito in dist/: ${path.relative(rootDir, fullPath)}`);
        } else if (['.js', '.html', '.css'].includes(ext)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          for (const pattern of FORBIDDEN_STRINGS) {
            if (content.includes(pattern)) {
              errors.push(`Rilevato pattern personale vietato "${pattern}" in ${path.relative(rootDir, fullPath)}`);
            }
          }
        }
      }
    }
  }
  scanDir(distDir);
} else if (allowMissingDist) {
  console.warn('⚠️  Cartella dist/ non trovata (--allow-missing-dist attivo): controllo dist/ saltato.');
} else {
  errors.push('Cartella dist/ non trovata: eseguire prima "npm run build" (oppure passare --allow-missing-dist).');
}

// 2b. Scansione percorsi personali hardcoded C:\Users\<nome>\ in scripts/ e src/
function scanPersonalPaths(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      scanPersonalPaths(fullPath);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!['.ts', '.tsx', '.js', '.cjs', '.mjs', '.json', '.rs'].includes(ext)) continue;
      if (path.resolve(fullPath) === path.resolve(__filename)) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      WINDOWS_USER_PATH_RE.lastIndex = 0;
      let match;
      while ((match = WINDOWS_USER_PATH_RE.exec(content)) !== null) {
        const userSeg = (match[1] || '').trim().toLowerCase();
        if (!userSeg || ALLOWED_PLACEHOLDER_USERS.has(userSeg)) continue;
        errors.push(`Percorso utente Windows hardcoded rilevato ("${match[0]}") in ${path.relative(rootDir, fullPath)}`);
      }
    }
  }
}
scanPersonalPaths(scriptsDir);
scanPersonalPaths(srcDir);

// 3. Controllo runtime frontend PCContext.tsx
if (fs.existsSync(pcContextFile)) {
  const pcContextContent = fs.readFileSync(pcContextFile, 'utf8');
  if (pcContextContent.includes('userRigSeed') || pcContextContent.includes('loadUserRigSeedData')) {
    errors.push('PCContext.tsx contiene ancora riferimenti a userRigSeed o loadUserRigSeedData.');
  }
}

// Esito
if (errors.length > 0) {
  console.error('❌ [Privacy Audit] FALLITO: rilevati dati personali o file vietati:');
  errors.forEach((err, idx) => {
    console.error(`   ${idx + 1}. ${err}`);
  });
  process.exit(1);
} else {
  console.log('✅ [Privacy Audit] SUPERATO: nessun dato personale o file non autorizzato rilevato!');
  console.log('   ✓ Nessun file .json o .csv in public/ o dist/');
  console.log('   ✓ Zero stringhe personali o seed hardware negli asset web compilati');
  console.log('   ✓ Runtime PCContext.tsx pulito al 100%\n');
  process.exit(0);
}
