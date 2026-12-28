"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import { CURATOR } from "@/lib/events/attribution";
import { submitListingRequest, reviewListingRequest } from "@/lib/events/listing-actions";

type Kind = "claim" | "correct" | "remove";

export function CuratorCredit() {
  const t = useTranslations("events");
  return (
    <div className="flex items-center gap-2 font-medium">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={CURATOR.avatar} width={36} height={36} alt="" />
      <span>{t("curatedBy", { name: CURATOR.name })}</span>
    </div>
  );
}

export function EventAttribution({ eventId, slug, curated, signedIn }: {
  eventId: string; slug: string; curated: boolean; signedIn: boolean;
}) {
  const t = useTranslations("events");
  const errors = useTranslations("venueClaim");
  const [kind, setKind] = useState<Kind>();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<"sent" | "failed">();
  const link = "inline-flex min-h-11 items-center underline underline-offset-4";
  return (
    <section id="listing" className="scroll-mt-20 text-sm">
      {curated && <CuratorCredit />}
      {result === "sent" ? <p role="status" className="py-2">{t("listingSent")}</p> : <>
        <div className="flex flex-wrap items-center gap-x-4">
          {curated && <button className={link} aria-expanded={kind === "claim"}
            onClick={() => setKind(kind === "claim" ? undefined : "claim")}>{t("claimListing")}</button>}
          <button className={link + " text-muted-foreground"} aria-expanded={!!kind && kind !== "claim"}
            onClick={() => setKind(kind && kind !== "claim" ? undefined : "correct")}>{t("reportListing")}</button>
        </div>
        {kind && (!signedIn
          ? <Link className={link} href={`/auth/login?next=${encodeURIComponent("/events/" + slug + "#listing")}`}>{t("listingSignIn")}</Link>
          : <form key={kind} className="grid gap-2" action={form => {
            const details = String(form.get("details") ?? "");
            start(async () => {
              try {
                const ok = await submitListingRequest({ eventId, kind, details });
                setResult(ok ? "sent" : "failed");
              } catch { setResult("failed"); }
            });
          }}>
            {kind !== "claim" && <select className="h-11 border bg-background px-2" value={kind}
              aria-label={t("reportListing")} onChange={e => setKind(e.target.value as Kind)}>
              <option value="correct">{t("correctListing")}</option>
              <option value="remove">{t("removeListing")}</option>
            </select>}
            <label className="grid gap-1">
              {kind === "claim" ? t("listingProof") : t("listingDetails")}
              <textarea className="w-full border bg-background p-2 text-base" name="details" minLength={10}
                maxLength={1200} rows={3} required />
            </label>
            {result === "failed" && <p role="alert">{errors("failed")}</p>}
            <button className="min-h-11 justify-self-start px-3 font-medium underline" disabled={pending}>{t("listingSend")}</button>
          </form>)}
      </>}
    </section>
  );
}

export function ListingReview({ id, kind }: { id: string; kind: Kind }) {
  const t = useTranslations("venueClaim");
  const te = useTranslations("events");
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  function decide(approve: boolean) {
    start(async () => {
      try { setFailed(!await reviewListingRequest(id, approve)); }
      catch { setFailed(true); }
    });
  }
  return <div className="flex flex-wrap items-center gap-4">
    <button disabled={pending} className="min-h-11 underline" onClick={() => decide(true)}>
      {kind === "correct" ? te("listingFixed") : kind === "claim" ? te("verifyClaim") : te("removeListing")}
    </button>
    <button disabled={pending} className="min-h-11" onClick={() => decide(false)}>{t("reject")}</button>
    {failed && <span role="alert">{t("failed")}</span>}
  </div>;
}
