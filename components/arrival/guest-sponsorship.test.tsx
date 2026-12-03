vi.mock("@/components/practice/event-practice", () => ({ EventPractice: () => <div>Practice game</div> }));
vi.mock("@/lib/hooks/use-viewer", () => ({ useViewer: () => ({ isGodMode: false }) }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuestArrival } from "./guest-arrival";
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string, args?: {name?:string}) => `${key}${args?.name ? ` ${args.name}` : ""}` }));
vi.mock("@/lib/hooks/use-viewer", () => ({ useViewer: () => ({ profile: null }) }));
vi.mock("@/lib/i18n/routing", () => ({ Link: ({ children, ...props }: React.ComponentProps<"a">) => <a {...props}>{children}</a> }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("lets an anonymous walk-in order normally without claiming an RSVP-only sponsored drink", async () => {
  const itemId="11111111-1111-4111-8111-111111111111";
  const context={event:{id:"event",slug:"exchange",title:"Exchange",venueName:"Cafe",startsAt:"2026-10-28T11:00:00Z",isOpen:true,orderingEnabled:true,sponsorship:{sponsorName:"EZViet",eligibleItemIds:[itemId]}},profile:null,rsvpStatus:null,receipt:null,access:{canWelcome:false,canOrder:false,canManage:false},menu:[{id:"section",slug:"drinks",title:"Drinks",note:null,items:[{id:itemId,name:"Coffee",description:null,price_vnd:45000,tags:[],image_url:null,is_sold_out:false}]}]};
  let payload: Record<string,unknown> | undefined;
  vi.stubGlobal("fetch",vi.fn(async (_url:string,init?:RequestInit)=>{if(init?.method==="POST"){payload=JSON.parse(init.body as string);return {ok:false,json:async()=>({code:"unavailable"})};}return {ok:true,json:async()=>context};}));
  render(<GuestArrival slug="exchange" />);
  fireEvent.change(await screen.findByLabelText("nickname"),{target:{value:"Guest"}});
  fireEvent.click(screen.getByRole("button",{name:"English"}));
  fireEvent.click(screen.getByText("registration.chooseFromMenu"));
  fireEvent.click(screen.getByRole("button",{name:"add Coffee"}));
  fireEvent.click(screen.getByRole("button",{name:"checkInAndOrder"}));
  await screen.findByRole("alert");
  expect(payload?.items).toEqual([{item_id:itemId,qty:1}]);
  expect(payload).not.toHaveProperty("sponsoredItemId");
});

const ganeyaSlug = "sushi-language-exchange-ganeya-2026-12-03";
const carrotId = "9057810c-8ee0-e456-c2c8-92cd8ba29ba4";
const doorContext = {
  viewerId: "guest", profile: { name: "Guest" }, rsvpStatus: "going",
  event: { id: "event", slug: ganeyaSlug, title: "Ganeya", venueName: "Ganeya", startsAt: "2026-12-03T11:00:00Z", isOpen: true, orderingEnabled: true, sponsorship: { sponsorName: "Dalat", eligibleItemIds: [carrotId] } },
  sponsorEligibility: { eligible: true, position: 1, limit: 20, claimed: false },
  receipt: { participant: { id: "participant", user_id: "guest", nickname: "Guest" }, order: null },
  access: { canWelcome: false, canOrder: false, canManage: false },
  menu: [{ id: "section", slug: "drinks", title: "Drinks", note: null, items: [{ id: carrotId, name: "Carrot juice", description: null, price_vnd: 40000, tags: [], image_url: null, is_sold_out: false }] }],
};
it("recovers missing orders after check-in without submitting another arrival", async () => {
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => ({
    ok: true, json: async () => url.endsWith("/reserve") ? { order: { id: "order", status: "pending", items: [{ menu_item_id: carrotId, name_snapshot: "Carrot juice", qty: 1, unit_price_vnd: 40000 }], total_vnd: 40000, sponsored_vnd: 40000, guest_due_vnd: 0, sponsor_item_id: carrotId } } : url.includes("/languages") ? { preferences: null } : doorContext,
  }));
  vi.stubGlobal("fetch", fetcher);
  render(<GuestArrival slug={ganeyaSlug} />);
  fireEvent.change(await screen.findByRole("combobox"), { target: { value: carrotId } });
  fireEvent.click(screen.getByRole("button", { name: "registration.reserve" }));
  expect(await screen.findByText("1 × Carrot juice")).toBeVisible();
  expect(screen.getByText("Practice game")).toBeVisible();
  const calls = fetcher.mock.calls.filter(([, init]) => init?.method === "POST");
  expect(calls).toHaveLength(1);
  expect(calls[0][0]).toMatch(/\/reserve$/);
  expect(JSON.parse(calls[0][1]!.body as string)).toMatchObject({ sponsoredItemId: carrotId, items: [{ item_id: carrotId, qty: 1 }] });
});
it("does not prompt a guest who already has a saved order and sponsored drink", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes("/languages") ? { preferences: null } : { ...doorContext, receipt: { ...doorContext.receipt, order: { id: "order", status: "pending", items: [], total_vnd: 40000, sponsored_vnd: 40000, guest_due_vnd: 0, sponsor_item_id: carrotId } } } })));
  render(<GuestArrival slug={ganeyaSlug} />);
  expect(await screen.findByText("checkedIn")).toBeVisible();
  expect(screen.queryByRole("combobox")).toBeNull();
});

it("preserves a saved food preorder when recovering the missing free drink", async () => {
  const prior = { id: "order", status: "pending", items: [{ menu_item_id: "combo", name_snapshot: "Sushi", qty: 1, unit_price_vnd: 50000 }], total_vnd: 50000, paid_at: null, sponsor_item_id: null };
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => ({
    ok: true, json: async () => url.endsWith("/reserve") ? { order: { ...prior, sponsor_item_id: carrotId, total_vnd: 90000, sponsored_vnd: 40000 } } : url.includes("/languages") ? { preferences: null } : { ...doorContext, receipt: { ...doorContext.receipt, order: prior } },
  }));
  vi.stubGlobal("fetch", fetcher);
  render(<GuestArrival slug={ganeyaSlug} />);
  fireEvent.change(await screen.findByRole("combobox"), { target: { value: carrotId } });
  fireEvent.click(screen.getByRole("button", { name: "registration.reserve" }));
  expect(await screen.findByText("1 × Sushi")).toBeVisible();
  const call = fetcher.mock.calls.find(([url]) => url.endsWith("/reserve"));
  expect(JSON.parse(call![1]!.body as string)).toMatchObject({ addItems: true, sponsoredItemId: carrotId, items: [{ item_id: carrotId, qty: 1 }] });
});
