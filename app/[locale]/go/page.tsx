import { notFound } from "next/navigation";
import { GoHome } from "@/components/go/go-home";
import { GO_SHELL } from "@/lib/go/flag";
import type { Locale } from "@/lib/i18n/routing";

export const revalidate = 60;

export default async function GoPage({ params }: { params: Promise<{ locale: Locale }> }) {
  if (!GO_SHELL) notFound();
  const { locale } = await params;
  return <GoHome locale={locale} />;
}
