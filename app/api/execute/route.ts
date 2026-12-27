import { storeExecution } from "@/server/mongo-report-store";
import { authenticatedRoomToken } from "@/server/account-session";
import { NextResponse } from "next/server";
import { executeWithJudge0 } from "@/lib/judge0";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import {
  checkRateLimit,
  extractClientIp,
  isAllowedOrigin,
} from "@/server/auth";
import { getRoomById, hasReportActivityWindow, saveReportActivity } from "@/server/db";
import type { ExecutionResult, TestCaseExecutionResult, TestCaseInput } from "@/types/execution";

const MAX_CODE_BYTES = 100_000;
const MAX_STDIN_BYTES = 100_000;
const MAX_TEST_CASES = 8;

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }

  const auth = await authenticatedRoomToken(request);
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized. Join a room with a valid password first." },
      { status: 401 },
    );
  }

  const room = await getRoomById(auth.roomId);
  if (!room || room.status !== "active" || room.expires_at <= Date.now()) {
    return NextResponse.json(
      { error: "This interview session is no longer active." },
      { status: 403 },
    );
  }

  const ip = extractClientIp(request);
  const participantLimit = await checkRateLimit({
    key: `exec:user:${auth.roomId}:${auth.participantId}`,
    maxAttempts: 15,
    windowMs: 60 * 1000,
  });
  if (!participantLimit.allowed) {
    return NextResponse.json(
      {
        error: `Execution rate limit reached. Wait ${participantLimit.retryAfterSeconds}s before running again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(participantLimit.retryAfterSeconds) },
      },
    );
  }

  const ipLimit = await checkRateLimit({
    key: `exec:ip:${ip}`,
    maxAttempts: 30,
    windowMs: 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many executions from this network. Wait ${ipLimit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Request body must be an object." },
      { status: 400 },
    );
  }

  const { sourceCode, language, stdin, testCases: rawTestCases } = body as Record<string, unknown>;

  if (typeof sourceCode !== "string" || !sourceCode.trim()) {
    return NextResponse.json(
      { error: "Source code cannot be empty." },
      { status: 400 },
    );
  }

  if (Buffer.byteLength(sourceCode, "utf-8") > MAX_CODE_BYTES) {
    return NextResponse.json(
      { error: "Source code exceeds the 100 KB limit." },
      { status: 413 },
    );
  }

  if (
    typeof language !== "string" ||
    !SUPPORTED_LANGUAGES.some((item) => item.id === language)
  ) {
    return NextResponse.json(
      { error: "Unsupported programming language." },
      { status: 400 },
    );
  }

  const normalizedStdin = typeof stdin === "string" ? stdin : "";
  if (Buffer.byteLength(normalizedStdin, "utf-8") > MAX_STDIN_BYTES) {
    return NextResponse.json(
      { error: "Standard input exceeds the 100 KB limit." },
      { status: 413 },
    );
  }

  let parsedTestCases: TestCaseInput[] | null = null;
  if (Array.isArray(rawTestCases) && rawTestCases.length > 0) {
    if (rawTestCases.length > MAX_TEST_CASES) {
      return NextResponse.json(
        { error: `At most ${MAX_TEST_CASES} test cases can be run at once.` },
        { status: 400 },
      );
    }
    parsedTestCases = [];
    for (let i = 0; i < rawTestCases.length; i++) {
      const tc = rawTestCases[i] as Record<string, unknown> | null;
      if (!tc || typeof tc !== "object") continue;
      const tcStdin = typeof tc.stdin === "string" ? tc.stdin : "";
      const tcExpected = typeof tc.expectedOutput === "string" ? tc.expectedOutput : "";
      if (
        Buffer.byteLength(tcStdin, "utf-8") > MAX_STDIN_BYTES ||
        Buffer.byteLength(tcExpected, "utf-8") > MAX_STDIN_BYTES
      ) {
        return NextResponse.json(
          { error: "Test case input/output exceeds the 100 KB limit." },
          { status: 413 },
        );
      }
      parsedTestCases.push({
        id: typeof tc.id === "string" && tc.id ? tc.id.slice(0, 40) : `tc-${i + 1}`,
        label: typeof tc.label === "string" && tc.label.trim() ? tc.label.trim().slice(0, 60) : `Case ${i + 1}`,
        stdin: tcStdin,
        expectedOutput: tcExpected,
        hidden: Boolean(tc.hidden),
      });
    }
    if (parsedTestCases.length === 0) parsedTestCases = null;
  }

  if (auth.role === "interviewee") {
    const startedAt = Date.now();
    try {
      if (await hasReportActivityWindow(auth.roomId, auth.participantId, startedAt)) {
        await saveReportActivity(auth.roomId, auth.participantId, "run", startedAt);
      }
    } catch (error) {
      console.error("Could not save report run activity:", error);
    }
  }

  let result: ExecutionResult;
  if (parsedTestCases) {
    const suiteResults: TestCaseExecutionResult[] = [];
    let firstCompileOutput = "";
    let firstStderr = "";
    let firstMessage = "";
    let firstError: string | undefined;
    let maxMemory: number | null = null;
    let totalTime = 0;
    let hasTime = false;

    for (let i = 0; i < parsedTestCases.length; i++) {
      const tc = parsedTestCases[i];
      const caseResult = await executeWithJudge0({
        sourceCode,
        language,
        stdin: tc.stdin,
      });
      if (caseResult.compileOutput && !firstCompileOutput) firstCompileOutput = caseResult.compileOutput;
      if (caseResult.stderr && !firstStderr) firstStderr = caseResult.stderr;
      if (caseResult.message && !firstMessage) firstMessage = caseResult.message;
      if (caseResult.error && !firstError) firstError = caseResult.error;
      if (caseResult.memory !== null) {
        maxMemory = Math.max(maxMemory ?? 0, caseResult.memory);
      }
      if (caseResult.time) {
        const parsedTime = Number.parseFloat(caseResult.time);
        if (!Number.isNaN(parsedTime)) {
          totalTime += parsedTime;
          hasTime = true;
        }
      }

      const passed =
        caseResult.ok &&
        normalizeOutput(caseResult.stdout) === normalizeOutput(tc.expectedOutput);

      suiteResults.push({
        id: tc.id,
        label: tc.label,
        hidden: tc.hidden,
        passed,
        expectedOutput: tc.hidden ? "" : tc.expectedOutput,
        actualOutput: tc.hidden ? "" : caseResult.stdout,
        statusId: caseResult.statusId,
        statusDescription: passed
          ? "Passed"
          : caseResult.ok
            ? "Wrong Answer"
            : caseResult.statusDescription,
        time: caseResult.time,
        memory: caseResult.memory,
        error: caseResult.error,
      });

      // Short-circuit remaining cases on compilation error or sandbox outage
      if (caseResult.statusId === 6 || caseResult.error) {
        for (let j = i + 1; j < parsedTestCases.length; j++) {
          const rest = parsedTestCases[j];
          suiteResults.push({
            id: rest.id,
            label: rest.label,
            hidden: rest.hidden,
            passed: false,
            expectedOutput: rest.hidden ? "" : rest.expectedOutput,
            actualOutput: "",
            statusId: caseResult.statusId,
            statusDescription: caseResult.statusDescription,
            time: null,
            memory: null,
            error: caseResult.error,
          });
        }
        break;
      }
    }

    const passedCount = suiteResults.filter((r) => r.passed).length;
    const allPassed = passedCount === suiteResults.length;
    result = {
      ok: allPassed,
      language,
      statusId: firstError ? 0 : allPassed ? 3 : suiteResults[0]?.statusId === 6 ? 6 : 4,
      statusDescription: firstError
        ? "Execution Error"
        : allPassed
          ? `All ${suiteResults.length} Passed`
          : `${passedCount}/${suiteResults.length} Passed`,
      stdout: "",
      stderr: firstStderr,
      compileOutput: firstCompileOutput,
      message: firstMessage,
      exitCode: allPassed ? 0 : 1,
      exitSignal: null,
      time: hasTime ? totalTime.toFixed(3) : null,
      memory: maxMemory,
      ranAt: new Date().toISOString(),
      ...(firstError ? { error: firstError } : {}),
      suiteResults,
    };
  } else {
    result = await executeWithJudge0({
      sourceCode,
      language,
      stdin: normalizedStdin,
    });
  }

  const run = {
    roomId: auth.roomId,
    ranBy: auth.name,
    language: result.language,
    statusDescription: result.statusDescription,
    exitCode: result.exitCode,
    timeSec: result.time,
    memoryKb: result.memory,
  };
  try {
    await storeExecution(run, room.expires_at);
  } catch {
    return NextResponse.json({ ...result, ranBy: auth.name, error: result.error || "The execution result could not be saved." }, { status: 503 });
  }

  return NextResponse.json(
    { ...result, ranBy: auth.name },
    { status: result.error ? 502 : 200 },
  );
}
