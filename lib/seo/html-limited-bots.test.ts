import { expect, it } from "vitest";
import { searchHtmlLimitedBots } from "./html-limited-bots";
it("delivers initial-head metadata to search and AI fetchers", () => {
  for (const ua of [
    "Googlebot/2.1",
    "OAI-SearchBot/1.4",
    "ChatGPT-User/1.0",
    "Claude-SearchBot/1.0",
    "Claude-User",
    "PerplexityBot/1.0",
    "Perplexity-User",
    "Bingbot",
    "DuckDuckBot",
    "Applebot",
    "YandexBot",
    "Baiduspider",
    "Bravebot",
    "GPTBot",
    "ClaudeBot",
    "Amazonbot",
    "meta-externalagent",
  ])
    expect(searchHtmlLimitedBots.test(ua)).toBe(true);
});
it("preserves social-preview defaults and normal browser streaming", () => {
  for (const ua of [
    "Twitterbot",
    "Slackbot",
    "Bingbot",
    "WhatsApp",
    "Zalo",
    "Mozilla/5.0 (compatible; ZaloBot/1.0)",
    "Line/1.0",
    "TelegramBot",
    "facebookexternalhit",
  ])
    expect(searchHtmlLimitedBots.test(ua)).toBe(true);
  expect(
    searchHtmlLimitedBots.test(
      "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
    ),
  ).toBe(false);
});

it.each([
  'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile Safari Zalo',
  'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/131 Mobile Zalo',
  'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile Line/14.0',
])('streams metadata for a guest using %s', ua => {
  expect(searchHtmlLimitedBots.test(ua)).toBe(false);
});
