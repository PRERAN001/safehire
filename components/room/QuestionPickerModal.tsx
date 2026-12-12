"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import type { CodingQuestion, QuestionDifficulty, QuestionTestCase } from "@/types/question";

interface QuestionPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelectQuestion: (question: CodingQuestion, replaceCode: boolean) => void;
}

export default function QuestionPickerModal({
  open,
  onClose,
  onSelectQuestion,
}: QuestionPickerModalProps) {
  const [questions, setQuestions] = useState<CodingQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [replaceCode, setReplaceCode] = useState(true);

  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("medium");
  const [language, setLanguage] = useState("python");
  const [prompt, setPrompt] = useState("");
  const [starterCode, setStarterCode] = useState("");
  const [testCases, setTestCases] = useState<QuestionTestCase[]>([
    { id: "tc-1", label: "Case 1", stdin: "", expectedOutput: "", hidden: false },
  ]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/questions", { cache: "no-store" });
        const data = (await res.json()) as { ok?: boolean; questions?: CodingQuestion[]; error?: string };
        if (!cancelled) {
          if (res.ok && data.ok && data.questions) {
            setQuestions(data.questions);
          } else {
            setError(data.error || "Could not load questions.");
          }
        }
      } catch {
        if (!cancelled) setError("Could not reach question bank.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          difficulty,
          language,
          prompt,
          starterCode,
          testCases: testCases.filter((tc) => tc.stdin || tc.expectedOutput),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; question?: CodingQuestion; error?: string };
      if (!res.ok || !data.ok || !data.question) {
        setError(data.error || "Could not save question.");
        return;
      }
      setQuestions((prev) => [data.question!, ...prev]);
      setCreating(false);
      setTitle("");
      setPrompt("");
      setStarterCode("");
      setTestCases([{ id: "tc-1", label: "Case 1", stdin: "", expectedOutput: "", hidden: false }]);
    } catch {
      setError("Network error while saving question.");
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/questions/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        setQuestions((prev) => prev.filter((q) => q.id !== id));
      }
    } catch {}
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Question Bank"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-edge bg-panel text-copy shadow-xl">
        <div className="flex items-center justify-between border-b border-edge px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold">Question Bank</h2>
            <p className="text-xs text-secondary">
              Load a problem prompt and test cases into this room.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-edge bg-tint px-3 py-1 text-xs font-medium text-link"
            >
              <Plus size={12} /> {creating ? "Back to List" : "New Question"}
            </button>
            <button
              type="button"
              aria-label="Close question bank"
              onClick={onClose}
              className="rounded-full border border-edge p-1.5 text-secondary hover:text-copy"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <p role="alert" className="mb-3 rounded-lg border border-alert-edge bg-alert-surface px-3 py-2 text-xs text-alert">
              {error}
            </p>
          )}

          {creating ? (
            <form onSubmit={(e) => void handleCreate(e)} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="font-semibold text-secondary uppercase">Title</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Binary Tree Level Order"
                    className="mt-1 w-full rounded-lg border border-edge bg-canvas px-3 py-2 text-sm text-copy"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-secondary uppercase">Difficulty</span>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                    className="mt-1 w-full rounded-lg border border-edge bg-canvas px-3 py-2 text-sm text-copy"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-secondary uppercase">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-edge bg-canvas px-3 py-2 text-sm text-copy"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-semibold text-secondary uppercase">Problem Prompt</span>
                <textarea
                  required
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe problem, input/output format, and constraints…"
                  className="mt-1 w-full rounded-lg border border-edge bg-canvas p-2.5 font-mono text-xs text-copy"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-secondary uppercase">Starter Code (optional)</span>
                <textarea
                  rows={4}
                  value={starterCode}
                  onChange={(e) => setStarterCode(e.target.value)}
                  placeholder="Optional starter snippet for the editor…"
                  className="mt-1 w-full rounded-lg border border-edge bg-canvas p-2.5 font-mono text-xs text-copy"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-secondary uppercase">Test Cases</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTestCases((prev) => [
                        ...prev,
                        { id: `tc-${prev.length + 1}`, label: `Case ${prev.length + 1}`, stdin: "", expectedOutput: "", hidden: false },
                      ])
                    }
                    className="text-link underline"
                  >
                    + Add case
                  </button>
                </div>
                {testCases.map((tc, idx) => (
                  <div key={tc.id} className="grid grid-cols-1 gap-2 rounded-lg border border-edge bg-tint p-2.5 sm:grid-cols-2">
                    <input
                      placeholder="Label"
                      value={tc.label}
                      onChange={(e) =>
                        setTestCases((prev) => prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c)))
                      }
                      className="rounded border border-edge bg-panel px-2 py-1 text-copy"
                    />
                    <label className="flex items-center gap-2 text-secondary">
                      <input
                        type="checkbox"
                        checked={Boolean(tc.hidden)}
                        onChange={(e) =>
                          setTestCases((prev) => prev.map((c, i) => (i === idx ? { ...c, hidden: e.target.checked } : c)))
                        }
                      />
                      Hidden from candidate
                    </label>
                    <textarea
                      rows={2}
                      placeholder="stdin"
                      value={tc.stdin}
                      onChange={(e) =>
                        setTestCases((prev) => prev.map((c, i) => (i === idx ? { ...c, stdin: e.target.value } : c)))
                      }
                      className="rounded border border-edge bg-panel p-1.5 font-mono text-copy"
                    />
                    <textarea
                      rows={2}
                      placeholder="Expected stdout"
                      value={tc.expectedOutput}
                      onChange={(e) =>
                        setTestCases((prev) => prev.map((c, i) => (i === idx ? { ...c, expectedOutput: e.target.value } : c)))
                      }
                      className="rounded border border-edge bg-panel p-1.5 font-mono text-copy"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-action py-2.5 text-sm font-semibold text-on-action hover:bg-action-hover"
              >
                Save Question
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <label className="flex items-center gap-2 rounded-lg border border-edge bg-tint px-3 py-2 text-xs text-copy">
                <input
                  type="checkbox"
                  checked={replaceCode}
                  onChange={(e) => setReplaceCode(e.target.checked)}
                />
                Replace editor code with the question&apos;s starter template
              </label>

              {loading && <p className="text-xs text-secondary">Loading questions…</p>}

              {!loading &&
                questions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-edge bg-tint/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm text-copy">{q.title}</strong>
                        <span className="rounded-full border border-edge bg-panel px-2 py-0.5 font-mono text-[10px] uppercase text-secondary">
                          {q.difficulty}
                        </span>
                        <span className="font-mono text-[11px] text-secondary">
                          {q.testCases.length} test{q.testCases.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {!q.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(q.id)}
                            title="Delete custom question"
                            className="rounded border border-edge p-1 text-secondary hover:text-alert"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onSelectQuestion(q, replaceCode);
                            onClose();
                          }}
                          className="rounded-full bg-action px-3.5 py-1 text-xs font-semibold text-on-action hover:bg-action-hover"
                        >
                          Load into Room
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-secondary">{q.prompt}</p>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
