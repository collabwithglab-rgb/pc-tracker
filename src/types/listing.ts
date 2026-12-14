export type ListingCondition = 'like_new' | 'excellent' | 'good' | 'fair';

export const LISTING_CONDITIONS: readonly ListingCondition[] = [
  'like_new',
  'excellent',
  'good',
  'fair',
];

export type ShippingOption = 'both' | 'hand_only' | 'shipping_only';

export const SHIPPING_OPTIONS: readonly ShippingOption[] = [
  'both',
  'hand_only',
  'shipping_only',
];

export type MarketplacePlatform = 'subito' | 'ebay' | 'vinted' | 'ai_prompt';

export interface ListingOptions {
  condition: ListingCondition;
  hasOriginalBox: boolean;
  hasAccessories: boolean;
  smokeFreeNoMining: boolean;
  shippingOption: ShippingOption;
  askingPrice?: number;
  customNotes?: string;
  handDeliveryCity?: string;
}

export interface MarketplaceListingOutput {
  title: string;
  description: string;
  platform: MarketplacePlatform;
  characterCount: number;
}

export interface AllMarketplaceListings {
  subito: MarketplaceListingOutput;
  ebay: MarketplaceListingOutput;
  vinted: MarketplaceListingOutput;
  aiPrompt: MarketplaceListingOutput;
}
