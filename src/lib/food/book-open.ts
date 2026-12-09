import sealed from "./data/recipes.bin?url";
import type { BookRecipe } from "./data/book.ts";
import { readRecipes } from "./book-read.ts";
import { fromBase64Url } from "./link.ts";

/**
 * The book ships sealed with AES-GCM (12 bytes of iv first), because the repo is public. Its key
 * comes only in a private link, after "#", which never reaches the server.
 */

/** The recipes, or null when there is no network or the key does not fit. */
export async function openBook(key: string): Promise<BookRecipe[] | null> {
  try {
    const aes = await crypto.subtle.importKey("raw", fromBase64Url(key), "AES-GCM", false, [
      "decrypt",
    ]);
    const response = await fetch(sealed);
    if (!response.ok) return null;
    const data = new Uint8Array(await response.arrayBuffer());
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.subarray(0, 12) },
      aes,
      data.subarray(12),
    );
    return readRecipes(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
}
