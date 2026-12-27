import test, { after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(`${process.cwd().replace(/\\/g, "/")}/package.json`);
const { hashPassword, verifyPassword, signRoomToken, verifyRoomToken } = require("./server/auth.js");
const { validateStartupEnv } = require("./server/env.js");
const {
  getDb,
  createRoom,
  getRoomById,
  endRoom,
  setRoomReportPinned,
  cleanupExpiredRooms,
  logIntegrityEvent,
  getIntegritySummary,
} = require("./server/db.js");

test("Password hashing and room JWT verification", async () => {
  const hash = await hashPassword("secret-pass-123");
  assert.equal(await verifyPassword("secret-pass-123", hash), true);
  assert.equal(await verifyPassword("wrong-pass", hash), false);

  const token = signRoomToken({
    roomId: "room-abc-1234",
    participantId: "user-1",
    name: "Alice",
    role: "interviewer",
    expiresAt: Date.now() + 60_000,
  });
  const verified = verifyRoomToken(token);
  assert.ok(verified);
  assert.equal(verified.roomId, "room-abc-1234");
  assert.equal(verified.role, "interviewer");
  assert.equal(verifyRoomToken(`${token}tampered`), null);
});

test("validateStartupEnv accepts current valid config", () => {
  assert.doesNotThrow(() => validateStartupEnv());
});

after(async () => {
  const db = await getDb();
  await db.client.close();
});

test("cleanupExpiredRooms purges unpinned stale rooms but retains pinned reports", async () => {
  const db = await getDb();
  const unpinnedId = `test-unpinned-${crypto.randomUUID()}`;
  const pinnedId = `test-pinned-${crypto.randomUUID()}`;
  const interviewerId = `test-host-${crypto.randomUUID()}`;
  const oldEndedAt = Date.now() - 48 * 60 * 60 * 1000;

  try {
    await createRoom({
      id: unpinnedId,
      interviewerId,
      passwordHash: "hash",
      expiresAt: Date.now() + 60_000,
    });
    await endRoom(unpinnedId, { codeSnapshot: "print(1)", language: "python" });
    await db.collection("rooms").updateOne({ id: unpinnedId }, { $set: { ended_at: oldEndedAt } });

    await createRoom({
      id: pinnedId,
      interviewerId,
      passwordHash: "hash",
      expiresAt: Date.now() + 60_000,
    });
    await endRoom(pinnedId, { codeSnapshot: "print(2)", language: "python" });
    await db.collection("rooms").updateOne({ id: pinnedId }, { $set: { ended_at: oldEndedAt } });
    await setRoomReportPinned(pinnedId, true, Date.now() + 60_000);

    await logIntegrityEvent({
      roomId: unpinnedId,
      participantId: "cand-1",
      participantName: "Candidate",
      eventType: "alt_tab",
      metadata: { reason: "blur" },
    });
    const summaryBefore = await getIntegritySummary(unpinnedId);
    assert.equal(summaryBefore.totals.altTabCount, 1);

    await cleanupExpiredRooms();

    const unpinnedAfter = await getRoomById(unpinnedId);
    const pinnedAfter = await getRoomById(pinnedId);
    assert.equal(unpinnedAfter, null, "unpinned stale room should be archived");
    assert.ok(pinnedAfter, "pinned stale room should remain accessible");
    assert.equal(pinnedAfter.code_snapshot, "print(2)");
  } finally {
    await db.collection("rooms").deleteMany({ id: { $in: [unpinnedId, pinnedId] } });
    await db.collection("integrity_events").deleteMany({ roomId: { $in: [unpinnedId, pinnedId] } });
  }
});
