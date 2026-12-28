// The source is private. Never turn an import reference into a chat link.
export function isWhatsAppSourced(sourcePlatform: string | null | undefined) {
  return sourcePlatform === "whatsapp";
}
