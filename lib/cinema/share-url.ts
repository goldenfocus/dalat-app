/** Preserve the album URL state while opening cinema directly for the recipient. */
export function cinemaShareUrl(href: string, locale: string, eventSlug: string): string {
  const url = new URL(href);
  url.pathname = `${locale === "en" ? "" : `/${locale}`}/events/${eventSlug}/moments`;
  url.searchParams.set("view", "cinema");
  return url.href;
}
