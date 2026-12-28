// The Global Twelve - unified locale system for UI and content
export type Locale =
  | "en"
  | "vi"
  | "ko"
  | "zh"
  | "ru"
  | "fr"
  | "ja"
  | "ms"
  | "th"
  | "de"
  | "es"
  | "id";

// Notification mode preferences
export type NotificationMode =
  | "sound_and_vibration"
  | "sound_only"
  | "vibration_only"
  | "silent";

export const NOTIFICATION_MODES: NotificationMode[] = [
  "sound_and_vibration",
  "sound_only",
  "vibration_only",
  "silent",
];

// ContentLocale is now an alias for backwards compatibility
export type ContentLocale = Locale;

export const LOCALES: Locale[] = [
  "en",
  "vi",
  "ko",
  "zh",
  "ru",
  "fr",
  "ja",
  "ms",
  "th",
  "de",
  "es",
  "id",
];

// Backwards compatibility alias
export const CONTENT_LOCALES: ContentLocale[] = LOCALES;

export const LOCALE_FLAGS: Record<ContentLocale, string> = {
  en: "🇬🇧",
  vi: "🇻🇳",
  ko: "🇰🇷",
  zh: "🇨🇳",
  ru: "🇷🇺",
  fr: "🇫🇷",
  ja: "🇯🇵",
  ms: "🇲🇾",
  th: "🇹🇭",
  de: "🇩🇪",
  es: "🇪🇸",
  id: "🇮🇩",
};

export const LOCALE_NAMES: Record<ContentLocale, string> = {
  en: "English",
  vi: "Tiếng Việt",
  ko: "한국어",
  zh: "中文",
  ru: "Русский",
  fr: "Français",
  ja: "日本語",
  ms: "Melayu",
  th: "ไทย",
  de: "Deutsch",
  es: "Español",
  id: "Indonesian",
};

// Translation types
export type TranslationStatus = "auto" | "reviewed" | "edited";
export type TranslationContentType =
  | "experience"
  | "tribe"
  | "festival"
  | "menu_item"
  | "menu_section"
  | "people"
  | "event"
  | "moment"
  | "profile"
  | "blog"
  | "venue"
  | "comment"
  | "organizer"
  | "track"
  | "rental";
export type TranslationFieldName =
  | "name"
  | "note"
  | "subtitle"
  | "summary"
  | "narrative"
  | "observations"
  | "photos"
  | "sponsorship"
  | "tags"
  | "tour_captions"
  | "help_offered"
  | "help_wanted"
  | "title"
  | "description"
  | "text_content"
  | "bio"
  | "story_content"
  | "technical_content"
  | "meta_description"
  | "image_alt"
  | "image_description"
  // AI metadata fields for translation
  | "ai_description"
  | "ai_title"
  | "scene_description"
  | "video_summary"
  | "video_transcript"
  | "audio_summary"
  | "audio_transcript"
  | "pdf_summary"
  | "pdf_extracted_text"
  // Comment content
  | "content"
  // Track/lyrics content
  | "lyrics";

// Event pricing types
export type PriceType = "free" | "paid" | "donation";

export interface TicketTier {
  name: string;
  price: number;
  currency: string;
  description?: string;
}

export interface ContentTranslation {
  id: string;
  content_type: TranslationContentType;
  content_id: string;
  source_locale: ContentLocale;
  target_locale: ContentLocale;
  field_name: TranslationFieldName;
  translated_text: string;
  translation_status: TranslationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

// Extended role hierarchy
export type UserRole =
  | "user"
  | "superadmin"
  | "admin"
  | "moderator"
  | "organizer_verified"
  | "organizer_pending"
  | "contributor";

// Role hierarchy levels (higher = more permissions)
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  superadmin: 200,
  admin: 100,
  moderator: 80,
  organizer_verified: 60,
  organizer_pending: 50,
  contributor: 40,
  user: 10,
};

// Check if a user role has at least the required level
export function hasRoleLevel(
  userRole: UserRole,
  requiredRole: UserRole,
): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

// Organizer types
export type OrganizerType =
  | "ward" // Phường
  | "city" // Thành phố
  | "venue" // Venue/location
  | "cultural_org" // Cultural organization
  | "committee" // Festival committee
  | "business" // Business
  | "other";

export interface Profile {
  is_private?: boolean;
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  bio_source_locale: string | null;
  avatar_url: string | null;
  locale: Locale;
  role: UserRole;
  is_ghost?: boolean;
  can_blog?: boolean;
  /** Opt-out of tribe-leader user search. Defaults true (migration 20261018). */
  discoverable?: boolean;
  follower_count?: number;
  following_count?: number;
  /** Public rental contact; shown on listings when set. */
  zalo?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  phone?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organizer {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  website_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  zalo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  organizer_type: OrganizerType;
  is_verified: boolean;
  priority_score: number;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
}

// ============================================
// Venue Types (WHERE events happen)
// ============================================

export type VenueType =
  | "cafe"
  | "bar"
  | "restaurant"
  | "gallery"
  | "park"
  | "hotel"
  | "coworking"
  | "community_center"
  | "outdoor"
  | "homestay"
  | "hiking"
  | "vegetarian"
  | "vegan"
  | "other";

export interface OperatingHours {
  monday?: { open: string; close: string } | "closed";
  tuesday?: { open: string; close: string } | "closed";
  wednesday?: { open: string; close: string } | "closed";
  thursday?: { open: string; close: string } | "closed";
  friday?: { open: string; close: string } | "closed";
  saturday?: { open: string; close: string } | "closed";
  sunday?: { open: string; close: string } | "closed";
}

export interface GooglePlacePhoto {
  name: string;
  width?: number;
  height?: number;
  attributions: { name: string; uri?: string }[];
}

export interface GooglePlaceReview {
  author: string;
  authorUri?: string;
  rating?: number;
  text: string;
  when?: string;
}

export interface VenuePhoto {
  url: string;
  caption?: string;
  credit?: { name: string; url: string };
  sort_order: number;
}

export interface Venue {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  venue_type: VenueType | null;

