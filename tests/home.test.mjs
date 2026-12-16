import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

let server;
let html;

before(async () => {
  const listener = createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));

  const host = "127.0.0.1";
  server = spawn(process.execPath, ["./dist/server/entry.mjs"], {
    env: { ...process.env, HOST: host, PORT: String(port) },
    stdio: "inherit",
  });

  const url = `http://${host}:${port}/`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (server.exitCode !== null) assert.fail("SSR-сервер остановился до первого ответа");
    const response = await fetch(url).catch(() => undefined);
    if (response) {
      assert.equal(response.status, 200);
      html = await response.text();
      return;
    }
    await delay(50);
  }
  assert.fail("SSR-сервер не ответил");
});

after(async () => {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
});

test("посетитель видит предложение и может сразу обратиться в Telegram", () => {
  assert.match(html, /<h1\b[\s\S]*?Устал исправлять ИИ[\s\S]*?в дипломе\?/u);
  assert.match(html, /<a\b[^>]*href="https:\/\/t\.me\/aau_8"/u);
});

test("первые пять кейсов видны сразу, а остальные доступны через «Посмотреть ещё»", () => {
  const section = html.match(/<section\b[^>]*\bid="cases"[\s\S]*?<\/section>/u)?.[0];
  assert.ok(section);
  const visible = section.replace(/<template\b[\s\S]*?<\/template>/gu, "");
  const list = visible.match(/<ol\b[\s\S]*?<\/ol>/u)?.[0];
  assert.ok(list);
  assert.equal((list.match(/<li\b/gu) ?? []).length, 5);
  assert.match(list, /Анастасия[\s\S]*?ВКР[\s\S]*?48\s*%/u);
  assert.doesNotMatch(visible, /Кирилл/u);
  assert.match(visible, /<button\b[\s\S]*?Посмотреть ещё/u);
});

test("плеер виден и не предлагает запуск, пока источник видео не задан", () => {
  const section = html.match(/<section\b[^>]*\bid="video"[\s\S]*?<\/section>/u)?.[0];
  assert.ok(section);
  assert.match(section, /Как это работает/u);
  assert.match(section, /<video\b[^>]*>/u);
  assert.doesNotMatch(section, /<video\b[^>]*\bsrc=|<source\b/u);
  assert.match(section, /<button\b[^>]*\bdisabled\b[^>]*aria-label="Воспроизвести"/u);
  assert.doesNotMatch(section, /Видео готовится/u);
});

test("страница отвечает на четыре вопроса и не показывает контакты без адресов", () => {
  const section = html.match(/<section\b[^>]*\bid="faq"[\s\S]*?<\/section>/u)?.[0];
  assert.ok(section);
  assert.equal((section.match(/<summary\b/gu) ?? []).length, 4);
  assert.match(section, /Стоимость рассчитывается индивидуально/u);
  assert.match(section, /около двух часов/u);
  assert.match(section, /автоматическая кодировка/u);
  assert.match(section, /научному руководителю/u);
  assert.match(html, /©\s*2026/u);
  assert.doesNotMatch(html, /href=""|Написать во ВКонтакте/u);
});

test("интерактив предлагается отдельной кнопкой и не блокирует ссылку Telegram", () => {
  assert.match(html, /<button\b[^>]*type="button"[^>]*>\s*Сломай кнопку/u);
  assert.match(html, /<a\b[^>]*href="https:\/\/t\.me\/aau_8"/u);
  assert.doesNotMatch(html, /Спасибо за поддержку!/u);
});
