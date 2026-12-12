import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteSavedRental, publishSavedRental, withdrawRental } from "./actions";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
  redirect: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }));
vi.mock("@/lib/i18n/routing", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/seo/indexnow-rentals", () => ({ notifyRentalSearch: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "owner" } } }) },
    rpc: mocks.rpc,
    from: mocks.from,
  }),
}));

const id = "21bbc0ab-db7d-4743-9e4e-d4e037c6c7c3";
describe("rental listing controls", () => {
  beforeEach(() => { vi.resetAllMocks(); });

  it("rejects publication without a property confirmation before writing", async () => {
    const form = new FormData();
    form.set("listing", id);
    form.set("status", "published");
    await publishSavedRental(form);
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith({ href: "/rentals/listing/" + id + "?error=1", locale: "en" });
  });

  it("keeps the listing when the owner has an active viewing", async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: async () => ({ data: { slug: "villa" } }),
    };
    mocks.from.mockReturnValue(query);
    mocks.rpc.mockResolvedValue({ data: "active" });
    expect(await deleteSavedRental(id)).toBe("active");
    expect(query.eq).toHaveBeenCalledWith("host_id", "owner");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each([null, "villa"])("handles an admin withdrawal result of %s", async slug => {
    mocks.rpc.mockResolvedValue({ data: slug });
    await withdrawRental(id);
    expect(mocks.rpc).toHaveBeenCalledWith("rental_admin_unpublish", { listing: id });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: slug ? "/rentals" : "/rentals/listing/" + id + "?error=1",
      locale: "en",
    });
    expect(mocks.revalidate.mock.calls.length > 0).toBe(Boolean(slug));
  });
});
