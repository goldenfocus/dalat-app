export function automaticCover(url?: string | null) {
  return !!url?.startsWith("https://cdn.dalat.app/event-media/ai-fallback/");
}

/** Only automatic illustrations become flyers. Keep organizer artwork intact. */
export function flyerSource(url: string | null, slug: string, locale: string) {
  return automaticCover(url) ? `/${encodeURIComponent(locale)}/events/${encodeURIComponent(slug)}/flyer.png` : url;
}
