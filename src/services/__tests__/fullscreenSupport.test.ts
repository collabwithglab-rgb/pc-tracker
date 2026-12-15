import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const mockIsFullscreen = vi.fn<() => Promise<boolean>>();
const mockSetFullscreen = vi.fn<(fullscreen: boolean) => Promise<void>>();

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({
    isFullscreen: (...args: []) => mockIsFullscreen(...args),
    setFullscreen: (fullscreen: boolean) => mockSetFullscreen(fullscreen),
  }),
}));

import {
  getWindowFullscreenState,
  setWindowFullscreen,
  toggleWindowFullscreen,
} from '../desktopService';
import { getStaticActionCommands } from '../../domain/commandRegistry';
import { SUPPORTED_LOCALES } from '../../locales/registry';

describe('Fullscreen Support (Desktop Tauri + Web Fallback + Command Palette)', () => {
  const globalRecord = globalThis as Record<string, unknown>;
  const originalWindow = globalRecord.window;
  const originalDocument = globalRecord.document;

  beforeEach(() => {
    mockIsFullscreen.mockReset();
    mockSetFullscreen.mockReset();
    delete globalRecord.window;
    delete globalRecord.document;
  });

  afterEach(() => {
    if (originalWindow !== undefined) {
      globalRecord.window = originalWindow;
    } else {
      delete globalRecord.window;
    }
    if (originalDocument !== undefined) {
      globalRecord.document = originalDocument;
    } else {
      delete globalRecord.document;
    }
  });

  describe('Desktop Tauri Window Mode', () => {
    beforeEach(() => {
      globalRecord.window = { __TAURI_INTERNALS__: {} };
    });

    it('reads, sets, and toggles fullscreen state false -> true -> false', async () => {
      let currentFullscreen = false;
      mockIsFullscreen.mockImplementation(async () => currentFullscreen);
      mockSetFullscreen.mockImplementation(async (next: boolean) => {
        currentFullscreen = next;
      });

      expect(await getWindowFullscreenState()).toBe(false);

      expect(await toggleWindowFullscreen()).toBe(true);
      expect(mockSetFullscreen).toHaveBeenNthCalledWith(1, true);
      expect(await getWindowFullscreenState()).toBe(true);

      expect(await toggleWindowFullscreen()).toBe(false);
      expect(mockSetFullscreen).toHaveBeenNthCalledWith(2, false);
      expect(await getWindowFullscreenState()).toBe(false);

      expect(await setWindowFullscreen(true)).toBe(true);
      expect(mockSetFullscreen).toHaveBeenNthCalledWith(3, true);
    });

    it('returns false gracefully if Tauri window APIs throw', async () => {
      mockIsFullscreen.mockRejectedValue(new Error('permission denied'));
      mockSetFullscreen.mockRejectedValue(new Error('permission denied'));

      expect(await getWindowFullscreenState()).toBe(false);
      expect(await setWindowFullscreen(true)).toBe(false);
      expect(await toggleWindowFullscreen()).toBe(false);
    });
  });

  describe('Web Fullscreen API Fallback', () => {
    it('uses document.documentElement.requestFullscreen and document.exitFullscreen', async () => {
      let fsElement: unknown = null;
      const requestFullscreen = vi.fn(async () => {
        fsElement = { nodeName: 'HTML' };
      });
      const exitFullscreen = vi.fn(async () => {
        fsElement = null;
      });

      globalRecord.window = {};
      globalRecord.document = {
        get fullscreenElement() {
          return fsElement;
        },
        documentElement: {
          requestFullscreen,
        },
        exitFullscreen,
      };

      expect(await getWindowFullscreenState()).toBe(false);

      expect(await toggleWindowFullscreen()).toBe(true);
      expect(requestFullscreen).toHaveBeenCalledTimes(1);
      expect(await getWindowFullscreenState()).toBe(true);

      expect(await toggleWindowFullscreen()).toBe(false);
      expect(exitFullscreen).toHaveBeenCalledTimes(1);
      expect(await getWindowFullscreenState()).toBe(false);
    });

    it('returns false gracefully when web fullscreen API rejects or is unavailable', async () => {
      globalRecord.window = {};
      globalRecord.document = {
        fullscreenElement: null,
        documentElement: {
          requestFullscreen: vi.fn().mockRejectedValue(new Error('not allowed')),
        },
        exitFullscreen: vi.fn().mockRejectedValue(new Error('not allowed')),
      };

      expect(await setWindowFullscreen(true)).toBe(false);
      expect(await toggleWindowFullscreen()).toBe(false);
    });
  });

  describe('Command Palette Integration across 6 Locales', () => {
    it('registers action-toggle-fullscreen with F11 shortcut hint in all 6 locales', () => {
      for (const locale of SUPPORTED_LOCALES) {
        const actions = getStaticActionCommands(locale);
        const fullscreenAction = actions.find((item) => item.id === 'action-toggle-fullscreen');

        expect(fullscreenAction).toBeDefined();
        expect(fullscreenAction?.actionId).toBe('toggle-fullscreen');
        expect(fullscreenAction?.shortcutHint).toBe('F11');
        expect(fullscreenAction?.label.trim().length).toBeGreaterThan(0);
        expect(fullscreenAction?.subtitle?.trim().length).toBeGreaterThan(0);
      }
    });
  });
});
