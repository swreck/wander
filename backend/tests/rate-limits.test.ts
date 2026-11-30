/**
 * REQUEST LIMITS (Nov 29 2026)
 *
 * The big limits count each signed-in person on their own, so ten people on one hotel Wi-Fi don't share one budget. A bad
 * or missing token is counted by address. Every limit answers 429 with a plain sentence in JSON. The real limits are off
 * under vitest (index.ts), so these use the factories on a tiny app of their own.
 */
import { describe, it, expect } from "vitest";
import request from "supertest";
import express from "express";
import type { Request } from "express";
import { ipKeyGenerator } from "express-rate-limit";

process.env.JWT_SECRET = "test-secret-rate-limits";

const { signToken } = await import("../src/middleware/auth.js");
const { personOrIpKey, isPicture, makeApiLimiter, makeChatLimiter, makeLoginLimiter, makeJoinPageLimiter, makePictureLimiter, TOO_MANY } = await import("../src/lib/rateLimits.js");

const fake = (ip: string, authorization?: string) => ({ ip, headers: authorization ? { authorization } : {} }) as unknown as Request;
const SAME_PHONE_ADDRESS = "203.0.113.7";

describe("who a request is counted as", () => {
  it("gives two different keys for two valid tokens on one address", () => {
    const a = signToken({ code: "Mira", displayName: "Mira", travelerId: "traveler-a" });
    const b = signToken({ code: "Pat", displayName: "Pat", travelerId: "traveler-b" });
    const keyA = personOrIpKey(fake(SAME_PHONE_ADDRESS, `Bearer ${a}`));
    const keyB = personOrIpKey(fake(SAME_PHONE_ADDRESS, `Bearer ${b}`));
    expect(keyA).not.toBe(keyB);
    expect(keyA).not.toBe(ipKeyGenerator(SAME_PHONE_ADDRESS));
  });

  it("counts the same person the same way on two addresses", () => {
    const a = signToken({ code: "Mira", displayName: "Mira", travelerId: "traveler-a" });
    expect(personOrIpKey(fake("203.0.113.7", `Bearer ${a}`))).toBe(personOrIpKey(fake("198.51.100.9", `Bearer ${a}`)));
  });

  it("uses the address for a garbage token", () => {
    expect(personOrIpKey(fake(SAME_PHONE_ADDRESS, "Bearer not-a-real-token"))).toBe(ipKeyGenerator(SAME_PHONE_ADDRESS));
  });

  it("uses the address for no token", () => {
    expect(personOrIpKey(fake(SAME_PHONE_ADDRESS))).toBe(ipKeyGenerator(SAME_PHONE_ADDRESS));
  });

  it("uses the address for a token signed with another secret", () => {
    // a valid-looking token that doesn't verify must never pick a person's key
    const forged = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0cmF2ZWxlcklkIjoidHJhdmVsZXItYSJ9.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    expect(personOrIpKey(fake(SAME_PHONE_ADDRESS, `Bearer ${forged}`))).toBe(ipKeyGenerator(SAME_PHONE_ADDRESS));
  });
});

describe("what a limit answers", () => {
  it("answers the third request 429 with the sentence, in JSON", async () => {
    const app = express();
    app.use(makeApiLimiter(2));
    app.get("/ping", (_req, res) => res.json({ ok: true }));
    await request(app).get("/ping").expect(200);
    await request(app).get("/ping").expect(200);
    const third = await request(app).get("/ping").expect(429);
    expect(third.headers["content-type"]).toMatch(/json/);
    expect(third.body).toEqual({ error: "That was a lot at once. Try again in a minute." });
    expect(third.body).toEqual(TOO_MANY);
  });

  it("gives each signed-in person their own count on one address", async () => {
    const app = express();
    app.use(makeApiLimiter(2));
    app.get("/ping", (_req, res) => res.json({ ok: true }));
    const a = signToken({ code: "Mira", displayName: "Mira", travelerId: "traveler-a" });
    const b = signToken({ code: "Pat", displayName: "Pat", travelerId: "traveler-b" });
    for (let i = 0; i < 2; i++) await request(app).get("/ping").set("Authorization", `Bearer ${a}`).expect(200);
    await request(app).get("/ping").set("Authorization", `Bearer ${a}`).expect(429);
    await request(app).get("/ping").set("Authorization", `Bearer ${b}`).expect(200);
  });

  it("the chat limit answers Scout's own sentence, and reading a conversation back isn't counted", async () => {
    const app = express();
    app.use(makeChatLimiter(2));
    app.get("/history", (_req, res) => res.json({ ok: true }));
    app.post("/ask", (_req, res) => res.json({ ok: true }));
    for (let i = 0; i < 5; i++) await request(app).get("/history").expect(200);
    await request(app).post("/ask").expect(200);
    await request(app).post("/ask").expect(200);
    const third = await request(app).post("/ask").expect(429);
    expect(third.body).toEqual({ error: "Give Scout a moment to catch up" });
  });

  it("knows a picture's own bytes from everything else", () => {
    const req = (method: string, originalUrl: string) => ({ method, originalUrl }) as unknown as Request;
    for (const url of ["/api/place-photos/abc123/2?v=4&size=small", "/api/place-photos/abc123/p9", "/api/trip-photos/image/xyz/small", "/api/city-photo/city-1/image"]) expect(isPicture(req("GET", url)), url).toBe(true);
    for (const url of ["/api/place-photos/known", "/api/place-photos/one/abc123", "/api/place-photos/about/abc123", "/api/place-photos/about-lines", "/api/place-photos/about-line?title=x", "/api/city-photo/city-1/info", "/api/trip-photos/trip/t1", "/api/guide/t1", "/api/auth/me"]) expect(isPicture(req("GET", url)), url).toBe(false);
    expect(isPicture(req("POST", "/api/place-photos/abc123/2"))).toBe(false);
    expect(isPicture(req("DELETE", "/api/trip-photos/image/xyz/small"))).toBe(false);
  });

  it("pictures have a count of their own: they never spend the address's count, and the rest never spends theirs", async () => {
    const app = express();
    app.use("/api", makePictureLimiter(3));
    app.use("/api", makeApiLimiter(2));
    app.get("/api/place-photos/:id/:which", (_req, res) => res.json({ ok: true }));
    app.get("/api/ping", (_req, res) => res.json({ ok: true }));
    for (let i = 0; i < 3; i++) await request(app).get("/api/place-photos/abc/1?v=0").expect(200);
    // three pictures later the address's own two are still whole
    await request(app).get("/api/ping").expect(200);
    await request(app).get("/api/ping").expect(200);
    await request(app).get("/api/ping").expect(429);
    const fourth = await request(app).get("/api/place-photos/abc/1?v=0").expect(429);
    expect(fourth.body).toEqual(TOO_MANY);
  });

  it("opening an invite page is not counted with the sign-in POSTs", async () => {
    const app = express();
    const login = makeLoginLimiter(2);
    app.use("/join", login);
    app.use("/join", makeJoinPageLimiter(3));
    app.get("/join/:token", (_req, res) => res.json({ ok: true }));
    app.post("/join/:token", (_req, res) => res.json({ ok: true }));
    await request(app).post("/join/abc").expect(200);
    await request(app).post("/join/abc").expect(200);
    const refused = await request(app).post("/join/abc").expect(429);
    expect(refused.body).toEqual(TOO_MANY);
    // the POSTs are used up; the page still opens, up to its own limit
    for (let i = 0; i < 3; i++) await request(app).get("/join/abc").expect(200);
    const page = await request(app).get("/join/abc").expect(429);
    expect(page.body).toEqual(TOO_MANY);
  });
});
