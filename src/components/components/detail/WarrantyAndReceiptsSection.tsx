import React from 'react';
import {
  Download,
  Edit2,
  Eye,
  FileText,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ShieldX,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  Component,
  ComponentEvent,
  ComponentReceipt,
  PurchaseEvent,
  WarrantyInfo,
} from '../../../types';
import { useI18n } from '../../../locales';

interface WarrantyAndReceiptsSectionProps {
  component: Component;
  warranty: WarrantyInfo;
  purchaseEvent: PurchaseEvent | undefined;
  receipts: ComponentReceipt[];
  isLoadingReceipts: boolean;
  isUploadingReceipt: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onEditPurchaseEvent: (event: ComponentEvent) => void;
  onProcessFile: (file: File) => void;
  onViewReceipt: (receipt: ComponentReceipt) => void;
  onDownloadReceipt: (receipt: ComponentReceipt) => void;
  onRequestDeleteReceipt: (receipt: ComponentReceipt) => void;
}

export const WarrantyAndReceiptsSection: React.FC<WarrantyAndReceiptsSectionProps> = ({
  component,
  warranty,
  purchaseEvent,
  receipts,
  isLoadingReceipts,
  isUploadingReceipt,
  fileInputRef,
  onEditPurchaseEvent,
  onProcessFile,
  onViewReceipt,
  onDownloadReceipt,
  onRequestDeleteReceipt,
}) => {
  const { t, formatDate } = useI18n();

  return (
    <div className="detail-two-col-grid animate-slide-up stagger-4">
      {/* Warranty & RMA */}
      <div className="card detail-card-stack">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 className="detail-section-heading">
            <ShieldCheck size={16} color="var(--accent-primary)" />
            <span>{t('detail_warranty_heading')}</span>
          </h2>
          {warranty.status === 'active' && (
            <span className="badge badge-warranty-active">
              <ShieldCheck size={12} /> {warranty.humanLabel}
            </span>
          )}
          {warranty.status === 'expiring' && (
            <span className="badge badge-warranty-expiring">
              <ShieldAlert size={12} /> {warranty.humanLabel}
            </span>
          )}
          {warranty.status === 'expired' && (
            <span className="badge badge-warranty-expired">
              <ShieldX size={12} /> {warranty.humanLabel}
            </span>
          )}
          {warranty.status === 'none' && (
            <span className="badge" style={{ color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}>
              <ShieldOff size={12} /> {t('detail_warranty_unspecified')}
            </span>
          )}
        </div>

        <div className="detail-spec-list">
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_status_label')}</span>
            <span className="detail-spec-value">{warranty.humanLabel}</span>
          </div>
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_expiry_label')}</span>
            <span className="font-mono detail-spec-value">
              {warranty.expiryDate ? formatDate(warranty.expiryDate) : t('detail_warranty_unregistered')}
            </span>
          </div>
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_purchase_date_label')}</span>
            <span className="font-mono detail-spec-value">
              {purchaseEvent?.date ? formatDate(purchaseEvent.date) : '—'}
            </span>
          </div>
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_store_label')}</span>
            <span className="detail-spec-value">{purchaseEvent?.store || '—'}</span>
          </div>
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_order_label')}</span>
            <span className="font-mono detail-spec-value">{purchaseEvent?.orderNumber || '—'}</span>
          </div>
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_warranty_serial_label')}</span>
            <span className="font-mono detail-spec-value">{component.serialNumber || '—'}</span>
          </div>
        </div>

        {purchaseEvent && (
          <div style={{ marginTop: '4px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => onEditPurchaseEvent(purchaseEvent)}
              className="btn btn-secondary micro-press"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              title={t('detail_warranty_edit_tooltip')}
            >
              <Edit2 size={12} />
              <span>{purchaseEvent.warrantyExpiryDate ? t('detail_warranty_edit_btn') : t('detail_warranty_set_btn')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Receipt Vault */}
      <div className="card detail-card-stack">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 className="detail-section-heading">
            <FileText size={16} color="var(--accent-primary)" />
            <span>{t('detail_receipts_heading', { count: receipts.length })}</span>
          </h2>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('detail_receipts_local_badge')}</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onProcessFile(f);
          }}
        />

        <div
          className="receipt-dropzone"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('receipt-dropzone-dragover');
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('receipt-dropzone-dragover');
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('receipt-dropzone-dragover');
            const f = e.dataTransfer.files?.[0];
            if (f) onProcessFile(f);
          }}
        >
          <UploadCloud size={22} color="var(--accent-primary)" />
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {isUploadingReceipt ? t('detail_receipts_uploading') : t('detail_receipts_upload_prompt')}
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            {t('detail_receipts_dropzone_hint')}
          </span>
        </div>

        {isLoadingReceipts ? (
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', textAlign: 'center', padding: '8px' }}>
            {t('detail_receipts_loading')}
          </p>
        ) : receipts.length === 0 ? (
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', textAlign: 'center', padding: '8px' }}>
            {t('detail_receipts_empty')}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {receipts.map((rc) => {
              const isPdf = rc.fileType === 'application/pdf';
              const sizeMb = (rc.fileSize / (1024 * 1024)).toFixed(2);
              return (
                <div key={rc.id} className="receipt-card">
                  <div className="receipt-card-info">
                    <div className="receipt-card-icon">
                      {isPdf ? <FileText size={18} /> : <ImageIcon size={18} />}
                    </div>
                    <div className="receipt-card-text">
                      <span className="receipt-card-filename" title={rc.fileName}>
                        {rc.fileName}
                      </span>
                      <span className="receipt-card-meta">
                        <span>{sizeMb} MB</span>
                        <span>•</span>
                        <span>{formatDate(rc.uploadedAt)}</span>
                      </span>
                    </div>
                  </div>

                  <div className="receipt-card-actions">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(rc)}
                      className="btn btn-secondary micro-press"
                      style={{ padding: '4px 8px', fontSize: '12px' }}
                      title={t('detail_receipts_open_tooltip')}
                      aria-label={`${t('detail_receipts_open_tooltip')} ${rc.fileName}`}
                    >
                      <Eye size={13} />
                      <span>{t('detail_receipts_open_btn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadReceipt(rc)}
                      className="btn btn-ghost micro-press"
                      style={{ padding: '4px 8px', fontSize: '12px' }}
                      title={t('detail_receipts_download_tooltip')}
                      aria-label={`${t('detail_receipts_download_tooltip')} ${rc.fileName}`}
                    >
                      <Download size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteReceipt(rc)}
                      className="btn btn-ghost micro-press"
                      style={{ padding: '4px 8px', fontSize: '12px', color: 'var(--accent-ruby)' }}
                      title={t('detail_receipts_delete_tooltip')}
                      aria-label={`${t('detail_receipts_delete_tooltip')} ${rc.fileName}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
