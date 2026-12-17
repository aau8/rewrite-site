import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { site } from "../src/data/site.ts";

let server;
let html;

function getSection(id) {
  const section = html.match(
    new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?</section>`, "u"),
  )?.[0];
  if (site.sections[id]) assert.ok(section, `ожидается раздел ${id}`);
  else assert.equal(section, undefined, `раздел ${id} скрыт в настройках`);
  return section;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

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
  const header = html.match(/<header\b[\s\S]*?<\/header>/u)?.[0];
  assert.ok(header);
  assert.match(header, /закодить\.рф/u);
  const nav = header.match(/<nav\b[\s\S]*?<\/nav>/u)?.[0];
  assert.equal(Boolean(nav), Object.values(site.sections).some(Boolean));
  for (const [id, enabled] of Object.entries(site.sections)) {
    assert.equal(nav?.includes(`href="#${id}"`) ?? false, enabled);
  }
  const headline = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/u)?.[1];
  assert.ok(headline);
  const headlineText = headline.replace(/<br\s*\/?>/giu, " ").replace(/<[^>]+>/gu, "");
  assert.match(headlineText, /Устал исправлять ИИ\s+в дипломе\?/u);
  assert.match(html, /<a\b[^>]*href="https:\/\/t\.me\/aau_8"/u);
});

test("посетитель телефона видит кнопку меню и те же доступные разделы", () => {
  const header = html.match(/<header\b[\s\S]*?<\/header>/u)?.[0];
  assert.ok(header);

  const trigger = header.match(
    /<button\b[^>]*aria-controls="site-menu"[^>]*>[\s\S]*?<\/button>/u,
  )?.[0];
  const panel = header.match(/<div\b[^>]*\bid="site-menu"[^>]*>[\s\S]*?<\/nav>/u)?.[0];
  if (!Object.values(site.sections).some(Boolean)) {
    assert.equal(trigger, undefined);
    assert.equal(panel, undefined);
    return;
  }

  assert.ok(trigger);
  assert.match(trigger, /aria-label="Меню"/u);
  assert.match(trigger, /aria-expanded="false"/u);
  assert.ok(header.includes("data-header-bar"));
  if (site.contacts.telegram) {
    assert.ok(header.indexOf("data-header-bar") < header.indexOf("data-header-contact"));
    assert.ok(header.indexOf("data-header-contact") < header.indexOf(trigger));
  }
  assert.ok(panel);
  assert.match(panel.split(">")[0], /\binert\b/u);
  assert.doesNotMatch(header, /<dialog\b/u);

  for (const [id, enabled] of Object.entries(site.sections)) {
    assert.equal(panel.includes(`href="#${id}"`), enabled);
  }
});

test("первые пять кейсов видны сразу, а остальные доступны через «Посмотреть ещё»", () => {
  const section = getSection("cases");
  if (!section) return;
  const visible = section.replace(/<template\b[\s\S]*?<\/template>/gu, "");
  const list = visible.match(/<ol\b[\s\S]*?<\/ol>/u)?.[0];
  assert.ok(list);
  const rows = list.match(/<li\b[\s\S]*?<\/li>/gu) ?? [];
  assert.equal(rows.length, Math.min(site.cases.length, 5));
  for (const [index, row] of rows.entries()) {
    const { name, workType, aiPercent } = site.cases[index];
    assert.ok(row.includes(escapeHtml(name)));
    assert.ok(row.includes(escapeHtml(workType)));
    assert.ok(row.includes(`${aiPercent}%`));
  }
  assert.equal(/<button\b[\s\S]*?Посмотреть ещё/u.test(visible), site.cases.length > 5);
});

test("плеер виден и активен только при настроенном источнике", () => {
  const section = getSection("video");
  if (!section) return;
  assert.match(section, /Как это работает/u);
  const video = section.match(/<video\b[^>]*>/u)?.[0];
  assert.ok(video);
  if (site.videoUrl) {
    assert.ok(video.includes(`src="${escapeHtml(site.videoUrl)}"`));
    assert.match(section, /Воспроизвести/u);
  } else {
    assert.doesNotMatch(section, /<video\b[^>]*\bsrc=|<source\b/u);
    assert.match(section, /<button\b[^>]*\bdisabled\b[^>]*aria-label="Воспроизвести"/u);
  }
  assert.doesNotMatch(section, /Видео готовится/u);
});

test("страница отвечает на четыре вопроса и не показывает контакты без адресов", () => {
  const section = getSection("faq");
  if (section) {
    assert.equal((section.match(/<summary\b/gu) ?? []).length, 4);
    assert.match(section, /Стоимость рассчитывается индивидуально/u);
    assert.match(section, /около\s+двух\s+часов/u);
    assert.match(section, /автоматическая кодировка/u);
    assert.match(section, /научному руководителю/u);
  }
  assert.match(html, /©\s*2026/u);
  assert.doesNotMatch(html, /href=""/u);
  if (!site.contacts.vk) assert.doesNotMatch(html, /Написать во ВКонтакте/u);
});

test("интерактив предлагается отдельной кнопкой и не блокирует ссылку Telegram", () => {
  assert.match(html, /<button\b[^>]*type="button"[^>]*>\s*Сломай кнопку/u);
  assert.match(html, /<a\b[^>]*href="https:\/\/t\.me\/aau_8"/u);
  assert.doesNotMatch(html, /Спасибо за поддержку!/u);
});

test("логотип ведёт наверх, но не использует подчёркивание ссылок разделов", () => {
  const logo = html.match(/<a\b[^>]*href="#top"[^>]*>[\s\S]*?<\/a>/u)?.[0];
  assert.ok(logo);
  assert.doesNotMatch(logo, /group\/header-link|--header-underline/u);
});

test("кнопка Telegram в шапке неактивна до прокрутки первого экрана", () => {
  const header = html.match(/<header\b[\s\S]*?<\/header>/u)?.[0];
  assert.ok(header);
  assert.match(html, /<section\b[^>]*data-site-hero\b/u);
  if (!site.contacts.telegram) {
    assert.doesNotMatch(header, /data-header-contact/u);
    return;
  }
  const contact = header.match(/<div\b[^>]*data-header-contact[^>]*>\s*<a\b[^>]*>/u)?.[0];
  assert.ok(contact);
  assert.match(contact, /\binert\b/u);
  assert.ok(contact.includes(`href="${escapeHtml(site.contacts.telegram)}"`));
  assert.doesNotMatch(header.split(">")[0], /\bdata-past-hero\b/u);
});