  // Location (required)
  latitude: number;
  longitude: number;
  address: string | null;
  google_maps_url: string | null;
  google_place_id: string | null;
  geocode_source?: "google" | "google_maps_link" | "osm" | "osm_street" | "osm_event_venue" | null;

  // Contact
  website_url: string | null;
  menu_url?: string | null;
  highlight_moment_ids?: string[];
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url?: string | null;
  zalo_url: string | null;
  phone: string | null;
  email: string | null;

  // Details
  operating_hours: OperatingHours | null;
  has_wifi: boolean;
  has_parking: boolean;
  has_outdoor_seating: boolean;
  is_pet_friendly: boolean;
  is_wheelchair_accessible: boolean;

  // Enhanced
  capacity: number | null;
  price_range: "$" | "$$" | "$$$" | "$$$$" | null;
  tags: string[];
  cuisine_types: string[];
  photos: VenuePhoto[];

  // Google Places cache (attributed; refreshed by /api/cron/venue-places)
  google_rating?: number | null;
  google_user_rating_count?: number | null;
  google_editorial_summary?: string | null;
  google_photos?: GooglePlacePhoto[] | null;
  google_reviews?: GooglePlaceReview[] | null;
  google_synced_at?: string | null;
  /** Guests can preorder from the venue menu on events held here. */
  preorder_enabled?: boolean;

  // Media
  logo_url: string | null;
  cover_photo_url: string | null;

  // Meta
  owner_id: string | null;
  organizer_id: string | null;
  is_verified: boolean;
  priority_score: number;
  total_events_hosted: number;
  last_event_at: string | null;
  source_locale: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;

  // Joined data
  profiles?: Profile;
}

// Venue for map display (minimal data)
export interface VenueMapMarker {
  id: string;
  slug: string;
  name: string;
  venue_type: string | null;
  latitude: number;
  longitude: number;
  logo_url: string | null;
  is_verified: boolean;
  upcoming_event_count: number;
  has_happening_now: boolean;
}

// Venue for discovery list
export interface VenueListItem {
  id: string;
  slug: string;
  name: string;
  venue_type: string | null;
  logo_url: string | null;
  cover_photo_url: string | null;
  address: string | null;
  is_verified: boolean;
  price_range: string | null;
  tags: string[];
  operating_hours: OperatingHours | null;
  upcoming_event_count: number;
  has_happening_now: boolean;
  google_rating?: number | null;
  community_rating?: import("@/lib/venues/ratings").VenueRatingSummary | null;
}

// AI Persona for image generation @mentions
export interface Persona {
  id: string;
  handle: string;
  name: string;
  context: string | null;
  style: string | null;
  reference_images: string[];
  created_at: string;
  updated_at: string;
}

// ============================================
// Tribe Types (V2 - Enhanced Membership System)
// ============================================

export type TribeAccessType = "public" | "request" | "invite_only" | "secret";
export type TribeMemberRole = "member" | "admin" | "leader";
export type TribeMemberStatus = "active" | "banned";
export type TribeRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";
export type TribeEventVisibility = "public" | "members_only";

export interface TribeSettings {
  avatar_url?: string | null;
  [key: string]: unknown;
}

export interface Tribe {
  short_slug?: string | null;
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_image_url: string | null;
  access_type: TribeAccessType;
  invite_code: string | null;
  invite_code_expires_at: string | null;
  is_listed: boolean;
  settings: TribeSettings;
  created_by: string;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
  member_count?: number;
  is_member?: boolean;
  user_role?: TribeMemberRole;
  user_status?: TribeMemberStatus;
}

export interface TribeMember {
  id: string;
  tribe_id: string;
  user_id: string;
  role: TribeMemberRole;
  status: TribeMemberStatus;
  invited_by: string | null;
  joined_at: string;
  show_on_profile: boolean;
  // Joined data
  profiles?: Profile;
  tribes?: Tribe;
}

export interface TribeRequest {
  id: string;
  tribe_id: string;
  user_id: string;
  message: string | null;
  status: TribeRequestStatus;
  reviewed_by: string | null;
  created_at: string;
  reviewed_at: string | null;
  // Joined data
  profiles?: Profile;
  tribes?: Tribe;
}

export type TribeInvitationStatus = "pending" | "sent" | "viewed" | "accepted";

export interface TribeInvitation {
  id: string;
  tribe_id: string;
  invited_by: string;
  /** Real address, or the synthetic `user-<uuid>@dalat.app` for username invites. */
  email: string;
  name: string | null;
  token: string;
  status: TribeInvitationStatus;
  claimed_by: string | null;
  personal_note: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  accepted_at: string | null;
  created_at: string;
}

/** Shape returned by the `get_tribe_invitation_by_token` RPC. */
export interface TribeInvitationByToken {
  id: string;
  email: string;
  name: string | null;
  status: TribeInvitationStatus;
  claimed_by: string | null;
  personal_note: string | null;
  accepted_at: string | null;
  tribe: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    cover_image_url: string | null;
    access_type: TribeAccessType;
    settings: TribeSettings | null;
    member_count: number | null;
  };
  inviter: {
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  };
}

// ============================================
// Invitation Channel Types (Future-proof)
// ============================================

export type InviteChannel = "email" | "sms" | "whatsapp" | "zalo" | "in_app";

export interface InviteRecipient {
  identifier: string; // email, phone, or user_id depending on channel
  name?: string;
}

export interface BulkInviteRequest {
  eventId: string;
  channel: InviteChannel;
  recipients: InviteRecipient[];
}

export interface InviteResult {
  identifier: string;
  success: boolean;
  error?: string;
  inviteId?: string;
}

