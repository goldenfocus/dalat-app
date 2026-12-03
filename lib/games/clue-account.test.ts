import { describe, expect, it, vi } from "vitest";
import { issueClueAccountProof, readClueRoomReference, verifyClueAccountProof } from "./clue-account";
import { cluePlayUrl } from "./clue-room";

describe("account-backed Team Clue Challenge", () => {
  it("binds proofs to a room and team while keeping the member stable across devices", () => {
    vi.stubEnv("CLUEDUEL_AUTH_SIGNING_KEY", "test-only-key");
    const scope = "team:a:TESTGAME23";
    const proof = issueClueAccountProof("test-user", scope, 0);
    const laterProof = issueClueAccountProof("test-user", scope, 1000);
    const member = verifyClueAccountProof(proof, scope, 1000);
    expect(member).toMatch(/^[a-f0-9]{32}$/);
    expect(verifyClueAccountProof(laterProof, scope, 1001)).toBe(member);
    expect(verifyClueAccountProof(proof, "team:b:TESTGAME23", 1000)).toBeNull();
    expect(verifyClueAccountProof(proof, "team:a:TESTGAME24", 1000)).toBeNull();
    expect(verifyClueAccountProof(proof, scope, 25 * 60 * 60 * 1000)).toBeNull();
    expect(verifyClueAccountProof("fake.forged-token", scope, 1000)).toBeNull();
    vi.unstubAllEnvs();
  });

  it("keeps the invite and signed ticket out of the navigation URL query", () => {
    const invite = "a".repeat(32);
    const url = new URL(cluePlayUrl("TESTGAME23", "a", invite, "vi", "proof.abc"));
    expect(url.searchParams.get("lang")).toBe("vi");
    expect(url.searchParams.has("account")).toBe(false);
    expect(url.hash).toBe(`#${invite}&account=proof.abc`);
    expect(readClueRoomReference({ room: "TESTGAME23", role: "screen", key: invite })).toBeNull();
  });
});
