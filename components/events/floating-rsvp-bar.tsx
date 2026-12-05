"use client";

import { CommunityRsvpChoice } from "./community-rsvp";
import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useRsvpActions, isEventPast, useCelebration } from "./rsvp-button";
import { RsvpCelebration } from "./rsvp-celebration";
import { QuestionnaireFlow } from "@/components/questionnaire";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Rsvp, QuestionnaireData } from "@/lib/types";
import type { DrinkSelection } from "@/lib/arrival/drink-selection";
import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";

interface FloatingRsvpBarProps {
  arrivalEnabled?: boolean;
  drinkSelection?: DrinkSelection;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  eventDescription: string | null;
  eventImageUrl: string | null;
  locationName?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  capacity: number | null;
  goingSpots: number;
  currentRsvp: Rsvp | null;
  isLoggedIn: boolean;
  needsEventProfile?: boolean;
  waitlistPosition: number | null;
  startsAt: string;
  endsAt: string | null;
  questionnaire?: QuestionnaireData | null;
  prepareRegistration?: boolean;
}

export function FloatingRsvpBar({
  arrivalEnabled = false,
  drinkSelection,
  eventId,
  eventSlug,
  eventTitle,
  eventDescription,
  eventImageUrl: _eventImageUrl,
  locationName,
  address,
  googleMapsUrl,
  capacity,
  goingSpots,
  currentRsvp,
  isLoggedIn,
  needsEventProfile,
  waitlistPosition,
  startsAt,
  endsAt,
  questionnaire,
  prepareRegistration = false,
}: FloatingRsvpBarProps) {
  const router = useRouter();
  const t = useTranslations("rsvp");
  const arrivalT = useTranslations("arrival");
  const [showCelebration, setShowCelebration] = useState(false);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const celebration = useCelebration();

  const handleCelebrationTrigger = () => {
    setShowCelebration(true);
    celebration.setCelebrating(true);
  };

  const handleCelebrationComplete = () => {
    setShowCelebration(false);
    celebration.setCelebrating(false);
  };

  const handleShowQuestionnaire = useCallback(() => {
    setShowQuestionnaire(true);
  }, []);

  const { isPending, languageSheet, confirmedStatus, error, handleRsvp, handleCancel, performRsvp, hasActiveQuestionnaire } = useRsvpActions(
    eventId,
    isLoggedIn,
    handleCelebrationTrigger,
    questionnaire,
    handleShowQuestionnaire,
    currentRsvp?.status,
    arrivalEnabled ? eventSlug : undefined,
    prepareRegistration,
    needsEventProfile,
  );

  // Handle questionnaire submission
  const handleQuestionnaireSubmit = useCallback(async (responses: Record<string, string | string[]>) => {
    await performRsvp(responses);
    setShowQuestionnaire(false);
  }, [performRsvp]);

  const handleQuestionnaireCancel = useCallback(() => {
    setShowQuestionnaire(false);
  }, []);

  // Build event URL for sharing
  const eventUrl = typeof window !== "undefined"
    ? `${window.location.origin}/events/${eventSlug}`
    : `/events/${eventSlug}`;

  const isPast = isEventPast(startsAt, endsAt);
  const isFull = capacity ? goingSpots >= capacity : false;
  const status = confirmedStatus === undefined ? currentRsvp?.status : confirmedStatus;
  const isGoing = status === "going";
  const isWaitlist = status === "waitlist";
  const isInterested = status === "interested";

  // Don't show for past events
  if (isPast) {
    return null;
  }

  // Hide during celebration
  if (celebration.isCelebrating && !showCelebration) {
    return null;
  }

  // Hide when sidebar RSVP card is visible (no need for duplicate buttons)
  if (celebration.isRsvpCardVisible && !showCelebration) {
    return null;
  }

  // Determine status text and action
  let statusText: string | null = null;
  let actionButton: React.ReactNode = null;

  if (!isLoggedIn) {
    actionButton = <Button onClick={handleRsvp} disabled={isPending} className="event-join-action min-h-12 flex-1 text-base">{isPending ? "..." : t("signInToJoin")}</Button>;
  } else if (isGoing) {
    const ganeya = isGaneyaLaunchOffer(eventSlug);
    statusText = arrivalEnabled && drinkSelection && !ganeya ? arrivalT("registration.drinkSelected") : t("youreGoing");
    actionButton = arrivalEnabled ? <Button className="min-h-11" onClick={() => router.push(`${window.location.pathname.replace(/\/$/, "")}/prepare`)}>{arrivalT(ganeya ? (drinkSelection ? "registration.ganeyaViewOrder" : "registration.ganeyaOptionalPreorder") : (drinkSelection === null ? "registration.chooseDrink" : "registration.viewDrink"))}</Button> : (
      <Button
        onClick={handleCancel}
        disabled={isPending}
        variant="outline"
        size="sm"
      >
        {isPending ? "..." : t("cancelRsvp")}
      </Button>
    );
  } else if (isWaitlist) {
    statusText = t("waitlistPosition", { position: waitlistPosition ?? 0 });
    actionButton = (
      <Button
        onClick={handleCancel}
        disabled={isPending}
        variant="outline"
        size="sm"
      >
        {isPending ? "..." : t("leaveWaitlist")}
      </Button>
    );
  } else if (isInterested) {
    statusText = t("youreInterested");
    actionButton = (
      <Button onClick={handleRsvp} disabled={isPending} size="sm">
        {isPending ? "..." : isFull ? t("joinWaitlist") : t("imGoing")}
      </Button>
    );
  } else {
    // Default: not RSVPed
    actionButton = (
      <Button onClick={handleRsvp} disabled={isPending} className="flex-1">
        {isPending ? "..." : isFull ? t("joinWaitlist") : t("imGoing")}
      </Button>
    );
  }

  // Questionnaire sheet
  const questionnaireSheet = hasActiveQuestionnaire && questionnaire && (
    <Sheet open={showQuestionnaire} onOpenChange={setShowQuestionnaire}>
      <SheetContent side="bottom" className="h-[90vh] p-0 rounded-t-2xl">
        <SheetHeader className="sr-only">
          <SheetTitle>RSVP Questions</SheetTitle>
        </SheetHeader>
        <div className="h-full overflow-y-auto">
          <QuestionnaireFlow
            questions={questionnaire.questions}
            introText={questionnaire.intro_text}
            eventTitle={eventTitle}
            onSubmit={handleQuestionnaireSubmit}
            onCancel={handleQuestionnaireCancel}
          />
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <>
      {questionnaireSheet}
      {languageSheet}
      {showCelebration && (
        <RsvpCelebration
          eventUrl={eventUrl}
          eventTitle={eventTitle}
          eventDescription={eventDescription}
          startsAt={startsAt}
          endsAt={endsAt}
          locationName={locationName}
          address={address}
          googleMapsUrl={googleMapsUrl}
          onComplete={handleCelebrationComplete}
        />
      )}
      <div hidden={showCelebration} className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 z-40 lg:hidden">
        <div className="mx-4 mb-2 bg-background rounded-xl">
          {isLoggedIn && !isGoing && !isWaitlist && <CommunityRsvpChoice id="floating-join-community" />}
          <div className="bg-background/90 backdrop-blur-xl border border-primary/15 rounded-2xl shadow-[0_-4px_30px_hsl(var(--primary)/0.08)] px-4 py-3 flex items-center justify-between gap-3">
            {statusText ? (
              <>
                <span
                  className={`text-sm font-medium truncate ${
                    isGoing
                      ? "text-green-600"
                      : isWaitlist
                        ? "text-orange-600"
                        : "text-blue-600"
                  }`}
                >
                  {statusText}
                </span>
                {actionButton}
              </>
            ) : (
              actionButton
            )}
          </div>
          {error && <p role="alert" className="px-4 pb-2 text-sm text-destructive">{error}</p>}
        </div>
      </div>
    </>
  );
}
