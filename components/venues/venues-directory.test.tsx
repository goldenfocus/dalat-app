import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VenuesDirectory } from "./venues-directory";
import type { VenueListItem, VenueType } from "@/lib/types";

const nav = vi.hoisted(() => ({ query: "", push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  usePathname: () => "/venues",
  useRouter: () => ({ push: nav.push }),
}));

vi.mock("next-intl", () => ({
  useFormatter: () => ({ number: String }),
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));

vi.mock("@/components/venues/venue-type-filter", () => ({
  VenueTypeFilter: () => <div data-testid="venue-type-filter" />,
}));

vi.mock("@/components/venues/venue-card", () => ({
  VenueCard: ({ venue }: { venue: VenueListItem }) => <div>{venue.name}</div>,
}));

function venue(id: string, name: string, slug: string): VenueListItem {
  return {
    id,
    slug,
    name,
    venue_type: "community_center",
    logo_url: null,
    cover_photo_url: null,
    address: "Đà Lạt",
    is_verified: false,
    price_range: null,
    tags: [],
    operating_hours: null,
    upcoming_event_count: 0,
    has_happening_now: false,
  };
}

const venues = [
  venue("1", "PHỐ BÊN ĐỒI", "phobendoi"),
  venue("2", "ThomWork Coworking", "thomwork-coworking"),
];

describe("VenuesDirectory search", () => {
  it("finds the canonical Vietnamese name from an unaccented query", () => {
    render(
      <VenuesDirectory
        venues={venues}
        typeCounts={{ community_center: 2 } as Record<VenueType, number>}
      />
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Pho Ben Doi" },
    });

    expect(screen.getByText("PHỐ BÊN ĐỒI")).toBeInTheDocument();
    expect(screen.queryByText("ThomWork Coworking")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("venues.searchResults");
  });

  it("offers a truthful clear-search action when there are no matches", () => {
    render(
      <VenuesDirectory
        venues={venues}
        typeCounts={{ community_center: 2 } as Record<VenueType, number>}
      />
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Hillside Street" },
    });

    expect(screen.getByText("venues.noVenues")).toBeInTheDocument();
    const clearButtons = screen.getAllByRole("button", {
      name: "home.search.clearSearch",
    });
    fireEvent.click(clearButtons[0]);

    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByText("PHỐ BÊN ĐỒI")).toBeInTheDocument();
    expect(screen.getByText("ThomWork Coworking")).toBeInTheDocument();
  });
});

describe("Venue ratings filter", () => {
  it("combines the minimum rating with venue type and search", () => {
    nav.query = "type=community_center&stars=4.5";
    try {
      render(<VenuesDirectory
        venues={[
          { ...venues[0], google_rating: 4.6 },
          { ...venues[1], google_rating: 4.9, community_rating: { venue_id: "2", average: 4.2, rating_count: 3 } },
          { ...venue("3", "Other venue", "other-venue"), venue_type: "restaurant", google_rating: 4.8 },
          venue("4", "Unrated venue", "unrated-venue"),
        ]}
        typeCounts={{ community_center: 3, restaurant: 1 } as Record<VenueType, number>}
      />);

      expect(screen.getByText("PHỐ BÊN ĐỒI")).toBeInTheDocument();
      expect(screen.queryByText("ThomWork Coworking")).not.toBeInTheDocument();
      expect(screen.queryByText("Other venue")).not.toBeInTheDocument();
      expect(screen.queryByText("Unrated venue")).not.toBeInTheDocument();

      fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ThomWork" } });
      expect(screen.queryByText("PHỐ BÊN ĐỒI")).not.toBeInTheDocument();

      fireEvent.change(screen.getByRole("combobox"), { target: { value: "" } });
      expect(nav.push).toHaveBeenCalledWith("/venues?type=community_center", { scroll: false });
    } finally {
      nav.query = "";
    }
  });
});
