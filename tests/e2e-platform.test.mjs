import test, { after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const require = createRequire(`${process.cwd().replace(/\\/g, "/")}/package.json`);
const { io } = require("socket.io-client");
const { getDb } = require("./server/db.js");

const WEB_PORT = 3010;
const SIG_PORT = 3011;
const BASE_WEB = `http://localhost:${WEB_PORT}`;
const BASE_SIG = `http://localhost:${SIG_PORT}`;

function waitForPort(url, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) reject(new Error(`Timed out waiting for ${url}`));
        else setTimeout(attempt, 350);
      });
    };
    attempt();
  });
}

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }
  update(res) {
    for (const raw of res.headers.getSetCookie?.() ?? []) {
      const pair = raw.split(";")[0];
      const idx = pair.indexOf("=");
      if (idx > 0) this.cookies.set(pair.slice(0, idx), pair.slice(idx + 1));
    }
  }
  header() {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

async function registerAndSignIn(jar, { username, email, password, role }) {
  const testIp = `127.0.99.${Math.floor(Math.random() * 200) + 1}`;
  const regRes = await fetch(`${BASE_WEB}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_WEB, "X-Forwarded-For": testIp },
    body: JSON.stringify({ username, email, password }),
  });
  assert.equal(regRes.status, 201);

  const dupRes = await fetch(`${BASE_WEB}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_WEB, "X-Forwarded-For": testIp },
    body: JSON.stringify({ username, email, password }),
  });
  assert.equal(dupRes.status, 409);

  const csrfRes = await fetch(`${BASE_WEB}/api/auth/csrf`);
  jar.update(csrfRes);
  const { csrfToken } = await csrfRes.json();

  const loginRes = await fetch(`${BASE_WEB}/api/auth/callback/credentials`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
    body: new URLSearchParams({ csrfToken, identifier: email, password, role, json: "true" }).toString(),
    redirect: "manual",
  });
  jar.update(loginRes);

  const sessionRes = await fetch(`${BASE_WEB}/api/auth/session`, { headers: { Cookie: jar.header() } });
  const session = await sessionRes.json();
  assert.equal(session?.user?.role, role);
  return session.user;
}

function connectSocket(token, roomId, name) {
  return new Promise((resolve, reject) => {
    const socket = io(BASE_SIG, { auth: { token }, transports: ["websocket"] });
    const timer = setTimeout(() => {
      socket.disconnect();
      reject(new Error(`Socket timeout for ${name}`));
    }, 10000);
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    socket.on("connect", () => {
      socket.emit("room:join", { roomId, name }, (ack) => {
        clearTimeout(timer);
        if (!ack?.ok) reject(new Error(ack?.error || "join failed"));
        else resolve({ socket, ack });
      });
    });
  });
}

