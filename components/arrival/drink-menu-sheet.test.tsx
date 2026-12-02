vi.mock("@/lib/hooks/use-viewer", () => ({ useViewer: () => ({ isGodMode: false }) }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { DrinkMenuSheet, reservationQuantities } from "./drink-menu-sheet";
import type { ArrivalContext } from "@/lib/arrival/types";
import { GANEYA_LAUNCH_EVENT_SLUG } from "@/lib/arrival/ganeya-offer";
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string) => key }));
const coffee = { id: "coffee", name: "Coffee", description: null, price_vnd: 45000, tags: [], image_url: null, is_sold_out: false };
const cake = { ...coffee, id: "cake", name: "Cake" };
const context: ArrivalContext = { event: { id: "e", slug: "exchange", title: "Exchange", startsAt: "2026-10-28T11:00:00Z", venueName: "Cafe", orderingEnabled: true, isOpen: true, sponsorship: { sponsorName: "EZViet", eligibleItemIds: [coffee.id], rsvpLimit: 100 } }, sponsorEligibility: { eligible: true, position: 100, limit: 100, claimed: false }, menu: [{ id: "s", title: "Menu", slug: "menu", note: null, items: [coffee, cake] }], profile: { name: "Guest" }, access: { canManage: false, canOrder: false, canWelcome: false }, receipt: null };
afterEach(cleanup);
it("offers only eligible beverages, while keeping the venue option available", () => {
  const onSelect = vi.fn(); const onLater = vi.fn();
  render(<DrinkMenuSheet context={context} open onLater={onLater} busy={false} failed={false} quantities={{}} onChange={vi.fn()} selected={null} onSelect={onSelect} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.getByText("complimentary")).toBeTruthy();
  expect(screen.getByText("paid")).toBeTruthy();
  expect(screen.getByText("Cake")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Coffee" }));
  expect(onSelect).toHaveBeenCalledWith("coffee");
  fireEvent.click(screen.getByRole("button", { name: "chooseAtVenue" }));
  expect(onLater).toHaveBeenCalledTimes(1);
});
it("adds exactly one complimentary unit alongside paid extras", () => {
  const extras = { coffee: 2, cake: 1 };
  expect(reservationQuantities(extras, "coffee")).toEqual({ coffee: 3, cake: 1 });
  expect(extras).toEqual({ coffee: 2, cake: 1 });
  expect(reservationQuantities(extras, null)).toEqual(extras);
});

it("adds a paid item without options from a single tap in its row", () => {
  const onReserve = vi.fn();
  function Menu() {
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    return <DrinkMenuSheet context={context} open onLater={vi.fn()} busy={false} failed={false}
      quantities={quantities} onChange={setQuantities} selected={null} onSelect={vi.fn()}
      note="" onNoteChange={vi.fn()} onReserve={onReserve} />;
  }

  render(<Menu />);
  const reserve = screen.getByRole("button", { name: "reserve" });
  expect(reserve).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "add" }));
  expect(screen.getByRole("status", { name: "quantity" })).toHaveTextContent("1");
  expect(screen.getByText("youPay").nextElementSibling).toHaveTextContent("45,000");
  fireEvent.click(reserve);
  expect(onReserve).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole("button", { name: "remove" }));
  expect(screen.queryByRole("status", { name: "quantity" })).toBeNull();
  expect(reserve).toBeDisabled();
});

