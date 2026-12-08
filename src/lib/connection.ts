import type { PersonId } from "./types.ts";

/**
 * The link from the "Dom" menu: https://magic-lewko.github.io/magic-todolist/#/polacz?s=<web app id>&k=<key>.
 * Only the web app id is taken from it and the script address is built here, so a pasted link can
 * never send the key to another server.
 */

export interface Connection {
  scriptId: string;
  key: string;
  person: PersonId;
}

export interface LinkParts {
  scriptId: string;
  key: string;
}

export const CONNECT_ROUTE = "#/polacz";

const SCRIPT_ID = /^[A-Za-z0-9_-]{20,200}$/;
const KEY = /^[a-f0-9]{32,128}$/;

export function parseLink(text: string): LinkParts | null {
  const link = text.trim();
  const route = link.indexOf(`${CONNECT_ROUTE}?`);
  const start = route >= 0 ? route + CONNECT_ROUTE.length + 1 : link.lastIndexOf("?") + 1;
  if (start === 0) return null;
  const params = new URLSearchParams(link.slice(start).split("#")[0]);
  const scriptId = params.get("s") ?? "";
  const key = params.get("k") ?? "";
  return SCRIPT_ID.test(scriptId) && KEY.test(key) ? { scriptId, key } : null;
}

export function scriptUrl(scriptId: string): string {
  if (!SCRIPT_ID.test(scriptId)) throw new Error("Not a web app id");
  return `https://script.google.com/macros/s/${scriptId}/exec`;
}

export function isConnectLink(hash: string): boolean {
  return hash.startsWith(CONNECT_ROUTE);
}