export interface Event {
  curator_id?: string | null;
  event_creator_id?: string | null;
  /** Opt-in guest arrival and venue ordering workspace. */
  arrival_enabled?: boolean;
  planned_game_modes?: string[];
  id: string;
  slug: string;
  previous_slugs: string[];
  tribe_id: string | null;
  tribe_visibility: TribeEventVisibility;
  organizer_id: string | null;
  venue_id: string | null; // WHERE the event happens (physical location)
  title: string;
  description: string | null;
  image_url: string | null;
  location_name: string | null;
  address: string | null;
  google_maps_url: string | null;
  latitude: number | null;
  longitude: number | null;
  // Secret address: when true, the public location columns above are NULL and
  // the real address lives in event_private_details (RLS-gated)
  has_private_details: boolean;
  external_chat_url: string | null;
  additional_links?: string[];
  /** Community/platform proper names keyed by normalized URL. */
  contact_link_names?: Record<string, string>;
  contact_link_images?: Record<string, string>;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  capacity: number | null;
  // Online event support
  is_online: boolean;
  online_link: string | null;
  // Flyer customization
  title_position: "top" | "middle" | "bottom";
  image_fit: "cover" | "contain";
  focal_point: string | null; // e.g., "50% 80%" for object-position
  // Pricing
  price_type: PriceType | null;
  ticket_tiers: TicketTier[] | null;
  status: "draft" | "published" | "cancelled";
  created_by: string;
  created_at: string;
  updated_at: string;
  // Translation tracking
  source_locale: string | null;
  // Activity Graph provenance/freshness (null for legacy events)
  attribution_kind?: import("@/lib/events/attribution").Attribution;
  source_platform?: string | null;
  source_metadata?: Record<string, unknown> | null;
  activity_kind?: string | null;
  public_access?: "confirmed" | "restricted" | "unknown" | null;
  reservation_requirement?:
    | "not_required"
    | "recommended"
    | "required"
    | "unknown"
    | null;
  last_checked_at?: string | null;
  last_confirmed_at?: string | null;
  source_updated_at?: string | null;
  freshness_score?: number | null;
  activity_graph_candidate_id?: string | null;
  activity_admin_suppressed_at?: string | null;
  activity_admin_suppressed_by?: string | null;
  // AI features
  ai_tags: string[];
  ai_tags_updated_at: string | null;
  spam_score: number;
  spam_reason: string | null;
  spam_checked_at: string | null;
  // Sponsorship/Premium placement
  sponsor_tier: number | null;
  // Series fields (for recurring event instances)
  series_id: string | null;
  series_instance_date: string | null;
  is_exception: boolean;
  exception_type: "modified" | "cancelled" | "rescheduled" | null;
  // Admin-set reference: show this past event's moments until we have our own
  linked_past_event_id: string | null;
  // Joined data
  profiles?: Profile;
  tribes?: Tribe;
  organizers?: Organizer;
  venues?: Venue; // WHERE the event happens
  event_series?: EventSeries;
}

/**
 * Minimal event shape for card components (grid/list/immersive/hero).
 * Server components map full rows to this before crossing the client
 * boundary so unused columns aren't serialized to the browser.
 */
export type CardEvent = Pick<
  Event,
  | "id"
  | "slug"
  | "title"
  | "image_url"
  | "image_fit"
  | "focal_point"
  | "location_name"
  | "starts_at"
  | "ends_at"
  | "capacity"
  | "sponsor_tier"
  | "source_locale"
  | "source_metadata"
  | "source_platform"
>;

/**
 * Guests-only event details (secret address). Readable via RLS only by the
 * host, admins, and users with an RSVP status of exactly 'going'.
 */
