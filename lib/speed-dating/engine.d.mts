export type SpeedDatingActor = {
  id: string;
  host: boolean;
  preview: boolean;
  moderator?: boolean;
};

export type SpeedDatingSchedule = {
  startsAt: number;
  voteClosesAt: number;
  revealAt: number;
};

export type SpeedDatingState = SpeedDatingSchedule & {
  preview: boolean;
  previewNow: number;
  finished: boolean;
  guests: unknown[];
  rounds: unknown[];
  chats: unknown[];
  reports: unknown[];
};

export type SpeedDatingSnapshot = {
  event: SpeedDatingSchedule & {
    phase: "registration" | "live" | "review" | "revealed";
    roundNumber: number;
    roundLimit: number;
    roundEndsAt: number | null;
  };
  guest: object | null;
  host?: object;
};

export function initialState(options: SpeedDatingSchedule & { preview?: boolean }): SpeedDatingState;

export function dispatch(state: SpeedDatingState, command: {
  action: string;
  payload?: Record<string, unknown>;
  actor?: SpeedDatingActor | null;
  now: number;
}): { data: SpeedDatingSnapshot; changed: boolean };
