import {
  AccentColorPreference,
  EnvironmentThemePreference,
  TypographyPresetPreference,
} from '../../types';
import { TranslationKey } from '../../locales';

export interface AccentPaletteConfig {
  id: AccentColorPreference;
  name: string;
  color: string;
  taglineKey: TranslationKey;
  isDefault?: boolean;
}

export const ACCENT_PALETTES: AccentPaletteConfig[] = [
  { id: 'cyan', name: 'Electric Cyan', color: '#38bdf8', taglineKey: 'settings_accent_cyan_tagline', isDefault: true },
  { id: 'arctic', name: 'Arctic Blue', color: '#60a5fa', taglineKey: 'settings_accent_arctic_tagline' },
  { id: 'violet', name: 'Nebula Violet', color: '#c084fc', taglineKey: 'settings_accent_violet_tagline' },
  { id: 'emerald', name: 'Emerald Matrix', color: '#10b981', taglineKey: 'settings_accent_emerald_tagline' },
  { id: 'amber', name: 'Cyber Amber', color: '#f59e0b', taglineKey: 'settings_accent_amber_tagline' },
  { id: 'crimson', name: 'Crimson Red', color: '#fb7185', taglineKey: 'settings_accent_crimson_tagline' },
];

export interface EnvironmentThemeConfig {
  id: EnvironmentThemePreference;
  name: string;
  bgApp: string;
  bgSurface: string;
  taglineKey: TranslationKey;
  isDefault?: boolean;
}

export const ENVIRONMENT_PRESETS: EnvironmentThemeConfig[] = [
  { id: 'obsidian', name: 'Obsidian', bgApp: '#080c14', bgSurface: '#0f1626', taglineKey: 'settings_env_obsidian_tagline', isDefault: true },
  { id: 'graphite', name: 'Graphite', bgApp: '#0c0d10', bgSurface: '#14161d', taglineKey: 'settings_env_graphite_tagline' },
  { id: 'slate', name: 'Slate', bgApp: '#090d13', bgSurface: '#101721', taglineKey: 'settings_env_slate_tagline' },
  { id: 'midnight', name: 'Midnight', bgApp: '#050811', bgSurface: '#0c1222', taglineKey: 'settings_env_midnight_tagline' },
  { id: 'carbon', name: 'Carbon', bgApp: '#070707', bgSurface: '#111111', taglineKey: 'settings_env_carbon_tagline' },
];

export interface TypographyPresetConfig {
  id: TypographyPresetPreference;
  title: string;
  subtitle: string;
  fontStackKey: TranslationKey;
  descriptionKey: TranslationKey;
  sampleText: string;
  isDefault?: boolean;
}

export const TYPOGRAPHY_PRESETS: TypographyPresetConfig[] = [
  {
    id: 'default',
    title: 'Enthusiast Hybrid',
    subtitle: 'Outfit + Inter + JetBrains Mono',
    fontStackKey: 'settings_typo_default_fontstack',
    descriptionKey: 'settings_typo_default_desc',
    sampleText: 'PC Tracker • RTX 4090 • 1.890,00',
    isDefault: true,
  },
  {
    id: 'minimal',
    title: 'Minimal Clean',
    subtitle: 'Inter + Inter + JetBrains Mono',
    fontStackKey: 'settings_typo_minimal_fontstack',
    descriptionKey: 'settings_typo_minimal_desc',
    sampleText: 'PC Tracker • RTX 4090 • 1.890,00',
  },
  {
    id: 'system',
    title: 'System Native',
    subtitle: 'System UI + System Monospace',
    fontStackKey: 'settings_typo_system_fontstack',
    descriptionKey: 'settings_typo_system_desc',
    sampleText: 'PC Tracker • RTX 4090 • 1.890,00',
  },
];
