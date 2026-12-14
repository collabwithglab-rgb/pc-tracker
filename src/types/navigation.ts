import type { UIModePreference } from './database';

export type NavSection =
  | 'dashboard'
  | 'current-rig'
  | 'time-travel'
  | 'archive'
  | 'upgrades'
  | 'marketplace'
  | 'stats'
  | 'maintenance'
  | 'wiki'
  | 'settings';

export const OVERVIEW_SECTIONS: readonly NavSection[] = [
  'dashboard',
  'current-rig',
  'archive',
  'settings',
] as const;

export const DETAILED_ONLY_SECTIONS: readonly NavSection[] = [
  'time-travel',
  'upgrades',
  'marketplace',
  'stats',
  'maintenance',
  'wiki',
] as const;

export function isSectionVisibleInMode(section: NavSection, mode: UIModePreference): boolean {
  if (mode === 'detailed') {
    return true;
  }
  return (OVERVIEW_SECTIONS as readonly string[]).includes(section);
}

export function resolveSectionForMode(section: NavSection, mode: UIModePreference): NavSection {
  return isSectionVisibleInMode(section, mode) ? section : 'dashboard';
}

export type MaintenanceTab = 'panoramica' | 'live' | 'registro' | 'windows' | 'tuning';
export type SettingsTab = 'preferences' | 'appearance' | 'backup' | 'data';
export type MarketplaceTab = 'storage' | 'sold';

export type NavigationSubTab =
  | MaintenanceTab
  | SettingsTab
  | MarketplaceTab;

export const VALID_MAINTENANCE_TABS: readonly MaintenanceTab[] = [
  'panoramica',
  'live',
  'registro',
  'windows',
  'tuning',
] as const;

/**
 * Alias legacy gestiti esclusivamente al bordo di ingresso:
 * 'scan' e 'tools' vengono normalizzati trasparentemente verso 'windows',
 * 'overview' e 'monitoring' verso 'panoramica' e 'live'.
 */
export type LegacyMaintenanceTab = 'scan' | 'tools' | 'overview' | 'monitoring';

export function normalizeMaintenanceTab(
  tab?: MaintenanceTab | LegacyMaintenanceTab | string | null
): MaintenanceTab {
  if (tab === 'panoramica' || tab === 'overview') {
    return 'panoramica';
  }
  if (tab === 'live' || tab === 'monitoring') {
    return 'live';
  }
  if (tab === 'registro') {
    return 'registro';
  }
  if (tab === 'windows' || tab === 'scan' || tab === 'tools') {
    return 'windows';
  }
  if (tab === 'tuning') {
    return 'tuning';
  }
  return 'panoramica';
}

export const VALID_SETTINGS_TABS: readonly SettingsTab[] = [
  'preferences',
  'appearance',
  'backup',
  'data',
] as const;

export const VALID_MARKETPLACE_TABS: readonly MarketplaceTab[] = [
  'storage',
  'sold',
] as const;

export type NavigationTarget =
  | {
      section: 'maintenance';
      subTab?: MaintenanceTab | LegacyMaintenanceTab;
      componentId?: never;
      referrer?: NavSection;
    }
  | {
      section: 'settings';
      subTab?: SettingsTab;
      componentId?: never;
      referrer?: NavSection;
    }
  | {
      section: 'marketplace';
      subTab?: MarketplaceTab;
      componentId?: never;
      referrer?: NavSection;
    }
  | {
      section: 'archive';
      subTab?: never;
      componentId?: string;
      referrer?: NavSection;
    }
  | {
      section: 'wiki';
      subTab?: never;
      componentId?: never;
      referrer?: NavSection;
      articleId?: string;
    }
  | {
      section: 'dashboard' | 'current-rig' | 'time-travel' | 'upgrades' | 'stats';
      subTab?: never;
      componentId?: string;
      referrer?: NavSection;
    };
