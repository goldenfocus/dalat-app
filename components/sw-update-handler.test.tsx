import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SwUpdateHandler } from "./sw-update-handler";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each(["/discover/voice", "/vi/discover/voice/", "/fr/discover/voice"])(
  "keeps the conversation on %s when service worker activation follows the first tap",
  (pathname) => {
    const serviceWorker = Object.assign(new EventTarget(), { controller: null });
    const reload = vi.fn();
    const location = { pathname, reload };
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubGlobal("navigator", { serviceWorker });
    vi.stubGlobal("window", { ...window, location });
    render(<SwUpdateHandler />);
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "SW_UPDATED" } }));
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(reload).not.toHaveBeenCalled();

    location.pathname = "/search";
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledOnce();
  },
);
