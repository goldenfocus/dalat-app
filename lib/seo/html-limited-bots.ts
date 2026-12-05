import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots.js";

// Messaging apps identify both their crawler and their embedded browser by app
// name. Keep browser-engine UAs streaming unless they explicitly identify a bot.
export const socialPreviewBots = /ZaloBot|ZaloCrawler|TelegramBot|LineBot|Slackbot|Discordbot|PinterestBot|LinkedInBot|Twitterbot|vkShare|^(?!.*(?:AppleWebKit|Gecko\/)).*(?:Zalo|Line\/|Telegram|Viber|KakaoTalk|WhatsApp|Snapchat)/i;

// Extend Next's installed defaults instead of replacing social-preview bots.
// These visitors receive complete metadata in <head>; normal browsers retain streaming.
// This is rendering compatibility only, never an authorization or WAF allow rule.
export const searchHtmlLimitedBots = new RegExp(
  `${HTML_LIMITED_BOT_UA_RE.source}|${socialPreviewBots.source}|Googlebot|OAI-SearchBot|ChatGPT-User|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|GPTBot|ClaudeBot|Bravebot|Amazonbot|FacebookBot|meta-externalagent|Bytespider|cohere-ai`,
  "i",
);
