import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildLocales, type Locale } from "@/lib/i18n/routing";
import { generateLocalizedMetadata } from "@/lib/metadata";
import { VoiceConversation } from "@/components/voice/voice-conversation";

type Props = { params: Promise<{ locale: Locale }> };

export function generateStaticParams() {
  return buildLocales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home.voice" });
  return generateLocalizedMetadata({
    locale, path: "/discover/voice", title: t("title"), description: t("example"),
    type: "website", index: false,
  });
}

export default async function VoicePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VoiceConversation key={locale} />;
}
