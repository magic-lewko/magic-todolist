import { hashFor } from "../tabs.ts";

/**
 * A plan sent to another phone in a link: "#/jedzonko?plan=<code>". The text rides deflated and in
 * base64url after "#", which never reaches the server.
 */

async function through(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(code: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

export async function packText(text: string): Promise<string> {
  const bytes = await through(new TextEncoder().encode(text), new CompressionStream("deflate-raw"));
  return toBase64Url(bytes);
}

/** The text back from a link's code, or null when the link is broken. */
export async function unpackText(code: string): Promise<string | null> {
  try {
    const bytes = await through(fromBase64Url(code), new DecompressionStream("deflate-raw"));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/** The address of this app that opens Jedzonko with the plan. */
export function planLink(base: string, code: string): string {
  return `${base}${hashFor("jedzonko")}?plan=${code}`;
}
