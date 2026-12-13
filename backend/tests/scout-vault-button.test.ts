/**
 * "Show my passport" under Scout's answer (Dec 13 2026; Ken: "Yes, on your suggestion about Face ID"). Written before
 * the code. "Fixed", in Ken's words of Oct 4: "unless the info passes through the vault in a safe way, Wander should not
 * surprise people by surfacing their personal info" — so on a trip built from a plan:
 *   - Scout reads its asker's own passport, visa or insurance as locked, and is told a button under the answer shows it
 *     after Face ID or their PIN; the number never reaches Scout, the reply or the saved conversation;
 *   - the reply names the paper (id and kind only) so the phone can draw the button, and the saved answer keeps it, so
 *     the button is there again after Wander is reopened;
 *   - someone else's locked paper: "Only <name> can open it", and no button;
 *   - a ticket isn't locked and draws no button;
 *   - Scout's rule 18 says "the button under the answer", never "opening their vault in Profile";
 *   - Japan's trip: exactly as it was (the Profile words, no button; scout-japan-unchanged holds its prompt).
 * Invented people only. The model is stubbed: no paid call.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, makeJapan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
const script = vi.hoisted(() => [] as { stop_reason: string; content: any[] }[]);
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(p);
          const next = script.shift();
          const usage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
          if (next) return { id: "stub", type: "message", role: "assistant", model: "stub", stop_sequence: null, ...next, usage };
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null,
            content: [{ type: "text", text: "(stub)", citations: null }], usage };
        },
      };
    }
  }
  return { ...real, default: Fake };
});

process.env.JWT_SECRET = "test-secret-scout-vault";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool } = await import("../src/routes/chat.js");
const prisma = new PrismaClient();

const PLAN = NAMES_OF["vault-plan"], JP = NAMES_OF["vault-japan"];
const NUMBER = "QZ7781234";        // made up; must never leave the vault
const SAMS = "QZ5550001";
const who = (n: string, id: string) => ({ code: n, displayName: n, travelerId: id });

let plan: Awaited<ReturnType<typeof makePlan>>;
let japan: Awaited<ReturnType<typeof makeJapan>>;
let patPassport = "", patVisa = "", patTicket = "";

async function paper(tripId: string, code: string, type: string, data: object, o: { label?: string; isPrivate?: boolean } = {}) {
  const profile = await prisma.travelerProfile.upsert({
    where: { tripId_userCode: { tripId, userCode: code } }, update: {}, create: { tripId, userCode: code, displayName: code },
  });
  return (await prisma.travelerDocument.create({ data: { profileId: profile.id, type: type as any, data: data as any, label: o.label ?? null, isPrivate: o.isPrivate ?? false } })).id;
}

beforeAll(async () => {
  await cleanFixtures(prisma, "vault-plan");
  await cleanFixtures(prisma, "vault-japan");
  plan = await makePlan(prisma, "vault-plan");
  japan = await makeJapan(prisma, "vault-japan");
  patPassport = await paper(plan.tripId, PLAN.a, "passport", { number: NUMBER, country: "USA", expiry: "2031-05-14" });
  patVisa = await paper(plan.tripId, PLAN.a, "visa", { country: "Vietnam", number: "E-VISA-1" }, { label: "Vietnam" });
  patTicket = await paper(plan.tripId, PLAN.a, "ticket", { carrier: "Airline", referenceNumber: "ABC123" });
  await paper(plan.tripId, PLAN.b, "passport", { number: SAMS });
  await paper(japan.tripId, JP.a, "passport", { number: NUMBER });
});

afterAll(async () => {
  await cleanFixtures(prisma, "vault-plan");
  await cleanFixtures(prisma, "vault-japan");
  await prisma.$disconnect();
});

describe("Scout's tools on a trip built from a plan", () => {
  it("get_my_documents: own passport and visa locked, told about the button, named for it; the number nowhere", async () => {
    const out: any = await executeTool("get_my_documents", { tripId: plan.tripId }, who(PLAN.a, plan.travelers.pat));
    const all = JSON.stringify(out);
    expect(all).not.toContain(NUMBER);
    expect(all).not.toContain("E-VISA-1");
    const pass = out.result.find((d: any) => d.id === patPassport);
    expect(pass.data.locked).toBe(true);
    // (the button's own words, so Scout's answer and the button agree — the first real answer sent Ken to "your documents")
    expect(pass.data.howToSee).toMatch(/^A button reading "Show my passport" is right under your answer: tell them to tap it/);
    expect(pass.data.howToSee).toMatch(/Face ID or their vault PIN/);
    expect(out.result.find((d: any) => d.id === patVisa).data.howToSee).toMatch(/"Show my visa"/);
    expect(out.vault).toEqual([{ id: patPassport, type: "passport" }, { id: patVisa, type: "visa", label: "Vietnam" }]);
    // (a ticket isn't locked: Scout reads it, and it draws no button)
    expect(out.result.find((d: any) => d.id === patTicket).data.referenceNumber).toBe("ABC123");
  });

  it("get_shared_documents: someone else's passport says only they can open it; no button from here", async () => {
    const out: any = await executeTool("get_shared_documents", { tripId: plan.tripId }, who(PLAN.a, plan.travelers.pat));
    const all = JSON.stringify(out);
    expect(all).not.toContain(NUMBER);
    expect(all).not.toContain(SAMS);
    const sams = out.result.find((p: any) => p.traveler === PLAN.b).documents[0];
    expect(sams.data.howToSee).toBe(`Only ${PLAN.b} can open it.`);
    expect(out.vault).toBeUndefined();
  });

  it("a person with no papers: an empty list, no button", async () => {
    const out: any = await executeTool("get_my_documents", { tripId: plan.tripId }, who("Nobody Hashvplan", plan.travelers.sam));
    expect(out.result).toEqual([]);
    expect(out.vault ?? []).toEqual([]);
  });
});

describe("Japan's trip, as it was", () => {
  it("get_my_documents: the Profile words, no button", async () => {
    const out: any = await executeTool("get_my_documents", { tripId: japan.tripId }, who(JP.a, japan.travelers.pat));
    expect(JSON.stringify(out)).not.toContain(NUMBER);
    expect(out.result[0].data.howToSee).toBe("Open your vault in Profile to see these details.");
    expect(out.vault).toBeUndefined();
  });
});

describe("what the button reads: the vault's own read, opened only by its key; a wrong PIN never signs anyone out", () => {
  const tok = () => signToken({ code: PLAN.a, displayName: PLAN.a, travelerId: plan.travelers.pat });
  it("a wrong PIN is 403 'Wrong PIN' (a 401 makes the phone sign the person out); the right one opens it", async () => {
    await prisma.traveler.update({ where: { id: plan.travelers.pat }, data: { pinHash: null } });
    expect((await request(app).post("/api/vault/set-pin").set("Authorization", `Bearer ${tok()}`).send({ pin: "4826" })).status).toBe(200);
    const wrong = await request(app).post("/api/vault/unlock").set("Authorization", `Bearer ${tok()}`).send({ pin: "1111" });
    expect(wrong.status).toBe(403);
    expect(wrong.body.error).toBe("Wrong PIN");
    const right = await request(app).post("/api/vault/unlock").set("Authorization", `Bearer ${tok()}`).send({ pin: "4826" });
    expect(right.status).toBe(200);
    const locked = await request(app).get(`/api/traveler-documents/trip/${plan.tripId}`).set("Authorization", `Bearer ${tok()}`);
    expect(JSON.stringify(locked.body)).not.toContain(NUMBER);
    const open = await request(app).get(`/api/traveler-documents/trip/${plan.tripId}`).set("Authorization", `Bearer ${tok()}`).set("X-Vault-Token", right.body.vaultToken);
    expect(open.body.documents.find((d: any) => d.id === patPassport).data.number).toBe(NUMBER);
  });
});

describe("the chat route: the reply and the saved answer carry the button, never the number", () => {
  const tok = () => signToken({ code: PLAN.a, displayName: PLAN.a, travelerId: plan.travelers.pat });
  const ask = (message: string) => request(app).post("/api/chat").set("Authorization", `Bearer ${tok()}`).send({
    message, context: { page: "Home", tripId: plan.tripId }, history: [],
    clientTime: { iso: "2026-12-20T16:40:00Z", localDate: "2026-12-20", localTime: "8:40 AM", weekday: "Sunday", timeZone: "America/Los_Angeles" },
  });

  it("“What's my passport number?” → vault: [passport, visa]; rule 18 names the button; history keeps it", async () => {
    sentToModel.length = 0;
    script.push({ stop_reason: "tool_use", content: [{ type: "tool_use", id: "tu-docs", name: "get_my_documents", input: { tripId: plan.tripId } }] });
    script.push({ stop_reason: "end_turn", content: [{ type: "text", text: "It's in your vault. Tap Show my passport below and use Face ID.", citations: null }] });
    const r = await ask("What's my passport number?");
    expect(r.status).toBe(200);
    expect(r.body.vault).toEqual([{ id: patPassport, type: "passport" }, { id: patVisa, type: "visa", label: "Vietnam" }]);
    expect(JSON.stringify(r.body)).not.toContain(NUMBER);
    // (what reached the model: the locked paper, never the number)
    expect(JSON.stringify(sentToModel)).not.toContain(NUMBER);
    const system = sentToModel[0].system[0].text as string;
    expect(system).toContain("the button under the answer shows them after Face ID or their vault PIN");
    expect(system).not.toContain("opening their vault in Profile");

    const h = await request(app).get(`/api/chat/history?tripId=${plan.tripId}`).set("Authorization", `Bearer ${tok()}`);
    const last = h.body.messages.filter((m: any) => m.role === "assistant").pop();
    expect(last.vault).toEqual(r.body.vault);
    expect(JSON.stringify(h.body)).not.toContain(NUMBER);
  });

  it("a question that reads no papers: no button", async () => {
    const r = await ask("What time is it?");
    expect(r.status).toBe(200);
    expect(r.body.vault).toBeUndefined();
  });
});
