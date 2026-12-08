import { describe, expect, it } from "vitest";
import { KEY_P2 } from "../../apps-script/test-kit.ts";
import { connect, disconnect, MESSAGES } from "./connect.ts";
import { DEMO_KEY } from "./demo-backend.ts";
import { QUEUE_KEY } from "./sheet-sync.ts";
import { connected, LINK, memoryStore, phone, sheet, SCRIPT } from "./test-phone.ts";

describe("connect", () => {
  it("refuses something that is not our link", async () => {
    const store = memoryStore();
    const { call } = phone(sheet());
    const result = await connect(
      "https://example.com/?s=x&k=y",
      store,
      () => call,
      () => true,
    );
    expect(result).toEqual({ kind: "failed", message: MESSAGES.notALink });
  });

  it("explains a wrong or replaced key", async () => {
    const { call } = phone(sheet(), "d".repeat(64));
    const result = await connect(
      LINK("d".repeat(64)),
      memoryStore(),
      () => call,
      () => true,
    );
    expect(result).toEqual({ kind: "failed", message: MESSAGES.badKey });
  });

  it("forgets the demo and remembers who is connected", async () => {
    const store = memoryStore();
    store.data.set(DEMO_KEY, { demo: true });
    const { call } = phone(sheet(), KEY_P2);
    const result = await connect(
      LINK(KEY_P2),
      store,
      () => call,
      () => true,
    );
    expect(result).toMatchObject({ kind: "ready", connection: { scriptId: SCRIPT, person: "p2" } });
    expect(store.data.has(DEMO_KEY)).toBe(false);
  });

  it("asks before dropping changes made as another person", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "down";
    await phoneA.tick("z-1");
    const { call } = phone(services, KEY_P2);
    const questions: string[] = [];
    const result = await connect(
      LINK(KEY_P2),
      phoneA.store,
      () => call,
      (question) => {
        questions.push(question);
        return false;
      },
    );
    expect(result).toEqual({ kind: "failed", message: MESSAGES.cancelled });
    expect(questions[0]).toContain("(1)");
    expect(phoneA.store.data.has(QUEUE_KEY)).toBe(true);
  });

  it("asks before disconnecting with changes that did not reach the sheet", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "down";
    await phoneA.tick("z-1");
    expect(await disconnect(phoneA.store, () => false)).toBe(false);
    expect(await disconnect(phoneA.store, () => true)).toBe(true);
    expect([...phoneA.store.data.keys()]).toEqual([]);
  });
});
