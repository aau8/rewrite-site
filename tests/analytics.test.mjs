import assert from "node:assert/strict";
import { test } from "node:test";

import { trackGoal } from "../src/lib/analytics.ts";

test("события сайта передаются напрямую в счётчик Метрики без текста и дополнительных полей", () => {
  const calls = [];
  const win = { ym: (...args) => calls.push(args) };

  trackGoal({ event: "telegram_click", telegram_placement: "hero" }, win);
  trackGoal({ event: "chat_send", text: "тестовое сообщение" }, win);
  trackGoal({ event: "circle_click", circle_clicks: 3, circle_round_clicks: 2 }, win);

  assert.deepEqual(calls, [
    [115200287, "reachGoal", "telegram_click"],
    [115200287, "reachGoal", "chat_send"],
    [115200287, "reachGoal", "circle_click"],
  ]);
});

test("нет ошибки и побочных эффектов, если счётчик недоступен", () => {
  const win = {};
  trackGoal({ event: "video_start" }, win);
  assert.deepEqual(win, {});
  assert.doesNotThrow(() => trackGoal({ event: "video_start" }));
});
