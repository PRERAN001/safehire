import { NextResponse } from "next/server";
import { currentAccount } from "@/server/account-session";
import { isAllowedOrigin } from "@/server/auth";
import { getDb, getRoomEvaluation, saveRoomEvaluation } from "@/server/db";
import type { HireRecommendation, InterviewEvaluation } from "@/types/evaluation";

const ROOM_ID = /^[a-zA-Z0-9-]{8,64}$/;
const VALID_RECOMMENDATIONS = new Set<HireRecommendation>([
  "strong_hire",
  "hire",
  "leaning_no",
  "no_hire",
  "pending",
]);

function parseRating(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5) {
    return value;
  }
  return null;
}

async function authorizeInterviewer(roomId: string) {
  const account = await currentAccount();
  if (!account) return { error: "Sign in to continue.", status: 401 as const };
  if (account.role !== "interviewer") {
    return { error: "Only interviewers can access evaluation scorecards.", status: 403 as const };
  }
  const db = await getDb();
  const room = await db
    .collection("rooms")
    .findOne({ id: roomId }, { projection: { interviewer_id: 1 } });
  if (!room) return { error: "Room not found.", status: 404 as const };
  if (room.interviewer_id && room.interviewer_id !== account.id) {
    return { error: "Only the room host can access this scorecard.", status: 403 as const };
  }
  return { account };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  const { roomId } = await context.params;
  if (!ROOM_ID.test(roomId)) {
    return NextResponse.json({ error: "Invalid room ID." }, { status: 400 });
  }
  const auth = await authorizeInterviewer(roomId);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const evaluation = await getRoomEvaluation(roomId);
  return NextResponse.json({ ok: true, evaluation });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  const { roomId } = await context.params;
  if (!ROOM_ID.test(roomId)) {
    return NextResponse.json({ error: "Invalid room ID." }, { status: 400 });
  }
  const auth = await authorizeInterviewer(roomId);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const recommendation =
    typeof body.recommendation === "string" &&
    VALID_RECOMMENDATIONS.has(body.recommendation as HireRecommendation)
      ? (body.recommendation as HireRecommendation)
      : "pending";

  const evaluation: InterviewEvaluation = {
    problemSolving: parseRating(body.problemSolving),
    codeQuality: parseRating(body.codeQuality),
    communication: parseRating(body.communication),
    technicalDepth: parseRating(body.technicalDepth),
    recommendation,
    notes: typeof body.notes === "string" ? body.notes.slice(0, 10_000) : "",
    updatedAt: Date.now(),
  };

  await saveRoomEvaluation(roomId, evaluation);
  return NextResponse.json({ ok: true, evaluation });
}
