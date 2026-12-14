import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { TuningProfile } from '../../types';
import { useTranslation, getTuningTypeLabel, getTuningStabilityLabel } from '../../locales';
import {
  generateBiosParameterCardMarkdown,
  getTuningStabilityBadgeClass,
} from '../../domain';
import {
  Copy,
  Check,
  Download,
  Printer,
  Sliders,
  Cpu,
  Zap,
  Thermometer,
  Award,
  FileText,
  Calendar,
  Layers,
} from 'lucide-react';

interface BiosParameterCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TuningProfile | null;
  componentName?: string;
  onShowNotification?: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const BiosParameterCardModal: React.FC<BiosParameterCardModalProps> = ({
  isOpen,
  onClose,
  profile,
  componentName,
  onShowNotification,
}) => {
  const { t, currentLocale } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!profile) return null;

  const stabBadge = getTuningStabilityBadgeClass(profile.stability);
  const paramEntries = Object.entries(profile.parameters || {});

  const markdownContent = generateBiosParameterCardMarkdown(profile, componentName, currentLocale);

  const handleCopyMarkdown = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(markdownContent);
      }
      setCopied(true);
      onShowNotification?.('success', t('bios_modal_copy_ok'));
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onShowNotification?.('error', t('bios_modal_copy_err'));
    }
  };

  const handleDownloadMarkdown = () => {
    try {
      const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'tuning-profile'}-bios-card.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowNotification?.('success', t('bios_modal_dl_ok'));
    } catch {
      onShowNotification?.('error', t('bios_modal_dl_err'));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('bios_modal_title')}
      subtitle={t('bios_modal_subtitle')}
      maxWidth="720px"
    >
      <div className="bios-card-printable-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Action Toolbar */}
        <div
          className="bios-card-actions-toolbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
            padding: '10px 14px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {t('bios_modal_export_hint')}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopyMarkdown}
              title={t('bios_modal_copy_tip')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
            >
              {copied ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
              <span>{copied ? t('action_copied') : t('bios_modal_copy_btn')}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadMarkdown}
              title={t('bios_modal_dl_tip')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
            >
              <Download size={13} />
              <span>{t('exp_download_md_btn')}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handlePrint}
              title={t('bios_modal_print_tip')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
            >
              <Printer size={13} />
              <span>{t('exp_tab_print')}</span>
            </button>
          </div>
        </div>

        {/* The Card Sheet */}
        <div
          className="bios-parameter-card-sheet"
          style={{
            padding: '20px',
            background: 'var(--bg-surface-elevated, #111827)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Header Profilo */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
              paddingBottom: '14px',
              borderBottom: '1px solid var(--border-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span className="badge badge-cyan" style={{ fontSize: '0.72rem' }}>
                  {profile.category.toUpperCase()}
                </span>
                <span className="badge badge-gray" style={{ fontSize: '0.72rem' }}>
                  {getTuningTypeLabel(profile.type, t)}
                </span>
                <span className={`badge ${stabBadge}`} style={{ fontSize: '0.72rem' }}>
                  {getTuningStabilityLabel(profile.stability, t)}
                </span>
              </div>

              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {profile.name}
              </div>

              {componentName && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Cpu size={14} color="var(--accent-primary)" />
                  <span>{t('bios_modal_comp_prefix')} <strong>{componentName}</strong></span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Calendar size={13} />
                <span>{t('bios_modal_date_prefix')} <strong style={{ color: 'var(--text-secondary)' }}>{profile.date}</strong></span>
              </div>
              {profile.biosVersion && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--accent-primary)' }}>
                  <Layers size={13} />
                  <span>BIOS: <strong style={{ fontFamily: 'var(--font-mono)' }}>{profile.biosVersion}</strong></span>
                </div>
              )}
            </div>
          </div>

          {/* Tabella Parametri Configurati */}
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sliders size={15} color="var(--accent-primary)" />
              <span>{t('bios_modal_params_count', { count: paramEntries.length })}</span>
            </div>

            {paramEntries.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '8px 0' }}>
                {t('bios_modal_no_params')}
              </div>
            ) : (
              <div
                style={{
                  borderRadius: '6px',
                  border: '1px solid var(--border-subtle)',
                  overflow: 'hidden',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-input)', borderBottom: '1px solid var(--border-subtle)' }}>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {t('bios_modal_param_col')}
                      </th>
                      <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {t('bios_modal_val_configured_col')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {paramEntries.map(([k, v], idx) => (
                      <tr
                        key={k}
                        style={{
                          borderBottom: idx < paramEntries.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                          background: idx % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.015)',
                        }}
                      >
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                          {k}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 12px', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                          {String(v)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Rilevamenti, Potenza & Temperature se presenti */}
          {(profile.temperatures || profile.observedPowerWatts !== undefined) && (
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Thermometer size={15} color="var(--accent-amber)" />
                <span>{t('bios_modal_telemetry_title')}</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '10px',
                }}
              >
                {profile.temperatures?.idle !== undefined && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('bios_modal_idle_up')}</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {profile.temperatures.idle}°C
                    </div>
                  </div>
                )}
                {profile.temperatures?.load !== undefined && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('bios_modal_load_up')}</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--accent-ruby)', fontFamily: 'var(--font-mono)' }}>
                      {profile.temperatures.load}°C
                    </div>
                  </div>
                )}
                {profile.temperatures?.ambient !== undefined && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('bios_modal_ambient_up')}</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                      {profile.temperatures.ambient}°C
                    </div>
                  </div>
                )}
                {profile.observedPowerWatts !== undefined && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Zap size={11} color="var(--accent-amber)" />
                      <span>{t('bios_modal_power_up')}</span>
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)' }}>
                      {profile.observedPowerWatts} W
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Benchmark se presenti */}
          {profile.benchmarks && profile.benchmarks.length > 0 && (
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Award size={15} color="var(--accent-emerald)" />
                <span>{t('bios_modal_bench_title')}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {profile.benchmarks.map((b, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '8px 12px',
                      background: 'var(--bg-input)',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{b.name}</strong>
                      {b.notes && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: '8px', fontSize: '0.75rem' }}>
                          ({b.notes})
                        </span>
                      )}
                    </div>
                    <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {b.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Note generali se presenti */}
          {profile.notes && (
            <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <FileText size={13} />
                <span>{t('bios_modal_notes_label')}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                {profile.notes}
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('action_close')}
          </button>
        </div>
      </div>
    </Modal>
  );
};
