import React from 'react';
import { HardDrive } from 'lucide-react';
import { useTranslation } from '../../locales';
import { computeDriveUsagePercentage, formatBytes } from '../../domain';

export interface StorageVolumeDisplayItem {
  driveLetter: string;
  label?: string;
  fileSystem?: string;
  busType?: string;
  mediaType?: string;
  healthStatus?: string;
  freeBytes: number;
  totalBytes: number;
  utilizationPercent?: number;
}

interface StorageVolumesListProps {
  drives: StorageVolumeDisplayItem[];
  variant: 'compact' | 'detailed';
}

/**
 * Reusable storage volume utilization list shared between Care Live Telemetry
 * (`variant="compact"`) and Windows Diagnostics Scan Now (`variant="detailed"`).
 */
export const StorageVolumesList: React.FC<StorageVolumesListProps> = ({
  drives,
  variant,
}) => {
  const { t } = useTranslation();

  if (variant === 'compact') {
    return (
      <div className="card care-telemetry-card">
        <div className="care-telemetry-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <HardDrive size={18} color="var(--accent-emerald)" />
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
              {t('care_live_storage_title')}
            </h3>
          </div>
          <span className="badge badge-subtle">
            {t('care_live_storage_count', { count: drives.length })}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>
          {drives.map((d) => {
            const freeGb = (d.freeBytes / (1024 * 1024 * 1024)).toFixed(0);
            const totalGb = (d.totalBytes / (1024 * 1024 * 1024)).toFixed(0);
            const usage =
              d.utilizationPercent !== undefined
                ? d.utilizationPercent
                : computeDriveUsagePercentage(d.freeBytes, d.totalBytes);

            return (
              <div
                key={d.driveLetter}
                style={{ padding: 'var(--space-xs) 0', borderBottom: '1px solid var(--border-subtle)' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 'var(--space-2xs)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>{d.driveLetter}</strong>{' '}
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      ({d.label || 'Volume'} • {d.fileSystem || 'NTFS'})
                    </span>
                  </div>
                  <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                    {t('care_live_storage_free_of', { free: freeGb, total: totalGb })}
                  </span>
                </div>
                <div className="care-progress-track">
                  <div
                    className="care-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, usage))}%`,
                      backgroundColor:
                        usage >= 85
                          ? 'var(--accent-ruby)'
                          : usage >= 75
                          ? 'var(--accent-amber)'
                          : 'var(--accent-emerald)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div
        style={{
          fontSize: '0.9rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <HardDrive size={16} color="var(--accent-primary)" />
        {t('care_maint_vols_title', { count: drives.length })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {drives.map((drive) => {
          const usedPercent =
            drive.utilizationPercent !== undefined
              ? drive.utilizationPercent
              : computeDriveUsagePercentage(drive.freeBytes, drive.totalBytes);
          const isHighUsage = usedPercent >= 85;

          return (
            <div
              key={drive.driveLetter}
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {t('care_maint_drive_unit', { letter: drive.driveLetter })}
                  </span>
                  {drive.label && (
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      ({drive.label})
                    </span>
                  )}
                  <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                    {drive.busType || drive.mediaType || t('care_maint_disk_fallback')}
                  </span>
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    {drive.healthStatus || 'Healthy'}
                  </span>
                </div>

                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {t('care_maint_drive_free', {
                    free: formatBytes(drive.freeBytes),
                    total: formatBytes(drive.totalBytes),
                  })}
                </div>
              </div>

              <div
                style={{
                  height: '8px',
                  borderRadius: '4px',
                  background: '#1e293b',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${usedPercent}%`,
                    background: isHighUsage ? 'var(--accent-ruby)' : 'var(--accent-primary)',
                    borderRadius: '4px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  marginTop: '4px',
                }}
              >
                <span>{t('care_maint_drive_used', { pct: usedPercent.toFixed(1) })}</span>
                <span>File System: {drive.fileSystem || 'NTFS'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
