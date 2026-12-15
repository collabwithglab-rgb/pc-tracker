import React from 'react';
import type {
  AppSettings,
  MaintenanceSchedulerSettings,
  SchedulerLeadTimeDays,
  SchedulerNotificationMode,
  SettingsTab,
  SupportedCurrency,
  SupportedLocale,
  UIModePreference,
} from '../../types';
import type { AppUpdateInfo } from '../../services/updaterService';
import type { AiAssistantTab } from '../ai';

export type SettingsRailTab = SettingsTab | 'views' | 'care';

export interface SettingsUpdateState {
  checking: boolean;
  downloading: boolean;
  percent: number;
  info: AppUpdateInfo | null;
  error?: string | null;
}

export interface SettingsRowDescriptor {
  id: string;
  searchFields: string[];
  disabled?: boolean;
  stacked?: boolean;
  content: React.ReactNode;
}

export interface SettingsGroupDescriptor {
  id: string;
  title: string;
  headerExtra?: React.ReactNode;
  highlight?: boolean;
  onSubmit?: (e: React.FormEvent) => Promise<void>;
  rows: SettingsRowDescriptor[];
}

export interface SettingsUnifiedViewProps {
  isDetailed: boolean;
  activeTab: SettingsRailTab;
  onTabChange: (tab: SettingsRailTab) => void;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  schedulerSettings: MaintenanceSchedulerSettings;
  installedCount: number;
  settingsSearch: string;
  onSettingsSearchChange: (val: string) => void;
  formRigName: string;
  onFormRigNameChange: (val: string) => void;
  formRigDescription: string;
  onFormRigDescriptionChange: (val: string) => void;
  formBuildYear: string;
  onFormBuildYearChange: (val: string) => void;
  currentYear: number;
  parsedYear: number;
  validYear: boolean;
  rigAgeYears: number | null;
  onSaveIdentity: (e: React.FormEvent) => Promise<void>;
  onSelectUIMode: (mode: UIModePreference) => Promise<void>;
  onSelectLanguage: (locale: SupportedLocale) => Promise<void>;
  onSelectCurrency: (currency: SupportedCurrency) => Promise<void>;
  onToggleScheduler: () => Promise<void>;
  onUpdateSchedulerMode: (mode: SchedulerNotificationMode) => Promise<void>;
  onUpdateLeadTime: (days: SchedulerLeadTimeDays) => Promise<void>;
  onResetSchedulerDefaults: () => Promise<void>;
  onOpenQuickSetup?: () => void;
  onOpenAiAssistant?: (tab?: AiAssistantTab) => void;
  onToggleMcpBridge?: (enabled: boolean) => Promise<void>;
  onOpenWhatsNew?: () => void;
  onOpenWikiArticle?: (articleId: string) => void;
  hasUpdateAvailable: boolean;
  updateState: SettingsUpdateState;
  lastExportedAt: string | null;
  onExport: () => Promise<void>;
  onImportClick: () => void;
  onExportComponentsCSV: () => void;
  onExportEventsCSV: () => void;
  onCheckForUpdates: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
  onRequestResetSettings: () => void;
  onRequestResetDb: () => void;
  counts: {
    components: number;
    events: number;
    upgrades: number;
    checkpoints: number;
  };
}

export function filterGroupsBySearch(
  groups: SettingsGroupDescriptor[],
  normalizedSearch: string
): SettingsGroupDescriptor[] {
  if (!normalizedSearch) return groups;
  return groups
    .map((group) => {
      const groupTitleMatches = group.title.toLowerCase().includes(normalizedSearch);
      const matchingRows = groupTitleMatches
        ? group.rows
        : group.rows.filter((row) =>
            row.searchFields.some((field) => field.toLowerCase().includes(normalizedSearch))
          );
      return {
        ...group,
        rows: matchingRows,
      };
    })
    .filter((group) => group.rows.length > 0);
}
