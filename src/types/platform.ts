export type AppLanguage = 'en' | 'ja' | 'ne' | 'hi';

export type PosterFormatId =
  | 'ig_square'
  | 'ig_portrait'
  | 'ig_story'
  | 'fb_post'
  | 'fb_cover'
  | 'a4_flyer'
  | 'digital_ad';

export type PosterLayoutStyle =
  | 'full-bleed'
  | 'editorial-split'
  | 'framed-card'
  | 'minimal-top'
  | 'bold-bottom';

export type ContentStatus =
  | 'draft'
  | 'waiting_approval'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed'
  | 'rejected';

export type PlatformTarget = 'instagram' | 'facebook' | 'both';

export type LibraryFolder =
  | 'logos'
  | 'food-images'
  | 'menu'
  | 'interior'
  | 'exterior'
  | 'staff'
  | 'brand-assets'
  | 'generated-posters'
  | 'videos'
  | 'documents'
  | 'campaigns'
  | 'approved-content';

export type PlanTier = 'free' | 'starter' | 'professional' | 'agency';

export type DashboardTab =
  | 'overview'
  | 'studio'
  | 'posters'
  | 'templates'
  | 'library'
  | 'calendar'
  | 'campaigns'
  | 'social'
  | 'scheduled'
  | 'published'
  | 'analytics'
  | 'profile'
  | 'settings'
  | 'billing'
  | 'help'
  | 'admin';

export interface RestaurantProfile {
  restaurantId: string;
  ownerId: string;
  name: string;
  category: string;
  cuisineType: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  openingHours: string;
  googleMapsUrl: string;
  description: string;
  targetCustomers: string;
  preferredLanguage: AppLanguage;
  instagramHandle: string;
  facebookPage: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontStyle: 'modern' | 'editorial' | 'bold' | 'minimal';
  brandPersonality: 'premium' | 'casual' | 'family' | 'contemporary';
  designPreference: 'modern' | 'traditional' | 'fusion';
  postingFrequency: string;
  approvalMode: 'manual' | 'campaign' | 'preauthorized';
  logoUrl: string;
  onboardingCompleted: boolean;
  status: 'active' | 'suspended';
}

export interface MenuItem {
  itemId: string;
  restaurantId: string;
  ownerId: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  description: string;
  imageUrl?: string;
  isSignature?: boolean;
}

export interface AssetRecord {
  assetId: string;
  restaurantId: string;
  ownerId: string;
  name: string;
  folder: LibraryFolder;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  storagePath?: string;
  tags: string;
  createdAtIso: string;
}

export interface PosterDesign {
  designId: string;
  restaurantId: string;
  ownerId: string;
  title: string;
  format: PosterFormatId;
  templateId: string;
  layoutStyle: PosterLayoutStyle;
  headline: string;
  subheadline: string;
  offerText: string;
  ctaText: string;
  footerText: string;
  caption: string;
  hashtags: string;
  imageUrl: string;
  primaryColor: string;
  accentColor: string;
  showLogo: boolean;
  scrimOpacity: number;
  language: AppLanguage;
  status: ContentStatus;
  platform: PlatformTarget;
  scheduledAt?: string;
  publishedAt?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CampaignRecord {
  campaignId: string;
  restaurantId: string;
  ownerId: string;
  name: string;
  type: string;
  objective: string;
  language: AppLanguage;
  status: 'draft' | 'waiting_approval' | 'approved' | 'active' | 'completed';
  postCount: number;
  posts: {
    dayOffset: number;
    title: string;
    platform: string;
    hook: string;
    caption: string;
    cta: string;
  }[];
  createdAtIso: string;
}

export interface CalendarEntry {
  entryId: string;
  restaurantId: string;
  ownerId: string;
  date: string;
  title: string;
  pillar: string;
  platform: PlatformTarget;
  occasion: string;
  captionDraft: string;
  status: ContentStatus;
}

export interface ActivityLogEntry {
  logId: string;
  restaurantId: string;
  action: string;
  detail: string;
  actor: string;
  createdAtIso: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  createdAtIso: string;
}

export interface TemplateItem {
  templateId: string;
  name: string;
  category: string;
  format: PosterFormatId;
  style: PosterLayoutStyle;
  isPremium: boolean;
  active: boolean;
  defaultImage: string;
  defaultHeadline: string;
  defaultSubheadline: string;
  defaultOffer: string;
  defaultCta: string;
  primaryColor: string;
  accentColor: string;
}

export interface IntegrationStatus {
  gemini: { configured: boolean; label: string };
  meta: { configured: boolean; label: string; redirectUriConfigured?: boolean };
  stripe: { configured: boolean; label: string };
}

export interface PosterFormatSpec {
  id: PosterFormatId;
  label: string;
  width: number;
  height: number;
  aspectLabel: string;
}
