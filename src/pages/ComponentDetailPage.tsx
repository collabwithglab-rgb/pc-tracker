import React, { useState, useEffect, useRef } from 'react';
import { usePCStore } from '../store';
import {
  COMPONENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  Component,
  ComponentEvent,
  ComponentCategory,
  ComponentReceipt,
  NavSection,
  MaintenanceEntry,
  TuningProfile,
} from '../types';
import {
  canDeleteEvent,
  findPurchaseEvent,
  getMaintenanceByComponent,
  getTuningProfilesByComponent,
  getLatestThermalPasteService,
  sortMaintenanceEntriesChronologically,
  sortTuningProfiles,
} from '../domain';
import { EventEditModal, ReceiptVaultModal } from '../components/components';
import {
  SpecsAndTimelineSection,
  WarrantyAndReceiptsSection,
  ComponentCareAndTuningSection,
} from '../components/components/detail';
import { MaintenanceEntryModal } from '../components/maintenance/MaintenanceEntryModal';
import { TuningProfileModal } from '../components/maintenance/TuningProfileModal';
import { BiosParameterCardModal } from '../components/maintenance/BiosParameterCardModal';
import { HardwareIconBadge } from '../components/common/ComponentIcon';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  useI18n,
  TranslationKey,
  getCategoryLabel as resolveCategoryLabel,
} from '../locales';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  Tag,
  ShoppingBag,
  Wrench,
  Sliders,
  Package,
  DollarSign,
  Gift,
  Recycle,
  ArrowRightLeft,
  Receipt,
  ArrowUpRight,
  MoreHorizontal,
  SlidersHorizontal,
} from 'lucide-react';

const COMPONENT_STATUS_KEYS: Record<string, TranslationKey> = {
  IN_USE: 'status_in_use',
  IN_STORAGE: 'status_in_storage',
  SOLD: 'status_sold',
  GIFTED: 'status_gifted',
  DISPOSED: 'status_disposed',
};

const EVENT_TYPE_TITLE_KEYS: Record<string, TranslationKey> = {
  PURCHASE: 'detail_event_title_purchase',
  INSTALL: 'detail_event_title_install',
  UNINSTALL: 'detail_event_title_uninstall',
  SALE: 'detail_event_title_sale',
  EXTRA_EXPENSE: 'detail_event_title_extra_expense',
  GIFT: 'detail_event_title_gift',
  DISPOSAL: 'detail_event_title_disposal',
};

interface ComponentDetailPageProps {
  componentId: string;
  onBack: () => void;
  referrerSection?: NavSection | null;
  onEdit: (component: Component) => void;
  onDelete: (component: Component) => void;
  onInstall?: (component: Component) => void;
  onUninstall?: (component: Component) => void;
  onReplace?: (component: Component) => void;
  onUpgrade?: (component: Component) => void;
  onSale?: (component: Component) => void;
  onExtraExpense?: (component: Component) => void;
  onGift?: (component: Component) => void;
  onDisposal?: (component: Component) => void;
  onOpenListingModal?: (component: Component) => void;
}

export function getComponentDetailBackLabelKey(referrer?: NavSection | null): TranslationKey {
  switch (referrer) {
    case 'dashboard':
      return 'detail_back_dashboard';
    case 'current-rig':
      return 'detail_back_current_rig';
    case 'time-travel':
      return 'detail_back_time_travel';
    case 'upgrades':
      return 'detail_back_upgrades';
    case 'marketplace':
      return 'detail_back_marketplace';
    case 'stats':
      return 'detail_back_stats';
    case 'maintenance':
      return 'detail_back_maintenance';
    case 'wiki':
      return 'detail_back_wiki';
    case 'settings':
      return 'detail_back_settings';
    case 'archive':
    default:
      return 'detail_back_archive';
  }
}

