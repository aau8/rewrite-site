import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { site } from "../src/data/site.ts";

let server;
let html;
let baseUrl;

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

  baseUrl = `http://${host}:${port}/`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (server.exitCode !== null) assert.fail("SSR-сервер остановился до первого ответа");
    const response = await fetch(baseUrl).catch(() => undefined);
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

test("заголовок первого экрана приходит в HTML без гидратации React", () => {
  const h1 = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/u)?.[0];
  assert.ok(h1);
  assert.match(h1.replace(/<[^>]*>/gu, ""), /в курсовой\?/u);
  assert.match(h1, /data-hero-ai-badge/u);
  assert.doesNotMatch(html, /<astro-island\b[^>]*component-export="HeroTitle"/u);
});

test("посетитель телефона видит кнопку меню и те же доступные разделы", () => {
  const header = html.match(/<header\b[\s\S]*?<\/header>/u)?.[0];
  assert.ok(header);

  const trigger = header.match(
    /<button\b[^>]*aria-controls="site-menu"[^>]*>[\s\S]*?<\/button>/u,
  )?.[0];
  const panel = header.match(/<div\b[^>]*\bid="site-menu"[^>]*>[\s\S]*?<\/nav>/u)?.[0];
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

  const desktopNav = header.match(/<nav\b[^>]*aria-label="Разделы сайта"[^>]*>[\s\S]*?<\/nav>/u)?.[0];
  assert.ok(desktopNav);
  for (const nav of [panel, desktopNav]) {
    assert.equal((nav.match(/href="#client-testimonials"/gu) ?? []).length, 1);
    assert.doesNotMatch(nav, /href="#reviews"/u);
    for (const id of ["cases", "video", "faq"]) {
      assert.equal(nav.includes(`href="#${id}"`), site.sections[id]);
    }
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

test("подвал показывает год, а ссылки не ведут на пустые адреса", () => {
  assert.match(html, /©\s*2026/u);
  assert.doesNotMatch(html, /href=""/u);
  if (!site.contacts.vk) assert.doesNotMatch(html, /Написать во ВКонтакте/u);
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

test("старая галерея не показывается при отключённой настройке и сохраняет ссылки на изображения", () => {
  const section = getSection("reviews");
  if (!section) return;
  const slides = [...section.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-pswp-width="\d+"[^>]*data-pswp-height="\d+"/gu)];
  assert.ok(slides.length >= 2);
  assert.ok(slides.every((slide) => slide[1].startsWith("/images/reviews/")));
});

test("у вступительной анимации есть отдельный лейбл и точка посадки в заголовке", () => {
  assert.match(html, /data-hero-intro-layer/);
  assert.match(html, /data-hero-intro-curtain="left"/);
  assert.match(html, /data-hero-intro-curtain="right"/);
  assert.match(html, /data-hero-intro-counter[^>]*>0,00%/);
  assert.match(html, /<h1\b[\s\S]*?data-hero-ai-badge[\s\S]*?<\/h1>/);
});

test("«Что о нас говорят» показывает только всплывающие отзывы, с узором отдельно от заголовка", () => {
  const section = html.match(/<section\b[^>]*\bid="client-testimonials"[\s\S]*?<\/section>/u)?.[0];
  assert.ok(section, "отдельная секция");
  const afterHero = html.slice(html.indexOf("</section>", html.indexOf("data-site-hero")) + "</section>".length);
  assert.match(afterHero, /^\s*<section\b[^>]*\bid="client-testimonials"/u, "сразу после главного экрана");
  assert.doesNotMatch(section, /Лента|Пауза/u);
  const composer = section.match(/<form\b[^>]*data-testimonial-composer[\s\S]*?<\/form>/u)?.[0];
  assert.ok(composer, "форма для нового сообщения");
  assert.match(composer, /<input\b[^>]*\btype="text"/u);
  assert.match(composer, /<button\b[^>]*aria-label="Отправить"/u);
  assert.match(composer, /<svg\b[^>]*data-telegram-mark="testimonial-send"/u);
  assert.doesNotMatch(composer, /\baction=/u);
  assert.ok(section.indexOf("data-testimonial-feed") < section.indexOf("data-testimonial-composer"));
  const titleEnd = section.indexOf("</h2>");
  const wallpaper = section.indexOf("testimonial-wallpaper.svg");
  const feed = section.indexOf("data-testimonial-feed");
  assert.ok(titleEnd >= 0 && titleEnd < wallpaper && wallpaper < feed);
  const photos = section.match(/<img\b[^>]*\/images\/client-testimonials\/[^>]+>/gu) ?? [];
  const assetDir = new URL("../public/images/client-testimonials/", import.meta.url);
  const files = readdirSync(assetDir).filter((file) => /^[1-9][0-9]*\.png$/u.test(file));
  assert.equal(photos.length, files.length, "каждый PNG подключён к ленте");
  assert.deepEqual(
    photos.map((tag) => tag.match(/\bsrc="\/images\/client-testimonials\/([0-9]+\.png)"/u)?.[1]).sort(),
    files.sort(),
  );
  for (const tag of photos) {
    const file = tag.match(/\bsrc="\/images\/client-testimonials\/([0-9]+\.png)"/u)?.[1];
    assert.ok(file);
    const png = readFileSync(new URL(file, assetDir));
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.ok(tag.includes(`width="${png.readUInt32BE(16)}"`));
    assert.ok(tag.includes(`height="${png.readUInt32BE(20)}"`));
    assert.match(tag, /\balt="[^"]+"/u);
    assert.match(tag, /\bloading="eager"/u);
  }
});

test("иконки первого экрана и все аватарки встроены в HTML", () => {
  for (const badge of ["data-hero-intro-actor", "data-hero-ai-badge"]) {
    assert.match(html, new RegExp(badge + "[^>]*>\\s*<svg\\b"));
  }
  if (site.contacts.telegram) {
    for (const placement of ["hero", "header"]) {
      assert.match(html, new RegExp('<svg\\b[^>]*data-telegram-mark="' + placement + '"'));
    }
  }
  const avatars = html.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/gu) ?? [];
  assert.equal(new Set(avatars).size, 16, "в HTML встроены 16 разных JPEG");
  assert.ok(
    avatars.every((url) =>
      Buffer.from(url.split(",")[1], "base64")
        .subarray(0, 3)
        .equals(Buffer.from([0xff, 0xd8, 0xff])),
    ),
  );
  assert.ok(!/<img\b[^>]*(?:hero-ai-(?:sparkles|present|absent)\.svg|hero-avatars\/)/u.test(html));
});

test("поисковые роботы находят карту с канонической главной страницей", async () => {
  const robots = await fetch(new URL("robots.txt", baseUrl));
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type"), /^text\/plain\b/u);
  const directives = await robots.text();
  assert.match(directives, /^User-agent: \*$/mu);
  assert.doesNotMatch(directives, /^Disallow:[ \t]*\S/mu);

  const sitemap = await fetch(new URL("sitemap.xml", baseUrl));
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /^(?:application|text)\/xml\b/u);
  assert.match(directives, /^Sitemap: https:\/\/zakodit\.ru\/sitemap\.xml$/mu);
  const xml = await sitemap.text();
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/u);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/u)?.[1];
  assert.ok(canonical);
  assert.deepEqual(Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/gu), ([, loc]) => loc), [canonical]);

  const credits = await fetch(new URL("photo-credits", baseUrl));
  assert.equal(credits.status, 200);
  assert.match(await credits.text(), /<meta name="robots" content="noindex"/u);
});

test("главная подключает Метрику напрямую и не загружает GTM", () => {
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/u)?.[0];
  assert.ok(head);
  assert.doesNotMatch(html, /googletagmanager\.com|GTM-5WPLRJRQ/u);
  assert.equal(head.split("https://mc.yandex.ru/metrika/tag.js?id=115200287").length - 1, 1);
  assert.match(head, /ym\(115200287, 'init',/u);
  assert.match(html, /<noscript><div><img src="https:\/\/mc\.yandex\.ru\/watch\/115200287"/u);
  assert.match(html, /class="testimonial-input ym-disable-keys"/u);
});
