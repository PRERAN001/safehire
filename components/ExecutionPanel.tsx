"use client";

import { useState } from "react";
import { Check, Play, X } from "lucide-react";
import type { ExecutionResult } from "@/types/execution";
import type { QuestionTestCase } from "@/types/question";

interface ExecutionPanelProps {
  stdin: string;
  onStdinChange: (value: string) => void;
  result: ExecutionResult | null;
  executionHistory?: ExecutionResult[];
  onSelectHistory?: (entry: ExecutionResult) => void;
  testCases?: QuestionTestCase[];
  onRunTests?: () => void;
  isRunning: boolean;
  runningBy: string | null;
  allowClipboard?: boolean;
  onClearOutput: () => void;
}

function formatMemory(memoryKb: number | null): string | null {
  if (memoryKb === null || memoryKb === undefined) return null;
  if (memoryKb >= 1024) {
    return `${(memoryKb / 1024).toFixed(1)} MB`;
  }
  return `${memoryKb} KB`;
}

function formatTime(timeSec: string | null): string | null {
  if (!timeSec) return null;
  const parsed = Number.parseFloat(timeSec);
  if (Number.isNaN(parsed)) return null;
  return `${Math.round(parsed * 1000)} ms`;
}

function getStatusVariant(result: ExecutionResult | null, isRunning: boolean): string {
  if (isRunning) return "running";
  if (!result) return "idle";
  if (result.error || result.statusId >= 5 || result.statusId === 0 || result.statusId === 4) {
    return result.statusId === 3 ? "success" : "error";
  }
  if (result.statusId === 3) return "success";
  return "neutral";
}

