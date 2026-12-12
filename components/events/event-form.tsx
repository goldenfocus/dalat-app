"use client";

import type { IntakeDraft } from "@/lib/events/intake-draft";
import { useState, useTransition, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import {
  useSlugValidation,
  useLocationState,
  useImageUpload,
  usePricingState,
} from "@/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { normalizeVenueSearchText } from "@/lib/venues/search";
import { hasEventMeetingPin } from "@/lib/events/location";
import { LocationPicker } from "@/components/events/location-picker";
import { VenueLinker } from "@/components/events/venue-linker";
import { EventMediaUpload } from "@/components/events/event-media-upload";
import dynamic from "next/dynamic";

// FlyerBuilder pulls canvas/image tooling — keep it out of the initial event-form chunk
const FlyerBuilder = dynamic(
  () => import("@/components/events/flyer-builder").then((m) => m.FlyerBuilder),
  {
    ssr: false,
    loading: () => (
      <div className="h-40 rounded-lg bg-muted animate-pulse" aria-hidden />
    ),
  },
);
import { RecurrencePicker } from "@/components/events/recurrence-picker";
import {
  SponsorForm,
  createSponsorsForEvent,
  type DraftSponsor,
} from "@/components/events/sponsor-form";
import {
  EventMaterialsInput,
  createMaterialsForEvent,
} from "@/components/events/event-materials-input";
import { toast } from "sonner";
import { PlaylistImportInput } from "@/components/events/playlist-import-input";
import { emptyMusicImport } from "@/lib/playlist-import";
import { PlaylistInput } from "@/components/events/playlist-input";
import { EventSettingsForm } from "@/components/events/event-settings-form";
import { TicketTierInput } from "@/components/events/ticket-tier-input";
import { AIEnhanceTextarea } from "@/components/ui/ai-enhance-textarea";
import { PostCreationCelebration } from "@/components/events/post-creation-celebration";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  ChevronDown,
  Settings,
  Repeat,
  Sparkles,
  Tag,
  Lock,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { PromoManager } from "@/components/events/promo-manager";
import { LinkedPastEventPicker } from "@/components/events/linked-past-event-picker";
import { toUTCFromDaLat, getDateTimeInDaLat } from "@/lib/timezone";
import { canEditSlug } from "@/lib/config";
import { getDefaultRecurrenceData, buildRRule } from "@/lib/recurrence";
import type {
  Event,
  EventPrivateDetails,
  RecurrenceFormData,
  Sponsor,
  EventSponsor,
  EventSettings,
  TranslationFieldName,
  Organizer,
  UserRole,
  DraftMaterial,
  EventMaterial,
  Tribe,
  TribeEventVisibility,
  TribeMemberRole,
} from "@/lib/types";
import { hasRoleLevel } from "@/lib/types";
import { EventLinksInput } from "@/components/events/event-links-input";
import { normalizeAdditionalEventLinks, normalizeEventLinkNames, normalizeEventLinkImages } from "@/lib/events/contact-links";
import { normalizeEventContactLink } from "@/lib/events/contact-link";
import { finalizeSlug } from "@/lib/utils";
import {
  EVENT_TAGS,
  TAG_CONFIG,
  type EventTag,
} from "@/lib/constants/event-tags";
import { pingSearchEngines } from "@/lib/seo/indexnow-client";
import {
  MIN_EVENT_TITLE_LENGTH,
} from "@/lib/translations-readiness";

function normalizedContentLength(value: string): number {
  return Array.from(value.replace(/\s+/g, " ").trim()).length;
}

function isPublicHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const hostname = url.hostname.toLowerCase();
    return !(
      url.username ||
      url.password ||
      hostname === "localhost" ||
      hostname.endsWith(".local") ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
      /^169\.254\./.test(hostname) ||
      /^(fc|fd|fe8|fe9|fea|feb)/.test(hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Trigger translation for an event (fire-and-forget)
 */
function chunkEventIds(eventIds: string[], size = 100): string[][] {
  const chunks: string[][] = [];
  for (let index = 0; index < eventIds.length; index += size) {
    chunks.push(eventIds.slice(index, index + size));
  }
  return chunks;
}

function postEventTranslationOperation(
  eventIds: string[],
  operation: "queue" | "discover",
  title: string,
  description: string | null,
  changedFields: Array<"title" | "description"> = ["title", "description"],
): void {
  const uniqueIds = [...new Set(eventIds)].filter(Boolean);
  if (uniqueIds.length === 0) return;

  const fields: { field_name: TranslationFieldName; text: string }[] = [];
  if (changedFields.includes("title")) {
    fields.push({ field_name: "title", text: title });
  }

  if (changedFields.includes("description")) {
    fields.push({ field_name: "description", text: description ?? "" });
  }

  for (const ids of chunkEventIds(uniqueIds)) {
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        operation,
        content_type: "event",
        content_id: ids[0],
        content_ids: ids,
        ...(operation === "queue" ? { fields, detect_language: true } : {}),
      }),
    }).catch((error) => {
      console.error(`Event translation ${operation} failed:`, error);
    });
  }
}

function triggerEventTranslation(
  eventIds: string | string[],
  title: string,
  description: string | null,
  changedFields?: Array<"title" | "description">,
): void {
  postEventTranslationOperation(
    Array.isArray(eventIds) ? eventIds : [eventIds],
    "queue",
    title,
    description,
    changedFields,
  );
}

function notifyEventIndexing(eventIds: string | string[]): void {
  postEventTranslationOperation(
    Array.isArray(eventIds) ? eventIds : [eventIds],
    "discover",
    "",
    null,
    [],
  );
}

/**
 * Trigger AI processing for an event (fire-and-forget)
 * - Auto-tagging with category tags
 * - Spam detection (auto-hides if high confidence spam)
 */
async function triggerAIProcessing(eventId: string) {
  // Fire and forget - don't block the user
  Promise.all([
    // Auto-tag the event
    fetch("/api/admin/tag-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    }),
    // Check for spam
    fetch("/api/admin/spam-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, autoHide: true }),
    }),
  ]).catch((error) => {
    console.error("AI processing trigger failed:", error);
  });
}

interface PlaylistTrack {
  id: string;
  file_url: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  sort_order: number;
}

interface EventFormProps {
  userId: string;
  userRole?: UserRole;
  event?: Event;
  initialSponsors?: (EventSponsor & { sponsors: Sponsor })[];
  initialMaterials?: EventMaterial[];
  // For "Create Similar Event" feature
  copyFromEvent?: Event;
  copyFromSponsors?: (EventSponsor & { sponsors: Sponsor })[];
  // For inline settings (moments config, retranslate, etc.)
  initialSettings?: EventSettings | null;
  pendingMomentsCount?: number;
  // For playlist management
  initialPlaylistId?: string | null;
  initialPlaylistTracks?: PlaylistTrack[];
  // Secret address: real location for editing (RLS lets only host/admin read)
  initialPrivateDetails?: EventPrivateDetails | null;
  // Preselect a tribe in "Hosting as" (from /events/new?tribe=<slug>)
  initialTribeSlug?: string;
  initialIntake?: IntakeDraft;
  initialPoster?: { file: File; url: string };
}

type HostableTribe = Pick<Tribe, "id" | "slug" | "name" | "access_type">;

/**
 * Normalize a URL by adding https:// if no protocol is present
 * and lowercasing the domain (URLs are case-insensitive)
 */
function normalizeUrl(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return "";

  // Already has a protocol
  if (/^https?:\/\//.test(trimmed)) {
    return trimmed;
  }

  // Add https://
  return `https://${trimmed}`;
}

