import React, { useState, useMemo, useEffect } from 'react';
import { Modal } from '../common/Modal';
import {
  Component,
  ComponentComputedState,
  ComponentEvent,
  WarrantyInfo,
  ListingOptions,
  MarketplacePlatform,
  ListingCondition,
  ShippingOption,
  LISTING_CONDITIONS,
  SHIPPING_OPTIONS,
} from '../../types';
import { generateMarketplaceListings } from '../../domain';
import {
  Copy,
  Check,
  Sparkles,
  Tag,
  Store,
  Bot,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  useTranslation,
  getCategoryLabel,
  getListingConditionLabel,
  getShippingOptionLabel,
} from '../../locales';

export interface ListingGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  component: Component;
  computed: ComponentComputedState;
  events: ComponentEvent[];
  warranty?: WarrantyInfo;
  receiptCount?: number;
}

export const ListingGeneratorModal: React.FC<ListingGeneratorModalProps> = ({
  isOpen,
  onClose,
  component,
  computed,
  events,
  warranty,
  receiptCount = 0,
}) => {
  const { t, currentLocale, currentCurrencySymbol } = useTranslation();
  const [activeTab, setActiveTab] = useState<MarketplacePlatform>('subito');

  // Opzioni configurabili dell'annuncio
  const [condition, setCondition] = useState<ListingCondition>('like_new');
  const [hasOriginalBox, setHasOriginalBox] = useState<boolean>(true);
  const [hasAccessories, setHasAccessories] = useState<boolean>(true);
  const [smokeFreeNoMining, setSmokeFreeNoMining] = useState<boolean>(true);
  const [shippingOption, setShippingOption] = useState<ShippingOption>('both');
  const [handDeliveryCity, setHandDeliveryCity] = useState<string>('');
  const [askingPrice, setAskingPrice] = useState<string>('');
  const [customNotes, setCustomNotes] = useState<string>('');

  // Modifiche manuali dell'utente per singola piattaforma
  const [editedDescriptions, setEditedDescriptions] = useState<Partial<Record<MarketplacePlatform, string>>>({});
  const [copiedFeedback, setCopiedFeedback] = useState<'title' | 'description' | 'all' | null>(null);

  // Reset delle modifiche personalizzate alla chiusura o cambio pezzo
  useEffect(() => {
    if (!isOpen) {
      setEditedDescriptions({});
      setCopiedFeedback(null);
    }
  }, [isOpen, component.id]);

  const numAskingPrice = parseFloat(askingPrice);
  const validAskingPrice = !isNaN(numAskingPrice) && numAskingPrice > 0 ? numAskingPrice : undefined;

  const currentOptions: ListingOptions = useMemo(
    () => ({
      condition,
      hasOriginalBox,
      hasAccessories,
      smokeFreeNoMining,
      shippingOption,
      handDeliveryCity: handDeliveryCity.trim() || undefined,
      askingPrice: validAskingPrice,
      customNotes: customNotes.trim() || undefined,
    }),
    [
      condition,
      hasOriginalBox,
      hasAccessories,
      smokeFreeNoMining,
      shippingOption,
      handDeliveryCity,
      validAskingPrice,
      customNotes,
    ]
  );

  // Generazione reattiva e memoizzata (0ms latency, zero memory leak)
  const allListings = useMemo(() => {
    return generateMarketplaceListings(
      component,
      computed,
      events,
      warranty,
      receiptCount,
      currentOptions,
      currentLocale,
      currentCurrencySymbol
    );
  }, [component, computed, events, warranty, receiptCount, currentOptions, currentLocale, currentCurrencySymbol]);

  const activeListing = useMemo(() => {
    switch (activeTab) {
      case 'subito':
        return allListings.subito;
      case 'ebay':
        return allListings.ebay;
      case 'vinted':
        return allListings.vinted;
      case 'ai_prompt':
        return allListings.aiPrompt;
      default:
        return allListings.subito;
    }
  }, [allListings, activeTab]);

  // Se l'utente ha modificato a mano il testo per la piattaforma corrente, mostriamo la sua modifica
  const displayedDescription =
    editedDescriptions[activeTab] !== undefined
      ? (editedDescriptions[activeTab] as string)
      : activeListing.description;

  const isCurrentDescriptionEdited =
    editedDescriptions[activeTab] !== undefined &&
    editedDescriptions[activeTab] !== activeListing.description;

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditedDescriptions((prev) => ({
      ...prev,
      [activeTab]: e.target.value,
    }));
  };

  const handleResetToGenerated = () => {
    setEditedDescriptions((prev) => {
      const copy = { ...prev };
      delete copy[activeTab];
      return copy;
    });
  };

  const copyToClipboard = async (text: string, type: 'title' | 'description' | 'all') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedFeedback(type);
      setTimeout(() => {
        setCopiedFeedback(null);
      }, 2500);
    } catch (err) {
      console.error('Errore durante la copia negli appunti:', err);
    }
  };

  const handleCopyAll = () => {
    const combined = `${activeListing.title}\n\n${displayedDescription}`;
    copyToClipboard(combined, 'all');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`🏷️ ${t('listing_gen_title')}`}
      subtitle={`${component.name} • ${getCategoryLabel(component.category, t)}`}
      maxWidth="900px"
    >
      <div className="listing-modal-container">
        {/* COLONNA SINISTRA: OPZIONI CONFIGURABILI */}
        <div className="listing-options-panel">
          <div className="listing-options-title">
            <Sliders size={14} color="var(--accent-primary)" />
            <span>{t('listing_modal_params_title')}</span>
          </div>

          {/* Condizione Oggetto */}
          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px' }}>
              {t('listing_modal_cond_label')}
            </label>
            <select
              className="form-select"
              style={{ fontSize: '12.5px', padding: '6px 10px' }}
              value={condition}
              onChange={(e) => setCondition(e.target.value as ListingCondition)}
            >
              {LISTING_CONDITIONS.map((k) => (
                <option key={k} value={k}>
                  {getListingConditionLabel(k, t)}
                </option>
              ))}
            </select>
          </div>

          {/* Checkbox Opzioni Dotazione e Cura */}
          <div className="listing-checkbox-group">
            <label className="listing-checkbox-label">
              <input
                type="checkbox"
                checked={hasOriginalBox}
                onChange={(e) => setHasOriginalBox(e.target.checked)}
              />
              <span>{t('listing_modal_box_check')}</span>
            </label>

            <label className="listing-checkbox-label">
              <input
                type="checkbox"
                checked={hasAccessories}
                onChange={(e) => setHasAccessories(e.target.checked)}
              />
              <span>{t('listing_modal_acc_check')}</span>
            </label>

            <label className="listing-checkbox-label">
              <input
                type="checkbox"
                checked={smokeFreeNoMining}
                onChange={(e) => setSmokeFreeNoMining(e.target.checked)}
              />
              <span>{t('listing_modal_env_check')}</span>
            </label>
          </div>

          {/* Modalità Consegna / Spedizione */}
          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px' }}>
              {t('listing_modal_delivery_label')}
            </label>
            <select
              className="form-select"
              style={{ fontSize: '12.5px', padding: '6px 10px' }}
              value={shippingOption}
              onChange={(e) => setShippingOption(e.target.value as ShippingOption)}
            >
              {SHIPPING_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {getShippingOptionLabel(k, t)}
                </option>
              ))}
            </select>
          </div>

          {/* Città Ritiro a Mano (opzionale) */}
          {(shippingOption === 'both' || shippingOption === 'hand_only') && (
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '12px' }}>
                {t('listing_modal_city_label')}
              </label>
              <input
                type="text"
                className="form-input"
                style={{ fontSize: '12.5px', padding: '6px 10px' }}
                placeholder={t('listing_modal_city_placeholder')}
                value={handDeliveryCity}
                onChange={(e) => setHandDeliveryCity(e.target.value)}
              />
            </div>
          )}

          {/* Prezzo Richiesto (opzionale) */}
          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px' }}>
              {t('listing_modal_price_label', { currency: currentCurrencySymbol })}
            </label>
            <input
              type="number"
              min="0"
              step="1"
              className="form-input font-mono"
              style={{ fontSize: '12.5px', padding: '6px 10px' }}
              placeholder={t('listing_modal_price_placeholder')}
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
            />
          </div>

          {/* Note Personali Aggiuntive */}
          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px' }}>
              {t('listing_modal_notes_label')}
            </label>
            <textarea
              className="form-textarea"
              style={{ fontSize: '12px', padding: '6px 10px', minHeight: '60px' }}
              placeholder={t('listing_modal_notes_placeholder')}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
            />
          </div>
        </div>

        {/* COLONNA DESTRA: TABS & ANTEPRIMA TESTO MARKETPLACE */}
        <div className="listing-preview-panel">
          {/* Barra Tab */}
          <div className="listing-tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'subito'}
              className={`listing-tab-btn ${activeTab === 'subito' ? 'active' : ''}`}
              onClick={() => setActiveTab('subito')}
            >
              <Tag size={14} />
              <span>Subito.it</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ebay'}
              className={`listing-tab-btn ${activeTab === 'ebay' ? 'active' : ''}`}
              onClick={() => setActiveTab('ebay')}
            >
              <Store size={14} />
              <span>eBay</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'vinted'}
              className={`listing-tab-btn ${activeTab === 'vinted' ? 'active' : ''}`}
              onClick={() => setActiveTab('vinted')}
            >
              <Sparkles size={14} />
              <span>Vinted</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ai_prompt'}
              className={`listing-tab-btn ${activeTab === 'ai_prompt' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai_prompt')}
              title={t('listing_modal_ai_tab_tooltip')}
            >
              <Bot size={14} />
              <span>{t('listing_modal_ai_tab_label')}</span>
            </button>
          </div>

          {/* Box Titolo Annuncio */}
          <div className="listing-title-box">
            <div className="listing-title-header">
              <span style={{ fontWeight: 600 }}>
                {activeTab === 'ai_prompt'
                  ? t('listing_modal_ai_subject_label')
                  : t('listing_modal_title_label')}
              </span>
              <span className="listing-char-badge">
                {activeListing.title.length} {activeTab === 'ebay' ? '/ 80' : '/ 100'} {t('listing_modal_char_unit')}
              </span>
            </div>

            <div className="listing-title-input-row">
              <input
                type="text"
                readOnly
                className="form-input"
                style={{ fontSize: '13px', fontWeight: 600, padding: '7px 10px' }}
                value={activeListing.title}
              />
              <button
                type="button"
                className={`btn btn-secondary micro-press ${copiedFeedback === 'title' ? 'listing-copy-btn-success' : ''}`}
                style={{ fontSize: '12px', padding: '7px 12px', flexShrink: 0 }}
                onClick={() => copyToClipboard(activeListing.title, 'title')}
                title={t('listing_modal_copy_title_tooltip')}
              >
                {copiedFeedback === 'title' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedFeedback === 'title' ? t('listing_gen_copied') : t('action_copy')}</span>
              </button>
            </div>
          </div>

          {/* Box Descrizione Corpo Annuncio */}
          <div className="listing-textarea-box">
            <div className="listing-title-header">
              <span style={{ fontWeight: 600 }}>
                {activeTab === 'ai_prompt'
                  ? t('listing_modal_ai_body_label')
                  : t('listing_modal_body_label')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isCurrentDescriptionEdited && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ fontSize: '11px', padding: '2px 6px', height: '22px', color: 'var(--accent-amber)' }}
                    onClick={handleResetToGenerated}
                    title={t('listing_modal_restore_tooltip')}
                  >
                    <RotateCcw size={11} />
                    <span>{t('action_reset')}</span>
                  </button>
                )}
                <span className="listing-char-badge">
                  {t('listing_modal_chars_count', { count: displayedDescription.length })}
                </span>
              </div>
            </div>

            <textarea
              className="listing-textarea"
              value={displayedDescription}
              onChange={handleDescriptionChange}
              placeholder={t('listing_modal_textarea_placeholder')}
            />
          </div>

          {/* Barra Pulsanti di Azione Copia */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              paddingTop: '6px',
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              style={{ fontSize: '12.5px', padding: '6px 12px' }}
              onClick={onClose}
            >
              {t('action_close')}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className={`btn btn-secondary micro-press ${copiedFeedback === 'description' ? 'listing-copy-btn-success' : ''}`}
                style={{ fontSize: '12.5px', padding: '6px 14px' }}
                onClick={() => copyToClipboard(displayedDescription, 'description')}
              >
                {copiedFeedback === 'description' ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copiedFeedback === 'description'
                    ? t('listing_gen_copied')
                    : activeTab === 'ai_prompt'
                    ? t('listing_modal_copy_prompt_btn')
                    : t('listing_modal_copy_desc_btn')}
                </span>
              </button>

              {activeTab !== 'ai_prompt' && (
                <button
                  type="button"
                  className={`btn btn-primary micro-press ${copiedFeedback === 'all' ? 'listing-copy-btn-success' : ''}`}
                  style={{ fontSize: '12.5px', padding: '6px 16px' }}
                  onClick={handleCopyAll}
                >
                  {copiedFeedback === 'all' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedFeedback === 'all' ? t('listing_gen_copied') : t('listing_gen_copy')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
