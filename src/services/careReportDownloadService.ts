import type { SystemFactsInput, SystemHealthReport } from '../types/health';
import type { OptimizationRecommendation } from '../types/optimization';
import type { SupportedLocale } from '../types';
import {
  exportCareHealthReportToFile,
  type CareReportExportPayload,
} from '../domain/careReportExportEngine';
import { downloadFile } from '../storage/backupService';

/**
 * Generates and downloads the local PC Care health report in the browser/WebView.
 */
export function downloadCareHealthReport(
  report: SystemHealthReport,
  facts: SystemFactsInput,
  recommendations: OptimizationRecommendation[] = [],
  format: 'markdown' | 'json' = 'markdown',
  locale: SupportedLocale = 'it'
): CareReportExportPayload {
  const payload = exportCareHealthReportToFile(report, facts, recommendations, format, locale);
  downloadFile(payload.filename, payload.content, payload.mimeType);
  return payload;
}
