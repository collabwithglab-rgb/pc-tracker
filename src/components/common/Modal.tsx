import React, { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft } from 'lucide-react';
import { useOptionalTranslation } from '../../locales/i18nContext';

// Module-level modal stack and body scroll-lock refcount for nested modals (FE-MED-2)
const openModalStack: string[] = [];
let openModalCount = 0;
let savedBodyOverflow: string | null = null;

function acquireBodyScrollLock() {
  if (typeof document === 'undefined') return;
  if (openModalCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openModalCount++;
}

function releaseBodyScrollLock() {
  if (typeof document === 'undefined') return;
  openModalCount = Math.max(0, openModalCount - 1);
  if (openModalCount === 0) {
    document.body.style.overflow = savedBodyOverflow ?? 'auto';
    savedBodyOverflow = null;
  }
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
  onBack?: () => void;
  backTitle?: string;
}

const FOCUSABLE_ELEMENTS_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '540px',
  onBack,
  backTitle,
}) => {
  const t = useOptionalTranslation();
  const modalId = useId();
  const titleId = `${modalId}-title`;
  const [stackIndex, setStackIndex] = useState(0);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const mouseDownOnOverlayRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    // Salva l'elemento che aveva il focus prima dell'apertura per ripristinarlo alla chiusura
    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    openModalStack.push(modalId);
    setStackIndex(Math.max(0, openModalStack.length - 1));
    acquireBodyScrollLock();

    // Focus iniziale: sposta il focus all'interno del dialog
    const focusTimer = setTimeout(() => {
      if (!modalRef.current) return;
      const focusableElements = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusableElements.length > 0) {
        // Privilegia il primo campo input/select/azione non-close e non-back
        const preferredElement =
          focusableElements.find(
            (el) =>
              !el.classList.contains('modal-close-btn') &&
              !el.classList.contains('modal-back-btn')
          ) || focusableElements[0];
        preferredElement.focus({ preventScroll: true });
      } else {
        modalRef.current.focus({ preventScroll: true });
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only the topmost modal in the stack handles Escape and Tab focus trapping
      if (openModalStack[openModalStack.length - 1] !== modalId) {
        return;
      }

      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        if (!modalRef.current) return;
        const focusableElements = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusableElements.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          // Shift+Tab: se siamo sul primo elemento, cicla all'ultimo
          if (document.activeElement === firstElement || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          // Tab: se siamo sull'ultimo elemento, cicla al primo
          if (document.activeElement === lastElement || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        openModalStack.splice(idx, 1);
      }
      releaseBodyScrollLock();
      window.removeEventListener('keydown', handleKeyDown);

      // Ripristina il focus sull'elemento scatenante
      if (previousActiveElementRef.current && typeof previousActiveElementRef.current.focus === 'function') {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isOpen, modalId]);

  // Focus automatico quando il contenuto interno cambia (es. navigazione selector -> form o viceversa)
  useEffect(() => {
    if (!isOpen || !modalRef.current) return;
    const focusTimer = setTimeout(() => {
      if (!modalRef.current) return;
      const focusableElements = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusableElements.length > 0) {
        const preferredElement =
          focusableElements.find(
            (el) =>
              !el.classList.contains('modal-close-btn') &&
              !el.classList.contains('modal-back-btn')
          ) || focusableElements[0];
        preferredElement.focus({ preventScroll: true });
      }
    }, 30);
    return () => clearTimeout(focusTimer);
  }, [title, isOpen]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="modal-overlay"
      style={{ ...styles.overlay, zIndex: 1000 + stackIndex * 10 }}
      onMouseDown={(e) => {
        mouseDownOnOverlayRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (mouseDownOnOverlayRef.current && e.target === e.currentTarget) {
          onCloseRef.current();
        }
        mouseDownOnOverlayRef.current = false;
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={modalRef}
        className="modal-dialog"
        tabIndex={-1}
        style={{ ...styles.modal, maxWidth, outline: 'none' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="modal-back-btn"
                title={backTitle || t('action_back')}
                aria-label={backTitle || t('action_back')}
              >
                <ArrowLeft size={14} />
                <span>{t('action_back')}</span>
              </button>
            )}
            <div>
              <h2 id={titleId} style={styles.title}>{title}</h2>
              {subtitle && <p style={styles.subtitle}>{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="modal-close-btn"
            style={styles.closeBtn}
            title={t('common_close_dialog_title')}
            aria-label={t('common_close_dialog_aria')}
          >
            <X size={18} />
          </button>
        </div>

        <div style={styles.body}>{children}</div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'var(--bg-overlay)',
    backdropFilter: 'blur(10px) saturate(125%)',
    WebkitBackdropFilter: 'blur(10px) saturate(125%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  },
  modal: {
    width: '100%',
    background: 'var(--sheen-top), var(--surface-glass-popover)',
    backdropFilter: 'blur(var(--blur-popover)) saturate(145%)',
    WebkitBackdropFilter: 'blur(var(--blur-popover)) saturate(145%)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-modal)',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '88vh',
    overflow: 'hidden',
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
    flexShrink: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.015)',
  },
  title: {
    fontSize: '16.5px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    lineHeight: 1.25,
  },
  subtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '2px',
    lineHeight: 1.4,
  },
  closeBtn: {
    padding: '5px',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color var(--transition-fast), color var(--transition-fast)',
  },
  body: {
    padding: '18px 20px',
    overflowY: 'auto',
  },
};