export function EventForm({
  userId,
  userRole = "user",
  event,
  initialSponsors = [],
  initialMaterials = [],
  copyFromEvent,
  copyFromSponsors = [],
  initialSettings,
  pendingMomentsCount = 0,
  initialPlaylistId,
  initialPlaylistTracks = [],
  initialPrivateDetails = null,
  initialTribeSlug,
  initialIntake,
  initialPoster,
}: EventFormProps) {
  const router = useRouter();
  // Only moderators and above can select organizers
  const canSelectOrganizer = hasRoleLevel(userRole, "moderator");
  const t = useTranslations("eventForm");
  const tTags = useTranslations("eventTags");
  const tErrors = useTranslations("errors");
  const tPlaylist = useTranslations("playlist");
  const tSeries = useTranslations("series");
  const tRecurrence = useTranslations("recurrence");
  const [musicImport, setMusicImport] = useState(emptyMusicImport);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Check if editing a series event
  const isSeriesEvent = !!event?.series_id;
  const [seriesEditScope, setSeriesEditScope] = useState<
    "this" | "future" | "all"
  >("this");

  // Celebration modal state (for new events)
  const [showCelebration, setShowCelebration] = useState(false);
  const [createdEvent, setCreatedEvent] = useState<{
    id: string;
    viewHref?: string;
    venueClaimSlug?: string;
    slug: string;
    title: string;
    description: string | null;
    startsAt: string;
    imageUrl: string | null;
  } | null>(null);

  // Determine if we're copying from another event
  const isCopying = !!copyFromEvent;

  // Calculate smart defaults when copying
  const getCopyDefaults = useCallback(() => {
    if (!copyFromEvent) return null;

    const sourceDate = new Date(copyFromEvent.starts_at);
    // Suggest next day for the new event
    const nextDay = new Date(sourceDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Convert source sponsors to draft format
    const draftFromCopy: DraftSponsor[] = copyFromSponsors.map((es, index) => ({
      id: `copy-${es.sponsor_id}-${index}`,
      name: es.sponsors?.name || "",
      logo_url: es.sponsors?.logo_url || "",
      website_url: es.sponsors?.website_url || "",
    }));

    // Get time from source event in Đà Lạt timezone
    const sourceDateTime = getDateTimeInDaLat(copyFromEvent.starts_at);

    return {
      title: copyFromEvent.title,
      description: copyFromEvent.description || "",
      // Use next day, but keep same time
      date: nextDay.toISOString().split("T")[0],
      time: sourceDateTime.time,
      locationName: copyFromEvent.location_name || "",
      address: copyFromEvent.address || "",
      googleMapsUrl: copyFromEvent.google_maps_url || "",
      latitude: copyFromEvent.latitude ?? null,
      longitude: copyFromEvent.longitude ?? null,
      // Clear external URL - each event typically has its own FB event
      externalChatUrl: "",
      capacity: copyFromEvent.capacity,
      sponsors: draftFromCopy,
      // Copy the flyer - same festival usually has same branding
      imageUrl: copyFromEvent.image_url,
    };
  }, [copyFromEvent, copyFromSponsors]);

  const copyDefaults = getCopyDefaults();

  const isEditing = !!event;
  const slugEditable = canEditSlug(isEditing);

  // Image upload state (consolidated hook)
  const {
    imageUrl,
    setImageUrl,
    imageFit,
    setImageFit,
    focalPoint,
    setFocalPoint,
    handleImageChange,
    uploadImage,
  } = useImageUpload({
    initialImageUrl: event?.image_url ?? copyDefaults?.imageUrl ?? initialPoster?.url ?? null,
    initialFile: initialPoster?.file ?? null,
    initialImageFit: event?.image_fit ?? "cover",
    initialFocalPoint: event?.focal_point ?? null,
  });

  // Title state (controlled for FlyerBuilder integration)
  const [title, setTitle] = useState(event?.title ?? copyDefaults?.title ?? initialIntake?.title ?? "");

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedVisited, setAdvancedVisited] = useState(false);

  function changeAdvancedOpen(open: boolean) {
    setAdvancedOpen(open);
    if (open) setAdvancedVisited(true);
  }

  // Online event state
  const [isOnline, setIsOnline] = useState(event?.is_online ?? false);
  const [onlineLink, setOnlineLink] = useState(event?.online_link ?? "");

  // Secret address state (guests-only location details)
  const [secretAddress, setSecretAddress] = useState(
    event?.has_private_details ?? false,
  );
  // For secret events, location_name already holds the public area label
  const [publicLabel, setPublicLabel] = useState(
    event?.has_private_details ? (event.location_name ?? "") : "",
  );
  const [arrivalNotes, setArrivalNotes] = useState(
    initialPrivateDetails?.arrival_notes ?? "",
  );

  // Slug validation state (consolidated hook)
  const {
    slug,
    slugStatus,
    slugTouched,
    handleSlugChange,
    handleSlugBlur,
    updateSlugFromTitle,
    getFinalSlug,
  } = useSlugValidation({
    initialSlug: event?.slug ?? "",
    editable: slugEditable,
    isEditing,
  });

  // Standalone events use the same schedule picker on create and edit.
  const [recurrence, setRecurrence] = useState<RecurrenceFormData>(
    getDefaultRecurrenceData(),
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(
    event?.starts_at
      ? new Date(getDateTimeInDaLat(event.starts_at).date + "T12:00:00")
      : copyDefaults?.date
        ? new Date(copyDefaults.date + "T12:00:00")
        : initialIntake?.date ? new Date(initialIntake.date + "T12:00:00") : null,
  );

  // Draft sponsors state (for new events) - initialize with copied sponsors
  const [draftSponsors, setDraftSponsors] = useState<DraftSponsor[]>(
    copyDefaults?.sponsors ?? [],
  );

  // Draft materials state (for new events)
  const [draftMaterials, setDraftMaterials] = useState<DraftMaterial[]>([]);

  // Manual tags state (user-selected activity tags)
  const [selectedTags, setSelectedTags] = useState<EventTag[]>(
    (event?.ai_tags as EventTag[])?.filter((tag) =>
      EVENT_TAGS.includes(tag as EventTag),
    ) ?? [],
  );

  // Pricing state (consolidated hook)
  const {
    priceType,
    setPriceType,
    ticketTiers,
    setTicketTiers,
    hasCapacityLimit,
    setHasCapacityLimit,
    initialCapacity,
  } = usePricingState({
    initialPriceType: event?.price_type ?? null,
    initialTicketTiers: event?.ticket_tiers ?? [],
    initialCapacity: event?.capacity ?? copyDefaults?.capacity ?? null,
  });

  // Organizer picker state
  const [organizerId, setOrganizerId] = useState<string | null>(
    event?.organizer_id ?? null,
  );
  const [organizers, setOrganizers] = useState<
    Pick<Organizer, "id" | "name" | "slug" | "logo_url">[]
  >([]);

  // "Hosting as" tribe state (new events only — tribes where user is leader/admin)
  const [hostableTribes, setHostableTribes] = useState<HostableTribe[]>([]);
  const [tribesLoadState, setTribesLoadState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [tribeId, setTribeId] = useState<string | null>(null);
  const [tribeVisibility, setTribeVisibility] =
    useState<TribeEventVisibility>("members_only");

  // Sponsor tier state (admin only)
  const canSetSponsorTier = hasRoleLevel(userRole, "admin");
  const [sponsorTier, setSponsorTier] = useState<number | null>(
    event?.sponsor_tier ?? null,
  );

  // Location/venue state (consolidated hook)
  const {
    venueId,
    venueName,
    locationLat,
    locationLng,
    handleLocationSelect,
    handleVenueLink,
    clearVenue,
  } = useLocationState({
    initialVenueId: event?.venue_id ?? initialIntake?.venue?.id ?? null,
    initialVenueName: event?.venues?.name ?? initialIntake?.venue?.name ?? null,
    initialLatitude: event?.latitude ?? initialIntake?.venue?.latitude ?? null,
    initialLongitude: event?.longitude ?? initialIntake?.venue?.longitude ?? null,
  });

  // Fetch organizers on mount
  useEffect(() => {
    async function fetchOrganizers() {
      const supabase = createClient();
      const { data } = await supabase
        .from("organizers")
        .select("id, name, slug, logo_url")
        .eq("is_verified", true)
        .order("name");

      if (data) {
        setOrganizers(data);
      }
    }
    fetchOrganizers();
  }, []);

  // Fetch tribes the user can host as (leader/admin) — new events only
  useEffect(() => {
    if (isEditing) return;
    async function fetchHostableTribes() {
      try {
        const res = await fetch("/api/tribes/me");
        if (!res.ok) {
          console.error("Failed to fetch hostable tribes: HTTP", res.status);
          setTribesLoadState("error");
          return;
        }
        const data = await res.json();
        const leadTribes: HostableTribe[] = (data.tribes || [])
          .filter(
            (m: { role: TribeMemberRole }) =>
              m.role === "leader" || m.role === "admin",
          )
          .map((m: { tribes: HostableTribe | null }) => m.tribes)
          .filter(Boolean);
        setHostableTribes(leadTribes);
        if (initialTribeSlug) {
          const preselected = leadTribes.find(
            (tr) => tr.slug === initialTribeSlug,
          );
          if (preselected) {
            setTribeId(preselected.id);
            setTribeVisibility(
              preselected.access_type === "public" ? "public" : "members_only",
            );
          }
        }
        setTribesLoadState("ready");
      } catch (error) {
        console.error("Failed to fetch hostable tribes:", error);
        setTribesLoadState("error");
      }
    }
    fetchHostableTribes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, initialTribeSlug]);

  function handleHostingTribeChange(value: string) {
    if (value === "personal") {
      setTribeId(null);
      return;
    }
    setTribeId(value);
    // Default visibility from the tribe's access type — creator can override below
    const selected = hostableTribes.find((tr) => tr.id === value);
    if (selected) {
      setTribeVisibility(
        selected.access_type === "public" ? "public" : "members_only",
      );
    }
  }

  // Handle title change and auto-suggest slug
  const handleTitleChange = useCallback(
    (newTitle: string) => {
      setTitle(newTitle);
      updateSlugFromTitle(newTitle);
    },
    [updateSlugFromTitle],
  );

  // Get today's date in local timezone (for min date validation)
  const getTodayDateString = useCallback(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  // Track selected date for recurrence picker
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateStr = e.target.value;
    if (dateStr) {
      // For new events, prevent selecting past dates
      if (!isEditing) {
        const today = getTodayDateString();
        if (dateStr < today) {
          // Reset to today if user somehow selects a past date
          e.target.value = today;
          setSelectedDate(new Date(today + "T12:00:00"));
          return;
        }
      }
      setSelectedDate(new Date(dateStr + "T12:00:00"));
    } else {
      setSelectedDate(null);
    }
  };

  // Parse existing event date/time in Đà Lạt timezone
  // For copying: use the calculated next day and same time
  const defaults = event
    ? getDateTimeInDaLat(event.starts_at)
    : copyDefaults
      ? { date: copyDefaults.date, time: copyDefaults.time }
      : { date: initialIntake?.date ?? "", time: initialIntake?.time ?? "" };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (e.currentTarget.querySelector('[data-event-link-uploading="true"]')) {
      setError(t("linkImageUploading"));
      return;
    }

    const formData = new FormData(e.currentTarget);
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;

    // Debug: Log form values to help diagnose validation issues
    console.log("[EventForm] Submit values:", {
      title: title.trim(),
      date,
      time,
    });
    const locationName = formData.get("location_name") as string;
    const address = formData.get("address") as string;
    const googleMapsUrl = formData.get("google_maps_url") as string;
    const pastedMap = formData.get("pasted_map") === "true";
    const latitudeStr = formData.get("latitude") as string;
    const longitudeStr = formData.get("longitude") as string;
    const latitude = latitudeStr ? parseFloat(latitudeStr) : null;
    const longitude = longitudeStr ? parseFloat(longitudeStr) : null;
    const externalInput = String(formData.get("external_chat_url") ?? "").trim();
    const externalChatUrl = externalInput === event?.external_chat_url
      ? event.external_chat_url
      : normalizeEventContactLink(externalInput);
    let additionalLinks: string[];
    let contactLinkNames: Record<string,string>;
    let contactLinkImages: Record<string,string>;
    try {
      additionalLinks = normalizeAdditionalEventLinks(formData.getAll("additional_links"));
      const urls = [externalInput, ...formData.getAll("additional_links").map(String)];
      const labels = formData.getAll("contact_link_name").map(String);
      const images = formData.getAll("contact_link_image").map(String);
      contactLinkImages = normalizeEventLinkImages(Object.fromEntries(urls.map((url,i)=>[url,images[i]||""]).filter(([url,image])=>url&&image)));
      contactLinkNames = normalizeEventLinkNames(Object.fromEntries(urls.map((url,i) => [url, labels[i] || ""]).filter(([url,name]) => url && name.trim())));
    }
    catch { setError(t("externalLinkInvalid")); return; }
    const capacityStr = formData.get("capacity") as string;
    // Use state-managed venueId (set by LocationPicker or VenueLinker)
    const venueIdToSave = venueId;
    const previousEventId = initialIntake?.previousEventId &&
      !isOnline && (!tribeId || tribeVisibility === "public") && venueIdToSave === initialIntake.venue?.id &&
      normalizeVenueSearchText(title) === normalizeVenueSearchText(initialIntake.title)
      ? initialIntake.previousEventId : null;
    const normalizedDescription = description.trim()
      || t("descriptionAutoFill", { title: title.trim() });
    const normalizedOnlineLink = normalizeUrl(onlineLink.trim());

    // Secret address only applies to non-venue, non-recurring, single events
    const isSecret =
      secretAddress &&
      !venueIdToSave &&
      !recurrence.isRecurring &&
      !isSeriesEvent;

    // Validate required fields with specific error messages
    const missingFields: string[] = [];
    if (!title.trim()) missingFields.push(tErrors("fieldTitle"));
    if (!date) missingFields.push(tErrors("fieldDate"));
    if (!time) missingFields.push(tErrors("fieldTime"));

    if (isOnline) {
      if (!normalizedOnlineLink) missingFields.push(tErrors("fieldOnlineLink"));
    } else if (!isSecret && !venueIdToSave) {
      if (normalizedContentLength(locationName ?? "") < 3) {
        missingFields.push(tErrors("fieldLocation"));
      }
      if (normalizedContentLength(address ?? "") < 8) {
        missingFields.push(tErrors("fieldAddress"));
      }
    }

    if (missingFields.length > 0) {
      setError(tErrors("fieldsRequired", { fields: missingFields.join(", ") }));
      return;
    }

    if (normalizedContentLength(title) < MIN_EVENT_TITLE_LENGTH) {
      setError(tErrors("titleTooShort", { minimum: MIN_EVENT_TITLE_LENGTH }));
      return;
    }
    if (externalInput && !externalChatUrl) {
      setError(t("externalLinkInvalid"));
      return;
    }
    if (isOnline && !isPublicHttpUrl(normalizedOnlineLink)) {
      setError(tErrors("invalidOnlineLink"));
      return;
    }

    // For new events, prevent past dates
    if (!isEditing) {
      const today = getTodayDateString();
      if (date < today) {
        setError(
          tErrors("pastDateNotAllowed") || "Cannot create events in the past",
        );
        return;
      }
    }

    // Validate slug if editable
    if (slugEditable && slugStatus === "taken") {
      changeAdvancedOpen(true);
      setError(t("urlTaken"));
      return;
    }
    if (slugEditable && slugStatus === "invalid") {
      changeAdvancedOpen(true);
      setError(t("urlInvalid"));
      return;
    }

    // Convert Đà Lạt time to UTC for storage
    const startsAt = toUTCFromDaLat(date, time);
    const capacity = capacityStr
      ? parseInt(capacityStr.replace(/\D/g, ""), 10) || null
      : null;

    const supabase = createClient();
    const importMusic = async (eventIds: string[]) => {
      if (!musicImport.enabled || !musicImport.sourcePlaylistId || musicImport.trackIds?.length === 0) return;
      for (const eventId of eventIds) {
        try {
          const response = await fetch("/api/playlists/import", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ eventId, sourcePlaylistId: musicImport.sourcePlaylistId, trackIds: musicImport.trackIds }),
          });
          if (!response.ok) throw new Error("Playlist import failed");
        } catch {
          // The event is already saved. Do not make the user submit it a second time.
          toast.error(tPlaylist("importFailedAfterCreation"), { duration: 12000 });
        }
      }
    };
    const originalDescription = event?.description?.trim() || null;
    const titleContentChanged = !event || title.trim() !== event.title.trim();
    const descriptionContentChanged =
      !event || normalizedDescription !== originalDescription;
    const changedTranslationFields: Array<"title" | "description"> = [
      ...(titleContentChanged ? (["title"] as const) : []),
      ...(descriptionContentChanged ? (["description"] as const) : []),
    ];
    const translatableContentChanged = changedTranslationFields.length > 0;

    const getSeriesEventIds = async (
      seriesId: string,
      scope: "future" | "all",
    ): Promise<string[]> => {
      let query = supabase
        .from("events")
        .select("id")
        .eq("series_id", seriesId);
      if (scope === "future") {
        query = query.gte("starts_at", event?.starts_at ?? new Date().toISOString());
      }
      const { data: seriesEvents, error: seriesEventsError } = await query;
      if (seriesEventsError) {
        console.error(
          "Failed to resolve affected series events:",
          seriesEventsError,
        );
        return event ? [event.id] : [];
      }
      return (seriesEvents ?? []).map(
        (seriesEvent: { id: string }) => seriesEvent.id,
      );
    };

    // Save the real location into the RLS-gated private table (secret events).
    // The events row itself only ever carries the public area label.
    const upsertPrivateDetails = async (eventId: string) => {
      const { error: privateError } = await supabase
        .from("event_private_details")
        .upsert({
          event_id: eventId,
          address: address || null,
          google_maps_url: googleMapsUrl || null,
          latitude,
          longitude,
          arrival_notes: arrivalNotes.trim() || null,
        });
      return privateError;
    };

    const mayLinkVenue = !isOnline && !secretAddress && (!tribeId || tribeVisibility === "public") &&
      (venueIdToSave || !hasEventMeetingPin({ latitude, longitude, google_maps_url: googleMapsUrl }));
    const linkPublishedVenue = async (id: string) => {
      if (!mayLinkVenue || pastedMap) return null;
      try {
        const response = await fetch("/api/events/venue-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: id }),
          keepalive: true,
        });
        if (!response.ok) return null;
        return await response.json() as { eventSlug?: string; claimSlug?: string | null };
      } catch {
        return null;
      }
    };

    startTransition(async () => {
      try {
        if (isEditing) {
          // Persist selected/generated artwork before saving either an occurrence
          // or its series. Preview data/blob URLs cannot be stored as covers.
          const savedImageUrl = await uploadImage(event.id);
          // Check if we should update via series API (for "future" or "all" scope)
          if (isSeriesEvent && seriesEditScope !== "this" && event.series_id) {
            // Use series API to update template + events
            const seriesResponse = await fetch(
              `/api/series/${event.series_id}`,
              {
                method: "GET",
              },
            );

            if (!seriesResponse.ok) {
              setError("Failed to fetch series information");
              return;
            }

            const seriesData = await seriesResponse.json();
            const seriesSlug = seriesData.series?.slug;

            if (!seriesSlug) {
              setError("Series not found");
              return;
            }

            const response = await fetch(`/api/series/${seriesSlug}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title,
                description: normalizedDescription,
                image_url: savedImageUrl,
                location_name: locationName || null,
                address: address || null,
                google_maps_url: googleMapsUrl || null,
                external_chat_url: externalChatUrl || null,
                additional_links: additionalLinks,
                contact_link_names: contactLinkNames,
                contact_link_images: contactLinkImages,
                capacity,
                update_scope: seriesEditScope, // "future" or "all"
                from_event_id: event.id,
                ...(time !== getDateTimeInDaLat(event.starts_at).time && { starts_at_time: `${time}:00` }),
                is_online: isOnline,
                online_link: isOnline ? normalizedOnlineLink : null,
                image_fit: imageFit,
                focal_point: focalPoint,
                latitude,
                longitude,
                price_type: priceType,
                ticket_tiers: ticketTiers.length > 0 ? ticketTiers : null,
                organizer_id: organizerId,
                ai_tags: selectedTags,
              }),
            });

            if (!response.ok) {
              const data = await response.json();
              setError(data.error || "Failed to update series");
              return;
            }

            const affectedEventIds = await getSeriesEventIds(
              event.series_id,
              seriesEditScope,
            );
            if (translatableContentChanged) {
              triggerEventTranslation(
                affectedEventIds,
                title.trim(),
                normalizedDescription,
                changedTranslationFields,
              );
            } else {
              notifyEventIndexing(affectedEventIds);
            }

            router.push(`/events/${event.slug}`);
            router.refresh();
          } else {
            // Update just this event (current behavior)
            const updateData: Record<string, unknown> = {
              title,
              description: normalizedDescription,
              image_url: savedImageUrl,
              ...(savedImageUrl !== event.image_url && {
                image_alt: null, image_description: null, image_keywords: null,
                image_colors: null, cover_moment_id: null,
              }),
              starts_at: startsAt,
              location_name: isSecret
                ? publicLabel.trim() || null
                : locationName || null,
              address: isSecret ? null : address || null,
              google_maps_url: isSecret ? null : googleMapsUrl || null,
              latitude: isSecret ? null : latitude,
              longitude: isSecret ? null : longitude,
              has_private_details: isSecret,
              external_chat_url: externalChatUrl || null,
                additional_links: additionalLinks,
                contact_link_names: contactLinkNames,
                contact_link_images: contactLinkImages,
              is_online: isOnline,
              online_link: isOnline ? normalizedOnlineLink : null,
              title_position: "bottom",
              image_fit: imageFit,
              focal_point: focalPoint,
              capacity,
              price_type: priceType,
              ticket_tiers: ticketTiers.length > 0 ? ticketTiers : null,
              organizer_id: organizerId,
              venue_id: venueIdToSave || null,
              ai_tags: selectedTags,
              ...(translatableContentChanged && { source_locale: null }),
              ...(canSetSponsorTier && { sponsor_tier: sponsorTier }),
              // Mark as exception if editing just this event in a series
              ...(isSeriesEvent && { is_exception: true }),
            };

            // Include slug if editable and changed
            const cleanSlug = finalizeSlug(slug);
            if (slugEditable && cleanSlug && cleanSlug !== event.slug) {
              updateData.slug = cleanSlug;
              // Append old slug to previous_slugs for redirects
              const currentPreviousSlugs = event.previous_slugs ?? [];
              if (!currentPreviousSlugs.includes(event.slug)) {
                updateData.previous_slugs = [
                  ...currentPreviousSlugs,
                  event.slug,
                ];
              }
            }

            if (recurrence.isRecurring && !isSeriesEvent) {
              const response = await fetch(`/api/events/${event.id}/recurrence`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  changes: updateData,
                  rrule: buildRRule(recurrence),
                  until: recurrence.endType === "date" ? recurrence.endDate : null,
                  count: recurrence.endType === "count" ? recurrence.endCount : null,
                }),
              });
              if (!response.ok) {
                const result = await response.json();
                setError(result.error ?? tErrors("unexpectedError"));
                return;
              }
              toast.success(tRecurrence("savedWithHistory"));
            } else {
              const { error: updateError } = await supabase
                .from("events")
                .update(updateData)
                .eq("id", event.id);
              if (updateError) {
                setError(updateError.message);
                return;
              }
            }

            // Sync the private details table with the secret toggle
            if (isSecret) {
              const privateError = await upsertPrivateDetails(event.id);
              if (privateError) {
                setError(privateError.message);
                return;
              }
            } else if (event.has_private_details) {
              await supabase
                .from("event_private_details")
                .delete()
                .eq("event_id", event.id);
            }

            if (translatableContentChanged) {
              triggerEventTranslation(
                event.id,
                title.trim(),
                normalizedDescription,
                changedTranslationFields,
              );
            } else {
              notifyEventIndexing(event.id);
            }

            // Navigate to new slug if changed, otherwise original
            const finalSlug = slugEditable && slug ? slug : event.slug;
            router.push(`/events/${finalSlug}`);
            router.refresh();
          }
        } else {
          // Create new event or series
          const finalSlug = getFinalSlug(title);

          // If recurring, create a series via API
          if (recurrence.isRecurring) {
            const rrule = buildRRule(recurrence);

            const response = await fetch("/api/series", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                slug: finalSlug,
                title,
                description: normalizedDescription,
                image_url: null,
                location_name: locationName || null,
                address: address || null,
                google_maps_url: googleMapsUrl || null,
                latitude,
                longitude,
                external_chat_url: externalChatUrl || null,
                additional_links: additionalLinks,
                contact_link_names: contactLinkNames,
                contact_link_images: contactLinkImages,
                is_online: isOnline,
                online_link: isOnline ? normalizedOnlineLink : null,
                title_position: "bottom",
                image_fit: imageFit,
                focal_point: focalPoint,
                capacity,
                price_type: priceType,
                ticket_tiers: ticketTiers.length > 0 ? ticketTiers : null,
                rrule,
                starts_at_time: time + ":00", // Convert "19:00" to "19:00:00"
                first_occurrence: date,
                rrule_until:
                  recurrence.endType === "date" && recurrence.endDate
                    ? new Date(recurrence.endDate).toISOString()
                    : null,
                rrule_count:
                  recurrence.endType === "count" ? recurrence.endCount : null,
                organizer_id: organizerId,
                venue_id: venueIdToSave || null,
                tribe_id: tribeId,
                ...(tribeId ? { tribe_visibility: tribeVisibility } : {}),
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              setError(errorData.error || "Failed to create recurring event");
              return;
            }

            const seriesData = await response.json();

            const seriesVenue = seriesData.first_event_id
              ? linkPublishedVenue(seriesData.first_event_id)
              : null;

            // Create sponsors for the first event in the series
            if (draftSponsors.length > 0 && seriesData.first_event_id) {
              await createSponsorsForEvent(
                seriesData.first_event_id,
                draftSponsors,
              );
            }

            // Upload the picked cover — the series API only accepts URLs, not files
            let seriesCoverUrl: string | null = null;
            if (seriesData.first_event_id) {
              try {
                seriesCoverUrl = await uploadImage(seriesData.first_event_id);
              } catch {
                console.error("Failed to upload series cover image");
              }
            }

            // Create materials for the first event in the series
            let firstMaterialImageUrl: string | null = null;
            if (draftMaterials.length > 0 && seriesData.first_event_id) {
              firstMaterialImageUrl = await createMaterialsForEvent(
                seriesData.first_event_id,
                draftMaterials,
              );
            }

            // Series cover: picked image, else first image material (flyer)
            const seriesCover = seriesCoverUrl ?? firstMaterialImageUrl;
            if (seriesCover) {
              await fetch(`/api/series/${seriesData.slug}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  image_url: seriesCover,
                  update_scope: "all",
                }),
              });
            }

            // Trigger AI processing for the first event (fire-and-forget)
            // (creator auto-RSVP happens in the DB via on_event_created_auto_rsvp)
            if (seriesData.first_event_id) {
              const seriesEventIds = seriesData.series?.id
                ? await getSeriesEventIds(seriesData.series.id, "all")
                : [seriesData.first_event_id];
              await importMusic(seriesEventIds);
              triggerEventTranslation(
                seriesEventIds,
                title.trim(),
                normalizedDescription,
              );
              triggerAIProcessing(seriesData.first_event_id);
              void fetch("/api/events/published", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id:seriesData.first_event_id})}).catch(() => {});
            }

            const seriesHref = `/series/${seriesData.slug}`;
            const linkedVenue = await seriesVenue;
            if (linkedVenue?.claimSlug && linkedVenue.eventSlug) {
              setCreatedEvent({
                id: seriesData.first_event_id,
                slug: linkedVenue.eventSlug,
                viewHref: seriesHref,
                venueClaimSlug: linkedVenue.claimSlug,
                title: title.trim(),
                description: normalizedDescription,
                startsAt,
                imageUrl: seriesCover,
              });
              setShowCelebration(true);
            } else {
              router.push(seriesHref);
            }
          } else {
            // Single event - direct insert
            const { data, error: insertError } = await supabase
              .from("events")
              .insert({
                slug: finalSlug,
                title: title.trim(),
                description: normalizedDescription,
                image_url: null,
                starts_at: startsAt,
                location_name: isSecret
                  ? publicLabel.trim() || null
                  : locationName || null,
                address: isSecret ? null : address || null,
                google_maps_url: isSecret ? null : googleMapsUrl || null,
                latitude: isSecret ? null : latitude,
                longitude: isSecret ? null : longitude,
                has_private_details: isSecret,
                external_chat_url: externalChatUrl || null,
                additional_links: additionalLinks,
                contact_link_names: contactLinkNames,
                contact_link_images: contactLinkImages,
                is_online: isOnline,
                online_link: isOnline ? normalizedOnlineLink : null,
                title_position: "bottom",
                image_fit: imageFit,
                focal_point: focalPoint,
                capacity,
                price_type: priceType,
                ticket_tiers: ticketTiers.length > 0 ? ticketTiers : null,
                created_by: userId,
                status: "published",
                ...(previousEventId && { linked_past_event_id: previousEventId }),
                source_locale: null,
                organizer_id: organizerId,
                venue_id: venueIdToSave || null,
                ai_tags: selectedTags.length > 0 ? selectedTags : [],
                tribe_id: tribeId,
                ...(tribeId ? { tribe_visibility: tribeVisibility } : {}),
              })
              .select()
              .single();

            if (insertError) {
              setError(insertError.message);
              return;
            }

            // Save the real location for secret events (RLS-gated table)
            if (isSecret) {
              const privateError = await upsertPrivateDetails(data.id);
              if (privateError) {
                setError(privateError.message);
                return;
              }
            }

            const venueLink = linkPublishedVenue(data.id);

            // Upload image if we have one (file, base64, or URL)
            let eventImageUrl: string | null = null;
            try {
              const finalImageUrl = await uploadImage(data.id);
              if (finalImageUrl) {
                await supabase
                  .from("events")
                  .update({ image_url: finalImageUrl })
                  .eq("id", data.id);
                eventImageUrl = finalImageUrl;
              }
            } catch {
              // Image upload failed but event was created - continue
              console.error("Failed to upload event image");
            }

            // Create sponsors for the new event
            if (draftSponsors.length > 0) {
              await createSponsorsForEvent(data.id, draftSponsors);
            }

            // Create materials for the new event
            if (draftMaterials.length > 0) {
              const firstMaterialImageUrl = await createMaterialsForEvent(
                data.id,
                draftMaterials,
              );
              // No cover picked? Default to the first image material (flyer)
              if (!eventImageUrl && firstMaterialImageUrl) {
                await supabase
                  .from("events")
                  .update({ image_url: firstMaterialImageUrl })
                  .eq("id", data.id);
                eventImageUrl = firstMaterialImageUrl;
              }
            }

            // Trigger AI processing in background (fire-and-forget)
            // (creator auto-RSVP happens in the DB via on_event_created_auto_rsvp)
            triggerEventTranslation(
              data.id,
              title.trim(),
              normalizedDescription,
            );
            triggerAIProcessing(data.id);
            void fetch("/api/events/published", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id:data.id})}).catch(() => {});
            pingSearchEngines(["/events/upcoming", "/"]);

            await importMusic([data.id]);

            // Show celebration modal instead of immediate redirect
            setCreatedEvent({
              id: data.id,
              slug: data.slug,
              title: title.trim(),
              description: normalizedDescription,
              startsAt: startsAt,
              imageUrl: eventImageUrl,
            });
            setShowCelebration(true);
            void venueLink.then((linked) => {
              const slug = linked?.claimSlug;
              if (slug) setCreatedEvent((current) => current && current.id === data.id
                ? { ...current, venueClaimSlug: slug }
                : current);
            });
          }
        }
      } catch (err) {
        console.error("Form submission error:", err);
        setError(
          err instanceof Error ? err.message : "An unexpected error occurred",
        );
      }
    });
  }

  const descriptionEditor = (
    <div className="space-y-2">
      <Label htmlFor="description">{t("eventDescription")}</Label>
      <AIEnhanceTextarea
        id="description"
        name="description"
        defaultValue={event?.description ?? copyDefaults?.description ?? initialIntake?.description ?? ""}
        rows={3}
        placeholder={t("descriptionPlaceholder")}
        aria-describedby="event-description-help"
        context="an event description for a local community event in Đà Lạt, Vietnam"
      />
      <p id="event-description-help" className="text-xs text-muted-foreground">{t("descriptionAutoHelp")}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className={isEditing ? undefined : "relative"}>
      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">{t("titleRequired")}</Label>
            <Input
              id="title"
              name="title"
              placeholder={t("titlePlaceholder")}
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
            />
          </div>

          {/* Date and time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="date">{t("dateRequired")}</Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={defaults.date}
                onChange={handleDateChange}
                min={!isEditing ? getTodayDateString() : undefined}
                required
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="time">{t("timeRequired")}</Label>
              <Input
                id="time"
                name="time"
                type="time"
                defaultValue={defaults.time}
                required={!!initialIntake}
              />
            </div>
          </div>

          {!isSeriesEvent && !secretAddress && (!event || (
            event.status === "published" && event.source_platform !== "activity-graph" &&
            !event.has_private_details && !event.activity_admin_suppressed_at && event.public_access !== "restricted" &&
            (!event.tribe_id || (event.tribe_visibility === "public" && (event.created_by === userId || hasRoleLevel(userRole, "admin"))))
          )) && (
            <RecurrencePicker
              selectedDate={selectedDate}
              value={recurrence}
              onChange={setRecurrence}
            />
          )}

          {/* Online link (when online event) */}
          {isOnline && (
            <div className="space-y-2">
              <Label htmlFor="online_link">{t("onlineLink")}</Label>
              <Input
                id="online_link"
                name="online_link"
                type="text"
                placeholder={t("onlineLinkPlaceholder")}
                value={onlineLink}
                onChange={(e) => setOnlineLink(e.target.value)}
                onBlur={(e) => setOnlineLink(normalizeUrl(e.target.value))}
              />
              <p className="text-xs text-muted-foreground">
                {t("onlineLinkHelp")}
              </p>
            </div>
          )}

          {/* Location - unified venue + address picker (hidden for online events) */}
          {!isOnline && (
            <LocationPicker
              addressAssistEnabled={!secretAddress}
              linkedVenueId={venueId}
              defaultValue={
                event?.location_name || initialPrivateDetails
                  ? {
                      type: event?.venue_id ? "venue" : "place",
                      venueId: event?.venue_id ?? undefined,
                      // Secret events: location_name is the public label; the
                      // real location comes from the private details row
                      name: event?.has_private_details
                        ? initialPrivateDetails?.address ||
                          event?.location_name ||
                          ""
                        : event?.location_name || "",
                      address:
                        event?.address ||
                        initialPrivateDetails?.address ||
                        "",
                      googleMapsUrl:
                        event?.google_maps_url ||
                        initialPrivateDetails?.google_maps_url ||
                        "",
                      latitude:
                        event?.latitude ??
                        initialPrivateDetails?.latitude ??
                        null,
                      longitude:
                        event?.longitude ??
                        initialPrivateDetails?.longitude ??
                        null,
                    }
                  : copyDefaults?.locationName
                    ? {
                        type: "place",
                        name: copyDefaults.locationName,
                        address: copyDefaults.address,
                        googleMapsUrl: copyDefaults.googleMapsUrl,
                        latitude: copyDefaults.latitude,
                        longitude: copyDefaults.longitude,
                      }
                    : initialIntake?.venue
                      ? { ...initialIntake.venue, type: "venue", venueId: initialIntake.venue.id }
                      : initialIntake && (initialIntake.locationName || initialIntake.address)
                      ? {
                          type: "place",
                          name: initialIntake.locationName || initialIntake.address,
                          address: initialIntake.address,
                          googleMapsUrl: "",
                          latitude: null,
                          longitude: null,
                        }
                      : null
              }
              defaultVenueId={event?.venue_id ?? initialIntake?.venue?.id}
              onLocationSelect={handleLocationSelect}
              onVenueIdChange={(id) => {
                if (!id) {
                  clearVenue();
                }
              }}
            />
          )}

          {initialIntake && descriptionEditor}
          {initialPoster && imageUrl === initialPoster.url && (
            <div className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <span className="min-w-0 break-words">{t("intake.coverAttached")}: {initialPoster.file.name}</span>
              <Button type="button" variant="ghost" onClick={() => handleImageChange(null)}>{t("intake.removePoster")}</Button>
            </div>
          )}

          <Collapsible open={advancedOpen} onOpenChange={changeAdvancedOpen} className="border-t">
            <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between py-2 text-sm font-medium hover:text-foreground [&[data-state=open]>svg]:rotate-180">
              <span className="flex items-center gap-2">
                <Settings className="size-4" aria-hidden="true" />
                {t("advancedSettings")}
              </span>
              <ChevronDown className="size-4 text-muted-foreground transition-transform" aria-hidden="true" />
            </CollapsibleTrigger>
            <CollapsibleContent forceMount className="space-y-6 pt-3 data-[state=closed]:hidden">
              {!initialIntake && descriptionEditor}

              <EventLinksInput primary={event?.external_chat_url} additional={event?.additional_links} names={event?.contact_link_names} images={event?.contact_link_images} copying={isCopying} />

              {/* Series Edit Scope (only shown when editing a series event) */}
              {isEditing && isSeriesEvent && (
                <div className="p-4 bg-muted/50 rounded-lg border space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Repeat className="w-4 h-4" />
                    {tSeries("editingSeriesEvent")}
                  </div>
                  <RadioGroup
                    value={seriesEditScope}
                    onValueChange={(value) =>
                      setSeriesEditScope(value as "this" | "future" | "all")
                    }
                  >
                    <div className="flex items-start gap-3">
                      <RadioGroupItem
                        value="this"
                        id="scope-this"
                        className="mt-1"
                      />
                      <div>
                        <Label
                          htmlFor="scope-this"
                          className="cursor-pointer font-medium"
                        >
                          {tSeries("editThisEventOnly")}
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {tSeries("editThisEventOnlyDescription")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <RadioGroupItem
                        value="future"
                        id="scope-future-events"
                        className="mt-1"
                      />
                      <div>
                        <Label
                          htmlFor="scope-future-events"
                          className="cursor-pointer font-medium"
                        >
                          {tSeries("editThisAndFutureEvents")}
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {tSeries("editThisAndFutureEventsDescription")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <RadioGroupItem
                        value="all"
                        id="scope-all-events"
                        className="mt-1"
                      />
                      <div>
                        <Label
                          htmlFor="scope-all-events"
                          className="cursor-pointer font-medium"
                        >
                          {tSeries("editAllEventsInSeries")}
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {tSeries("editAllEventsInSeriesDescription")}
                        </p>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {advancedVisited && (isEditing ? (
                <EventMediaUpload
                  eventId={event.id}
                  eventTitle={title}
                  currentMediaUrl={imageUrl}
                  onMediaChange={setImageUrl}
                />
              ) : (
                <FlyerBuilder
                  title={title}
                  onTitleChange={handleTitleChange}
                  imageUrl={imageUrl}
                  onImageChange={handleImageChange}
                  imageFit={imageFit}
                  onImageFitChange={setImageFit}
                  focalPoint={focalPoint}
                  onFocalPointChange={setFocalPoint}
                  showTitle={false}
                />
              ))}

              {/* Online event toggle */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="isOnline"
                    checked={isOnline}
                    onCheckedChange={(checked) => setIsOnline(!!checked)}
                  />
                  <Label htmlFor="isOnline" className="cursor-pointer">
                    {t("onlineEvent")}
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("onlineEventHelp")}
                </p>
              </div>

              {!isOnline && (
                <>
                  {/* Venue Linker - shows auto-suggestions and manual link option */}
                  <VenueLinker
                    venueId={venueId}
                    venueName={venueName}
                    latitude={locationLat}
                    longitude={locationLng}
                    onVenueChange={handleVenueLink}
                    disabled={isPending}
                  />

                  {/* Secret address (not for venues or recurring events) */}
                  {!venueId && !recurrence.isRecurring && !isSeriesEvent && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id="secretAddress"
                          checked={secretAddress}
                          onCheckedChange={(checked) => setSecretAddress(!!checked)}
                        />
                        <Label
                          htmlFor="secretAddress"
                          className="cursor-pointer flex items-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          {t("secretAddress")}
                        </Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t("secretAddressHelp")}
                      </p>
                      {secretAddress && (
                        <>
                          <div className="space-y-2">
                            <Label htmlFor="secret_public_label">
                              {t("secretAddressPublicLabel")}
                            </Label>
                            <Input
                              id="secret_public_label"
                              type="text"
                              value={publicLabel}
                              onChange={(e) => setPublicLabel(e.target.value)}
                              placeholder={t("secretAddressPublicLabelPlaceholder")}
                            />
                            <p className="text-xs text-muted-foreground">
                              {t("secretAddressPublicLabelHelp")}
                            </p>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="arrival_notes">
                              {t("secretAddressArrivalNotes")}
                            </Label>
                            <Textarea
                              id="arrival_notes"
                              value={arrivalNotes}
                              onChange={(e) => setArrivalNotes(e.target.value)}
                              placeholder={t(
                                "secretAddressArrivalNotesPlaceholder",
                              )}
                              rows={2}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Preselected tribe couldn't load / wasn't found — warn before a personal event gets created */}
              {!isEditing &&
                initialTribeSlug &&
                (tribesLoadState === "error" ||
                  (tribesLoadState === "ready" &&
                    !hostableTribes.some(
                      (tr) => tr.slug === initialTribeSlug,
                    ))) && (
                  <p className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-sm text-amber-600">
                    {t("tribesLoadFailed")}
                  </p>
                )}

              {/* Hosting as — tribe selector (new events, tribe leaders/admins only) */}
              {!isEditing && hostableTribes.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="hostingAs">{t("hostingAs")}</Label>
                  <Select
                    value={tribeId ?? "personal"}
                    onValueChange={handleHostingTribeChange}
                  >
                    <SelectTrigger id="hostingAs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">
                        {t("hostingPersonal")}
                      </SelectItem>
                      {hostableTribes.map((tr) => (
                        <SelectItem key={tr.id} value={tr.id}>
                          {tr.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {t("hostingAsHelp")}
                  </p>
                  {tribeId && (
                    <div className="space-y-2 pt-2">
                      <Label htmlFor="tribeVisibility">
                        {t("tribeVisibility")}
                      </Label>
                      <Select
                        value={tribeVisibility}
                        onValueChange={(v) =>
                          setTribeVisibility(v as TribeEventVisibility)
                        }
                      >
                        <SelectTrigger id="tribeVisibility">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">
                            {t("tribeVisibilityPublic")}
                          </SelectItem>
                          <SelectItem value="members_only">
                            {t("tribeVisibilityMembers")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        {t("tribeVisibilityHelp")}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Organizer (only show for moderators+ if organizers exist) */}
              {canSelectOrganizer && organizers.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="organizer">{t("organizer")}</Label>
                  <Select
                    value={organizerId ?? "none"}
                    onValueChange={(value) =>
                      setOrganizerId(value === "none" ? null : value)
                    }
                  >
                    <SelectTrigger id="organizer">
                      <SelectValue placeholder={t("selectOrganizer")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("noOrganizer")}</SelectItem>
                      {organizers.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {t("organizerHelp")}
                  </p>
                </div>
              )}

              {/* Sponsor Tier (admin only) */}
              {canSetSponsorTier && (
                <div className="space-y-2">
                  <Label htmlFor="sponsorTier">
                    {t("sponsorTier") || "Featured/Sponsored"}
                  </Label>
                  <Select
                    value={sponsorTier?.toString() ?? "none"}
                    onValueChange={(value) =>
                      setSponsorTier(value === "none" ? null : parseInt(value, 10))
                    }
                  >
                    <SelectTrigger id="sponsorTier">
                      <SelectValue
                        placeholder={t("selectSponsorTier") || "Select tier..."}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        {t("notSponsored") || "Not featured"}
                      </SelectItem>
                      <SelectItem value="1">
                        {t("sponsorTier1") || "Basic (Tier 1)"}
                      </SelectItem>
                      <SelectItem value="2">
                        {t("sponsorTier2") || "Premium (Tier 2)"}
                      </SelectItem>
                      <SelectItem value="3">
                        {t("sponsorTier3") || "Gold (Tier 3)"}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {t("sponsorTierHelp") ||
                      "Featured events appear first in feeds with a gold badge."}
                  </p>
                </div>
              )}

              {/* Admin: showcase a past event's moments until this one has its own */}
              {event && canSetSponsorTier && (
                <LinkedPastEventPicker
                  eventId={event.id}
                  initialLinkedEventId={event.linked_past_event_id ?? null}
                />
              )}

              {/* Capacity */}
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="hasCapacityLimit"
                    checked={hasCapacityLimit}
                    onCheckedChange={(checked) => setHasCapacityLimit(!!checked)}
                  />
                  <Label htmlFor="hasCapacityLimit" className="cursor-pointer">
                    {t("limitAttendees")}
                  </Label>
                  {hasCapacityLimit && (
                    <Input
                      id="capacity"
                      name="capacity"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      defaultValue={initialCapacity ?? ""}
                      className="w-24"
                    />
                  )}
                </div>
              </div>

              {/* Tickets & Pricing */}
              <TicketTierInput
                priceType={priceType}
                tiers={ticketTiers}
                onPriceTypeChange={setPriceType}
                onTiersChange={setTicketTiers}
              />

              {slugEditable && (
                    <div className="space-y-2">
                      <Label htmlFor="slug">{t("eventUrl")}</Label>
                      <div className="flex items-center gap-0">
                        <span className="text-sm text-muted-foreground bg-muted px-3 py-2 rounded-l-md border border-r-0 border-input">
                          {t("eventUrlPrefix")}
                        </span>
                        <Input
                          id="slug"
                          value={slug}
                          onChange={handleSlugChange}
                          onBlur={handleSlugBlur}
                          placeholder={t("urlPlaceholder")}
                          className="rounded-l-none"
                        />
                      </div>
                      {slugTouched && (
                        <p
                          className={`text-xs ${
                            slugStatus === "available"
                              ? "text-green-600"
                              : slugStatus === "taken"
                                ? "text-red-500"
                                : slugStatus === "invalid"
                                  ? "text-red-500"
                                  : slugStatus === "checking"
                                    ? "text-muted-foreground"
                                    : "text-muted-foreground"
                          }`}
                        >
                          {slugStatus === "checking" && t("checkingAvailability")}
                          {slugStatus === "available" && `✓ ${t("urlAvailable")}`}
                          {slugStatus === "taken" && `✗ ${t("urlTaken")}`}
                          {slugStatus === "invalid" && t("urlValidation")}
                        </p>
                      )}
                      {isEditing && slug !== event?.slug && (
                        <p className="text-xs text-amber-600">
                          ⚠ {t("urlChangeWarning")}
                        </p>
                      )}
                    </div>
              )}

              {/* Activity Tags */}
              <Collapsible className="pt-4 border-t">
                <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                  <span className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    {t("activityTags") || "Activity Type"}
                    {selectedTags.length > 0 && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-pill">
                        {selectedTags.length}
                      </span>
                    )}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    {t("activityTagsHelp") ||
                      "Select tags to help people find your event. AI will also auto-tag based on content."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        "sports",
                        "fitness",
                        "music",
                        "art",
                        "food",
                        "games",
                        "workshop",
                        "meetup",
                        "outdoor",
                      ] as EventTag[]
                    ).map((tag) => {
                      const config = TAG_CONFIG[tag];
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setSelectedTags(
                                selectedTags.filter((t) => t !== tag),
                              );
                            } else {
                              setSelectedTags([...selectedTags, tag]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-pill text-sm font-medium transition-all ${
                            isSelected
                              ? config.color
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {tTags(tag)}
                        </button>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Sponsors */}
              <Collapsible className="pt-4 border-t">
                <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                  <span>{t("sponsors") || "Sponsors"}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-4">
                  {isEditing && event ? (
                    <SponsorForm
                      eventId={event.id}
                      initialSponsors={initialSponsors}
                      onChange={() => {}}
                    />
                  ) : (
                    <SponsorForm
                      draftSponsors={draftSponsors}
                      onDraftChange={setDraftSponsors}
                    />
                  )}
                </CollapsibleContent>
              </Collapsible>

              {/* Materials */}
              <Collapsible className="pt-4 border-t">
                <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                  <span>{t("materials") || "Materials"}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-4">
                  {isEditing && event ? (
                    <EventMaterialsInput
                      eventId={event.id}
                      initialMaterials={initialMaterials}
                      onChange={() => {}}
                    />
                  ) : (
                    <EventMaterialsInput
                      draftMaterials={draftMaterials}
                      onDraftChange={setDraftMaterials}
                    />
                  )}
                </CollapsibleContent>
              </Collapsible>

              {/* Promo (only when editing) */}
              {isEditing && event && (
                <Collapsible className="pt-4 border-t">
                  <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      {t("promo") || "Promo"}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-4">
                    <PromoManager
                      eventId={event.id}
                      eventSlug={event.slug}
                      seriesId={event.series_id}
                      isSeriesEvent={isSeriesEvent}
                    />
                  </CollapsibleContent>
                </Collapsible>
              )}

              {advancedVisited && !isEditing && <PlaylistImportInput value={musicImport} onChange={setMusicImport} disabled={isPending} />}

              {/* Playlist (only when editing) */}
              {isEditing && event && (
                <Collapsible className="pt-4 border-t">
                  <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                    <span>{tPlaylist("title") || "Playlist"}</span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-4 space-y-6">
                    <PlaylistImportInput value={musicImport} onChange={setMusicImport}
                      eventId={event.id} disabled={isPending} onImported={() => router.refresh()} />
                    <PlaylistInput
                      key={`${initialPlaylistId}-${initialPlaylistTracks.map(track => track.id).join(",")}`}
                      eventId={event.id}
                      initialPlaylistId={initialPlaylistId}
                      initialTracks={initialPlaylistTracks}
                    />
                  </CollapsibleContent>
                </Collapsible>
              )}

              {/* Settings (only when editing) */}
              {isEditing && event && (
                <Collapsible className="pt-4 border-t">
                  <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium hover:text-foreground transition-colors [&[data-state=open]>svg]:rotate-180">
                    <span className="flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      {t("settings") || "Settings"}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-4">
                    <EventSettingsForm
                      eventId={event.id}
                      eventSlug={event.slug}
                      eventTitle={title}
                      eventDescription={event.description}
                      startsAt={event.starts_at}
                      endsAt={event.ends_at}
                      initialSettings={initialSettings ?? null}
                      pendingCount={pendingMomentsCount}
                    />
                  </CollapsibleContent>
                </Collapsible>
              )}

            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      <div className={isEditing
        ? "p-4"
        : "sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background py-2 lg:bottom-0"}>
        {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
        <Button
          type="submit"
          disabled={isPending || !!createdEvent || (!isEditing && !!initialTribeSlug && tribesLoadState === "loading")}
          className="w-full min-h-11"
        >
          {isPending
            ? isEditing ? t("saving") : recurrence.isRecurring ? t("creatingSeries") : t("creating")
            : isEditing ? t("saveChanges") : recurrence.isRecurring ? t("createRecurringEvent") : t("intake.publish")}
        </Button>
      </div>

      {/* Post-creation celebration modal */}
      {createdEvent && (
        <PostCreationCelebration
          isOpen={showCelebration}
          onClose={() => setShowCelebration(false)}
          eventSlug={createdEvent.slug}
          viewHref={createdEvent.viewHref}
          venueClaimSlug={createdEvent.venueClaimSlug}
          eventTitle={createdEvent.title}
          eventDescription={createdEvent.description}
          startsAt={createdEvent.startsAt}
        />
      )}
    </form>
  );
}
