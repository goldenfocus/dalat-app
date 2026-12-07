import { useTranslations } from "next-intl";

/** Render only alongside a generated fallback, in the visitor's language. */
export function AutomaticCoverCaption() {
  const t = useTranslations("tribes");
  return <span className="block text-xs opacity-80">{t("illustrativeCover")}</span>;
}
