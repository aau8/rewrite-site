import assert from "node:assert/strict";
import { test } from "node:test";

import { trackGoal } from "../src/lib/analytics.ts";

test("события сайта добавляются в общую очередь GTM", () => {
  const win = { dataLayer: [{ event: "gtm.js" }] };
  trackGoal({ event: "telegram_click", telegram_placement: "hero" }, win);
  trackGoal({ event: "chat_send" }, win);
  trackGoal({ event: "circle_click", circle_clicks: 3, circle_round_clicks: 2 }, win);
  assert.deepEqual(win.dataLayer, [
    { event: "gtm.js" },
    { event: "telegram_click", telegram_placement: "hero" },
    { event: "chat_send" },
    { event: "circle_click", circle_clicks: 3, circle_round_clicks: 2 },
  ]);
});

test("dataLayer инициализируется даже если внешний скрипт не загружен", () => {
  const win = {};
  trackGoal({ event: "video_start" }, win);
  assert.deepEqual(win.dataLayer, [{ event: "video_start" }]);
  assert.doesNotThrow(() => trackGoal({ event: "video_start" }));
});
