// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Hint = typeof import("./session-hint");
type Client = Parameters<Hint["announceBrowserClient"]>[0];

let hint: Hint;
const withCookie = (cookie: string) => vi.stubGlobal("document", { cookie });

beforeEach(async () => {
  vi.resetModules();
  hint = await import("./session-hint");
});
afterEach(() => vi.unstubAllGlobals());

describe("session hint", () => {
  it("knows a guest from the cookie jar alone", () => {
    for (const cookie of ["", "NEXT_LOCALE=en", "deovia_signed_out=1; _rc=1", "xsb-ref-auth-token=1"]) {
      withCookie(cookie);
      expect(hint.hasSessionCookie()).toBe(false);
    }
  });

  it("recognises a session cookie, chunked or not", () => {
    for (const cookie of [
      "sb-ref-auth-token=base64-abc",
      "NEXT_LOCALE=vi; sb-ref-auth-token.0=base64-abc; sb-ref-auth-token.1=def",
    ]) {
      withCookie(cookie);
      expect(hint.hasSessionCookie()).toBe(true);
    }
  });

  it("is false on the server", () => {
    expect(hint.hasSessionCookie()).toBe(false);
  });

  it("marks the visitor on <html> from the inline bootstrap", () => {
    const mark = (cookie: string) => {
      const document = { cookie, documentElement: { dataset: {} as Record<string, string> } };
      new Function("document", hint.visitorBootstrap)(document);
      return document.documentElement.dataset.visitor;
    };
    expect(mark("NEXT_LOCALE=en")).toBe("guest");
    expect(mark("sb-ref-auth-token.0=abc")).toBe("member");
  });

  it("hands a later client to chrome that rendered for a guest", () => {
    const early = vi.fn();
    const cancelled = vi.fn();
    hint.whenBrowserClient(early);
    hint.whenBrowserClient(cancelled)();
    expect(early).not.toHaveBeenCalled();

    const client = {} as Client;
    hint.announceBrowserClient(client);
    hint.announceBrowserClient(client);
    expect(early).toHaveBeenCalledTimes(1);
    expect(early).toHaveBeenCalledWith(client);
    expect(cancelled).not.toHaveBeenCalled();

    const late = vi.fn();
    hint.whenBrowserClient(late);
    expect(late).toHaveBeenCalledWith(client);
  });
});