export default function ExecutionPanel({
  stdin,
  onStdinChange,
  result,
  executionHistory = [],
  onSelectHistory,
  testCases = [],
  onRunTests,
  isRunning,
  runningBy,
  allowClipboard = false,
  onClearOutput,
}: ExecutionPanelProps) {
  const [inputTab, setInputTab] = useState<"stdin" | "cases">("stdin");
  const [showHistory, setShowHistory] = useState(false);

  const statusVariant = getStatusVariant(result, isRunning);
  const timeLabel = result ? formatTime(result.time) : null;
  const memoryLabel = result ? formatMemory(result.memory) : null;

  const hasSuite = Boolean(result?.suiteResults && result.suiteResults.length > 0);
  const hasAnyOutput =
    result &&
    Boolean(
      result.error ||
        result.compileOutput ||
        result.stdout ||
        result.stderr ||
        result.message ||
        hasSuite,
    );

  const activeInputTab = testCases.length > 0 ? inputTab : "stdin";

  return (
    <section className="io-panel" aria-label="Program input and output">
      <div className="io-stdin-pane">
        <div className="io-pane-header">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`io-link-button ${activeInputTab === "stdin" ? "text-copy underline underline-offset-4" : ""}`}
              onClick={() => setInputTab("stdin")}
            >
              INPUT (stdin)
            </button>
            {testCases.length > 0 && (
              <button
                type="button"
                className={`io-link-button ${activeInputTab === "cases" ? "text-link underline underline-offset-4" : ""}`}
                onClick={() => setInputTab("cases")}
              >
                TESTS ({testCases.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeInputTab === "stdin" && stdin.length > 0 && (
              <button
                type="button"
                className="io-link-button"
                onClick={() => onStdinChange("")}
              >
                Clear
              </button>
            )}
            {testCases.length > 0 && onRunTests && (
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTests}
                className="inline-flex items-center gap-1 rounded border border-edge bg-panel px-2 py-0.5 text-[11px] font-semibold text-link transition hover:bg-canvas disabled:opacity-45"
              >
                <Play size={10} aria-hidden="true" /> Run Tests
              </button>
            )}
          </div>
        </div>

        {activeInputTab === "stdin" ? (
          <textarea
            className="io-stdin-textarea"
            value={stdin}
            onChange={(event) => onStdinChange(event.target.value)}
            onPaste={(e) => {
              if (!allowClipboard) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onCopy={(e) => {
              if (!allowClipboard) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onCut={(e) => {
              if (!allowClipboard) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onContextMenu={(e) => {
              if (!allowClipboard) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            placeholder="Enter stdin test input here (synced with peer)…"
            spellCheck={false}
          />
        ) : (
          <div className="flex-1 space-y-2 overflow-y-auto p-2.5 text-xs">
            {testCases.map((tc) => (
              <div
                key={tc.id}
                className="rounded-lg border border-edge bg-canvas/50 p-2"
              >
                <div className="flex items-center justify-between gap-2 font-semibold text-copy">
                  <span>{tc.label}</span>
                  {tc.hidden && (
                    <span className="rounded bg-tint px-1.5 py-0.5 font-mono text-[10px] text-secondary">
                      Hidden
                    </span>
                  )}
                </div>
                {!tc.hidden && (
                  <div className="mt-1 space-y-1 font-mono text-[11px] text-secondary">
                    <div className="truncate">
                      <span className="text-copy">in:</span> {tc.stdin.replace(/\n/g, " ↵ ") || "(empty)"}
                    </div>
                    <div className="truncate">
                      <span className="text-copy">out:</span> {tc.expectedOutput.replace(/\n/g, " ↵ ") || "(empty)"}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="io-output-pane">
        <div className="io-pane-header">
          <div className="io-status-group">
            <span>TERMINAL OUTPUT</span>
            {isRunning && (
              <span className={`io-status-badge ${statusVariant}`}>
                Running{runningBy ? ` (${runningBy})` : ""}…
              </span>
            )}
            {!isRunning && result && (
              <span className={`io-status-badge ${statusVariant}`}>
                {result.statusDescription}
              </span>
            )}
          </div>

          <div className="io-meta-group">
            {!isRunning && result?.ranBy && (
              <span className="io-meta-item">By {result.ranBy}</span>
            )}
            {!isRunning && result?.exitCode !== null && result?.exitCode !== undefined && (
              <span className="io-meta-item">Exit {result.exitCode}</span>
            )}
            {!isRunning && timeLabel && <span className="io-meta-item">{timeLabel}</span>}
            {!isRunning && memoryLabel && <span className="io-meta-item">{memoryLabel}</span>}
            {executionHistory.length > 1 && onSelectHistory && (
              <button
                type="button"
                className="io-link-button"
                onClick={() => setShowHistory((v) => !v)}
              >
                {showHistory ? "Hide History" : `History (${executionHistory.length})`}
              </button>
            )}
            {result && !isRunning && (
              <button
                type="button"
                className="io-link-button"
                onClick={onClearOutput}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div
          className="io-terminal-body"
          onCopy={(e) => {
            if (!allowClipboard) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          onCut={(e) => {
            if (!allowClipboard) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          onContextMenu={(e) => {
            if (!allowClipboard) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {showHistory && executionHistory.length > 0 && onSelectHistory && (
            <div className="mb-2 space-y-1 rounded-lg border border-edge bg-tint p-2">
              <div className="text-[10px] font-semibold tracking-wider text-secondary uppercase">
                Recent Runs
              </div>
              {executionHistory.map((entry, idx) => (
                <button
                  key={`${entry.ranAt}-${idx}`}
                  type="button"
                  onClick={() => {
                    onSelectHistory(entry);
                    setShowHistory(false);
                  }}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs transition hover:bg-panel"
                >
                  <span className="font-medium text-copy">
                    {entry.statusDescription} · {entry.language}
                  </span>
                  <span className="font-mono text-[11px] text-secondary">
                    {entry.ranBy || "Peer"} · {new Date(entry.ranAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!result && !isRunning && (
            <p className="io-placeholder">
              Click <strong>Run Code</strong> (or press Ctrl+Enter / Cmd+Enter) to execute in the Judge0 sandbox.
            </p>
          )}

          {isRunning && !result && (
            <p className="io-placeholder">Executing code in sandbox…</p>
          )}

          {result?.error && (
            <div className="io-stream-block">
              <div className="io-stream-label error">Error</div>
              <pre className="io-stream-pre error">{result.error}</pre>
            </div>
          )}

          {result?.compileOutput && (
            <div className="io-stream-block">
              <div className="io-stream-label error">Compiler Output</div>
              <pre className="io-stream-pre error">{result.compileOutput}</pre>
            </div>
          )}

          {hasSuite && result?.suiteResults && (
            <div className="space-y-1.5">
              {result.suiteResults.map((tc) => (
                <div
                  key={tc.id}
                  className={`rounded-lg border px-2.5 py-2 text-xs ${
                    tc.passed
                      ? "border-edge bg-tint/60"
                      : "border-alert-edge bg-alert-surface/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-copy">
                      {tc.passed ? (
                        <Check size={13} className="text-link" />
                      ) : (
                        <X size={13} className="text-alert" />
                      )}
                      {tc.label}
                    </span>
                    <span className="font-mono text-[11px] text-secondary">
                      {tc.statusDescription}
                      {tc.time ? ` · ${formatTime(tc.time)}` : ""}
                    </span>
                  </div>
                  {!tc.passed && !tc.hidden && !result.compileOutput && (
                    <div className="mt-1.5 grid grid-cols-1 gap-1 font-mono text-[11px] sm:grid-cols-2">
                      <div className="rounded border border-edge bg-panel px-2 py-1">
                        <span className="text-secondary">Expected: </span>
                        <span className="text-copy">{tc.expectedOutput || "(empty)"}</span>
                      </div>
                      <div className="rounded border border-edge bg-panel px-2 py-1">
                        <span className="text-secondary">Actual: </span>
                        <span className="text-alert">{tc.actualOutput.trim() || "(empty)"}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {result?.stdout && (
            <div className="io-stream-block">
              <div className="io-stream-label">stdout</div>
              <pre className="io-stream-pre">{result.stdout}</pre>
            </div>
          )}

          {result?.stderr && (
            <div className="io-stream-block">
              <div className="io-stream-label error">stderr</div>
              <pre className="io-stream-pre error">{result.stderr}</pre>
            </div>
          )}

          {result?.message && (
            <div className="io-stream-block">
              <div className="io-stream-label warn">System Message</div>
              <pre className="io-stream-pre warn">{result.message}</pre>
            </div>
          )}

          {result && !hasAnyOutput && !isRunning && (
            <p className="io-placeholder">(Program exited with no output)</p>
          )}
        </div>
      </div>
    </section>
  );
}
