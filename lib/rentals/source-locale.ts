import { inferSourceLocale } from "@/lib/import/source-locale";
import type { Locale } from "@/lib/i18n/routing";

export function rentalSourceLocale(title: string, description: string, fallback: Locale) {
  const prose = (description.trim() || title).normalize("NFC");
  const detected = inferSourceLocale(prose);
  // A local address or landmark alone is weak evidence for Vietnamese.
  if (detected === "vi" && fallback !== "vi") {
    const words = prose.split(/\s+/);
    const distinctive = words.filter(word => inferSourceLocale(word) === "vi");
    if (distinctive.length < 2 || distinctive.length / words.length < 0.15) return fallback;
  }
  return detected ?? fallback;
}
