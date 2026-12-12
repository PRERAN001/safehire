import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { BUILTIN_QUESTIONS } from "@/lib/builtin-questions";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import { currentAccount } from "@/server/account-session";
import { isAllowedOrigin } from "@/server/auth";
import { createCustomQuestion, listCustomQuestions } from "@/server/db";
import type { CodingQuestion, QuestionDifficulty, QuestionTestCase } from "@/types/question";

const VALID_DIFFICULTIES = new Set<QuestionDifficulty>(["easy", "medium", "hard"]);

export async function GET() {
  const account = await currentAccount();
  if (!account) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  if (account.role !== "interviewer") {
    return NextResponse.json({ error: "Only interviewers can access the question bank." }, { status: 403 });
  }
  const custom = await listCustomQuestions(account.id);
  return NextResponse.json({
    ok: true,
    questions: [...custom, ...BUILTIN_QUESTIONS],
  });
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  const account = await currentAccount();
  if (!account) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  if (account.role !== "interviewer") {
    return NextResponse.json({ error: "Only interviewers can create questions." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 10_000) : "";
  const starterCode = typeof body.starterCode === "string" ? body.starterCode.slice(0, 50_000) : "";
  const language =
    typeof body.language === "string" && SUPPORTED_LANGUAGES.some((l) => l.id === body.language)
      ? body.language
      : "python";
  const difficulty =
    typeof body.difficulty === "string" && VALID_DIFFICULTIES.has(body.difficulty as QuestionDifficulty)
      ? (body.difficulty as QuestionDifficulty)
      : "medium";

  if (!title || !prompt) {
    return NextResponse.json({ error: "Question title and prompt are required." }, { status: 400 });
  }

  const rawCases = Array.isArray(body.testCases) ? body.testCases.slice(0, 12) : [];
  const testCases: QuestionTestCase[] = [];
  for (let i = 0; i < rawCases.length; i++) {
    const item = rawCases[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") continue;
    testCases.push({
      id: typeof item.id === "string" && item.id ? item.id.slice(0, 40) : `tc-${i + 1}`,
      label: typeof item.label === "string" && item.label.trim() ? item.label.trim().slice(0, 60) : `Case ${i + 1}`,
      stdin: typeof item.stdin === "string" ? item.stdin.slice(0, 20_000) : "",
      expectedOutput: typeof item.expectedOutput === "string" ? item.expectedOutput.slice(0, 20_000) : "",
      hidden: Boolean(item.hidden),
    });
  }

  const question: CodingQuestion = {
    id: crypto.randomUUID(),
    title,
    difficulty,
    prompt,
    language,
    starterCode,
    testCases,
    createdAt: Date.now(),
  };

  await createCustomQuestion(account.id, question);
  return NextResponse.json({ ok: true, question }, { status: 201 });
}
