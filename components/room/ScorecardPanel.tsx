"use client";

import { useEffect, useState } from "react";
import type { HireRecommendation, InterviewEvaluation } from "@/types/evaluation";

interface ScorecardPanelProps {
  roomId: string;
  initialEvaluation?: InterviewEvaluation | null;
  compact?: boolean;
  onSaved?: (evaluation: InterviewEvaluation) => void;
}

const DEFAULT_EVAL: InterviewEvaluation = {
  problemSolving: null,
  codeQuality: null,
  communication: null,
  technicalDepth: null,
  recommendation: "pending",
  notes: "",
  updatedAt: 0,
};

const DIMENSIONS: Array<{
  key: "problemSolving" | "codeQuality" | "communication" | "technicalDepth";
  label: string;
}> = [
  { key: "problemSolving", label: "Problem Solving" },
  { key: "codeQuality", label: "Code Quality" },
  { key: "communication", label: "Communication" },
  { key: "technicalDepth", label: "Technical Depth" },
];

const RECOMMENDATIONS: Array<{ value: HireRecommendation; label: string }> = [
  { value: "pending", label: "Pending Decision" },
  { value: "strong_hire", label: "Strong Hire" },
  { value: "hire", label: "Hire" },
  { value: "leaning_no", label: "Leaning No" },
  { value: "no_hire", label: "No Hire" },
];

export default function ScorecardPanel({
  roomId,
  initialEvaluation,
  compact = false,
  onSaved,
}: ScorecardPanelProps) {
  const [evalData, setEvalData] = useState<InterviewEvaluation>(
    initialEvaluation ?? DEFAULT_EVAL,
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (initialEvaluation !== undefined) {
      setEvalData(initialEvaluation ?? DEFAULT_EVAL);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/evaluation`, {
          cache: "no-store",
        });
        const data = (await res.json()) as { ok?: boolean; evaluation?: InterviewEvaluation | null };
        if (!cancelled && res.ok && data.ok && data.evaluation) {
          setEvalData(data.evaluation);
        }
      } catch {}
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [roomId, initialEvaluation]);

  async function saveScorecard() {
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/evaluation`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(evalData),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        evaluation?: InterviewEvaluation;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.evaluation) {
        setStatusMsg(data.error || "Could not save scorecard.");
        return;
      }
      setEvalData(data.evaluation);
      setStatusMsg("Saved");
      onSaved?.(data.evaluation);
    } catch {
      setStatusMsg("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={compact ? "space-y-3 text-xs" : "space-y-4 text-sm"}>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {DIMENSIONS.map(({ key, label }) => (
          <div key={key} className="rounded-lg border border-edge bg-tint p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-copy">{label}</span>
              <span className="font-mono text-[11px] text-secondary">
                {evalData[key] ? `${evalData[key]}/5` : "—"}
              </span>
            </div>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((score) => {
                const active = evalData[key] === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() =>
                      setEvalData((prev) => ({
                        ...prev,
                        [key]: prev[key] === score ? null : score,
                      }))
                    }
                    className={`flex-1 rounded border py-1 font-mono text-[11px] font-semibold transition ${
                      active
                        ? "border-blue-600 bg-action text-on-action"
                        : "border-edge bg-panel text-secondary hover:text-copy"
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <label className="block">
        <span className="block text-[11px] font-semibold tracking-wide text-secondary uppercase">
          Recommendation
        </span>
        <select
          value={evalData.recommendation}
          onChange={(e) =>
            setEvalData((prev) => ({
              ...prev,
              recommendation: e.target.value as HireRecommendation,
            }))
          }
          className="mt-1 w-full rounded-lg border border-edge bg-panel px-2.5 py-2 text-copy"
        >
          {RECOMMENDATIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="block text-[11px] font-semibold tracking-wide text-secondary uppercase">
          Private Interviewer Notes
        </span>
        <textarea
          rows={compact ? 3 : 4}
          value={evalData.notes}
          onChange={(e) => setEvalData((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Strengths, trade-offs discussed, edge cases missed…"
          className="mt-1 w-full rounded-lg border border-edge bg-panel p-2.5 text-copy placeholder:text-secondary"
        />
      </label>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveScorecard()}
          className="rounded-full bg-action px-4 py-1.5 text-xs font-semibold text-on-action transition hover:bg-action-hover disabled:opacity-45"
        >
          {saving ? "Saving…" : "Save Scorecard"}
        </button>
        {statusMsg && (
          <span className="font-mono text-[11px] text-secondary" role="status">
            {statusMsg}
          </span>
        )}
      </div>
    </div>
  );
}
