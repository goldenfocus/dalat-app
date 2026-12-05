"use client";

import { PeerSignIn } from "@/components/deovia/PeerSignIn";
import { callbackUrl } from "@/lib/auth/continuation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { EmailAuthForm } from "./email-auth-form";
import { BrowserHandoff } from "./browser-handoff";
import { EmailCodeForm } from "./email-code-form";
import type { useInAppBrowser } from "@/lib/hooks/use-in-app-browser";

export function GoogleButton() {
  const t = useTranslations("auth");
  const [isLoading, setIsLoading] = useState(false);

  async function signInWithGoogle() {
    setIsLoading(true);
    const supabase = createClient();

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl(window.location.origin, new URLSearchParams(window.location.search)),
        queryParams: { prompt: "select_account" },
      },
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full h-12 text-base justify-center"
      onClick={signInWithGoogle}
      disabled={isLoading}
    >
      {isLoading ? (
        t("connecting")
      ) : (
        <>
          <GoogleIcon className="w-5 h-5 mr-2" />
          {t("continueWithGoogle")}
        </>
      )}
    </Button>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function Divider({ text }: { text: string }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-2 text-muted-foreground">{text}</span>
      </div>
    </div>
  );
}

export function OAuthButtons({ browser, handoffPath }: {
  browser: ReturnType<typeof useInAppBrowser>;
  handoffPath?: string;
}) {
  const t = useTranslations("auth");
  const [showSuccess, setShowSuccess] = useState(false);

  if (browser.isInAppBrowser) {
    const keepReceipt = new URLSearchParams(window.location.search).get("keepReceipt") === "1";
    return (
      <div className="space-y-4">
        <EmailCodeForm />
        <details className="border-t pt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-3">{t("signInWithPassword")}</summary>
          <EmailAuthForm />
        </details>
        {!keepReceipt && <>
          <BrowserHandoff browserType={browser.browserType} isIOS={browser.isIOS} handoffPath={handoffPath} />
          <PeerSignIn />
        </>}
      </div>
    );
  }

  return (
    <div>
      {!showSuccess && (
        <>
          {browser.ready && <GoogleButton />}
          <PeerSignIn />
          <Divider text={t("orContinueWith")} />
        </>
      )}
      <EmailAuthForm onSuccessChange={setShowSuccess} />
    </div>
  );
}
