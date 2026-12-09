import { isRaw, list, readFollow, readOwn, readPlan, readProgram } from "./read-parts.ts";
import { restOf } from "./saved.ts";
import type { Saved, SentPlans } from "./types.ts";

async function through(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Text packed for an address: deflate-raw, then base64url without padding. */
export async function pack(text: string): Promise<string> {
  const bytes = await through(new TextEncoder().encode(text), new CompressionStream("deflate-raw"));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The text back from pack(), or null when the code is broken. */
export async function unpack(code: string): Promise<string | null> {
  try {
    const binary = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(
      await through(bytes, new DecompressionStream("deflate-raw")),
    );
  } catch {
    return null;
  }
}

/** What a link carries: the plans, programs, own exercises, the rest and the program followed. */
export function plansPayload(saved: Saved): string {
  const { own, plans, programs, rest, follow, person } = saved;
  return JSON.stringify({
    app: "trening",
    kind: "plans",
    version: 1,
    data: { own, plans, programs, rest, follow: follow[person] },
  });
}

/** The plans a link carries, or null when it is not a Trening link. */
export function readPlansLink(text: string, now: number): SentPlans | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRaw(raw) || raw.app !== "trening" || raw.kind !== "plans" || !isRaw(raw.data))
      return null;
    const data = raw.data;
    const plans = list(data.plans, readPlan);
    if (!plans.length) return null;
    const programs = list(data.programs, readProgram);
    return {
      own: list(data.own, readOwn),
      plans,
      programs,
      rest: restOf(data.rest),
      follow: readFollow(data.follow, programs, now) ?? undefined,
    };
  } catch {
    return null;
  }
}

/** "#/trening?plans=..." after the address of this app. */
export const plansUrl = (base: string, code: string): string => `${base}#/trening?plans=${code}`;
