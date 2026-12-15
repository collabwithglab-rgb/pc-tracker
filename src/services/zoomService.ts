/**
 * Layout Zoom Service
 *
 * Ctrl + / Ctrl - / Ctrl 0 zoom support for the desktop webview (Tauri 2 + WebView2).
 * - Desktop: scales the whole webview via `getCurrentWebview().setZoom(factor)`.
 * - Web: the browser already handles Ctrl +/- natively, so shortcuts are not intercepted.
 *
 * The zoom factor is a non-critical UI preference (like the sidebar state), so it is
 * persisted in localStorage and never touches domain data in IndexedDB.
 */

import { isDesktopApp } from './desktopService';

export const ZOOM_STORAGE_KEY = 'pctracker_ui_zoom';
export const DEFAULT_ZOOM = 1;
/** Browser-like discrete zoom steps (50% → 200%). */
export const ZOOM_STEPS: readonly number[] = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

export type ZoomAction = 'in' | 'out' | 'reset';

const MIN_ZOOM = ZOOM_STEPS[0];
const MAX_ZOOM = ZOOM_STEPS[ZOOM_STEPS.length - 1];

export function clampZoom(factor: number): number {
  if (!Number.isFinite(factor)) return DEFAULT_ZOOM;
  return Math.min(Math.max(factor, MIN_ZOOM), MAX_ZOOM);
}

/** Returns the next zoom step for the given action (snaps off-grid values to the nearest step). */
export function getNextZoom(current: number, action: ZoomAction): number {
  if (action === 'reset') return DEFAULT_ZOOM;
  const value = clampZoom(current);
  const EPS = 0.001;
  if (action === 'in') {
    return ZOOM_STEPS.find((step) => step > value + EPS) ?? MAX_ZOOM;
  }
  for (let i = ZOOM_STEPS.length - 1; i >= 0; i--) {
    if (ZOOM_STEPS[i] < value - EPS) return ZOOM_STEPS[i];
  }
  return MIN_ZOOM;
}

/**
 * Maps a keydown event to a zoom action. Supports the main keyboard (`+`, `=`, `-`, `0`,
 * including layouts such as Italian where `+` is an unshifted key) and the numeric keypad.
 */
export function resolveZoomShortcut(e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey'>): ZoomAction | null {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return null;
  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') return 'in';
  if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') return 'out';
  if (e.key === '0' || e.code === 'Numpad0' || e.code === 'Digit0') return 'reset';
  return null;
}

export function loadStoredZoom(): number {
  try {
    const raw = localStorage.getItem(ZOOM_STORAGE_KEY);
    if (raw === null) return DEFAULT_ZOOM;
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? clampZoom(parsed) : DEFAULT_ZOOM;
  } catch {
    return DEFAULT_ZOOM;
  }
}

function storeZoom(factor: number): void {
  try {
    if (factor === DEFAULT_ZOOM) {
      localStorage.removeItem(ZOOM_STORAGE_KEY);
    } else {
      localStorage.setItem(ZOOM_STORAGE_KEY, String(factor));
    }
  } catch {
    // Non-critical UI preference: ignore storage failures.
  }
}

let currentZoom = DEFAULT_ZOOM;

export function getCurrentZoom(): number {
  return currentZoom;
}

/** Applies a zoom factor to the desktop webview and persists it. Returns the applied factor. */
export async function setLayoutZoom(factor: number): Promise<number> {
  const target = clampZoom(factor);
  if (!isDesktopApp()) return currentZoom;
  try {
    const { getCurrentWebview } = await import('@tauri-apps/api/webview');
    await getCurrentWebview().setZoom(target);
    currentZoom = target;
    storeZoom(target);
  } catch (err) {
    console.warn('[Zoom] Failed to set webview zoom:', err);
  }
  return currentZoom;
}

export async function applyZoomAction(action: ZoomAction): Promise<number> {
  return setLayoutZoom(getNextZoom(currentZoom, action));
}

/** Restores the persisted zoom factor at startup (desktop only). */
export async function restoreLayoutZoom(): Promise<number> {
  if (!isDesktopApp()) return currentZoom;
  const stored = loadStoredZoom();
  if (stored === DEFAULT_ZOOM) {
    currentZoom = DEFAULT_ZOOM;
    return currentZoom;
  }
  return setLayoutZoom(stored);
}

/** Whether zoom shortcuts should be intercepted (only inside the desktop webview). */
export function shouldHandleZoomShortcuts(): boolean {
  return isDesktopApp();
}
