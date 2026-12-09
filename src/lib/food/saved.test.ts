import { describe, expect, test } from "vitest";
import { DEFAULT_SHAKE } from "./data/shakes.ts";
import { setBase, unswap, removeMember, setShakeSwap } from "./edit.ts";
import { packText, planLink, unpackText } from "./link.ts";
import type { Member } from "./model.ts";
import { backupText, freshSaved, readSaved, restore } from "./saved.ts";

const TODAY = "2026-12-09";
const ola: Member = { id: "p1", name: "Ola", kcal: 2500, skip: [], hidden: [] };

/** A backup file made by the old Jedzonko of the portfolio, with the key of the book in it. */
const OLD_BACKUP = JSON.stringify({
  app: "jedzonko",
  kind: "backup",
  version: 1,
  exported: "2026-11-30T10:00:00.000Z",
  data: {
    members: [
      { id: "a1", name: "Mateusz", kcal: 2800, skip: ["mushrooms", "nope"], hidden: [], boxes: 3 },
      { id: "a2", name: "", kcal: 99999, hidden: ["breakfast:skyr"] },
    ],
    start: "2026-11-29",
    length: 30,
    off: ["2026-12-01", "2026-12-24"],
    swaps: { "2026-11-29:warm": "chili", "2026-12-13:warm": "curry" },
    checked: ["2026-12-13:chicken", "2026-12-06:rice", "plan:rice"],
    own: true,
    hidden: ["warm:gyros"],
    bases: { "warm:chili": "buckwheat", "warm:x": "chicken" },
    folded: ["who"],
  },
  key: "secret-key-of-the-book",
});

describe("kopia i zapis", () => {
  test("stara kopia z portfolio się wczytuje, bez klucza książki", () => {
    const saved = restore(OLD_BACKUP, TODAY);
    expect(saved).not.toBeNull();
    expect(saved?.members).toEqual([
      { id: "a1", name: "Mateusz", kcal: 2800, skip: ["mushrooms"], hidden: [], boxes: 3 },
      { id: "a2", name: "", kcal: 4000, skip: [], hidden: ["breakfast:skyr"] },
    ]);
    expect(saved?.start).toBe("2026-11-29");
    expect(saved?.off).toEqual(["2026-12-24"]);
    expect(saved?.swaps).toEqual({ "2026-12-13:warm": "curry" });
    expect(saved?.checked).toEqual(["2026-12-13:chicken", "plan:rice"]);
    expect(saved?.bases).toEqual({ "warm:chili": "buckwheat" });
    expect(saved?.own).toBe(true);
    expect(saved?.shakes).toEqual([]);
    expect(saved?.blockShake).toBe(DEFAULT_SHAKE);
    expect(JSON.stringify(saved)).not.toContain("secret-key-of-the-book");
  });

  test("plan, który się skończył, zaczyna się od nowa od najbliższego gotowania", () => {
    const old = JSON.parse(OLD_BACKUP);
    old.data.start = "2026-10-04";
    const saved = restore(JSON.stringify(old), TODAY);
    expect(saved?.start).toBe("2026-12-09");
    expect(saved?.checked).toEqual(["2026-12-13:chicken"]);
  });

  test("zły plik to null, brak zapisu to świeży plan z ludźmi domu", () => {
    expect(restore("{}", TODAY)).toBeNull();
    expect(restore("nie json", TODAY)).toBeNull();
    expect(
      restore(JSON.stringify({ app: "jedzonko", kind: "backup", data: {} }), TODAY),
    ).toBeNull();
    const fresh = readSaved(null, () => [ola], TODAY);
    expect(fresh).toEqual(freshSaved([ola], TODAY));
    expect(fresh.start).toBe("2026-12-09");
  });

  test("kopia i link nie mają klucza, a zapis wraca taki sam", () => {
    const saved = freshSaved([ola], TODAY);
    setShakeSwap(saved, { day: "2026-12-14", member: "p1", meal: "box", shake: "green" });
    saved.shakes = [{ id: "mine", name: "Mój", per: { kefir: 250 } }];
    const file = backupText(saved, "2026-12-09T10:00:00.000Z");
    expect(file).not.toContain("key");
    expect(restore(file, TODAY)).toEqual(saved);
    expect(readSaved(JSON.stringify(saved), () => [], TODAY)).toEqual(saved);
  });

  test("zamiany szejkiem: przeszłe znikają, jedna na osobę, dzień i posiłek", () => {
    const saved = freshSaved([ola], TODAY);
    saved.shakeSwaps = [
      { day: "2026-12-01", member: "p1", meal: "box", shake: "green" },
      { day: "2026-12-14", member: "p1", meal: "box", shake: "green" },
      { day: "2026-12-14", member: "p1", meal: "box", shake: "whey" },
    ];
    const read = readSaved(JSON.stringify(saved), () => [], TODAY);
    expect(read.shakeSwaps).toEqual([
      { day: "2026-12-14", member: "p1", meal: "box", shake: "whey" },
    ]);
  });
});

describe("zmiany planu", () => {
  test("własny dodatek dania znika, gdy wraca jego dodatek; cofnięcie zamian gotowania", () => {
    const saved = freshSaved([ola], TODAY);
    setBase(saved, "warm:gyros", "buckwheat", "rice");
    expect(saved.bases).toEqual({ "warm:gyros": "buckwheat" });
    setBase(saved, "warm:gyros", "rice", "rice");
    expect(saved.bases).toEqual({});
    saved.swaps = { "2026-12-13:warm": "chili", "2026-12-16:salad": "tuna" };
    unswap(saved, ["2026-12-13"]);
    expect(saved.swaps).toEqual({ "2026-12-16:salad": "tuna" });
  });

  test("usunięta osoba zabiera swoje szejki", () => {
    const saved = freshSaved([ola, { ...ola, id: "p2" }], TODAY);
    setShakeSwap(saved, { day: "2026-12-14", member: "p2", meal: "box", shake: "green" });
    removeMember(saved, "p2");
    expect(saved.members.map((member) => member.id)).toEqual(["p1"]);
    expect(saved.shakeSwaps).toEqual([]);
  });
});

describe("plan w linku", () => {
  test("kod wraca do tekstu, link prowadzi do Jedzonka", async () => {
    const text = backupText(freshSaved([ola], TODAY));
    const code = await packText(text);
    expect(code).toMatch(/^[\w-]+$/);
    expect(await unpackText(code)).toBe(text);
    expect(planLink("https://x.pl/app/", code)).toBe(`https://x.pl/app/#/jedzonko?plan=${code}`);
    expect(await unpackText("zepsuty")).toBeNull();
  });
});
