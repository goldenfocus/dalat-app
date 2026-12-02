import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { speedDatingEventSlug } from "@/lib/speed-dating/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "One More Conversation",
  robots: { index: false, follow: false, nocache: true },
};

export default async function OneMoreConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [{ locale }, { view }, requestHeaders] = await Promise.all([params, searchParams, headers()]);
  if (!speedDatingEventSlug(requestHeaders.get("host")) || (locale !== "en" && locale !== "vi")) notFound();
  setRequestLocale(locale);
  const query = new URLSearchParams({ mode: "native", lang: locale });
  if (view === "host") query.set("view", "host");
  return (
    <iframe
      title="One More Conversation"
      className="block h-[calc(100dvh-4rem)] min-h-[30rem] w-full border-0"
      src={`/speed-dating/index.html?${query}`}
    />
  );
}
