import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { useOptionalTranslation } from '../../locales/i18nContext';

export interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  const t = useOptionalTranslation();
  const resolvedTitle =
    title || (variant === 'danger' ? t('common_confirm_delete_title') : t('common_confirm_title'));
  const resolvedConfirm =
    confirmLabel || (variant === 'danger' ? t('action_delete') : t('action_confirm'));
  const resolvedCancel = cancelLabel || t('action_cancel');

  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={resolvedTitle} maxWidth="440px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-md)',
              backgroundColor:
                variant === 'danger'
                  ? 'var(--accent-ruby-subtle)'
                  : 'var(--accent-primary-subtle)',
              color: variant === 'danger' ? 'var(--accent-ruby)' : 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {variant === 'danger' ? <Trash2 size={18} /> : <AlertTriangle size={18} />}
          </div>
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              margin: 0,
              paddingTop: '2px',
            }}
          >
            {message}
          </p>
        </div>

        <div className="form-actions" style={{ marginTop: '4px', paddingTop: '12px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            className={variant === 'danger' ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {resolvedConfirm}
          </button>
        </div>
      </div>
    </Modal>
  );
};
