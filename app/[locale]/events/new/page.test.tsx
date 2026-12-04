import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import NewEventPage from "./page";

const mock = vi.hoisted(() => ({
  user: vi.fn(), from: vi.fn(), profile: vi.fn(), source: vi.fn(), sponsors: vi.fn(), redirect: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  setRequestLocale: vi.fn(),
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/navigation", () => ({ redirect: mock.redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mock.user }, from: mock.from }),
}));
vi.mock("@/components/events/event-form", () => ({
  EventForm: ({ copyFromEvent }: { copyFromEvent?: { title: string } }) => <div data-form="existing">{copyFromEvent?.title}</div>,
}));
vi.mock("@/components/events/event-intake", () => ({ EventIntake: () => <div data-form="intake" /> }));

beforeEach(() => {
  vi.resetAllMocks();
  mock.user.mockResolvedValue({ data: { user: { id: "host" } } });
  mock.profile.mockResolvedValue({ data: { username: "organizer", display_name: "Organizer" } });
  mock.source.mockResolvedValue({ data: { title: "Original event", id: "old" } });
  mock.sponsors.mockResolvedValue({ data: [] });
  mock.from.mockImplementation((table) => ({ select: () => ({ eq: () => ({
    single: table === "profiles" ? mock.profile : mock.source, order: mock.sponsors,
  }) }) }));
});

it("offers intake for a new event and keeps a copied event in the existing form", async () => {
  const params = Promise.resolve({ locale: "en" as const });
  const fresh = renderToStaticMarkup(await NewEventPage({ params, searchParams: Promise.resolve({}) }));
  expect(fresh).toContain('data-form="intake"');
  const copy = renderToStaticMarkup(await NewEventPage({ params, searchParams: Promise.resolve({ copyFrom: "old" }) }));
  expect(copy).toContain('data-form="existing"');
  expect(copy).not.toContain('data-form="intake"');
  expect(copy).toContain("Original event");
});
