/**
 * The request limits (Nov 29 2026). Ten people on one hotel Wi-Fi share an address, so counting by address turned away the
 * sixth person to open the app. The two big limits count each SIGNED-IN person on their own (the traveler id in a token
 * that checks out); a phone with no token, or a bad one, is counted by its address as before. Sign-in and invite POSTs stay
 * per address (nobody is signed in yet), and opening an invite page has a limit of its own so it isn't counted with them.
 */
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";
import { verifyToken } from "../middleware/auth.js";

/** One plain sentence, in JSON, for every limit but Scout's (the app reads `error`) */
export const TOO_MANY = { error: "That was a lot at once. Try again in a minute." };

const ipKey = (req: Request) => ipKeyGenerator(req.ip || "unknown");

/** The person's own key: the traveler id from a token that verifies; otherwise the address's key */
export function personOrIpKey(req: Request): string {
  const header = req.headers.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    try {
      const id = verifyToken(header.slice(7))?.travelerId;
      if (id) return `traveler:${id}`;
    } catch { /* a bad or expired token is counted by its address */ }
  }
  return ipKey(req);
}

const base = { windowMs: 60 * 1000, standardHeaders: true, legacyHeaders: false, message: TOO_MANY } as const;

/**
 * A picture's own bytes. An <img> sends no token, so pictures can only be counted by address, and ten phones opening a day
 * in one hotel ask for hundreds of them in the same minute. They have a count of their own, so they never spend the
 * address's 1000 (phones keep a picture once they have it: these are first openings).
 */
export const isPicture = (req: Request): boolean =>
  req.method === "GET" && /^\/api\/(place-photos\/(?!one\/|known$|about)[^/?]+\/[^/?]+|trip-photos\/image\/[^/?]+\/[^/?]+|city-photo\/[^/?]+\/image)(\?|$)/.test(req.originalUrl || "");

/** Everything under /api but pictures: 1000 a minute per signed-in person (one person browsing makes ~250 a minute; Oct 16) */
export const makeApiLimiter = (max = 1000) => rateLimit({ ...base, max, keyGenerator: personOrIpKey, skip: isPicture });

/** Pictures: 6000 a minute per address */
export const makePictureLimiter = (max = 6000) => rateLimit({ ...base, max, keyGenerator: ipKey, skip: (req) => !isPicture(req) });

/** Scout's own sentence, as it has been since October */
export const SCOUT_BUSY = { error: "Give Scout a moment to catch up" };

/** Scout's chat: 20 a minute per person; reading a conversation back isn't asking Scout anything (Oct 4) */
export const makeChatLimiter = (max = 20) => rateLimit({ ...base, max, message: SCOUT_BUSY, keyGenerator: personOrIpKey, skip: (req) => req.method === "GET" });

/** Sign-in and joining by invite: POSTs, 30 a minute per address, shared by both routes */
export const makeLoginLimiter = (max = 30) => rateLimit({ ...base, max, keyGenerator: ipKey, skip: (req) => req.method !== "POST" });

/** Opening an invite page (GET /api/auth/join/:token): 60 a minute per address, apart from the POSTs */
export const makeJoinPageLimiter = (max = 60) => rateLimit({ ...base, max, keyGenerator: ipKey, skip: (req) => req.method !== "GET" });
