import {describe,it,expect} from "vitest";
import {flyerSource} from "./automatic-flyer";
import {toCardEvent} from "./card-event";
import type {CardEvent} from "@/lib/types";
const generated = "https://cdn.dalat.app/event-media/ai-fallback/example.png";
describe("automatic flyers",() => {
  it("projects a generated fallback without exposing private moment URLs",() => {
    const event = {image_url:null, fallback_image_url:generated} as unknown as CardEvent;
    expect(toCardEvent(event).image_url).toBe(generated);
    expect(toCardEvent({...event,fallback_image_url:"https://example.org/private.jpg"}).image_url).toBeNull();
    expect(toCardEvent({...event,image_url:"organizer.jpg"}).image_url).toBe("organizer.jpg");
  });
  it("links only AI fallback media to a localized portrait flyer",() => {
    expect(flyerSource(generated,"langbiang-hike","vi")).toBe("/vi/events/langbiang-hike/flyer.png");
    expect(flyerSource("organizer.jpg","hike","vi")).toBe("organizer.jpg");
  });
});
