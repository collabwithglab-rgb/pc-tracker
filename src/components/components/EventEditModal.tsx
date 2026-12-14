import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import {
  ComponentEvent,
  PurchaseEvent,
  InstallEvent,
  UninstallEvent,
  SaleEvent,
  ExtraExpenseEvent,
  GiftEvent,
  DisposalEvent,
  UNINSTALL_REASON_LABELS,
} from '../../types';
import { WARRANTY_PRESETS, calculateExpiryDateFromPreset } from '../../domain';
import { usePCStore } from '../../store';
import { AlertCircle, ShieldCheck, Edit2 } from 'lucide-react';
import { useTranslation, getEventTypeLabel, getUninstallReasonLabel } from '../../locales';

interface EventEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: ComponentEvent | null;
  componentName: string;
}

export const EventEditModal: React.FC<EventEditModalProps> = ({
  isOpen,
  onClose,
  event,
  componentName,
}) => {
  const { t, currentCurrencySymbol } = useTranslation();
  const { updateComponentEvent } = usePCStore();

  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Campi specifici per tipo evento
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseStore, setPurchaseStore] = useState('');
  const [purchaseCondition, setPurchaseCondition] = useState<'new' | 'used'>('new');
  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState('');
  const [purchaseWarrantyExpiryDate, setPurchaseWarrantyExpiryDate] = useState('');

  const [installSlot, setInstallSlot] = useState('');

  const [uninstallReason, setUninstallReason] = useState<NonNullable<UninstallEvent['reason']>>('upgrade');

  const [salePrice, setSalePrice] = useState('');
  const [salePlatform, setSalePlatform] = useState('');
  const [saleBuyer, setSaleBuyer] = useState('');
  const [saleShipping, setSaleShipping] = useState('');
  const [saleFees, setSaleFees] = useState('');

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDescription, setExpenseDescription] = useState('');

  const [giftRecipient, setGiftRecipient] = useState('');

  const [disposalMethod, setDisposalMethod] = useState<'recycled' | 'broken_discarded' | 'eco_center'>('recycled');

  useEffect(() => {
    if (!event) return;

    setDate(event.date || '');
    setNotes(event.notes || '');
    setError('');

    if (event.type === 'PURCHASE') {
      const pe = event as PurchaseEvent;
      setPurchasePrice(pe.price !== undefined ? pe.price.toString() : '');
      setPurchaseStore(pe.store || '');
      setPurchaseCondition(pe.condition || 'new');
      setPurchaseOrderNumber(pe.orderNumber || '');
      setPurchaseWarrantyExpiryDate(pe.warrantyExpiryDate || '');
    } else if (event.type === 'INSTALL') {
      const ie = event as InstallEvent;
      setInstallSlot(ie.slotOrLocation || '');
    } else if (event.type === 'UNINSTALL') {
      const ue = event as UninstallEvent;
      setUninstallReason(ue.reason || 'upgrade');
    } else if (event.type === 'SALE') {
      const se = event as SaleEvent;
      setSalePrice(se.price !== undefined ? se.price.toString() : '');
      setSalePlatform(se.platform || '');
      setSaleBuyer(se.buyer || '');
      setSaleShipping(se.shippingCost !== undefined ? se.shippingCost.toString() : '');
      setSaleFees(se.fees !== undefined ? se.fees.toString() : '');
    } else if (event.type === 'EXTRA_EXPENSE') {
      const ee = event as ExtraExpenseEvent;
      setExpenseAmount(ee.amount !== undefined ? ee.amount.toString() : '');
      setExpenseDescription(ee.description || '');
    } else if (event.type === 'GIFT') {
      const ge = event as GiftEvent;
      setGiftRecipient(ge.recipient || '');
    } else if (event.type === 'DISPOSAL') {
      const de = event as DisposalEvent;
      setDisposalMethod(de.disposalMethod || 'recycled');
    }
  }, [event, isOpen]);

  if (!event) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!date || date.trim().length === 0) {
      setError(t('event_edit_err_no_date'));
      return;
    }

    let updated: ComponentEvent;

    switch (event.type) {
      case 'PURCHASE': {
        const priceNum = parseFloat(purchasePrice);
        if (isNaN(priceNum) || priceNum < 0) {
          setError(t('event_edit_err_invalid_price'));
          return;
        }
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          price: priceNum,
          store: purchaseStore.trim() || undefined,
          condition: purchaseCondition,
          orderNumber: purchaseOrderNumber.trim() || undefined,
          warrantyExpiryDate: purchaseWarrantyExpiryDate.trim() || undefined,
        };
        break;
      }
      case 'INSTALL': {
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          slotOrLocation: installSlot.trim() || undefined,
        };
        break;
      }
      case 'UNINSTALL': {
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          reason: uninstallReason,
        };
        break;
      }
      case 'SALE': {
        const priceNum = parseFloat(salePrice);
        if (isNaN(priceNum) || priceNum < 0) {
          setError(t('event_edit_err_invalid_sale_price'));
          return;
        }
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          price: priceNum,
          platform: salePlatform.trim() || undefined,
          buyer: saleBuyer.trim() || undefined,
          shippingCost: saleShipping ? parseFloat(saleShipping) : undefined,
          fees: saleFees ? parseFloat(saleFees) : undefined,
        };
        break;
      }
      case 'EXTRA_EXPENSE': {
        const amountNum = parseFloat(expenseAmount);
        if (isNaN(amountNum) || amountNum < 0) {
          setError(t('event_edit_err_invalid_expense'));
          return;
        }
        if (!expenseDescription.trim()) {
          setError(t('event_edit_err_expense_desc_req'));
          return;
        }
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          amount: amountNum,
          description: expenseDescription.trim(),
        };
        break;
      }
      case 'GIFT': {
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          recipient: giftRecipient.trim() || undefined,
        };
        break;
      }
      case 'DISPOSAL': {
        updated = {
          ...event,
          date,
          notes: notes.trim() || undefined,
          disposalMethod,
        };
        break;
      }
      default:
        return;
    }

    try {
      setIsSubmitting(true);
      await updateComponentEvent(updated);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeLabel = getEventTypeLabel(event.type, t);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('event_edit_title')}: ${typeLabel}`}
      subtitle={`${t('event_edit_subtitle')} (${componentName})`}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && (
          <div className="form-error-banner" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="edit-event-date">
            {t('event_edit_date_label')} *
          </label>
          <input
            id="edit-event-date"
            type="date"
            className="form-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        {/* Campi specifici per PURCHASE */}
        {event.type === 'PURCHASE' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-purchase-price">
                  {t('event_edit_price_label', { symbol: currentCurrencySymbol })} *
                </label>
                <input
                  id="edit-purchase-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-purchase-condition">
                  {t('event_edit_condition_label')}
                </label>
                <select
                  id="edit-purchase-condition"
                  className="form-select"
                  value={purchaseCondition}
                  onChange={(e) => setPurchaseCondition(e.target.value as 'new' | 'used')}
                >
                  <option value="new">{t('upgrade_condition_new')}</option>
                  <option value="used">{t('upgrade_condition_used')}</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-purchase-store">
                  {t('event_edit_store_label')}
                </label>
                <input
                  id="edit-purchase-store"
                  type="text"
                  className="form-input"
                  value={purchaseStore}
                  onChange={(e) => setPurchaseStore(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-purchase-order">
                  {t('event_edit_order_label')}
                </label>
                <input
                  id="edit-purchase-order"
                  type="text"
                  className="form-input"
                  value={purchaseOrderNumber}
                  onChange={(e) => setPurchaseOrderNumber(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-label" htmlFor="edit-purchase-warranty" style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: 0 }}>
                  <ShieldCheck size={14} color="var(--accent-primary)" />
                  <span>{t('event_edit_warranty_label')}</span>
                </label>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {WARRANTY_PRESETS.slice(0, 3).map((p) => (
                    <button
                      key={p.months}
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '1px 6px', fontSize: '11px', height: '22px' }}
                      onClick={() => {
                        const exp = calculateExpiryDateFromPreset(date, p.months);
                        setPurchaseWarrantyExpiryDate(exp);
                      }}
                      title={t('event_edit_warranty_preset_title', { years: p.months / 12 })}
                    >
                      {t('event_edit_warranty_preset_btn', { years: p.months / 12 })}
                    </button>
                  ))}
                  {purchaseWarrantyExpiryDate && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '1px 6px', fontSize: '11px', height: '22px', color: 'var(--text-muted)' }}
                      onClick={() => setPurchaseWarrantyExpiryDate('')}
                      title={t('event_edit_warranty_clear_title')}
                    >
                      {t('event_edit_warranty_clear_btn')}
                    </button>
                  )}
                </div>
              </div>
              <input
                id="edit-purchase-warranty"
                type="date"
                className="form-input"
                value={purchaseWarrantyExpiryDate}
                onChange={(e) => setPurchaseWarrantyExpiryDate(e.target.value)}
              />
            </div>
          </>
        )}

        {/* Campi specifici per INSTALL */}
        {event.type === 'INSTALL' && (
          <div className="form-group">
            <label className="form-label" htmlFor="edit-install-slot">
              {t('event_edit_install_slot_label')}
            </label>
            <input
              id="edit-install-slot"
              type="text"
              className="form-input"
              value={installSlot}
              onChange={(e) => setInstallSlot(e.target.value)}
              placeholder={t('event_edit_install_slot_ph')}
            />
          </div>
        )}

        {/* Campi specifici per UNINSTALL */}
        {event.type === 'UNINSTALL' && (
          <div className="form-group">
            <label className="form-label" htmlFor="edit-uninstall-reason">
              {t('event_edit_uninstall_reason_label')}
            </label>
            <select
              id="edit-uninstall-reason"
              className="form-select"
              value={uninstallReason}
              onChange={(e) => setUninstallReason(e.target.value as NonNullable<UninstallEvent['reason']>)}
            >
              {(Object.keys(UNINSTALL_REASON_LABELS) as NonNullable<UninstallEvent['reason']>[]).map((val) => (
                <option key={val} value={val}>
                  {getUninstallReasonLabel(val, t)}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Campi specifici per SALE */}
        {event.type === 'SALE' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-sale-price">
                  {t('event_edit_sale_gross_label', { symbol: currentCurrencySymbol })} *
                </label>
                <input
                  id="edit-sale-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-sale-platform">
                  {t('event_edit_sale_platform_label')}
                </label>
                <input
                  id="edit-sale-platform"
                  type="text"
                  className="form-input"
                  value={salePlatform}
                  onChange={(e) => setSalePlatform(e.target.value)}
                  placeholder={t('event_edit_sale_platform_ph')}
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-sale-shipping">
                  {t('event_edit_sale_shipping_label', { symbol: currentCurrencySymbol })}
                </label>
                <input
                  id="edit-sale-shipping"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={saleShipping}
                  onChange={(e) => setSaleShipping(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-sale-fees">
                  {t('event_edit_sale_fees_label', { symbol: currentCurrencySymbol })}
                </label>
                <input
                  id="edit-sale-fees"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={saleFees}
                  onChange={(e) => setSaleFees(e.target.value)}
                />
              </div>
            </div>
          </>
        )}

        {/* Campi specifici per EXTRA_EXPENSE */}
        {event.type === 'EXTRA_EXPENSE' && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-expense-amount">
                {t('event_edit_expense_amount_label', { symbol: currentCurrencySymbol })} *
              </label>
              <input
                id="edit-expense-amount"
                type="number"
                step="0.01"
                min="0"
                className="form-input"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-expense-desc">
                {t('event_edit_expense_desc_label')} *
              </label>
              <input
                id="edit-expense-desc"
                type="text"
                className="form-input"
                value={expenseDescription}
                onChange={(e) => setExpenseDescription(e.target.value)}
                placeholder={t('event_edit_expense_desc_ph')}
                required
              />
            </div>
          </>
        )}

        {/* Campi specifici per GIFT */}
        {event.type === 'GIFT' && (
          <div className="form-group">
            <label className="form-label" htmlFor="edit-gift-recipient">
              {t('event_edit_gift_recipient_label')}
            </label>
            <input
              id="edit-gift-recipient"
              type="text"
              className="form-input"
              value={giftRecipient}
              onChange={(e) => setGiftRecipient(e.target.value)}
              placeholder={t('event_edit_gift_recipient_ph')}
            />
          </div>
        )}

        {/* Campi specifici per DISPOSAL */}
        {event.type === 'DISPOSAL' && (
          <div className="form-group">
            <label className="form-label" htmlFor="edit-disposal-method">
              {t('event_edit_disposal_method_label')}
            </label>
            <select
              id="edit-disposal-method"
              className="form-select"
              value={disposalMethod}
              onChange={(e) =>
                setDisposalMethod(e.target.value as 'recycled' | 'broken_discarded' | 'eco_center')
              }
            >
              <option value="recycled">{t('modal_disposal_method_recycled')}</option>
              <option value="eco_center">{t('modal_disposal_method_eco_center')}</option>
              <option value="broken_discarded">{t('modal_disposal_method_broken_discarded')}</option>
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="edit-event-notes">
            {t('event_edit_notes_label')}
          </label>
          <textarea
            id="edit-event-notes"
            className="form-textarea"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('event_edit_notes_ph')}
          />
        </div>

        <div className="form-actions" style={{ marginTop: '8px' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary" disabled={isSubmitting}>
            {t('event_edit_cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            <Edit2 size={15} />
            <span>{isSubmitting ? t('chk_saving') : t('event_edit_save')}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