it("never offers sponsorship to an ineligible guest", () => {
  render(<DrinkMenuSheet context={{ ...context, sponsorEligibility: { eligible: false, claimed: true, position: 101, limit: 100 } }} open onLater={vi.fn()} busy={false} failed={false} quantities={{}} onChange={vi.fn()} selected={null} onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  expect(screen.queryByText("complimentary")).toBeNull();
  expect(screen.queryByText("free")).toBeNull();
  expect(screen.getByText("paid")).toBeTruthy();
});
it("keeps Ganeya's in-venue free offer separate when no in-app sponsorship is configured", () => {
  const noCampaign = { ...context, event: { ...context.event, slug: GANEYA_LAUNCH_EVENT_SLUG, sponsorship: null }, sponsorEligibility: undefined };
  const onReserve = vi.fn();
  render(<DrinkMenuSheet context={noCampaign} open onLater={vi.fn()} busy={false} failed={false} quantities={{}} onChange={vi.fn()} selected={null} onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={onReserve} />);
  expect(screen.getByText("ganeyaFreeSetAtVenue")).toBeVisible();
  expect(screen.getByRole("heading", { name: "ganeyaOptionalPreorder" })).toBeVisible();
  expect(screen.getByRole("button", { name: "ganeyaSkipPreorder" })).toBeVisible();
  expect(screen.getAllByRole("button", { name: "add" })).toHaveLength(2);
  expect(screen.getByRole("button", { name: "reserve" })).toBeDisabled();
  expect(onReserve).not.toHaveBeenCalled();
});

it("does not list a configured Ganeya sponsored set as a paid extra for an ineligible guest", () => {
  const ineligible = { ...context, event: { ...context.event, slug: GANEYA_LAUNCH_EVENT_SLUG }, sponsorEligibility: { eligible: false, position: 21, limit: 20, claimed: false } };
  render(<DrinkMenuSheet context={ineligible} open onLater={vi.fn()} busy={false} failed={false} quantities={{}} onChange={vi.fn()} selected={null} onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  expect(screen.queryByText("Coffee")).toBeNull();
  expect(screen.getByText("Cake")).toBeVisible();
  expect(screen.getAllByRole("button", { name: "add" })).toHaveLength(1);
});
it("shows paid extras separately from the free selection", () => {
  render(<DrinkMenuSheet context={context} open onLater={vi.fn()} busy={false} failed={false} quantities={{ cake: 1 }} onChange={vi.fn()} selected="coffee" onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Coffee" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("youPay").nextElementSibling?.textContent).toContain("45,000");
});
it("keeps paid extras visible when the complimentary choice changes", () => {
  const other = { ...coffee, id: "tea", name: "Tea" };
  const both = { ...context, event: { ...context.event, sponsorship: { ...context.event.sponsorship!, eligibleItemIds: [coffee.id, other.id] } }, menu: [{ ...context.menu[0], items: [coffee, cake, other] }] };
  render(<DrinkMenuSheet context={both} open onLater={vi.fn()} busy={false} failed={false} quantities={{ coffee: 1 }} onChange={vi.fn()} selected="tea" onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  expect(screen.getAllByText("Coffee")).toHaveLength(2);
  expect(screen.getByLabelText("noteLabel")).toBeTruthy();
});

it.each([1, 20, 21, null])("shows the pinned free set only for a qualifying Ganeya RSVP at position %s", position => {
  const launch = {
    ...context,
    event: { ...context.event, slug: GANEYA_LAUNCH_EVENT_SLUG, sponsorship: null },
    rsvpStatus: "going",
    sponsorEligibility: { eligible: false, position, limit: null, claimed: false },
  };
  const onLater = vi.fn();
  render(<DrinkMenuSheet context={launch} open onLater={onLater} busy={false} failed={false}
    quantities={{ cake: 1 }} onChange={vi.fn()} selected={null} onSelect={vi.fn()}
    note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  const freeSet = screen.queryByText("ganeyaYourFreeSet");
  if (position !== null && position <= 20) {
    expect(freeSet?.nextElementSibling).toHaveTextContent("0");
    expect(screen.getByText("ganeyaClaimAtVenue")).toBeVisible();
  } else {
    expect(freeSet).toBeNull();
  }
  expect(screen.getByText("ganeyaPaidExtrasDue").nextElementSibling).toHaveTextContent("45,000");
  fireEvent.click(screen.getByRole("button", { name: "ganeyaSkipPreorder" }));
  expect(onLater).toHaveBeenCalledOnce();
});

it("enlarges and zooms a menu photo without adding an item", () => {
  const onChange = vi.fn();
  const photo = { ...cake, image_url: "https://cdn.dalat.app/cake.webp" };
  render(<DrinkMenuSheet context={{ ...context, menu: [{ ...context.menu[0], items: [photo] }] }}
    open onLater={vi.fn()} busy={false} failed={false} quantities={{}} onChange={onChange}
    selected={null} onSelect={vi.fn()} note="" onNoteChange={vi.fn()} onReserve={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "viewItemPhoto" }));
  expect(screen.getByRole("dialog", { name: "Cake" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Cake" })).toHaveAttribute("src", photo.image_url);
  const zoom = screen.getByRole("button", { name: "zoomItemPhoto" });
  fireEvent.click(zoom);
  expect(zoom).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "close" }));
  expect(screen.queryByRole("dialog", { name: "Cake" })).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
});
