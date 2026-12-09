import { describe, expect, it } from "vitest";
import { pack, plansPayload, plansUrl, readPlansLink, unpack } from "./link.ts";
import { addOwn, addPlan, takePlans } from "./plans-edit.ts";
import { fresh } from "./saved.ts";
import type { Saved } from "./types.ts";

const NOW = Date.UTC(2026, 11, 9);

function phone(): Saved {
  const saved = fresh({ id: "p1", name: "Ola" });
  saved.programs = [{ id: "pr", name: "Próbny", plans: ["a"], weeks: 2 }];
  saved.follow.p1 = { program: "pr", from: 5, shift: 1 };
  saved.rest = 120;
  return saved;
}

describe("packing text for an address", () => {
  it("gives the same text back, Polish letters too, in address-safe characters", async () => {
    const text = JSON.stringify({ name: "Wiosłowanie żółtą sztangą", n: [1, 2, 3] }).repeat(20);
    const code = await pack(text);
    expect(code).toMatch(/^[\w-]+$/);
    expect(code.length).toBeLessThan(text.length);
    expect(await unpack(code)).toBe(text);
  });

  it("gives null for a broken or cut code", async () => {
    expect(await unpack("!!!")).toBeNull();
    expect(await unpack("abcd")).toBeNull();
    const code = await pack(JSON.stringify(phone()));
    expect(await unpack(code.slice(0, code.length / 2))).toBeNull();
  });

  it("puts the code after #/trening?plans=", () => {
    expect(plansUrl("https://x.github.io/magic-todolist/", "abc")).toBe(
      "https://x.github.io/magic-todolist/#/trening?plans=abc",
    );
  });
});

describe("plans in a link", () => {
  it("carries the plans, programs, own exercises, rest and the program followed", () => {
    const saved = phone();
    addOwn(saved, "Wiosłowanie T");
    const sent = readPlansLink(plansPayload(saved), NOW);
    expect(sent?.plans).toEqual(saved.plans);
    expect(sent?.programs).toEqual(saved.programs);
    expect(sent?.own).toEqual(saved.own);
    expect(sent?.rest).toBe(120);
    expect(sent?.follow).toEqual({ program: "pr", from: 5, shift: 1 });
  });

  it("leaves the workouts out", () => {
    expect(JSON.parse(plansPayload(phone())).data.sessions).toBeUndefined();
  });

  it("refuses another kind, a link without plans and broken text", () => {
    const payload = JSON.parse(plansPayload(phone()));
    expect(readPlansLink(JSON.stringify({ ...payload, kind: "programs" }), NOW)).toBeNull();
    payload.data.plans = [];
    expect(readPlansLink(JSON.stringify(payload), NOW)).toBeNull();
    expect(readPlansLink("", NOW)).toBeNull();
  });

  it("drops a followed program the link does not carry", () => {
    const payload = JSON.parse(plansPayload(phone()));
    payload.data.programs = [];
    expect(readPlansLink(JSON.stringify(payload), NOW)?.follow).toBeUndefined();
  });

  it("replaces the plans on the phone and keeps its workouts and own exercises", () => {
    const sender = phone();
    addPlan(sender, "Nogi");
    const sent = readPlansLink(plansPayload(sender), NOW);
    if (!sent) throw new Error("no plans");

    const other = fresh({ id: "p2", name: "Kuba" });
    other.sessions.push({
      id: "s1",
      person: "p2",
      plan: "a",
      name: "Trening A",
      start: 1,
      end: 2,
      entries: [],
    });
    addOwn(other, "Moje ćwiczenie");
    takePlans(other, sent);
    expect(other.plans.map((p) => p.name)).toEqual(["Trening A", "Trening B", "Nogi"]);
    expect(other.sessions).toHaveLength(1);
    expect(other.own.map((e) => e.name)).toEqual(["Moje ćwiczenie"]);
    expect(other.follow.p2).toEqual({ program: "pr", from: 5, shift: 1 });
    expect(other.rest).toBe(120);
  });
});
