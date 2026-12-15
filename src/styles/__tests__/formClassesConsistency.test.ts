import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(__dirname, '../..');
const COMPONENTS_CSS_PATH = path.resolve(__dirname, '../components.css');

const DEAD_FORM_CLASSES = [
  'input-field',
  'select-field',
  'textarea-field',
  'input-error',
  'error-text',
  'status-banner',
  'status-error',
] as const;

const REQUIRED_CSS_SELECTORS = [
  '.form-layout',
  '.form-input',
  '.form-select',
  '.form-textarea',
  '.form-input-error',
  '.form-error-text',
  '.form-error-banner',
  '.btn-sm',
  '.btn-xs',
  '.badge-gray',
] as const;

function collectNonTestTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') {
        continue;
      }
      results.push(...collectNonTestTsxFiles(fullPath));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !entry.name.endsWith('.test.tsx')
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Centralized form and control CSS class consistency', () => {
  it('defines all required form, button size, and badge classes in components.css', () => {
    const cssContent = fs.readFileSync(COMPONENTS_CSS_PATH, 'utf8');
    for (const selector of REQUIRED_CSS_SELECTORS) {
      expect(cssContent).toContain(selector);
    }
  });

  it('has zero dead form class names inside className attributes across src/*.tsx', () => {
    const tsxFiles = collectNonTestTsxFiles(SRC_ROOT);
    expect(tsxFiles.length).toBeGreaterThan(0);

    const violations: string[] = [];
    const classNamePattern = /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\}|\{([^}]*)\})/g;
    const deadClassSet = new Set<string>(DEAD_FORM_CLASSES);

    for (const filePath of tsxFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      let match: RegExpExecArray | null;
      classNamePattern.lastIndex = 0;

      while ((match = classNamePattern.exec(content)) !== null) {
        const rawValue = match[1] ?? match[2] ?? match[3] ?? match[4] ?? '';
        const tokens = rawValue
          .replace(/\$\{[^}]*\}/g, ' ')
          .replace(/['"`?:()]/g, ' ')
          .split(/\s+/)
          .filter(Boolean);

        for (const token of tokens) {
          if (deadClassSet.has(token)) {
            const relPath = path.relative(SRC_ROOT, filePath);
            violations.push(`${relPath}: ${token}`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('portals all modal overlays to document.body to avoid sidebar clipping', () => {
    const portalModalFiles = [
      path.join(SRC_ROOT, 'components/common/Modal.tsx'),
      path.join(SRC_ROOT, 'components/comparison/RigComparisonModal.tsx'),
      path.join(SRC_ROOT, 'components/commandPalette/CommandPaletteModal.tsx'),
    ];

    for (const filePath of portalModalFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).toContain('createPortal(');
      expect(content).toContain('document.body');
    }
  });
});
