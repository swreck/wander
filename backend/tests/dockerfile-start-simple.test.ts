/**
 * Deploy prep for the start-simple switch (lib/startSimple.ts). Production's frontend is built by the repo's Dockerfile,
 * and a Railway variable reaches `npx vite build` only through an ARG and an ENV declared before that line. Without
 * them VITE_START_SIMPLE would never reach the build, whatever Railway holds. With no Railway variable the build gets
 * the empty string, which lib/startSimple reads as off (the build byte for byte the switch-off build).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const lines = fs.readFileSync(new URL("../../Dockerfile", import.meta.url), "utf-8").split("\n").map((l) => l.trim());
const at = (line: string) => lines.indexOf(line);
const viteBuild = lines.findIndex((l) => /^RUN\s.*\bvite build\b/.test(l));

describe("Dockerfile: VITE_START_SIMPLE reaches the frontend build", () => {
  it("runs the vite build", () => {
    expect(viteBuild).toBeGreaterThan(-1);
  });
  it("declares ARG VITE_START_SIMPLE and ENV VITE_START_SIMPLE=$VITE_START_SIMPLE, in that order, before the vite build", () => {
    const arg = at("ARG VITE_START_SIMPLE");
    const env = at("ENV VITE_START_SIMPLE=$VITE_START_SIMPLE");
    expect(arg).toBeGreaterThan(-1);
    expect(env).toBeGreaterThan(arg);
    expect(env).toBeLessThan(viteBuild);
  });
});