export const ComponentDetailPage: React.FC<ComponentDetailPageProps> = ({
  componentId,
  onBack,
  referrerSection,
  onEdit,
  onDelete,
  onInstall,
  onUninstall,
  onReplace,
  onUpgrade,
  onSale,
  onExtraExpense,
  onGift,
  onDisposal,
  onOpenListingModal,
}) => {
  const {
    components,
    getComponentComputed,
    getComponentEvents,
    deleteComponentEvent,
    getComponentWarranty,
    getComponentReceipts,
    uploadReceipt,
    deleteReceipt,
    maintenanceEntries,
    tuningProfiles,
    deleteMaintenanceEntry,
    deleteTuningProfile,
    settings,
    updateSettings,
    showNotification,
  } = usePCStore();

  const { t, formatCurrency, formatDate, currentLocale } = useI18n();
  const isOverview = settings.uiMode !== 'detailed';
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActionsMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setIsActionsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActionsMenuOpen]);

  const [editingEvent, setEditingEvent] = useState<ComponentEvent | null>(null);

  // Modali Cura & Tuning per questo componente
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [entryToEdit, setEntryToEdit] = useState<MaintenanceEntry | null>(null);
  const [isTuningModalOpen, setIsTuningModalOpen] = useState(false);
  const [profileToEdit, setProfileToEdit] = useState<TuningProfile | null>(null);

  const [isBiosCardModalOpen, setIsBiosCardModalOpen] = useState(false);
  const [biosCardProfile, setBiosCardProfile] = useState<TuningProfile | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Stato e caricamento asincrono per la Cassaforte Ricevute (Zero-Heap RAM)
  const [receipts, setReceipts] = useState<ComponentReceipt[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<ComponentReceipt | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const component = components.find((c) => c.id === componentId);
  const computed = getComponentComputed(componentId);
  const events = getComponentEvents(componentId);

  const getBackLabel = (referrer?: NavSection | null): string => {
    return t(getComponentDetailBackLabelKey(referrer));
  };

  const getStatusLabel = (status: string) => {
    const key = COMPONENT_STATUS_KEYS[status];
    return key ? t(key) : COMPONENT_STATUS_LABELS[status as keyof typeof COMPONENT_STATUS_LABELS] || status;
  };

  const getCategoryLabel = (category: ComponentCategory) => {
    return resolveCategoryLabel(category, t);
  };

  const componentMaintenance = React.useMemo(() => {
    return sortMaintenanceEntriesChronologically(
      getMaintenanceByComponent(maintenanceEntries, componentId),
      'desc'
    );
  }, [maintenanceEntries, componentId]);

  const componentTuning = React.useMemo(() => {
    return sortTuningProfiles(
      getTuningProfilesByComponent(tuningProfiles, componentId)
    );
  }, [tuningProfiles, componentId]);

  const latestThermalPaste = React.useMemo(() => {
    return getLatestThermalPasteService(componentMaintenance, componentId);
  }, [componentMaintenance, componentId]);

  const handleOpenNewMaintenance = () => {
    setEntryToEdit(null);
    setIsMaintenanceModalOpen(true);
  };

  const handleEditMaintenance = (entry: MaintenanceEntry) => {
    setEntryToEdit(entry);
    setIsMaintenanceModalOpen(true);
  };

  const handleDeleteMaintenance = (entry: MaintenanceEntry) => {
    setPendingConfirm({
      message: t('detail_maintenance_delete_confirm', { title: entry.title }),
      onConfirm: async () => {
        try {
          await deleteMaintenanceEntry(entry.id);
        } catch (err) {
          showNotification('error', (err as Error).message);
        }
      },
    });
  };

  const handleOpenNewTuning = () => {
    setProfileToEdit(null);
    setIsTuningModalOpen(true);
  };

  const handleEditTuning = (profile: TuningProfile) => {
    setProfileToEdit(profile);
    setIsTuningModalOpen(true);
  };

  const handleDeleteTuning = (profile: TuningProfile) => {
    setPendingConfirm({
      message: t('detail_tuning_delete_confirm', { name: profile.name }),
      onConfirm: async () => {
        try {
          await deleteTuningProfile(profile.id);
        } catch (err) {
          showNotification('error', (err as Error).message);
        }
      },
    });
  };

  useEffect(() => {
    let isMounted = true;
    setIsLoadingReceipts(true);
    getComponentReceipts(componentId)
      .then((data) => {
        if (isMounted) setReceipts(data);
      })
      .catch((err) => {
        console.error('Errore nel recupero delle ricevute:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingReceipts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [componentId, getComponentReceipts]);

  const handleProcessFile = async (file: File) => {
    const allowedMimeTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowedMimeTypes.includes(file.type)) {
      showNotification('error', t('detail_receipts_error_mime'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showNotification('error', t('detail_receipts_error_size', { size: (file.size / (1024 * 1024)).toFixed(1) }));
      return;
    }

    try {
      setIsUploadingReceipt(true);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error(t('detail_receipts_error_read')));
        reader.readAsDataURL(file);
      });

      const newReceipt = await uploadReceipt(
        componentId,
        {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          dataUrl,
        }
      );
      setReceipts((prev) => [newReceipt, ...prev]);
    } catch (err) {
      showNotification('error', (err as Error).message || t('detail_receipts_error_save'));
    } finally {
      setIsUploadingReceipt(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDownloadReceipt = (rc: ComponentReceipt) => {
    const a = document.createElement('a');
    a.href = rc.dataUrl;
    a.download = rc.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDeleteReceipt = async (receiptId: string) => {
    await deleteReceipt(receiptId);
    setReceipts((prev) => prev.filter((r) => r.id !== receiptId));
    if (viewingReceipt && viewingReceipt.id === receiptId) {
      setViewingReceipt(null);
    }
  };

  if (!component || !computed) {
    return (
      <div className="card" style={{ maxWidth: '480px', margin: '40px auto', textAlign: 'center' }}>
        <p style={{ marginBottom: '16px' }}>{t('detail_not_found')}</p>
        <button onClick={onBack} className="btn btn-secondary">
          <ArrowLeft size={16} /> {getBackLabel(referrerSection)}
        </button>
      </div>
    );
  }

  const handleDeleteEvent = (ev: ComponentEvent) => {
    if (!component) return;
    const check = canDeleteEvent(ev.id, events, currentLocale);
    if (!check.canDelete) {
      showNotification('error', check.error || t('detail_event_delete_error'));
      return;
    }
    const typeLabel = (EVENT_TYPE_TITLE_KEYS[ev.type] ? t(EVENT_TYPE_TITLE_KEYS[ev.type]) : EVENT_TYPE_LABELS[ev.type]) || ev.type;
    const dateFormatted = formatDate(ev.date);
    setPendingConfirm({
      message: t('detail_event_delete_confirm', { type: typeLabel, date: dateFormatted }),
      onConfirm: async () => {
        try {
          await deleteComponentEvent(ev.id, component.id);
        } catch (err) {
          showNotification('error', (err as Error).message);
        }
      },
    });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'IN_USE':
        return 'badge-in-use';
      case 'IN_STORAGE':
        return 'badge-in-storage';
      case 'SOLD':
        return 'badge-sold';
      case 'GIFTED':
        return 'badge-gifted';
      case 'DISPOSED':
        return 'badge-disposed';
      default:
        return '';
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'PURCHASE':
        return <ShoppingBag size={14} color="var(--accent-ruby)" />;
      case 'INSTALL':
        return <Wrench size={14} color="var(--accent-primary)" />;
      case 'UNINSTALL':
        return <Package size={14} color="var(--accent-amber)" />;
      case 'SALE':
        return <DollarSign size={14} color="var(--accent-emerald)" />;
      case 'GIFT':
        return <Gift size={14} color="var(--accent-indigo)" />;
      case 'DISPOSAL':
        return <Recycle size={14} color="var(--text-muted)" />;
      default:
        return <Tag size={14} />;
    }
  };

  return (
    <div className="detail-container">
      {/* Barra superiore di navigazione */}
      <div className="calm-detail-topbar detail-top-nav">
        <button onClick={onBack} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '13px' }} id="btn-component-back">
          <ArrowLeft size={15} />
          <span>{getBackLabel(referrerSection)}</span>
        </button>

        {isOverview ? (
          <div className="detail-top-actions">
            {computed.status === 'IN_STORAGE' && onInstall && (
              <button
                type="button"
                onClick={() => onInstall(component)}
                className="calm-pill-btn-primary micro-press"
              >
                <Wrench size={14} />
                <span>{t('detail_action_install')}</span>
              </button>
            )}

            {computed.status === 'IN_USE' && onUpgrade && (
              <button
                type="button"
                onClick={() => onUpgrade(component)}
                className="calm-pill-btn-primary micro-press"
                title={t('detail_action_upgrade_tooltip')}
              >
                <ArrowUpRight size={14} />
                <span>{t('detail_action_upgrade')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onEdit(component)}
              className="calm-pill-btn micro-press"
            >
              <Edit2 size={14} />
              <span>{t('detail_action_edit')}</span>
            </button>

            <div className="calm-dropdown-wrap" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => setIsActionsMenuOpen((prev) => !prev)}
                className="calm-pill-btn micro-press"
                aria-expanded={isActionsMenuOpen}
                aria-haspopup="menu"
                id="btn-detail-more-actions"
              >
                <MoreHorizontal size={15} />
                <span>{t('detail_more_actions')}</span>
              </button>

              {isActionsMenuOpen && (
                <div className="calm-dropdown-menu" role="menu" id="detail-actions-menu">
                  {computed.status === 'IN_STORAGE' && onUpgrade && (
                    <button
                      type="button"
                      role="menuitem"
                      className="calm-popover-item"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onUpgrade(component);
                      }}
                    >
                      <span className="calm-popover-item-left">
                        <ArrowUpRight size={14} color="var(--accent-primary)" />
                        <span>{t('detail_action_upgrade')}</span>
                      </span>
                    </button>
                  )}

                  {computed.status === 'IN_USE' && onReplace && (
                    <button
                      type="button"
                      role="menuitem"
                      className="calm-popover-item"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onReplace(component);
                      }}
                    >
                      <span className="calm-popover-item-left">
                        <ArrowRightLeft size={14} />
                        <span>{t('detail_action_replace')}</span>
                      </span>
                    </button>
                  )}

                  {computed.status === 'IN_USE' && onUninstall && (
                    <button
                      type="button"
                      role="menuitem"
                      className="calm-popover-item"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onUninstall(component);
                      }}
                    >
                      <span className="calm-popover-item-left">
                        <Package size={14} color="var(--accent-amber)" />
                        <span>{t('detail_action_uninstall')}</span>
                      </span>
                    </button>
                  )}

                  {computed.status !== 'SOLD' && computed.status !== 'GIFTED' && computed.status !== 'DISPOSED' && (
                    <>
                      {onSale && (
                        <button
                          type="button"
                          role="menuitem"
                          className="calm-popover-item"
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            onSale(component);
                          }}
                        >
                          <span className="calm-popover-item-left">
                            <DollarSign size={14} color="var(--accent-emerald)" />
                            <span>{t('detail_action_sale')}</span>
                          </span>
                        </button>
                      )}
                      {onExtraExpense && (
                        <button
                          type="button"
                          role="menuitem"
                          className="calm-popover-item"
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            onExtraExpense(component);
                          }}
                        >
                          <span className="calm-popover-item-left">
                            <Receipt size={14} color="var(--accent-ruby)" />
                            <span>{t('detail_action_extra_expense')}</span>
                          </span>
                        </button>
                      )}
                      {computed.status === 'IN_STORAGE' && (
                        <>
                          {onOpenListingModal && (
                            <button
                              type="button"
                              role="menuitem"
                              className="calm-popover-item"
                              onClick={() => {
                                setIsActionsMenuOpen(false);
                                onOpenListingModal(component);
                              }}
                            >
                              <span className="calm-popover-item-left">
                                <Tag size={14} color="var(--accent-primary)" />
                                <span>{t('detail_action_generate_listing')}</span>
                              </span>
                            </button>
                          )}
                          {onGift && (
                            <button
                              type="button"
                              role="menuitem"
                              className="calm-popover-item"
                              onClick={() => {
                                setIsActionsMenuOpen(false);
                                onGift(component);
                              }}
                            >
                              <span className="calm-popover-item-left">
                                <Gift size={14} color="var(--accent-indigo)" />
                                <span>{t('detail_action_gift')}</span>
                              </span>
                            </button>
                          )}
                          {onDisposal && (
                            <button
                              type="button"
                              role="menuitem"
                              className="calm-popover-item"
                              onClick={() => {
                                setIsActionsMenuOpen(false);
                                onDisposal(component);
                              }}
                            >
                              <span className="calm-popover-item-left">
                                <Recycle size={14} color="var(--text-muted)" />
                                <span>{t('detail_action_disposal')}</span>
                              </span>
                            </button>
                          )}
                        </>
                      )}
                    </>
                  )}

                  <div className="calm-popover-divider" />

                  <button
                    type="button"
                    role="menuitem"
                    className="calm-popover-item"
                    style={{ color: 'var(--accent-ruby)' }}
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onDelete(component);
                    }}
                  >
                    <span className="calm-popover-item-left">
                      <Trash2 size={14} color="var(--accent-ruby)" />
                      <span>{t('detail_action_delete')}</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
        <div className="detail-top-actions">
          {computed.status === 'IN_STORAGE' && onInstall && (
            <button
              type="button"
              onClick={() => onInstall(component)}
              className="calm-pill-btn-primary micro-press"
            >
              <Wrench size={14} />
              <span>{t('detail_action_install')}</span>
            </button>
          )}

          {computed.status === 'IN_USE' && onUpgrade && (
            <button
              type="button"
              onClick={() => onUpgrade(component)}
              className="calm-pill-btn-primary micro-press"
              title={t('detail_action_upgrade_tooltip')}
            >
              <ArrowUpRight size={14} />
              <span>{t('detail_action_upgrade')}</span>
            </button>
          )}

          {computed.status !== 'SOLD' && computed.status !== 'GIFTED' && computed.status !== 'DISPOSED' ? (
            <>
              {onSale && (
                <button
                  type="button"
                  onClick={() => onSale(component)}
                  className="calm-pill-btn micro-press"
                  title={t('detail_action_sale_tooltip')}
                  style={{ color: 'var(--accent-emerald)', borderColor: 'var(--accent-emerald-border)' }}
                >
                  <DollarSign size={14} />
                  <span>{t('detail_action_sale')}</span>
                </button>
              )}
              {onExtraExpense && (
                <button
                  type="button"
                  onClick={() => onExtraExpense(component)}
                  className="calm-pill-btn micro-press"
                  title={t('detail_action_extra_expense_tooltip')}
                >
                  <Receipt size={14} color="var(--accent-ruby)" />
                  <span>{t('detail_action_extra_expense')}</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onEdit(component)}
              className="calm-pill-btn micro-press"
            >
              <Edit2 size={14} />
              <span>{t('detail_action_edit')}</span>
            </button>
          )}

          <div className="calm-dropdown-wrap" ref={actionsMenuRef}>
            <button
              type="button"
              onClick={() => setIsActionsMenuOpen((prev) => !prev)}
              className="calm-pill-btn micro-press"
              aria-expanded={isActionsMenuOpen}
              aria-haspopup="menu"
              id="btn-detail-more-actions-detailed"
            >
              <MoreHorizontal size={15} />
              <span>{t('detail_more_actions')}</span>
            </button>

            {isActionsMenuOpen && (
              <div className="calm-dropdown-menu" role="menu" id="detail-actions-menu-detailed">
                {computed.status === 'IN_STORAGE' && onUpgrade && (
                  <button
                    type="button"
                    role="menuitem"
                    className="calm-popover-item"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onUpgrade(component);
                    }}
                  >
                    <span className="calm-popover-item-left">
                      <ArrowUpRight size={14} color="var(--accent-primary)" />
                      <span>{t('detail_action_upgrade')}</span>
                    </span>
                  </button>
                )}

                {computed.status === 'IN_USE' && onReplace && (
                  <button
                    type="button"
                    role="menuitem"
                    className="calm-popover-item"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onReplace(component);
                    }}
                  >
                    <span className="calm-popover-item-left">
                      <ArrowRightLeft size={14} />
                      <span>{t('detail_action_replace')}</span>
                    </span>
                  </button>
                )}

                {computed.status === 'IN_USE' && onUninstall && (
                  <button
                    type="button"
                    role="menuitem"
                    className="calm-popover-item"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onUninstall(component);
                    }}
                  >
                    <span className="calm-popover-item-left">
                      <Package size={14} color="var(--accent-amber)" />
                      <span>{t('detail_action_uninstall')}</span>
                    </span>
                  </button>
                )}

                {computed.status === 'IN_STORAGE' && (
                  <>
                    {onOpenListingModal && (
                      <button
                        type="button"
                        role="menuitem"
                        className="calm-popover-item"
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          onOpenListingModal(component);
                        }}
                      >
                        <span className="calm-popover-item-left">
                          <Tag size={14} color="var(--accent-primary)" />
                          <span>{t('detail_action_generate_listing')}</span>
                        </span>
                      </button>
                    )}
                    {onGift && (
                      <button
                        type="button"
                        role="menuitem"
                        className="calm-popover-item"
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          onGift(component);
                        }}
                      >
                        <span className="calm-popover-item-left">
                          <Gift size={14} color="var(--accent-indigo)" />
                          <span>{t('detail_action_gift')}</span>
                        </span>
                      </button>
                    )}
                    {onDisposal && (
                      <button
                        type="button"
                        role="menuitem"
                        className="calm-popover-item"
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          onDisposal(component);
                        }}
                      >
                        <span className="calm-popover-item-left">
                          <Recycle size={14} color="var(--text-muted)" />
                          <span>{t('detail_action_disposal')}</span>
                        </span>
                      </button>
                    )}
                  </>
                )}

                <div className="calm-popover-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    handleOpenNewMaintenance();
                  }}
                >
                  <span className="calm-popover-item-left">
                    <Wrench size={14} color="var(--accent-primary)" />
                    <span>{t('detail_action_care')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    handleOpenNewTuning();
                  }}
                >
                  <span className="calm-popover-item-left">
                    <Sliders size={14} color="var(--accent-amber)" />
                    <span>{t('detail_action_tuning')}</span>
                  </span>
                </button>

                <div className="calm-popover-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    onEdit(component);
                  }}
                >
                  <span className="calm-popover-item-left">
                    <Edit2 size={14} />
                    <span>{t('detail_action_edit')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  style={{ color: 'var(--accent-ruby)' }}
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    onDelete(component);
                  }}
                >
                  <span className="calm-popover-item-left">
                    <Trash2 size={14} color="var(--accent-ruby)" />
                    <span>{t('detail_action_delete')}</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Header Scheda Componente */}
      <div className="card detail-header-card animate-slide-up stagger-1">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <HardwareIconBadge category={component.category} name={component.name} size={22} boxSize={46} />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div className="detail-badges">
              <span className={`badge ${getStatusBadgeClass(computed.status)}`}>
                {getStatusLabel(computed.status)}
              </span>
              <span
                className="category-chip"
                data-category={component.category}
                style={{ fontSize: '11.5px', padding: '2px 8px' }}
              >
                {getCategoryLabel(component.category)}
              </span>
            </div>
            <h1 className="detail-title">{component.name}</h1>
            <p className="detail-brand-model">
              {component.brand} {component.model && `• ${component.model}`}
            </p>
          </div>
        </div>
      </div>

      {/* Metriche Finanziarie e di Utilizzo */}
      {isOverview ? (
        <div
          className="calm-kpi-grid animate-slide-up"
          style={{
            gridTemplateColumns:
              computed.totalSaleRevenue > 0
                ? 'repeat(auto-fit, minmax(190px, 1fr))'
                : 'repeat(3, minmax(0, 1fr))',
          }}
        >
          <div className="calm-kpi-card">
            <span className="calm-kpi-label">{t('detail_metric_total_purchase')}</span>
            <span className="calm-kpi-value">{formatCurrency(computed.totalPurchaseCost)}</span>
            <span className="calm-kpi-sub">{t('detail_metric_total_purchase_sub')}</span>
          </div>

          {computed.totalSaleRevenue > 0 && (
            <div className="calm-kpi-card">
              <span className="calm-kpi-label">{t('detail_metric_total_revenue')}</span>
              <span className="calm-kpi-value" style={{ color: 'var(--accent-emerald)' }}>
                {formatCurrency(computed.totalSaleRevenue)}
              </span>
              <span className="calm-kpi-sub">{t('detail_metric_total_revenue_sub')}</span>
            </div>
          )}

          <div className="calm-kpi-card">
            <span className="calm-kpi-label">{t('detail_metric_net_cost')}</span>
            <span className="calm-kpi-value">{formatCurrency(computed.netCost)}</span>
            <span className="calm-kpi-sub">{t('detail_metric_net_cost_sub')}</span>
          </div>

          <div className="calm-kpi-card">
            <span className="calm-kpi-label">{t('detail_metric_days_in_use')}</span>
            <span className="calm-kpi-value">{t('detail_metric_days_count', { days: computed.daysInUse })}</span>
            <span className="calm-kpi-sub">{t('detail_metric_days_in_use_sub')}</span>
          </div>
        </div>
      ) : (
      <div
        className={
          computed.totalSaleRevenue > 0 || computed.status === 'SOLD'
            ? 'detail-metrics-grid detail-metrics-grid-5'
            : 'detail-metrics-grid detail-metrics-grid-4'
        }
      >
        <div className="stat-card stat-card-ruby animate-slide-up stagger-2">
          <span className="stat-label">{t('detail_metric_total_purchase')}</span>
          <span className="stat-value" style={{ color: 'var(--accent-ruby)' }}>
            {formatCurrency(computed.totalPurchaseCost)}
          </span>
          <span className="stat-subtext">{t('detail_metric_total_purchase_sub')}</span>
        </div>

        {(computed.totalSaleRevenue > 0 || computed.status === 'SOLD') && (
          <div className="stat-card stat-card-emerald animate-slide-up stagger-2">
            <span className="stat-label">{t('detail_metric_total_revenue')}</span>
            <span
              className="stat-value"
              style={{ color: computed.totalSaleRevenue > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)' }}
            >
              {formatCurrency(computed.totalSaleRevenue)}
            </span>
            <span className="stat-subtext">{t('detail_metric_total_revenue_sub')}</span>
          </div>
        )}

        <div className="stat-card stat-card-primary animate-slide-up stagger-3">
          <span className="stat-label">{t('detail_metric_net_cost')}</span>
          <span className="stat-value" style={{ color: 'var(--text-primary)' }}>
            {formatCurrency(computed.netCost)}
          </span>
          <span className="stat-subtext">{t('detail_metric_net_cost_sub')}</span>
        </div>

        <div className="stat-card animate-slide-up stagger-3">
          <span className="stat-label">{t('detail_metric_days_in_use')}</span>
          <span className="stat-value font-mono">{t('detail_metric_days_count', { days: computed.daysInUse })}</span>
          <span className="stat-subtext">{t('detail_metric_days_in_use_sub')}</span>
        </div>

        <div className="stat-card animate-slide-up stagger-4">
          <span className="stat-label">{t('detail_metric_cost_per_day')}</span>
          <span className="stat-value font-mono" style={{ color: computed.costPerDayInUse !== null ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
            {computed.costPerDayInUse !== null
              ? t('detail_metric_cost_per_day_val', { amount: formatCurrency(computed.costPerDayInUse) })
              : '—'}
          </span>
          <span className="stat-subtext">{t('detail_metric_cost_per_day_sub')}</span>
        </div>
      </div>
      )}

      {/* Sezione 1: Specifiche Anagrafiche & Cronologia Eventi */}
      <SpecsAndTimelineSection
        component={component}
        events={events}
        renderEventIcon={getEventIcon}
        onEditEvent={setEditingEvent}
        onDeleteEvent={handleDeleteEvent}
      />

      {/* Sezione 2: Garanzia & Assistenza (RMA) e Cassaforte Ricevute */}
      <WarrantyAndReceiptsSection
        component={component}
        warranty={getComponentWarranty(componentId)}
        purchaseEvent={findPurchaseEvent(events)}
        receipts={receipts}
        isLoadingReceipts={isLoadingReceipts}
        isUploadingReceipt={isUploadingReceipt}
        fileInputRef={fileInputRef}
        onEditPurchaseEvent={setEditingEvent}
        onProcessFile={handleProcessFile}
        onViewReceipt={setViewingReceipt}
        onDownloadReceipt={handleDownloadReceipt}
        onRequestDeleteReceipt={(rc) => {
          setPendingConfirm({
            message: t('detail_receipts_delete_confirm', { fileName: rc.fileName }),
            onConfirm: async () => {
              await handleDeleteReceipt(rc.id);
            },
          });
        }}
      />

      {/* Sezione 3: Cura & Manutenzione Hardware e Profili di Tuning (Detailed) */}
      {isOverview ? (
        <div className="calm-inline-notice animate-slide-up">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <SlidersHorizontal size={14} color="var(--text-muted)" />
            <span>{t('detail_overview_detailed_note')}</span>
          </span>
          <button
            type="button"
            className="calm-pill-btn micro-press"
            style={{ padding: '5px 12px', fontSize: '12px' }}
            onClick={() => updateSettings({ uiMode: 'detailed' })}
          >
            {t('ui_mode_switch_to_detailed')}
          </button>
        </div>
      ) : (
        <ComponentCareAndTuningSection
          componentMaintenance={componentMaintenance}
          componentTuning={componentTuning}
          latestThermalPaste={latestThermalPaste ?? null}
          onNewMaintenance={handleOpenNewMaintenance}
          onEditMaintenance={handleEditMaintenance}
          onDeleteMaintenance={handleDeleteMaintenance}
          onNewTuning={handleOpenNewTuning}
          onEditTuning={handleEditTuning}
          onDeleteTuning={handleDeleteTuning}
          onExportBiosCard={(p) => {
            setBiosCardProfile(p);
            setIsBiosCardModalOpen(true);
          }}
        />
      )}

      {/* Modale Modifica Singolo Evento */}
      <EventEditModal
        isOpen={Boolean(editingEvent)}
        onClose={() => setEditingEvent(null)}
        event={editingEvent}
        componentName={component.name}
      />

      {/* Modale Visualizzatore Cassaforte Ricevute */}
      <ReceiptVaultModal
        isOpen={Boolean(viewingReceipt)}
        onClose={() => setViewingReceipt(null)}
        receipt={viewingReceipt}
        componentName={component.name}
        onDelete={handleDeleteReceipt}
      />

      {/* Modale Inserimento / Modifica Manutenzione per questo pezzo */}
      <MaintenanceEntryModal
        isOpen={isMaintenanceModalOpen}
        onClose={() => {
          setIsMaintenanceModalOpen(false);
          setEntryToEdit(null);
        }}
        entryToEdit={entryToEdit}
        initialValues={{
          componentIds: [component.id],
          title: t('detail_maintenance_initial_title', { name: component.name }),
        }}
      />

      {/* Modale Inserimento / Modifica Tuning per questo pezzo */}
      <TuningProfileModal
        isOpen={isTuningModalOpen}
        onClose={() => {
          setIsTuningModalOpen(false);
          setProfileToEdit(null);
        }}
        profileToEdit={profileToEdit}
        initialValues={{
          componentId: component.id,
          category: component.category,
        }}
      />

      {/* Modale Conferma Eliminazione (UX-06) */}
      <ConfirmModal
        isOpen={Boolean(pendingConfirm)}
        message={pendingConfirm?.message || ''}
        variant="danger"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          const action = pendingConfirm?.onConfirm;
          setPendingConfirm(null);
          if (action) await action();
        }}
      />

      {/* Modale Esportazione Scheda Parametri BIOS */}
      <BiosParameterCardModal
        isOpen={isBiosCardModalOpen}
        onClose={() => {
          setIsBiosCardModalOpen(false);
          setBiosCardProfile(null);
        }}
        profile={biosCardProfile}
        componentName={component?.name}
      />
    </div>
  );
};
