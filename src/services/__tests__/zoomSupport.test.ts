import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  clampZoom,
  getNextZoom,
  resolveZoomShortcut,
  loadStoredZoom,
  ZOOM_STORAGE_KEY,
  DEFAULT_ZOOM,
  ZOOM_STEPS,
} from '../zoomService';

const key = (k: string, code = '', mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = { ctrlKey: true }) => ({
  key: k,
  code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('Layout zoom service (Ctrl + / Ctrl - / Ctrl 0)', () => {
  it('maps main keyboard and numpad shortcuts to zoom actions', () => {
    expect(resolveZoomShortcut(key('+', 'BracketRight'))).toBe('in');
    expect(resolveZoomShortcut(key('=', 'Equal'))).toBe('in');
    expect(resolveZoomShortcut(key('+', 'NumpadAdd'))).toBe('in');
    expect(resolveZoomShortcut(key('-', 'Slash'))).toBe('out');
    expect(resolveZoomShortcut(key('-', 'NumpadSubtract'))).toBe('out');
    expect(resolveZoomShortcut(key('0', 'Digit0'))).toBe('reset');
    expect(resolveZoomShortcut(key('0', 'Numpad0'))).toBe('reset');
    expect(resolveZoomShortcut(key('+', 'NumpadAdd', { metaKey: true }))).toBe('in');
  });

  it('ignores keys without Ctrl, with Alt (AltGr) or unrelated keys', () => {
    expect(resolveZoomShortcut(key('+', 'NumpadAdd', {}))).toBeNull();
    expect(resolveZoomShortcut(key('+', 'BracketRight', { ctrlKey: true, altKey: true }))).toBeNull();
    expect(resolveZoomShortcut(key('k', 'KeyK'))).toBeNull();
  });

  it('steps through discrete zoom levels and clamps at the bounds', () => {
    expect(getNextZoom(1, 'in')).toBe(1.1);
    expect(getNextZoom(1, 'out')).toBe(0.9);
    expect(getNextZoom(1.6, 'in')).toBe(1.75);
    expect(getNextZoom(1.6, 'out')).toBe(1.5);
    expect(getNextZoom(ZOOM_STEPS[ZOOM_STEPS.length - 1], 'in')).toBe(2);
    expect(getNextZoom(ZOOM_STEPS[0], 'out')).toBe(0.5);
    expect(getNextZoom(1.75, 'reset')).toBe(DEFAULT_ZOOM);
    expect(clampZoom(5)).toBe(2);
    expect(clampZoom(0.1)).toBe(0.5);
    expect(clampZoom(Number.NaN)).toBe(DEFAULT_ZOOM);
  });

  describe('persistence', () => {
    beforeEach(() => {
      const store = new Map<string, string>();
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
        clear: () => store.clear(),
      });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('defaults to 100% and restores valid stored values', () => {
      expect(loadStoredZoom()).toBe(DEFAULT_ZOOM);
      localStorage.setItem(ZOOM_STORAGE_KEY, '1.25');
      expect(loadStoredZoom()).toBe(1.25);
      localStorage.setItem(ZOOM_STORAGE_KEY, 'garbage');
      expect(loadStoredZoom()).toBe(DEFAULT_ZOOM);
      localStorage.setItem(ZOOM_STORAGE_KEY, '9');
      expect(loadStoredZoom()).toBe(2);
    });
  });
});
