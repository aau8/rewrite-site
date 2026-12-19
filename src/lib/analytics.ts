type TelegramPlacement = "hero" | "header" | "faq";

type CircleCounts = {
  circle_clicks: number;
  circle_round_clicks: number;
};

type GoalEvent =
  | { event: "telegram_click"; telegram_placement: TelegramPlacement }
  | { event: "video_start" | "chat_send" }
  | ({ event: "circle_click" | "circle_first_click" | "circle_closed" } & CircleCounts)
  | ({ event: "circle_round_complete"; circles_closed: number } & CircleCounts);

const METRIKA_COUNTER_ID = 115200287;

type AnalyticsTarget = {
  ym?: (counterId: number, method: "reachGoal", goal: GoalEvent["event"]) => void;
};

export function trackGoal(
  event: GoalEvent,
  target: AnalyticsTarget | undefined = typeof window === "undefined"
    ? undefined
    : (window as Window & AnalyticsTarget),
) {
  if (typeof target?.ym !== "function") return;
  target.ym(METRIKA_COUNTER_ID, "reachGoal", event.event);
}
