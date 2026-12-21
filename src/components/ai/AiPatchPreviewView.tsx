import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { AiPatchItemKind, AiPatchPlanSuccess, AiPatchValidationIssue } from '../../types';
import { useTranslation, TranslationKey } from '../../locales';

interface AiPatchPreviewViewProps {
  plan: AiPatchPlanSuccess;
  selectedKeys: Set<string>;
  selectionIssues?: AiPatchValidationIssue[];
  onToggleItem: (itemKey: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onBackToPaste: () => void;
  onConfirmApply: () => Promise<void>;
  isApplying: boolean;
}

const KIND_LABEL_KEY: Record<AiPatchItemKind, TranslationKey> = {
  settings: 'ai_kind_settings',
  component_create: 'ai_kind_component_create',
  component_update: 'ai_kind_component_update',
  event_add: 'ai_kind_event_add',
  upgrade_record: 'ai_kind_upgrade_record',
  maintenance_add: 'ai_kind_maintenance_add',
  tuning_add: 'ai_kind_tuning_add',
  routine_upsert: 'ai_kind_routine_upsert',
};

export const AiPatchPreviewView: React.FC<AiPatchPreviewViewProps> = ({
  plan,
  selectedKeys,
  selectionIssues = [],
  onToggleItem,
  onSelectAll,
  onDeselectAll,
  onBackToPaste,
  onConfirmApply,
  isApplying,
}) => {
  const { t } = useTranslation();

  const effectiveSelectedCount = plan.items.filter(
    (item) =>
      selectedKeys.has(item.itemKey) &&
      (item.dependsOnKeys || []).every((dep) => selectedKeys.has(dep))
  ).length;

  return (
    <div className="ai-hub-root">
      <div className={`ai-mode-banner ${plan.mode === 'replace_rig_data' ? 'is-replace' : ''}`}>
        {plan.mode === 'replace_rig_data' ? (
          <AlertTriangle size={16} color="var(--accent-ruby)" style={{ flexShrink: 0 }} />
        ) : (
          <ShieldCheck size={16} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
        )}
        <span>
          {plan.mode === 'replace_rig_data'
            ? t('ai_preview_replace_warning')
            : t('ai_preview_mode_merge')}
        </span>
      </div>

      {plan.summary && (
        <div className="ai-steps-strip">
          <strong style={{ color: 'var(--text-primary)' }}>{plan.summary}</strong>
        </div>
      )}

      {plan.warnings.length > 0 && (
        <div className="ai-warnings-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--accent-amber)' }}>
            <AlertTriangle size={14} />
            <span>{t('ai_preview_warnings_title')}</span>
          </div>
          {plan.warnings.map((w, idx) => (
            <div key={idx}>• {w}</div>
          ))}
        </div>
      )}

      <div className="ai-diff-toolbar">
        <span className="ai-section-label">
          {t('ai_preview_selected_count', {
            selected: effectiveSelectedCount,
            total: plan.items.length,
          })}
        </span>
        <div className="ai-action-group">
          <button type="button" className="calm-pill-btn micro-press" onClick={onSelectAll}>
            {t('ai_preview_select_all')}
          </button>
          <button type="button" className="calm-pill-btn micro-press" onClick={onDeselectAll}>
            {t('ai_preview_deselect_all')}
          </button>
        </div>
      </div>

      <div className="ai-diff-list">
        {plan.items.map((item) => {
          const depsOk = (item.dependsOnKeys || []).every((dep) => selectedKeys.has(dep));
          const checked = selectedKeys.has(item.itemKey) && depsOk;
          return (
            <label
              key={item.itemKey}
              className={`ai-diff-row ${!checked ? 'is-dimmed' : ''}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={!depsOk || isApplying}
                onChange={() => onToggleItem(item.itemKey)}
              />
              <span className="ai-kind-tag" data-kind={item.kind}>
                {t(KIND_LABEL_KEY[item.kind])}
              </span>
              <div className="ai-diff-info">
                <span className="ai-diff-title">{item.title}</span>
                {item.subtitle && <span className="ai-diff-sub">{item.subtitle}</span>}
              </div>
            </label>
          );
        })}
      </div>

      {effectiveSelectedCount === 0 && (
        <div className="ai-warnings-box">{t('ai_preview_empty_selection')}</div>
      )}

      {selectionIssues.length > 0 && (
        <div className="ai-issues-box">
          <div className="ai-issues-title">
            <AlertCircle size={15} />
            <span>{t('ai_validation_failed_title', { count: selectionIssues.length })}</span>
          </div>
          <ul className="ai-issues-list">
            {selectionIssues.map((issue, idx) => (
              <li key={idx}>
                <code className="font-mono">[{issue.path}]</code> {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="ai-action-row">
        <button
          type="button"
          className="btn btn-secondary micro-press"
          onClick={onBackToPaste}
          disabled={isApplying}
        >
          <ArrowLeft size={14} />
          <span>{t('ai_btn_back_to_paste')}</span>
        </button>

        <button
          type="button"
          className="btn btn-primary micro-press"
          id="btn-ai-apply-atomic"
          onClick={onConfirmApply}
          disabled={isApplying || effectiveSelectedCount === 0}
        >
          <CheckCircle2 size={15} />
          <span>{isApplying ? t('ai_btn_applying') : t('ai_btn_apply_atomic')}</span>
        </button>
      </div>
    </div>
  );
};
