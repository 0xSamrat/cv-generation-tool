import type { PlatformHandler } from "./types";

const handlers: PlatformHandler[] = [];

export function registerHandler(h: PlatformHandler) {
  handlers.push(h);
}

export function findHandler(url: string, doc: Document): PlatformHandler | null {
  return handlers.find((h) => h.matches(url, doc)) || null;
}
