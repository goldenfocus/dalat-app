"use client";

import dynamic from "next/dynamic";
import { useHasSession } from "@/lib/hooks/use-has-session";

// Members only: a guest never downloads the menu or its dropdown.
const CreateMenu = dynamic(
  () => import("./create-menu").then((mod) => mod.CreateMenu),
  { ssr: false },
);

/**
 * Client-side component that shows creation actions only when authenticated.
 * This avoids server-side cookie checks that would prevent ISR caching.
 */
export function CreateEventLink() {
  return useHasSession() ? <CreateMenu /> : null;
}
