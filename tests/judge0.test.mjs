import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(`${process.cwd().replace(/\\/g, "/")}/package.json`);
const ts = require("typescript");

function loadJudge0Module() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "safehire-judge0-test-"));
  const langsSrc = fs.readFileSync(path.join(process.cwd(), "lib/languages.ts"), "utf8");
  const langsOut = path.join(tmpDir, "languages.cjs");
  fs.writeFileSync(
    langsOut,
    ts.transpileModule(langsSrc, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText,
  );

  const j0Src = fs
    .readFileSync(path.join(process.cwd(), "lib/judge0.ts"), "utf8")
    .replace('from "@/lib/languages"', `from ${JSON.stringify(langsOut.replace(/\\/g, "/"))}`);
  const j0Out = path.join(tmpDir, "judge0.cjs");
  fs.writeFileSync(
    j0Out,
    ts.transpileModule(j0Src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText,
  );
  return { mod: require(j0Out), cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }) };
}

test("Judge0 hardened fallback, 504 async polling, sanitization, and invalid poll JSON guard", async () => {
  const { mod, cleanup } = loadJudge0Module();
  let scenario = "422-fallback";
  const payloadsSeen = [];

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const bodyStr = Buffer.concat(chunks).toString();
      if (req.method === "POST" && req.url.startsWith("/submissions")) {
        const parsed = bodyStr ? JSON.parse(bodyStr) : {};
        payloadsSeen.push({ url: req.url, parsed });

        if (scenario === "422-fallback" && parsed.enable_network === false) {
          res.writeHead(422, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "enable_network forbidden" }));
          return;
        }
        if (scenario === "504-async" && req.url.includes("wait=true")) {
          res.writeHead(504, { "Content-Type": "text/plain" });
          res.end("Gateway Timeout");
          return;
        }
        if (scenario === "504-async" || scenario === "invalid-poll-json") {
          res.writeHead(201, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ token: "tok-test", status: { id: 1, description: "In Queue" } }));
          return;
        }

        res.writeHead(201, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            status: { id: 3, description: "Accepted" },
            stdout: Buffer.from("A".repeat(70000)).toString("base64"),
            stderr: Buffer.from("\x1b[31mFile \"/box/main.py\", line 1\x1b[0m\n").toString("base64"),
            compile_output: null,
            message: null,
            exit_code: 0,
            time: "0.02",
            memory: 2048,
          }),
        );
        return;
      }

      if (req.method === "GET" && req.url.startsWith("/submissions/tok-test")) {
        if (scenario === "invalid-poll-json") {
          res.writeHead(200, { "Content-Type": "text/html" });
          res.end("<html>proxy error</html>");
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            status: { id: 3, description: "Accepted" },
            stdout: Buffer.from("polled-ok\n").toString("base64"),
            stderr: null,
            compile_output: null,
            message: null,
            exit_code: 0,
            time: "0.03",
            memory: 1024,
          }),
        );
        return;
      }
      res.writeHead(404);
      res.end();
    });
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const prevUrl = process.env.JUDGE0_URL;
  process.env.JUDGE0_URL = `http://127.0.0.1:${port}`;

  try {
    // 1. 422 fallback + 64KB truncation + ANSI/sandbox path sanitization
    scenario = "422-fallback";
    const r1 = await mod.executeWithJudge0({ sourceCode: "print(1)", language: "python", stdin: "" });
    assert.equal(r1.ok, true);
    assert.equal(payloadsSeen.length, 2);
    assert.equal(payloadsSeen[0].parsed.enable_network, false);
    assert.equal(payloadsSeen[1].parsed.enable_network, undefined);
    assert.ok(r1.stdout.includes("... [output truncated at 64 KB]"));
    assert.equal(r1.stderr, 'File "main.py", line 1');

    // 2. 504 on wait=true falls back to wait=false + polling
    scenario = "504-async";
    const r2 = await mod.executeWithJudge0({ sourceCode: "print(1)", language: "python", stdin: "" });
    assert.equal(r2.ok, true);
    assert.equal(r2.stdout.trim(), "polled-ok");

    // 3. Invalid JSON on poll returns clean ExecutionResult error
    scenario = "invalid-poll-json";
    const r3 = await mod.executeWithJudge0({ sourceCode: "print(1)", language: "python", stdin: "" });
    assert.equal(r3.ok, false);
    assert.equal(r3.statusId, 0);
    assert.equal(r3.error, "Judge0 returned invalid JSON while polling.");
  } finally {
    if (prevUrl === undefined) delete process.env.JUDGE0_URL;
    else process.env.JUDGE0_URL = prevUrl;
    server.close();
    cleanup();
  }
});
