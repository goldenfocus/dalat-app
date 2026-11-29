import { describe, expect, it } from "vitest";
import { cloudflareLoader, optimizedImageUrl } from "./image-cdn";
import { heroImageSources } from "./events/hero-image";

const source = "https://cdn.dalat.app/event-materials/event/hero.png";

describe("image delivery", () => {
  it("negotiates compression and enables same-zone recovery for every responsive hero candidate", () => {
    const sources = heroImageSources(source);
    expect(sources.src).toContain("format=auto");
    expect(sources.src).toContain("onerror=redirect");
    for (const candidate of sources.srcSet!.split(/, (?=\/)/)) {
      expect(candidate).toContain("format=auto");
      expect(candidate).toContain("onerror=redirect");
    }
  });
  it("uses the same recovery in the Next image loader", () => {
    expect(cloudflareLoader({ src: source, width: 640 })).toContain("onerror=redirect");
  });
  it("preserves direct and already optimized sources", () => {
    const external = "https://example.com/event.jpg";
    expect(optimizedImageUrl(external, { width: 640 })).toBe(external);
    const optimized = optimizedImageUrl(source, { width: 640 })!;
    expect(optimizedImageUrl(optimized)).toBe(optimized);
    expect(optimizedImageUrl(source, { width: 640, format: "original" })).not.toContain("format=");
  });
  it("resizes an organizer-hosted hero at the edge, without a redirect the edge cannot honor", () => {
    const external = "https://example.com/event.jpg?v=2";
    const sources = heroImageSources(external);
    expect(sources.src).toBe(`/cdn-cgi/image/width=1080,quality=70,format=auto,metadata=none/${external}`);
    expect(sources.srcSet).toContain(`/${external} 480w`);
    expect(sources.srcSet).not.toContain("onerror=redirect");
  });
  it("resizes this site's own files on request and lets the edge fall back to them", () => {
    const photo = "/api/rentals/photos/owner/photo.webp";
    expect(optimizedImageUrl(photo, { width: 480 })).toBe(photo);
    expect(optimizedImageUrl(photo, { width: 480, anyOrigin: true }))
      .toBe("/cdn-cgi/image/width=480,format=auto,metadata=none,onerror=redirect/api/rentals/photos/owner/photo.webp");
    expect(optimizedImageUrl("https://dalat.app/media/venue/room.webp", { width: 480, anyOrigin: true }))
      .toContain("onerror=redirect/https://dalat.app/media/venue/room.webp");
  });
  it("never rewrites sources the edge cannot fetch", () => {
    for (const local of ["data:image/png;base64,AAAA", "blob:https://dalat.app/1", "//example.com/a.jpg"]) {
      expect(optimizedImageUrl(local, { width: 480, anyOrigin: true })).toBe(local);
    }
    const stream = "https://customer-x.cloudflarestream.com/id/thumbnails/thumbnail.jpg";
    expect(optimizedImageUrl(stream, { width: 480, anyOrigin: true })).toBe(stream);
  });
  it("does not request same-zone redirects for legacy cross-zone storage", () => {
    expect(optimizedImageUrl("https://example.supabase.co/storage/v1/object/public/event.jpg", { width: 640 }))
      .not.toContain("onerror=redirect");
  });
});
