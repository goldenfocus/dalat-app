import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VenueCard } from "./venue-card";
import type { VenueListItem } from "@/lib/types";

vi.mock("next-intl", () => ({
  useFormatter: () => ({ number: (value: number) => value.toFixed(1) }),
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/i18n/routing", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const venue: VenueListItem = {
  id: "venue-1",
  slug: "phobendoi",
  name: "PHỐ BÊN ĐỒI",
  venue_type: "community_center",
  logo_url: null,
  cover_photo_url: null,
  address: "Đà Lạt",
  is_verified: true,
  price_range: null,
  tags: [],
  operating_hours: null,
  upcoming_event_count: 0,
  has_happening_now: false,
};

describe("VenueCard", () => {
  it("labels each displayed rating with its source", () => {
    const { rerender } = render(<VenueCard venue={{ ...venue, google_rating: 4.3 }} />);
    expect(screen.getByText("4.3")).toBeInTheDocument();
    expect(screen.getByText("Google")).toBeInTheDocument();

    rerender(<VenueCard venue={{ ...venue, google_rating: 4.3, community_rating: {
      venue_id: venue.id, average: 4.8, rating_count: 2,
    } }} />);
    expect(screen.getByText("4.8")).toBeInTheDocument();
    expect(screen.getByText("Dalat.app")).toBeInTheDocument();
    expect(screen.queryByText("Google")).not.toBeInTheDocument();
  });

  it("renders the official venue name unchanged", () => {
    render(<VenueCard venue={venue} />);

    expect(
      screen.getByRole("heading", { name: "PHỐ BÊN ĐỒI" })
    ).toBeInTheDocument();
    expect(screen.queryByText("HILLSIDE STREET")).not.toBeInTheDocument();
  });
});
