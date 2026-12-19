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

type AnalyticsTarget = { dataLayer?: unknown[] };

export function trackGoal(
  event: GoalEvent,
  target: AnalyticsTarget | undefined = typeof window === "undefined"
    ? undefined
    : (window as Window & AnalyticsTarget),
) {
  if (!target) return;
  (target.dataLayer ??= []).push(event);
}
