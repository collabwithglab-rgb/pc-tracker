/**
 * Auto-Updater Service for Tauri 2
 * 
 * Gestisce la verifica, il download e l'installazione automatica degli aggiornamenti
 * distribuiti tramite GitHub Releases (con firma crittografica Ed25519).
 */

import { isDesktopApp } from './desktopService';

export interface AppUpdateInfo {
  available: boolean;
  currentVersion: string;
  newVersion?: string;
  releaseNotes?: string;
  publishedDate?: string;
  error?: string;
  /** True quando il controllo remoto sul canale GitHub Releases è stato effettivamente eseguito */
  checked?: boolean;
  /** Ambiente in cui è stato effettuato il controllo */
  environment?: 'desktop' | 'web';
}

export type UpdateProgressCallback = (downloaded: number, total: number | null, percent: number) => void;

import { APP_VERSION } from '../constants/version';
export { APP_VERSION };

const UPDATE_CHECK_TIMEOUT_MS = 15000;
const UPDATE_DOWNLOAD_TIMEOUT_MS = 120000;

// Riferimento cache all'oggetto Update nativo di Tauri
let cachedUpdate: import('@tauri-apps/plugin-updater').Update | null = null;

/**
 * Estrae un messaggio leggibile da errori JS o stringhe IPC restituite dai plugin Rust di Tauri v2.
 */
function extractUpdaterErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'string' && err.trim().length > 0) {
    return err.trim();
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg.trim();
    }
  }
  return fallback;
}

/**
 * Rilascia in sicurezza l'eventuale risorsa Update precedente nel backend Rust di Tauri v2.
 */
async function releaseCachedUpdate(): Promise<void> {
  if (!cachedUpdate) return;
  const previous = cachedUpdate;
  cachedUpdate = null;
  if (typeof previous.close === 'function') {
    try {
      await previous.close();
    } catch {
      // Risorsa già chiusa o rilasciata dal runtime nativo
    }
  }
}

/**
 * Controlla se è disponibile una nuova versione dell'applicazione:
 * - Se in esecuzione su desktop (Tauri): interroga l'endpoint GitHub Releases con timeout controllato.
 * - Se in ambiente web: restituisce available: false con environment: 'web'.
 */
export async function checkForAppUpdates(): Promise<AppUpdateInfo> {
  if (!isDesktopApp()) {
    return {
      available: false,
      currentVersion: APP_VERSION,
      checked: false,
      environment: 'web',
    };
  }

  await releaseCachedUpdate();

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: UPDATE_CHECK_TIMEOUT_MS });

    if (update) {
      cachedUpdate = update;
      return {
        available: true,
        currentVersion: update.currentVersion || APP_VERSION,
        newVersion: update.version,
        releaseNotes: update.body || '',
        publishedDate: update.date || '',
        checked: true,
        environment: 'desktop',
      };
    }

    return {
      available: false,
      currentVersion: APP_VERSION,
      checked: true,
      environment: 'desktop',
    };
  } catch (err) {
    console.warn('[Auto-Updater] Errore durante il controllo aggiornamenti:', err);
    return {
      available: false,
      currentVersion: APP_VERSION,
      checked: false,
      environment: 'desktop',
      error: extractUpdaterErrorMessage(err, 'Unable to check for updates.'),
    };
  }
}

/**
 * Scarica e installa l'aggiornamento disponibile con tracciamento del progresso:
 * Su Windows (NSIS passive), al completamento del download l'installer viene avviato
 * e l'app viene riavviata automaticamente.
 */
export async function downloadAndInstallUpdate(
  onProgress?: UpdateProgressCallback
): Promise<{ success: boolean; error?: string }> {
  if (!cachedUpdate) {
    // Tenta un nuovo controllo se la cache è vuota
    const checkResult = await checkForAppUpdates();
    if (checkResult.error) {
      return { success: false, error: checkResult.error };
    }
    if (!checkResult.available || !cachedUpdate) {
      return { success: false, error: 'No update available to install.' };
    }
  }

  const updateToInstall = cachedUpdate;

  try {
    let totalBytes: number | null = null;
    let downloadedBytes = 0;

    await updateToInstall.downloadAndInstall(
      (event) => {
        if (event.event === 'Started') {
          totalBytes = event.data.contentLength ?? null;
          if (onProgress) {
            onProgress(0, totalBytes, 0);
          }
        } else if (event.event === 'Progress') {
          downloadedBytes += event.data.chunkLength;
          const rawPercent =
            totalBytes && totalBytes > 0
              ? Math.round((downloadedBytes / totalBytes) * 100)
              : 0;
          const percent = Math.min(100, Math.max(0, rawPercent));
          if (onProgress) {
            onProgress(downloadedBytes, totalBytes, percent);
          }
        } else if (event.event === 'Finished') {
          if (onProgress) {
            onProgress(downloadedBytes, totalBytes, 100);
          }
        }
      },
      {
        timeout: UPDATE_DOWNLOAD_TIMEOUT_MS,
        restartAfterInstall: true,
      }
    );

    cachedUpdate = null;

    // Su macOS/Linux (o come fallback di sicurezza su Windows) richiede il relaunch esplicito
    try {
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (relaunchErr) {
      console.warn('[Auto-Updater] Riavvio automatico completato o in attesa manuale:', relaunchErr);
    }

    return { success: true };
  } catch (err) {
    console.error('[Auto-Updater] Errore durante download e installazione:', err);
    return {
      success: false,
      error: extractUpdaterErrorMessage(err, 'Failed to download or install the update.'),
    };
  }
}
