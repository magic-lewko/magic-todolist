import { scriptUrl } from "./connection.ts";
import {
  encodeRequest,
  readReply,
  REQUEST_HEADERS,
  type RequestBody,
  type ScriptReply,
} from "./protocol.ts";

/** One call to the sheet script. Never throws: every failure is a reply the queue knows how to handle. */

export type Caller = <T>(body: RequestBody) => Promise<ScriptReply<T>>;

export interface TransportOptions {
  fetch?: typeof fetch;
  online?: () => boolean;
  timeoutMs?: number;
}

const TIMEOUT_MS = 20_000;

export function scriptCaller(
  scriptId: string,
  key: string,
  options: TransportOptions = {},
): Caller {
  const send = options.fetch ?? ((input, init) => fetch(input, init));
  const online = options.online ?? (() => navigator.onLine);
  return async <T>(body: RequestBody): Promise<ScriptReply<T>> => {
    if (!online()) return { kind: "retry", reason: "offline" };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS);
    try {
      const response = await send(scriptUrl(scriptId), {
        method: "POST",
        headers: REQUEST_HEADERS,
        body: encodeRequest(key, body),
        redirect: "follow",
        signal: controller.signal,
      });
      return readReply<T>(await response.text());
    } catch {
      if (controller.signal.aborted) return { kind: "retry", reason: "timeout" };
      return { kind: "retry", reason: online() ? "unreachable" : "offline" };
    } finally {
      clearTimeout(timer);
    }
  };
}
