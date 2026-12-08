import { describe, expect, it } from "vitest";
import { encodeRequest, newId, PROTOCOL_VERSION, readReply } from "./protocol.ts";

describe("encodeRequest", () => {
  it("puts the protocol version and the key in the body", () => {
    const body = JSON.parse(encodeRequest("secret", { action: "load" }));
    expect(body).toEqual({ v: PROTOCOL_VERSION, key: "secret", action: "load" });
  });
});

describe("readReply", () => {
  it("accepts our JSON answer", () => {
    expect(readReply('{"ok":true,"v":1,"data":{"saved":2}}')).toEqual({
      kind: "ok",
      data: { saved: 2 },
    });
  });

  it("treats an HTML error page from Google as try-again, never as saved", () => {
    const html = "<!DOCTYPE html><html><body>Service invoked too many times</body></html>";
    expect(readReply(html)).toEqual({ kind: "retry", reason: "not-json" });
  });

  it("treats JSON of another shape as try-again", () => {
    expect(readReply('{"result":"done"}')).toEqual({ kind: "retry", reason: "unknown-shape" });
    expect(readReply("[1,2]")).toEqual({ kind: "retry", reason: "unknown-shape" });
    expect(readReply("null")).toEqual({ kind: "retry", reason: "unknown-shape" });
  });

  it("tells a wrong key apart from other refusals", () => {
    expect(readReply('{"ok":false,"v":1,"error":"bad-key"}')).toEqual({ kind: "unauthorized" });
    expect(readReply('{"ok":false,"v":1,"error":"bad-request"}')).toEqual({
      kind: "rejected",
      error: "bad-request",
    });
  });

  it("treats a busy or crashed script as try-again", () => {
    expect(readReply('{"ok":false,"v":1,"error":"busy"}')).toEqual({
      kind: "retry",
      reason: "busy",
    });
    expect(readReply('{"ok":false,"v":1,"error":"internal"}')).toEqual({
      kind: "retry",
      reason: "internal",
    });
  });

  it("notices a script copy with another protocol version", () => {
    expect(readReply('{"ok":true,"v":2,"data":{}}')).toEqual({
      kind: "outdated",
      scriptVersion: 2,
    });
  });
});

describe("newId", () => {
  it("makes the id on the phone from random bytes", () => {
    const id = newId("t", (bytes) => bytes.fill(171));
    expect(id).toBe("t-abababababababab");
  });

  it("does not repeat", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newId("s")));
    expect(ids.size).toBe(1000);
  });
});
