import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, ChevronUp, Globe } from 'lucide-react';
import { useOptionalTranslation } from '../../locales/i18nContext';

export const CREATOR_HANDLE = 'giuseppz';

export const CREATOR_SOCIAL_LINKS = {
  youtube: {
    platform: 'YouTube',
    handle: '@giuseppz',
    url: 'https://www.youtube.com/@giuseppz',
  },
  instagram: {
    platform: 'Instagram',
    handle: '@giuseppz_',
    url: 'https://www.instagram.com/giuseppz_/',
  },
  x: {
    platform: 'X',
    handle: '@giuseppz_',
    url: 'https://x.com/giuseppz_',
  },
  github: {
    platform: 'GitHub',
    handle: 'collabwithglab-rgb',
    url: 'https://github.com/collabwithglab-rgb',
  },
  website: {
    platform: 'Website',
    handle: 'giuseppz.vercel.app',
    url: 'https://giuseppz.vercel.app',
  },
} as const;

interface CreatorSocialBadgeProps {
  align?: 'left' | 'right';
  triggerId?: string;
}

const InstagramGlyph: React.FC = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const YouTubeGlyph: React.FC = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);

const XGlyph: React.FC = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const GitHubGlyph: React.FC = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export const CreatorSocialBadge: React.FC<CreatorSocialBadgeProps> = ({
  align = 'right',
  triggerId = 'btn-creator-social',
}) => {
  const t = useOptionalTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="creator-social-anchor" ref={anchorRef}>
      <button
        type="button"
        id={triggerId}
        className="creator-social-trigger micro-press"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t('social_panel_aria_label')}
        title={`@${CREATOR_HANDLE}`}
      >
        <span>
          <span className="creator-social-at">@</span>
          {CREATOR_HANDLE}
        </span>
        <ChevronUp
          size={11}
          style={{
            color: 'var(--text-muted)',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform var(--transition-fast)',
          }}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          className={`creator-social-popover ${align === 'left' ? 'align-left' : 'align-right'}`}
          role="dialog"
          aria-label={t('social_panel_aria_label')}
          id={`${triggerId}-panel`}
        >
          <div className="creator-social-popover-header">
            <span className="creator-social-popover-name">
              <span className="creator-social-at">@</span>
              {CREATOR_HANDLE}
            </span>
            <span className="creator-social-popover-sub">{t('social_panel_subtitle')}</span>
          </div>

          <div className="creator-social-links">
            <a
              href={CREATOR_SOCIAL_LINKS.youtube.url}
              target="_blank"
              rel="noopener noreferrer"
              className="creator-social-link"
              aria-label={t('social_open_youtube')}
              onClick={() => setIsOpen(false)}
            >
              <span className="creator-social-link-left">
                <span className="creator-social-icon is-youtube">
                  <YouTubeGlyph />
                </span>
                <span className="creator-social-meta">
                  <span className="creator-social-platform">{t('social_youtube_channel')}</span>
                  <span className="creator-social-handle">{CREATOR_SOCIAL_LINKS.youtube.handle}</span>
                </span>
              </span>
              <ExternalLink size={12} className="creator-social-ext" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_SOCIAL_LINKS.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="creator-social-link"
              aria-label={t('social_open_instagram')}
              onClick={() => setIsOpen(false)}
            >
              <span className="creator-social-link-left">
                <span className="creator-social-icon is-instagram">
                  <InstagramGlyph />
                </span>
                <span className="creator-social-meta">
                  <span className="creator-social-platform">{t('social_instagram_profile')}</span>
                  <span className="creator-social-handle">{CREATOR_SOCIAL_LINKS.instagram.handle}</span>
                </span>
              </span>
              <ExternalLink size={12} className="creator-social-ext" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_SOCIAL_LINKS.x.url}
              target="_blank"
              rel="noopener noreferrer"
              className="creator-social-link"
              aria-label={t('social_open_x')}
              onClick={() => setIsOpen(false)}
            >
              <span className="creator-social-link-left">
                <span className="creator-social-icon is-x">
                  <XGlyph />
                </span>
                <span className="creator-social-meta">
                  <span className="creator-social-platform">{t('social_x_profile')}</span>
                  <span className="creator-social-handle">{CREATOR_SOCIAL_LINKS.x.handle}</span>
                </span>
              </span>
              <ExternalLink size={12} className="creator-social-ext" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_SOCIAL_LINKS.github.url}
              target="_blank"
              rel="noopener noreferrer"
              className="creator-social-link"
              aria-label={t('social_open_github')}
              onClick={() => setIsOpen(false)}
            >
              <span className="creator-social-link-left">
                <span className="creator-social-icon is-github">
                  <GitHubGlyph />
                </span>
                <span className="creator-social-meta">
                  <span className="creator-social-platform">{t('social_github_profile')}</span>
                  <span className="creator-social-handle">{CREATOR_SOCIAL_LINKS.github.handle}</span>
                </span>
              </span>
              <ExternalLink size={12} className="creator-social-ext" aria-hidden="true" />
            </a>

            <a
              href={CREATOR_SOCIAL_LINKS.website.url}
              target="_blank"
              rel="noopener noreferrer"
              className="creator-social-link"
              aria-label={t('social_open_website')}
              onClick={() => setIsOpen(false)}
            >
              <span className="creator-social-link-left">
                <span className="creator-social-icon is-website">
                  <Globe size={14} aria-hidden="true" />
                </span>
                <span className="creator-social-meta">
                  <span className="creator-social-platform">{t('social_website')}</span>
                  <span className="creator-social-handle">{CREATOR_SOCIAL_LINKS.website.handle}</span>
                </span>
              </span>
              <ExternalLink size={12} className="creator-social-ext" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
