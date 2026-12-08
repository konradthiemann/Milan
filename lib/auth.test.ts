import { describe, expect, it } from "vitest";

import { createToken, hashPassword, PARENT_TTL_MS, readCookie, verifyPassword, verifyToken } from "./auth";

describe("tokens", () => {
  it("accepts a fresh token of the same scope only", async () => {
    const token = await createToken("child");
    expect(await verifyToken(token, "child")).toBe(true);
    expect(await verifyToken(token, "parent")).toBe(false);
  });

  it("rejects tampered and expired tokens", async () => {
    const token = await createToken("parent");
    expect(await verifyToken(token.replace(/.$/, (c) => (c === "0" ? "1" : "0")), "parent")).toBe(false);
    expect(await verifyToken(token.replace("parent", "child"), "child")).toBe(false);
    const old = await createToken("parent", Date.now() - PARENT_TTL_MS - 1);
    expect(await verifyToken(old, "parent")).toBe(false);
    expect(await verifyToken("garbage", "child")).toBe(false);
    expect(await verifyToken(null, "child")).toBe(false);
  });

  it("reads cookies", () => {
    expect(readCookie("a=1; milan_session=x%2Ey; b=2", "milan_session")).toBe("x.y");
    expect(readCookie(null, "milan_session")).toBeNull();
  });
});

describe("passwords", () => {
  it("hashes and verifies", async () => {
    const hash = await hashPassword("geheim123", 1000);
    expect(hash.startsWith("pbkdf2$1000$")).toBe(true);
    expect(await verifyPassword("geheim123", hash)).toBe(true);
    expect(await verifyPassword("falsch", hash)).toBe(false);
    expect(await verifyPassword("geheim123", "broken")).toBe(false);
  });
});