export interface EventPrivateDetails {
  event_id: string;
  address: string | null;
  google_maps_url: string | null;
  latitude: number | null;
  longitude: number | null;
  arrival_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlusOneGuest {
  id: string;
  rsvp_id: string;
  name: string;
  email: string | null;
  invitation_id: string | null;
  sort_order: number;
  created_at: string;
}

export interface Rsvp {
  id: string;
  event_id: string;
  user_id: string;
  status: "going" | "waitlist" | "cancelled" | "interested";
  plus_ones: number;
  created_at: string;
  // Check-in tracking
  checked_in_at: string | null;
  checked_in_by: string | null;
  checkin_note: string | null;
  no_show_at: string | null;
  // Joined data
  profiles?: Profile;
  plus_one_guests?: PlusOneGuest[];
}

export interface EventCounts {
  event_id: string;
  going_count: number;
  going_spots: number;
  waitlist_count: number;
  interested_count: number;
}

// Write-time social-proof data (fallback cover + past-occurrence stats),
// resolved nightly by refresh_fallback_covers(). See lib/events/social-proof.ts.
export type { EventSocial } from "@/lib/events/social-proof";

/**
 * Event with series metadata from deduplicated feed RPC.
 * Extends Event with series info for badge display.
 */
export interface EventWithSeriesData extends Event {
  series_slug: string | null;
  series_rrule: string | null;
  is_recurring: boolean;
}

// ============================================
// Verification Request Types
// ============================================

export type VerificationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "more_info_needed";

export interface VerificationRequest {
  id: string;
  user_id: string;
  organizer_name: string;
  organizer_type: OrganizerType;
  organizer_description: string | null;
  proof_links: string[];
  proof_message: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: VerificationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_notes: string | null;
  rejection_reason: string | null;
  organizer_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
  reviewer?: Profile;
  organizers?: Organizer;
}

// ============================================
// Festival Types
// ============================================

export type FestivalStatus = "draft" | "published" | "cancelled" | "completed";

export interface Festival {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  start_date: string;
  end_date: string;
  cover_image_url: string | null;
  logo_url: string | null;
  location_city: string;
  location_description: string | null;
  sources: string[];
  website_url: string | null;
  facebook_url: string | null;
  hashtags: string[];
  status: FestivalStatus;
  is_featured: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
  festival_organizers?: FestivalOrganizer[];
  festival_events?: FestivalEvent[];
}

export type FestivalOrganizerRole =
  | "lead"
  | "organizer"
  | "sponsor"
  | "partner"
  | "supporter";

export interface FestivalOrganizer {
  festival_id: string;
  organizer_id: string;
  role: FestivalOrganizerRole;
  sort_order: number;
  // Joined data
  organizers?: Organizer;
}

export type FestivalEventType =
  | "official_program"
  | "community_side_event"
  | "announcement_only";

export interface FestivalEvent {
  festival_id: string;
  event_id: string;
  event_type: FestivalEventType;
  is_highlighted: boolean;
  sort_order: number;
  added_at: string;
  added_by: string | null;
  // Joined data
  events?: Event;
  festivals?: Festival;
}

export type FestivalUpdateType =
  | "announcement"
  | "schedule_change"
  | "highlight"
  | "reminder";

export interface FestivalUpdate {
  id: string;
  festival_id: string;
  title: string;
  body: string | null;
  image_urls: string[];
  source_url: string | null;
  update_type: FestivalUpdateType;
  is_pinned: boolean;
  created_by: string;
  posted_at: string;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
  festivals?: Festival;
}

// ============================================
// Sponsor Types
// ============================================

export interface Sponsor {
  id: string;
  name: string;
  logo_url: string | null;
  website_url: string | null;
  created_by: string | null;
  created_at: string;
}

export interface EventSponsor {
  event_id: string;
  sponsor_id: string;
  sort_order: number;
  created_at: string;
  // Joined data
  sponsors?: Sponsor;
}

// ============================================
// Analytics Types
// ============================================

export interface TimeSeriesDataPoint {
  date: string;
  count: number;
}

export interface RoleDistribution {
  role: string;
  count: number;
  percentage: number;
}

export interface EventActivityData {
  date: string;
  created: number;
  published: number;
}

export interface RsvpTrendsData {
  date: string;
  going: number;
  waitlist: number;
  interested: number;
  cancelled: number;
}

export interface DashboardOverview {
  users: {
    total: number;
    new_today: number;
    new_this_week: number;
  };
  events: {
    total: number;
    published: number;
    draft: number;
  };
  rsvps: {
    total: number;
    going: number;
    interested: number;
  };
  organizers: {
    total: number;
    verified: number;
  };
  festivals: {
    total: number;
    active: number;
  };
  verification_queue: {
    pending: number;
  };
  notifications: {
    users_with_push: number;
  };
  sessions?: {
    total_logins: number;
    active_today: number;
    last_login_at: string | null;
  };
}

// ============================================
// Moments UGC Types
// ============================================

export type MomentContentType =
  | "photo"
  | "video"
  | "text"
  | "youtube"
  | "pdf"
  | "audio"
  | "image"
  | "document";
export type MomentStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "removed";
export type MomentVideoStatus = "uploading" | "processing" | "ready" | "error";
export type MomentsWhoCanPost = "anyone" | "rsvp" | "confirmed";

export interface EventSettings {
  event_id: string;
  moments_enabled: boolean;
  moments_who_can_post: MomentsWhoCanPost;
  moments_require_approval: boolean;
  created_at: string;
  updated_at: string;
}

export interface Moment {
  credit_venue_id?: string;
  credit_venue_slug?: string;
  id: string;
  event_id: string;
  user_id: string;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url: string | null;
  text_content: string | null;
  status: MomentStatus;
  moderation_note: string | null;
  source_locale: string | null;
  created_at: string;
  updated_at: string;
  // Cloudflare Stream fields (for adaptive streaming)
  cf_video_uid: string | null;
  cf_playback_url: string | null;
  video_status: MomentVideoStatus | null;
  video_duration_seconds: number | null;
  // Material type fields
  file_url: string | null;
  original_filename: string | null;
  file_size: number | null;
  mime_type: string | null;
  youtube_url: string | null;
  youtube_video_id: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  audio_duration_seconds: number | null;
  audio_thumbnail_url: string | null;
  track_number: string | null;
  release_year: number | null;
  genre: string | null;
  // Joined data
  profiles?: Profile;
  events?: Event;
}

export interface MomentWithProfile {
  credit_venue_id?: string;
  credit_venue_slug?: string;
  id: string;
  event_id: string;
  user_id: string;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url: string | null;
  text_content: string | null;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  // Cloudflare Stream fields (for adaptive streaming)
  cf_video_uid: string | null;
  cf_playback_url: string | null;
  video_status: MomentVideoStatus | null;
  video_duration_seconds: number | null;
  // Material type fields
  file_url: string | null;
  original_filename: string | null;
  file_size: number | null;
  mime_type: string | null;
  youtube_url: string | null;
  youtube_video_id: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  audio_duration_seconds: number | null;
  audio_thumbnail_url: string | null;
  track_number: string | null;
  release_year: number | null;
  genre: string | null;
  // AI caption from moment_metadata (used as alt text)
  ai_description?: string | null;
}

export interface MomentCounts {
  event_id: string;
  published_count: number;
  pending_count: number;
  photo_count: number;
  video_count: number;
  audio_count: number;
}

// Extended moment type with event data for the content-first feed
export interface MomentWithEvent {
  credit_venue_id?: string;
  credit_venue_slug?: string;
  id: string;
  event_id: string;
  user_id: string;
  content_type: MomentContentType;
  media_url: string | null;
  text_content: string | null;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  event_slug: string;
  event_title: string;
  event_image_url: string | null;
  event_starts_at: string;
  event_location_name: string | null;
  // Cloudflare Stream fields (for adaptive streaming)
  cf_video_uid?: string | null;
  cf_playback_url?: string | null;
  video_status?: MomentVideoStatus | null;
  video_duration_seconds?: number | null;
}

// Community moment from events at a venue (via get_venue_community_moments RPC)
export interface VenueCommunityMoment {
  id: string;
  event_id: string;
  user_id: string;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url: string | null;
  cf_playback_url: string | null;
  text_content: string | null;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  event_title: string;
  event_slug: string;
  event_image_url: string | null;
}

export interface MomentLikeStatus {
  moment_id: string;
  liked: boolean;
  count: number;
}

// ============================================
// Moment AI Metadata Types
// ============================================

export type MomentProcessingStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "skipped";

export interface MomentMetadata {
  moment_id: string;
  // Common AI fields
  ai_description: string | null;
  ai_title: string | null;
  ai_tags: string[];
  scene_description: string | null;
  mood: string | null;
  quality_score: number | null;
  content_language: string | null;
  // Image-specific
  detected_objects: string[];
  detected_text: string[];
  detected_faces_count: number | null;
  dominant_colors: string[];
  location_hints: string[];
  // Video-specific
  video_transcript: string | null;
  video_summary: string | null;
  key_frame_urls: string[];
  key_frame_timestamps: number[];
  // Audio-specific
  audio_transcript: string | null;
  audio_summary: string | null;
  audio_language: string | null;
  // PDF-specific
  pdf_summary: string | null;
  pdf_extracted_text: string | null;
  pdf_page_count: number | null;
  pdf_key_topics: string[];
  // YouTube-specific
  youtube_transcript: string | null;
  youtube_chapters: { title: string; start_time: number }[] | null;
  // Processing status
  processing_status: MomentProcessingStatus;
  processing_error: string | null;
  processed_at: string | null;
  processing_duration_ms: number | null;
  created_at: string;
  updated_at: string;
}

// For homepage moments strip
export interface MomentStripItem {
  id: string;
  media_url: string | null;
  thumbnail_url: string | null;
  content_type: MomentContentType;
  event_slug: string;
  event_title: string;
  event_image_url: string | null;
  event_starts_at: string;
  user_avatar_url: string | null;
  username: string | null;
  display_name: string | null;
  created_at: string;
  quality_score: number;
  event_photo_count: number;
  event_video_count: number;
  event_audio_count: number;
}

export type MomentStripSort = "event_date" | "recent";

// For FAB quick upload
export interface RecentEventForUpload {
  id: string;
  slug: string;
  title: string;
  image_url: string | null;
  starts_at: string;
  location_name: string | null;
  can_post_moments: boolean;
}

// Moment with full metadata for detail pages
export interface MomentWithMetadata extends Moment {
  metadata?: MomentMetadata | null;
}

// ============================================
// PROMO MEDIA TYPES
// ============================================

export type PromoMediaType =
  | "image"
  | "video"
  | "youtube"
  | "pdf"
  | "soundcloud";
export type PromoUpdateScope = "this_event" | "future" | "all";
export type PromoSource = "event" | "series";

export interface PromoMedia {
  id: string;
  series_id: string | null;
  event_id: string | null;
  media_type: PromoMediaType;
  media_url: string | null;
  thumbnail_url: string | null;
  original_filename: string | null;
  file_size: number | null;
  mime_type: string | null;
  youtube_url: string | null;
  youtube_video_id: string | null;
  source_moment_id: string | null;
  title: string | null;
  caption: string | null;
  sort_order: number;
  is_ai_suggested: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

// Promo media with inheritance info (returned from get_event_promo_media RPC)
export interface EventPromoMedia {
  id: string;
  media_type: PromoMediaType;
  media_url: string | null;
  thumbnail_url: string | null;
  youtube_url: string | null;
  youtube_video_id: string | null;
  source_moment_id: string | null;
  title: string | null;
  caption: string | null;
  sort_order: number;
  is_ai_suggested: boolean;
  promo_source: PromoSource;
  created_at: string;
}

// AI-suggested moment for promo import
export interface AISuggestedPromoMoment {
  moment_id: string;
  event_id: string;
  event_slug: string;
  event_title: string;
  event_starts_at: string;
  media_url: string | null;
  thumbnail_url: string | null;
  content_type: string;
  quality_score: number | null;
  ai_description: string | null;
  mood: string | null;
}

// Grouped moment for profile timeline (subset of fields)
export interface GroupedMoment {
  id: string;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url: string | null;
  text_content: string | null;
  created_at: string;
  // Cloudflare Stream fields (for adaptive streaming)
  cf_video_uid?: string | null;
  cf_playback_url?: string | null;
  video_status?: MomentVideoStatus | null;
  video_duration_seconds?: number | null;
  // Material type fields (optional for backward compatibility)
  file_url?: string | null;
  youtube_url?: string | null;
  youtube_video_id?: string | null;
  title?: string | null;
  artist?: string | null;
  album?: string | null;
  audio_duration_seconds?: number | null;
  audio_thumbnail_url?: string | null;
}

// Event group with its moments for profile timeline
export interface EventMomentsGroup {
  event_id: string;
  event_slug: string;
  event_title: string;
  event_starts_at: string;
  event_image_url: string | null;
  moments: GroupedMoment[];
}

// Grouped moment for discovery feed (includes user info)
export interface DiscoveryGroupedMoment {
  id: string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url: string | null;
  text_content: string | null;
  created_at: string;
  // Cloudflare Stream fields (for video moments)
  cf_video_uid?: string | null;
  cf_playback_url?: string | null;
  video_status?: string | null;
}

// Event group for discovery feed (includes location and total count)
export interface DiscoveryEventMomentsGroup {
  event_id: string;
  event_slug: string;
  event_title: string;
  event_starts_at: string;
  event_image_url: string | null;
  event_location_name: string | null;
  total_moment_count: number;
  has_playlist: boolean;
  moments: DiscoveryGroupedMoment[];
}

// ============================================
// Event Invitation Types
// ============================================

export type InvitationStatus = "pending" | "sent" | "viewed" | "responded";
export type InvitationRsvpStatus = "going" | "cancelled" | "interested";

export interface EventInvitation {
  id: string;
  event_id: string;
  invited_by: string;
  email: string;
  name: string | null;
  token: string;
  status: InvitationStatus;
  rsvp_status: InvitationRsvpStatus | null;
  claimed_by: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  responded_at: string | null;
  created_at: string;
  // Joined data
  events?: Event;
  profiles?: Profile;
  claimed_profile?: Profile;
}

export interface OrganizerContact {
  id: string;
  owner_id: string;
  email: string;
  name: string | null;
  last_invited_at: string;
  invite_count: number;
  created_at: string;
}

export interface InviteQuota {
  id: string;
  user_id: string;
  date: string;
  daily_count: number;
  weekly_count: number;
  week_start: string;
}

export interface InviteQuotaCheck {
  allowed: boolean;
  reason?: "unauthorized" | "daily_limit_exceeded" | "weekly_limit_exceeded";
  remaining_daily: number;
  remaining_weekly: number;
}

export interface InvitationCounts {
  total: number;
  pending: number;
  sent: number;
  viewed: number;
  responded: number;
  going: number;
  not_going: number;
  maybe: number;
}

// ============================================
// Recurring Events Types
// ============================================

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type SeriesStatus = "active" | "paused" | "cancelled";
export type ExceptionType = "modified" | "cancelled" | "rescheduled";

export interface EventSeries {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  location_name: string | null;
  address: string | null;
  google_maps_url: string | null;
  latitude: number | null;
  longitude: number | null;
  external_chat_url: string | null;
  additional_links?: string[];
  /** Community/platform proper names keyed by normalized URL. */
  contact_link_names?: Record<string, string>;
  contact_link_images?: Record<string, string>;
  timezone: string;
  capacity: number | null;
  // Online event support
  is_online: boolean;
  online_link: string | null;
  // Flyer customization
  title_position: "top" | "middle" | "bottom";
  image_fit: "cover" | "contain";
  focal_point: string | null; // e.g., "50% 80%" for object-position
  // Pricing
  price_type: PriceType | null;
  ticket_tiers: TicketTier[] | null;
  tribe_id: string | null;
  organizer_id: string | null;
  venue_id?: string | null;
  created_by: string;
  rrule: string;
  starts_at_time: string;
  duration_minutes: number;
  first_occurrence: string;
  rrule_until: string | null;
  rrule_count: number | null;
  status: SeriesStatus;
  instances_generated_until: string | null;
  created_at: string;
  updated_at: string;
  // Activity Graph provenance/freshness (null for legacy series)
  attribution_kind?: import("@/lib/events/attribution").Attribution;
  source_platform?: string | null;
  source_metadata?: Record<string, unknown> | null;
  activity_kind?: string | null;
  public_access?: "confirmed" | "restricted" | "unknown" | null;
  reservation_requirement?:
    | "not_required"
    | "recommended"
    | "required"
    | "unknown"
    | null;
  last_checked_at?: string | null;
  last_confirmed_at?: string | null;
  source_updated_at?: string | null;
  freshness_score?: number | null;
  activity_graph_candidate_id?: string | null;
  activity_admin_suppressed_at?: string | null;
  activity_admin_suppressed_by?: string | null;
  // Joined data
  profiles?: Profile;
  organizers?: Organizer;
  tribes?: Tribe;
}

export interface SeriesException {
  id: string;
  series_id: string;
  original_date: string;
  exception_type: ExceptionType;
  new_event_id: string | null;
  reason: string | null;
  created_at: string;
  created_by: string;
}

export interface SeriesRsvp {
  series_id: string;
  user_id: string;
  auto_rsvp: boolean;
  created_at: string;
  // Joined data
  profiles?: Profile;
}

// Recurrence form data for the UI picker
export interface RecurrenceFormData {
  isRecurring: boolean;
  frequency: RecurrenceFrequency;
  interval: number;
  weekDays: string[]; // ["MO", "TU", "WE", "TH", "FR", "SA", "SU"]
  monthDay: number | null; // 1-31 for specific day
  monthWeekDay: {
    week: number; // 1-5 (-1 for last)
    day: string; // "MO", "TU", etc.
  } | null;
  endType: "never" | "count" | "date";
  endCount?: number;
  endDate?: string; // ISO date string
}

// Preset recurrence patterns for quick selection
export interface RecurrencePreset {
  id: string;
  label: string;
  rrule: string;
  description?: string;
}

// ============================================
// Live Streaming Types
// ============================================

export type LiveStreamStatus =
  | "idle"
  | "connecting"
  | "live"
  | "reconnecting"
  | "ended";
export type StreamChatMessageType = "text" | "system" | "highlight";

export interface LiveStream {
  id: string;
  event_id: string;
  broadcaster_id: string;
  cf_live_input_id: string | null;
  cf_stream_key: string | null;
  cf_playback_url: string | null;
  title: string | null;
  angle_label: string;
  status: LiveStreamStatus;
  current_viewers: number;
  peak_viewers: number;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
}

export interface LiveStreamWithBroadcaster {
  id: string;
  broadcaster_id: string;
  broadcaster_name: string | null;
  broadcaster_avatar: string | null;
  title: string | null;
  angle_label: string;
  status: LiveStreamStatus;
  cf_playback_url: string | null;
  current_viewers: number;
  started_at: string | null;
}

export interface StreamChatMessage {
  id: string;
  event_id: string;
  user_id: string;
  content: string;
  message_type: StreamChatMessageType;
  is_deleted: boolean;
  deleted_by: string | null;
  deleted_at: string | null;
  created_at: string;
  // Joined data
  profiles?: Profile;
}

export interface StreamChatMessageWithUser {
  id: string;
  user_id: string;
  user_name: string | null;
  user_avatar: string | null;
  content: string;
  message_type: StreamChatMessageType;
  created_at: string;
}

// Cloudflare Stream API types
export interface CloudflareStreamInput {
  uid: string;
  rtmps: {
    url: string;
    streamKey: string;
  };
  rtmpsPlayback: string;
  webRTC: string;
  webRTCPlayback: string;
  srt: {
    url: string;
    streamId: string;
    passphrase: string;
  };
  status: {
    current: {
      state: "connected" | "disconnected";
    } | null;
  } | null;
  created: string;
  modified: string;
}

// ============================================
// Comment Types
// ============================================

export type CommentTargetType = "event" | "moment" | "experience_media";

export interface Comment {
  id: string;
  target_type: CommentTargetType;
  target_id: string;
  parent_id: string | null;
  user_id: string;
  content: string;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  is_edited: boolean;
  edited_at: string | null;
  source_locale: string | null;
  reply_count: number;
  is_hidden: boolean;
  moderation_note: string | null;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
}

export interface CommentWithProfile {
  id: string;
  parent_id: string | null;
  user_id: string;
  content: string;
  is_deleted: boolean;
  is_edited: boolean;
  edited_at: string | null;
  reply_count: number;
  source_locale: string | null;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

export interface CommentCounts {
  target_type: CommentTargetType;
  target_id: string;
  total_count: number;
  top_level_count: number;
}

export interface MutedThread {
  id: string;
  user_id: string;
  thread_id: string;
  muted_at: string;
}

// ============================================
// Image Version Types (AI-generated image history)
// ============================================

export type ImageVersionContentType =
  | "event"
  | "blog"
  | "profile"
  | "venue"
  | "organizer";
export type ImageVersionFieldName = "cover_image" | "avatar" | "logo";

export interface ImageVersion {
  id: string;
  content_type: ImageVersionContentType;
  content_id: string;
  field_name: ImageVersionFieldName;
  image_url: string;
  alt: string | null;
  description: string | null;
  keywords: string[] | null;
  colors: string[] | null;
  generation_prompt: string | null;
  created_at: string;
  created_by: string | null;
}

// ============================================
// Event Materials Types
// ============================================

export type MaterialType =
  | "youtube"
  | "pdf"
  | "audio"
  | "video"
  | "image"
  | "document";

export interface EventMaterial {
  id: string;
  event_id: string;
  material_type: MaterialType;
  // For uploaded files
  file_url: string | null;
  original_filename: string | null;
  file_size: number | null;
  mime_type: string | null;
  // For YouTube videos
  youtube_url: string | null;
  youtube_video_id: string | null;
  // Display
  title: string | null;
  description: string | null;
  sort_order: number;
  // Audio metadata (from ID3 tags)
  artist: string | null;
  album: string | null;
  duration_seconds: number | null;
  thumbnail_url: string | null;
  track_number: string | null;
  release_year: number | null;
  genre: string | null;
  // Metadata
  created_by: string;
  created_at: string;
  updated_at: string;
}

// Draft material for new events (before we have an eventId)
export interface DraftMaterial {
  id: string; // temporary client-side ID
  material_type: MaterialType;
  file_url: string | null;
  original_filename: string | null;
  file_size: number | null;
  mime_type: string | null;
  youtube_url: string | null;
  youtube_video_id: string | null;
  title: string | null;
  // Audio metadata (from ID3 tags)
  artist: string | null;
  album: string | null;
  duration_seconds: number | null;
  thumbnail_url: string | null;
  track_number: string | null;
  release_year: number | null;
  genre: string | null;
  pending_file?: File; // Store file for upload after event creation
  pending_thumbnail?: Blob; // Store album art for upload after event creation
}

// ============================================
// RSVP Questionnaire Types
// ============================================

export type QuestionType = "single_choice" | "multi_choice" | "text";
export type QuestionCategory =
  | "logistics"
  | "dietary"
  | "contribution"
  | "personal"
  | "custom";

// Multilingual text - keyed by locale
export type MultilingualText = Partial<Record<Locale, string>>;

export interface QuestionOption {
  value: string;
  label: MultilingualText;
}

export interface QuestionTemplate {
  id: string;
  slug: string;
  is_system: boolean;
  created_by: string | null;
  question_type: QuestionType;
  question_text: MultilingualText;
  description_text: MultilingualText | null;
  options: QuestionOption[] | null;
  is_required: boolean;
  category: QuestionCategory;
  created_at: string;
}

export interface EventQuestionnaire {
  id: string;
  event_id: string;
  is_enabled: boolean;
  intro_text: MultilingualText | null;
  created_at: string;
  updated_at: string;
}

export interface EventQuestion {
  id: string;
  questionnaire_id: string;
  template_id: string | null;
  custom_question_text: MultilingualText | null;
  custom_question_type: QuestionType | null;
  custom_options: QuestionOption[] | null;
  custom_is_required: boolean | null;
  custom_description_text: MultilingualText | null;
  sort_order: number;
  created_at: string;
  // Joined data from template
  templates?: QuestionTemplate;
}

// Resolved question (template merged with custom overrides)
export interface ResolvedQuestion {
  id: string;
  template_id: string | null;
  sort_order: number;
  question_type: QuestionType;
  question_text: MultilingualText;
  description_text: MultilingualText | null;
  options: QuestionOption[] | null;
  is_required: boolean;
}

export interface RsvpResponse {
  id: string;
  rsvp_id: string;
  question_id: string;
  response_value: string | string[]; // string for text/single_choice, array for multi_choice
  created_at: string;
  updated_at: string;
}

// For the questionnaire flow component
export interface QuestionnaireData {
  questionnaire_id: string;
  is_enabled: boolean;
  intro_text: MultilingualText | null;
  questions: ResolvedQuestion[];
}

// Response summary for organizer dashboard
export interface QuestionResponseSummary {
  question_id: string;
  question_text: MultilingualText;
  question_type: QuestionType;
  total_responses: number;
  response_breakdown: Record<string, number>; // value -> count
}

// Full response for CSV export
export interface AttendeeResponse {
  user_id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  rsvp_status: string;
  rsvp_created_at: string;
  responses: Record<string, string | string[]>; // question_id -> response_value
}

// ============================================
// Social Graph Types
// ============================================

export interface UserFollow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface FollowStatus {
  is_following: boolean;
  is_followed_by: boolean;
  is_mutual: boolean;
}

export interface FollowToggleResult {
  ok: boolean;
  following_id: string;
  is_following: boolean;
  follower_count: number;
}

export interface FollowerProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  is_mutual: boolean;
  you_follow: boolean;
  followed_at: string;
}

export interface FollowerListResult {
  followers: FollowerProfile[];
  total: number;
}

export interface FollowingListResult {
  following: FollowerProfile[];
  total: number;
}

export interface FriendsAttending {
  event_id: string;
  friend_profiles: Array<{
    id: string;
    display_name: string | null;
    avatar_url: string | null;
  }>;
  total_count: number;
}

// ============================================
// Activity Feed Types
// ============================================

export type ActivityType = "rsvp" | "moment" | "follow";

export interface ActivityItem {
  activity_type: ActivityType;
  actor_id: string;
  actor_name: string | null;
  actor_username: string | null;
  actor_avatar: string | null;
  // RSVP context
  event_id?: string;
  event_title?: string;
  event_slug?: string;
  event_image?: string | null;
  // Moment context
  moment_id?: string;
  moment_media_url?: string | null;
  // Follow context
  target_id?: string;
  target_name?: string | null;
  target_username?: string | null;
  target_avatar?: string | null;
  // Timestamp
  created_at: string;
}

// ============================================
// Loyalty & Rewards Types
// ============================================

export type LoyaltyTier =
  | "explorer"
  | "regular"
  | "insider"
  | "ambassador"
  | "legend";

export type PointAction =
  | "rsvp_going"
  | "rsvp_attended"
  | "moment_photo"
  | "moment_video"
  | "moment_audio"
  | "moment_liked"
  | "moment_like_give"
  | "comment_create"
  | "comment_received"
  | "event_create"
  | "event_hosted"
  | "invite_sent"
  | "invite_accepted"
  | "profile_complete"
  | "follow_give"
  | "follow_received"
  | "tribe_create"
  | "tribe_join"
  | "blog_publish"
  | "organizer_verify"
  | "venue_create"
  | "series_create"
  | "livestream_broadcast"
  | "feedback_submit"
  | "admin_bonus"
  | "penalty";

export type RewardType =
  | "badge"
  | "feature"
  | "discount"
  | "early_access"
  | "priority_support"
  | "profile_badge"
  | "custom_perk";

export type RewardStatus = "active" | "seasonal" | "retired";

export type LoyaltyCycleType = "lifetime" | "annual" | "monthly";

export interface UserPoint {
  id: string;
  user_id: string;
  action_type: PointAction;
  points_earned: number;
  reference_type: string | null;
  reference_id: string | null;
  description: string | null;
  metadata: Record<string, unknown>;
  earned_at: string;
  cycle_year: number;
  cycle_month: number;
  created_at: string;
}

export interface UserLoyalty {
  user_id: string;
  current_tier: LoyaltyTier;
  total_lifetime_points: number;
  current_cycle_points: number;
  cycle_start_date: string;
  cycle_end_date: string | null;
  cycle_type: LoyaltyCycleType;
  tier_achieved_at: string;
  previous_tier: LoyaltyTier | null;
  tier_downgraded_at: string | null;
  show_on_leaderboard: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyReward {
  id: string;
  slug: string;
  title: Record<string, string>;
  description: Record<string, string> | null;
  reward_type: RewardType;
  required_tier: LoyaltyTier | null;
  required_points: number | null;
  is_one_time_claim: boolean;
  status: RewardStatus;
  available_from: string | null;
  available_until: string | null;
  max_claims: number | null;
  current_claims: number;
  icon_emoji: string | null;
  icon_url: string | null;
  badge_color: string | null;
  feature_key: string | null;
  discount_percentage: number | null;
  discount_fixed_amount: number | null;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserReward {
  id: string;
  user_id: string;
  reward_id: string;
  claimed_at: string;
  expires_at: string | null;
  is_active: boolean;
  used_at: string | null;
  used_for_reference_type: string | null;
  used_for_reference_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  // Joined data
  loyalty_rewards?: LoyaltyReward;
}

export interface LoyaltyStatus {
  user_id: string;
  current_tier: LoyaltyTier;
  total_lifetime_points: number;
  current_cycle_points: number;
  cycle_type: LoyaltyCycleType;
  cycle_start_date: string;
  cycle_end_date: string | null;
  tier_achieved_at: string;
  next_tier: LoyaltyTier | null;
  points_to_next_tier: number;
  progress_percentage: number;
  show_on_leaderboard: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  current_tier: LoyaltyTier;
  points: number;
}

export interface LeaderboardRank {
  on_leaderboard: boolean;
  rank?: number;
  total_users?: number;
  percentile?: number;
  message?: string;
}

export interface AvailableReward extends LoyaltyReward {
  is_eligible: boolean;
  is_claimed: boolean;
  claim_count: number;
}

// Tier display metadata
export const LOYALTY_TIER_INFO: Record<
  LoyaltyTier,
  {
    label: string;
    color: string;
    icon: string;
    minPoints: number;
  }
> = {
  explorer: {
    label: "Explorer",
    color: "#10B981",
    icon: "👋",
    minPoints: 0,
  },
  regular: {
    label: "Regular",
    color: "#3B82F6",
    icon: "🎯",
    minPoints: 100,
  },
  insider: {
    label: "Insider",
    color: "#F59E0B",
    icon: "⭐",
    minPoints: 500,
  },
  ambassador: {
    label: "Ambassador",
    color: "#8B5CF6",
    icon: "🏆",
    minPoints: 1500,
  },
  legend: {
    label: "Legend",
    color: "#EC4899",
    icon: "👑",
    minPoints: 3000,
  },
};

// Point values for each action (reference for client-side display)
export const POINT_VALUES: Record<PointAction, number> = {
  rsvp_going: 10,
  rsvp_attended: 20,
  moment_photo: 5,
  moment_video: 10,
  moment_audio: 5,
  moment_liked: 2,
  moment_like_give: 1,
  comment_create: 3,
  comment_received: 2,
  event_create: 15,
  event_hosted: 30,
  invite_sent: 5,
  invite_accepted: 10,
  profile_complete: 20,
  follow_give: 1,
  follow_received: 3,
  tribe_create: 25,
  tribe_join: 5,
  blog_publish: 40,
  organizer_verify: 100,
  venue_create: 30,
  series_create: 50,
  livestream_broadcast: 25,
  feedback_submit: 5,
  admin_bonus: 0, // Variable
  penalty: 0, // Variable (negative)
};

// ============================================
// Blog Types (re-export from blog.ts)
// ============================================

export * from "./blog";
