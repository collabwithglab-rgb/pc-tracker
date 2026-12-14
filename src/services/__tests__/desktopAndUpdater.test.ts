import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const mockCheck = vi.fn();
const mockRelaunch = vi.fn();

vi.mock('@tauri-apps/plugin-updater', () => ({
  check: (...args: unknown[]) => mockCheck(...args),
}));

vi.mock('@tauri-apps/plugin-process', () => ({
  relaunch: (...args: unknown[]) => mockRelaunch(...args),
}));

import {
  isDesktopApp,
  saveBackupFileWithDialog,
  pickAndReadBackupFileWithDialog,
  checkForAppUpdates,
  downloadAndInstallUpdate,
  APP_VERSION,
} from '../index';

describe('Desktop & Updater Services in Non-Tauri (Web/Node) Environment', () => {
  const targetScope = (typeof window !== 'undefined' ? window : globalThis) as Record<string, unknown>;
  const originalTauriInternals = targetScope.__TAURI_INTERNALS__;
  const originalTauri = targetScope.__TAURI__;

  beforeEach(() => {
    delete targetScope.__TAURI_INTERNALS__;
    delete targetScope.__TAURI__;
    mockCheck.mockReset();
    mockRelaunch.mockReset();
  });

  afterEach(() => {
    if (originalTauriInternals !== undefined) {
      targetScope.__TAURI_INTERNALS__ = originalTauriInternals;
    } else {
      delete targetScope.__TAURI_INTERNALS__;
    }
    if (originalTauri !== undefined) {
      targetScope.__TAURI__ = originalTauri;
    } else {
      delete targetScope.__TAURI__;
    }
  });

  it('correctly detects non-desktop environment', () => {
    expect(isDesktopApp()).toBe(false);
  });

  it('correctly detects desktop environment when __TAURI_INTERNALS__ is present', () => {
    targetScope.__TAURI_INTERNALS__ = {};
    if (typeof window === 'undefined') {
      (globalThis as unknown as { window: unknown }).window = globalThis;
    }
    expect(isDesktopApp()).toBe(true);
  });

  it('saveBackupFileWithDialog falls back gracefully in web environment', async () => {
    // Mock URL and document if needed
    if (typeof document === 'undefined') {
      (globalThis as unknown as { document: unknown }).document = {
        createElement: () => ({ href: '', download: '', click: () => {} }),
        body: { appendChild: () => {}, removeChild: () => {} },
      };
    }
    if (typeof URL === 'undefined' || !URL.createObjectURL) {
      (globalThis as unknown as { URL: unknown }).URL = {
        createObjectURL: () => 'blob:mock',
        revokeObjectURL: () => {},
      };
    }

    const result = await saveBackupFileWithDialog('backup-test.json', '{"test":true}');
    expect(result.success).toBe(true);
  });

  it('pickAndReadBackupFileWithDialog returns canceled:false in web to allow file input fallback', async () => {
    const result = await pickAndReadBackupFileWithDialog();
    expect(result.success).toBe(false);
    expect(result.canceled).toBe(false);
  });

  it('checkForAppUpdates returns available:false in web environment', async () => {
    const info = await checkForAppUpdates();
    expect(info.available).toBe(false);
    expect(info.currentVersion).toBe(APP_VERSION);
    expect(info.checked).toBe(false);
    expect(info.environment).toBe('web');
  });

  it('downloadAndInstallUpdate returns error if no update is available', async () => {
    const result = await downloadAndInstallUpdate();
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('desktop checkForAppUpdates detects available update, closes stale resource, and passes timeout', async () => {
    targetScope.__TAURI_INTERNALS__ = {};
    if (typeof window === 'undefined') {
      (globalThis as unknown as { window: unknown }).window = globalThis;
    }

    const closeFirst = vi.fn().mockResolvedValue(undefined);
    mockCheck.mockResolvedValueOnce({
      currentVersion: APP_VERSION,
      version: '3.3.0',
      body: 'Release notes',
      date: '2026-12-14T10:00:00Z',
      close: closeFirst,
      downloadAndInstall: vi.fn(),
    });

    const first = await checkForAppUpdates();
    expect(mockCheck).toHaveBeenCalledWith({ timeout: 15000 });
    expect(first.available).toBe(true);
    expect(first.newVersion).toBe('3.3.0');
    expect(first.checked).toBe(true);
    expect(first.environment).toBe('desktop');

    // Second check with null releases previous cached Update resource
    mockCheck.mockResolvedValueOnce(null);
    const second = await checkForAppUpdates();
    expect(closeFirst).toHaveBeenCalledTimes(1);
    expect(second.available).toBe(false);
    expect(second.checked).toBe(true);
    expect(second.environment).toBe('desktop');
  });

  it('desktop checkForAppUpdates preserves raw Tauri IPC string errors', async () => {
    targetScope.__TAURI_INTERNALS__ = {};
    if (typeof window === 'undefined') {
      (globalThis as unknown as { window: unknown }).window = globalThis;
    }

    mockCheck.mockRejectedValueOnce('signature verification failed: invalid pubkey');
    const res = await checkForAppUpdates();
    expect(res.available).toBe(false);
    expect(res.checked).toBe(false);
    expect(res.error).toBe('signature verification failed: invalid pubkey');
  });

  it('desktop downloadAndInstallUpdate reports progress, sets restartAfterInstall and calls relaunch', async () => {
    targetScope.__TAURI_INTERNALS__ = {};
    if (typeof window === 'undefined') {
      (globalThis as unknown as { window: unknown }).window = globalThis;
    }

    const mockDownloadAndInstall = vi.fn(async (onEvent, options) => {
      expect(options).toMatchObject({ restartAfterInstall: true });
      onEvent({ event: 'Started', data: { contentLength: 1000 } });
      onEvent({ event: 'Progress', data: { chunkLength: 500 } });
      onEvent({ event: 'Progress', data: { chunkLength: 500 } });
      onEvent({ event: 'Finished' });
    });

    mockCheck.mockResolvedValueOnce({
      currentVersion: APP_VERSION,
      version: '3.3.0',
      body: 'Notes',
      date: '2026-12-14T10:00:00Z',
      close: vi.fn().mockResolvedValue(undefined),
      downloadAndInstall: mockDownloadAndInstall,
    });
    mockRelaunch.mockResolvedValueOnce(undefined);

    const checkRes = await checkForAppUpdates();
    expect(checkRes.available).toBe(true);

    const percentages: number[] = [];
    const installRes = await downloadAndInstallUpdate((_d, _t, p) => percentages.push(p));

    expect(installRes.success).toBe(true);
    expect(mockDownloadAndInstall).toHaveBeenCalledTimes(1);
    expect(percentages).toEqual([0, 50, 100, 100]);
    expect(mockRelaunch).toHaveBeenCalledTimes(1);
  });
});
