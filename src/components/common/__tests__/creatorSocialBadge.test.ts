import { describe, it, expect } from 'vitest';
import { CREATOR_HANDLE, CREATOR_SOCIAL_LINKS } from '../CreatorSocialBadge';
import { SUPPORTED_LOCALES } from '../../../locales/registry';
import { translate } from '../../../locales/translator';

describe('CreatorSocialBadge (@giuseppz) Contract & i18n Parity', () => {
  it('exposes the updated @giuseppz handle and official YouTube / Instagram / X / GitHub / Website URLs', () => {
    expect(CREATOR_HANDLE).toBe('giuseppz');
    expect(CREATOR_SOCIAL_LINKS.instagram.url).toBe('https://www.instagram.com/giuseppz_/');
    expect(CREATOR_SOCIAL_LINKS.instagram.handle).toBe('@giuseppz_');
    expect(CREATOR_SOCIAL_LINKS.youtube.url).toBe('https://www.youtube.com/@giuseppz');
    expect(CREATOR_SOCIAL_LINKS.youtube.handle).toBe('@giuseppz');
    expect(CREATOR_SOCIAL_LINKS.x.url).toBe('https://x.com/giuseppz_');
    expect(CREATOR_SOCIAL_LINKS.x.handle).toBe('@giuseppz_');
    expect(CREATOR_SOCIAL_LINKS.github.url).toBe('https://github.com/collabwithglab-rgb');
    expect(CREATOR_SOCIAL_LINKS.github.handle).toBe('collabwithglab-rgb');
    expect(CREATOR_SOCIAL_LINKS.website.url).toBe('https://giuseppz.vercel.app');
    expect(CREATOR_SOCIAL_LINKS.website.handle).toBe('giuseppz.vercel.app');
  });

  it('has complete translations for the social popover across all 6 supported locales', () => {
    const keys = [
      'social_panel_subtitle',
      'social_panel_aria_label',
      'social_open_instagram',
      'social_open_youtube',
      'social_open_x',
      'social_open_github',
      'social_open_website',
      'social_instagram_profile',
      'social_youtube_channel',
      'social_x_profile',
      'social_github_profile',
      'social_website',
    ] as const;

    for (const locale of SUPPORTED_LOCALES) {
      for (const key of keys) {
        expect(translate(locale, key).trim().length).toBeGreaterThan(0);
      }
    }
  });
});
