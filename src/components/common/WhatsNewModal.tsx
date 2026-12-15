import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  PlusCircle,
  Zap,
  Wrench,
  Check,
} from 'lucide-react';
import { Modal } from './Modal';
import { getAppChangelog, getChangelogForVersion, ReleaseChangelog } from '../../constants/changelog';
import { APP_VERSION } from '../../constants/version';
import { useTranslation } from '../../locales';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialVersion?: string;
  onOpenWikiArticle?: (articleId: string) => void;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  isOpen,
  onClose,
  initialVersion = APP_VERSION,
  onOpenWikiArticle,
}) => {
  const { t, currentLocale, formatDate } = useTranslation();
  const [selectedVersion, setSelectedVersion] = useState<string>(initialVersion);
  const detailRef = React.useRef<HTMLDivElement>(null);

  // Sincronizza la versione selezionata all'apertura
  React.useEffect(() => {
    if (isOpen) {
      setSelectedVersion(initialVersion);
    }
  }, [isOpen, initialVersion]);

  React.useEffect(() => {
    if (isOpen && detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [selectedVersion, isOpen]);

  const localizedChangelog = getAppChangelog(currentLocale);
  const currentChangelog: ReleaseChangelog = getChangelogForVersion(selectedVersion, currentLocale);

  const handleConfirm = () => {
    try {
      localStorage.setItem('pctracker_last_seen_version', APP_VERSION);
    } catch {
      // Nessuna eccezione in ambienti con restrizioni localStorage
    }
    onClose();
  };

  const handleOpenWiki = () => {
    const targetArticleId = currentChangelog.wikiArticleId || `release-v${currentChangelog.version}`;
    handleConfirm();
    if (onOpenWikiArticle) {
      onOpenWikiArticle(targetArticleId);
    }
  };

  const formattedDate = formatDate(currentChangelog.date);
  const hasMultipleVersions = localizedChangelog.length > 1;

  const sections = [
    {
      key: 'added',
      items: currentChangelog.added,
      label: t('whats_new_section_added'),
      color: 'var(--accent-primary)',
      badgeClass: 'whatsnew-section-badge-added',
      Icon: PlusCircle,
    },
    {
      key: 'improved',
      items: currentChangelog.improved,
      label: t('whats_new_section_improved'),
      color: 'var(--accent-emerald)',
      badgeClass: 'whatsnew-section-badge-improved',
      Icon: Zap,
    },
    {
      key: 'fixed',
      items: currentChangelog.fixed,
      label: t('whats_new_section_fixed'),
      color: 'var(--accent-amber)',
      badgeClass: 'whatsnew-section-badge-fixed',
      Icon: Wrench,
    },
  ].filter((sec) => sec.items.length > 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleConfirm}
      title={t('whats_new_title')}
      subtitle={t('whats_new_subtitle')}
      maxWidth="860px"
    >
      <div className="whatsnew-modal-content">
        <div
          className={hasMultipleVersions ? 'whatsnew-shell' : undefined}
          style={hasMultipleVersions ? undefined : { display: 'block' }}
        >
          {hasMultipleVersions && (
            <>
              {/* Picker compatto su viewport stretti */}
              <div className="whatsnew-mobile-select">
                <span className="whatsnew-version-tabs-label">{t('whats_new_version_label')}</span>
                <select
                  className="calm-select font-mono"
                  value={currentChangelog.version}
                  onChange={(e) => setSelectedVersion(e.target.value)}
                  aria-label={t('whats_new_select_version_aria')}
                >
                  {localizedChangelog.map((rel) => (
                    <option key={rel.version} value={rel.version}>
                      v{rel.version}
                      {rel.version === APP_VERSION ? ` (${t('whats_new_current_badge')})` : ''} — {formatDate(rel.date)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Left Version Rail */}
              <nav className="whatsnew-rail" aria-label={t('whats_new_select_version_aria')}>
                {localizedChangelog.map((rel) => {
                  const isSelected = rel.version === currentChangelog.version;
                  const isCurrentInstalled = rel.version === APP_VERSION;
                  return (
                    <button
                      key={rel.version}
                      type="button"
                      onClick={() => setSelectedVersion(rel.version)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`whatsnew-rail-item micro-press ${isSelected ? 'active' : ''}`}
                    >
                      <span className="whatsnew-rail-top">
                        <span className="whatsnew-rail-ver">v{rel.version}</span>
                        {isCurrentInstalled && (
                          <span className="whatsnew-current-badge">{t('whats_new_current_badge')}</span>
                        )}
                      </span>
                      <span className="whatsnew-rail-date">{formatDate(rel.date)}</span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}

          {/* Right Detail Pane */}
          <div ref={detailRef} className="whatsnew-detail">
            {/* Editorial Header */}
            <header className="whatsnew-hero">
              <div className="whatsnew-hero-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="whatsnew-version-pill">v{currentChangelog.version}</span>
                  <span className="whatsnew-date-pill">{t('whats_new_released_on', { date: formattedDate })}</span>
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: 'var(--accent-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={13} />
                  <span>{t('whats_new_official_release')}</span>
                </div>
              </div>

              <h3 className="whatsnew-title">{currentChangelog.title}</h3>
              <p className="whatsnew-summary">{currentChangelog.summary}</p>
            </header>

            {/* Grouped Category Cards */}
            {sections.map(({ key, items, label, color, badgeClass, Icon }) => (
              <div key={key} className="whatsnew-section">
                <div className="whatsnew-section-header" style={{ color }}>
                  <Icon size={14} />
                  <span>{label}</span>
                  <span className={`whatsnew-section-badge ${badgeClass}`}>{items.length}</span>
                </div>

                <div className="whatsnew-list-card">
                  {items.map((item, idx) => (
                    <div key={idx} className="whatsnew-list-row">
                      <div className="whatsnew-item-title-row">
                        <span className="whatsnew-item-title">{item.title}</span>
                        {item.tag && <span className="whatsnew-item-tag">{item.tag}</span>}
                      </div>
                      <p className="whatsnew-item-desc">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Sleek Mini-Wiki Strip */}
            <div className="whatsnew-wiki-box">
              <div className="whatsnew-wiki-info">
                <div className="whatsnew-wiki-icon-wrapper">
                  <BookOpen size={16} color="var(--accent-primary)" />
                </div>
                <div className="whatsnew-wiki-text">
                  <strong>{t('whats_new_wiki_title')}</strong>
                  <span>{t('whats_new_wiki_desc')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenWiki}
                className="calm-pill-btn micro-press"
                id="btn-whatsnew-open-wiki"
                style={{ flexShrink: 0 }}
                title={t('whats_new_wiki_tooltip')}
              >
                <BookOpen size={13} color="var(--accent-primary)" />
                <span>{t('whats_new_wiki_btn')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Azioni */}
        <div className="whatsnew-footer">
          <span className="whatsnew-footer-hint">{t('whats_new_footer_hint')}</span>

          <button
            type="button"
            onClick={handleConfirm}
            className="calm-pill-btn-primary micro-press"
            id="btn-whatsnew-confirm"
            style={{ padding: '8px 18px' }}
          >
            <Check size={15} strokeWidth={2.4} />
            <span>{t('whats_new_close')}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