test("Full hiring platform API, security, Socket.IO, Judge0, scorecard, and report flow", async () => {
  const env = {
    ...process.env,
    SIGNALING_PORT: String(SIG_PORT),
    WEB_ORIGIN: BASE_WEB,
    NEXT_PUBLIC_SIGNALING_URL: BASE_SIG,
    NEXTAUTH_URL: BASE_WEB,
    NEXTAUTH_SECRET: "test-e2e-nextauth-secret-32-chars-min",
    JWT_SECRET: "test-e2e-room-jwt-secret-32-chars-min",
  };

  const nextProc = spawn("npx", ["next", "dev", "-p", String(WEB_PORT)], {
    cwd: process.cwd(),
    shell: true,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const sigProc = spawn("node", ["server/signaling-server.js"], {
    cwd: process.cwd(),
    shell: false,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  const killProcs = () => {
    try {
      if (process.platform === "win32") {
        if (nextProc.pid) spawn("taskkill", ["/PID", String(nextProc.pid), "/T", "/F"], { stdio: "ignore" });
        if (sigProc.pid) spawn("taskkill", ["/PID", String(sigProc.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        nextProc.kill("SIGTERM");
        sigProc.kill("SIGTERM");
      }
    } catch {}
  };

  const testUserIds = [];
  let testRoomId = null;
  let customQuestionId = null;

  try {
    const db = await getDb();
    await db.collection("rate_limits").deleteMany({ _id: { $regex: "^register:" } });

    await Promise.all([
      waitForPort(`${BASE_WEB}/api/rooms/nonexistent-room-1234`),
      waitForPort(`${BASE_SIG}/socket.io/?EIO=4&transport=polling`),
    ]);

    const suffix = Date.now().toString(36);
    const hostJar = new CookieJar();
    const guestJar = new CookieJar();
    const thirdJar = new CookieJar();

    const hostUser = await registerAndSignIn(hostJar, {
      username: `e2ehost_${suffix}`,
      email: `e2ehost_${suffix}@example.com`,
      password: "Password123!",
      role: "interviewer",
    });
    const guestUser = await registerAndSignIn(guestJar, {
      username: `e2eguest_${suffix}`,
      email: `e2eguest_${suffix}@example.com`,
      password: "Password123!",
      role: "interviewee",
    });
    const thirdUser = await registerAndSignIn(thirdJar, {
      username: `e2ethird_${suffix}`,
      email: `e2ethird_${suffix}@example.com`,
      password: "Password123!",
      role: "interviewee",
    });
    testUserIds.push(hostUser.id, guestUser.id, thirdUser.id);

    // Interviewee cannot create rooms
    const forbiddenCreate = await fetch(`${BASE_WEB}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: guestJar.header() },
      body: JSON.stringify({ password: "room-password" }),
    });
    assert.equal(forbiddenCreate.status, 403);

    // Host creates room with custom TTL
    const createRes = await fetch(`${BASE_WEB}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: hostJar.header() },
      body: JSON.stringify({ password: "room-password", ttlMinutes: 60 }),
    });
    const createData = await createRes.json();
    assert.equal(createRes.status, 201);
    testRoomId = createData.roomId;

    // Guest joins room; 3rd account is rejected
    const joinRes = await fetch(`${BASE_WEB}/api/rooms/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: guestJar.header() },
      body: JSON.stringify({ roomId: testRoomId, password: "room-password" }),
    });
    const joinData = await joinRes.json();
    assert.equal(joinRes.status, 200);

    const thirdJoin = await fetch(`${BASE_WEB}/api/rooms/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: thirdJar.header() },
      body: JSON.stringify({ roomId: testRoomId, password: "room-password" }),
    });
    assert.equal(thirdJoin.status, 409);

    // Connect both over Socket.IO
    const hostConn = await connectSocket(createData.token, testRoomId, hostUser.name);
    const guestConn = await connectSocket(joinData.token, testRoomId, guestUser.name);

    // Prepare report participant registration
    await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${createData.token}`, Origin: BASE_WEB },
    });
    await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${joinData.token}`, Origin: BASE_WEB },
    });

    // Interviewee cannot end session (HTTP 403 and Socket room:end ignored)
    const guestEndHttp = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/end`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: guestJar.header(), Authorization: `Bearer ${joinData.token}` },
      body: JSON.stringify({}),
    });
    assert.equal(guestEndHttp.status, 403);
    guestConn.socket.emit("room:end");
    await new Promise((r) => setTimeout(r, 250));
    const roomCheck = await (await fetch(`${BASE_WEB}/api/rooms/${testRoomId}`)).json();
    assert.equal(roomCheck.status, "active");

    // Questions API: interviewee forbidden, host can list/create/delete
    const guestQRes = await fetch(`${BASE_WEB}/api/questions`, { headers: { Cookie: guestJar.header() } });
    assert.equal(guestQRes.status, 403);
    const hostQList = await (await fetch(`${BASE_WEB}/api/questions`, { headers: { Cookie: hostJar.header() } })).json();
    assert.ok(hostQList.questions.length >= 3);

    const qCreateRes = await fetch(`${BASE_WEB}/api/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: hostJar.header() },
      body: JSON.stringify({
        title: "Echo Test",
        difficulty: "easy",
        language: "python",
        prompt: "Print input doubled",
        testCases: [{ id: "1", label: "Visible", stdin: "hi", expectedOutput: "hi", hidden: false }],
      }),
    });
    const qCreateData = await qCreateRes.json();
    assert.equal(qCreateRes.status, 201);
    customQuestionId = qCreateData.question.id;

    // Multi-test-case execution against AWS Judge0 (including hidden case masking)
    const suiteRes = await fetch(`${BASE_WEB}/api/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_WEB,
        Cookie: guestJar.header(),
        Authorization: `Bearer ${joinData.token}`,
      },
      body: JSON.stringify({
        sourceCode: "import sys\nprint(sys.stdin.read().strip())",
        language: "python",
        stdin: "",
        testCases: [
          { id: "c1", label: "Public pass", stdin: "alpha\n", expectedOutput: "alpha", hidden: false },
          { id: "c2", label: "Hidden pass", stdin: "secret\n", expectedOutput: "secret", hidden: true },
        ],
      }),
    });
    const suiteData = await suiteRes.json();
    assert.equal(suiteRes.status, 200, JSON.stringify(suiteData));
    assert.equal(suiteData.ok, true);
    assert.equal(suiteData.suiteResults.length, 2);
    assert.equal(suiteData.suiteResults[0].actualOutput.trim(), "alpha");
    assert.equal(suiteData.suiteResults[1].expectedOutput, "");
    assert.equal(suiteData.suiteResults[1].actualOutput, "");

    // Scorecard API: interviewee blocked, host can PUT/GET
    const guestEvalRes = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/evaluation`, {
      headers: { Cookie: guestJar.header() },
    });
    assert.equal(guestEvalRes.status, 403);

    const evalPut = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/evaluation`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: hostJar.header() },
      body: JSON.stringify({
        problemSolving: 5,
        codeQuality: 4,
        communication: 5,
        technicalDepth: 4,
        recommendation: "strong_hire",
        notes: "Strong explanation and clean code.",
      }),
    });
    assert.equal(evalPut.status, 200);

    // Host ends session -> report & pinning
    const endRes = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/end`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_WEB,
        Cookie: hostJar.header(),
        Authorization: `Bearer ${createData.token}`,
      },
      body: JSON.stringify({ codeSnapshot: "print('final')", language: "python" }),
    });
    assert.equal(endRes.status, 200);

    const guestReportRes = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/report`, {
      headers: { Cookie: guestJar.header(), Authorization: `Bearer ${joinData.token}` },
    });
    assert.equal(guestReportRes.status, 403);

    const pinRes = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/report`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Origin: BASE_WEB, Cookie: hostJar.header() },
      body: JSON.stringify({ pinned: true }),
    });
    assert.equal(pinRes.status, 200);

    const hostReportRes = await fetch(`${BASE_WEB}/api/rooms/${testRoomId}/report`, {
      headers: { Cookie: hostJar.header(), Authorization: `Bearer ${createData.token}` },
    });
    const report = await hostReportRes.json();
    assert.equal(hostReportRes.status, 200);
    assert.equal(report.pinned, true);
    assert.equal(report.evaluation?.recommendation, "strong_hire");
    assert.equal(report.execution.runCount, 1);
    assert.equal(report.execution.runs.length, 1);
    assert.equal(report.codeSnapshot, "print('final')");

    hostConn.socket.disconnect();
    guestConn.socket.disconnect();
  } finally {
    killProcs();
    const db = await getDb();
    await db.collection("users").deleteMany({ id: { $in: testUserIds } });
    if (testRoomId) {
      await Promise.all(
        ["rooms", "execution_logs", "report_participants", "integrity_events", "report_activity", "active_participants"]
          .map((col) => db.collection(col).deleteMany(col === "rooms" ? { id: testRoomId } : { roomId: testRoomId })),
      );
    }
    if (customQuestionId) {
      await db.collection("questions").deleteOne({ id: customQuestionId });
    }
  }
});

after(async () => {
  const db = await getDb();
  await db.client.close();
});
