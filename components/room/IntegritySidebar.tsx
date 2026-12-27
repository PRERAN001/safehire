"use client";

import type { IntegrityCounters, IntegrityEventRecord, RoomIntegritySummary } from "@/types/integrity";

export function formatEventLabel(event: IntegrityEventRecord): string {
  switch (event.eventType) {
    case "alt_tab": {
      const reason = event.metadata?.reason;
      return reason ? `Alt+Tab / Focus loss (${reason})` : "Alt+Tab / Focus loss";
    }
    case "focus_state":
      if (event.metadata.state === "away") return "Room lost focus";
      if (event.metadata.state === "stopped") return "Focus tracking stopped";
      return "Room in focus";
    case "fullscreen_exit":
      return "Exited fullscreen";
    case "fullscreen_enter":
      return "Entered fullscreen";
    case "fullscreen_exit_duration": {
      const ms = typeof event.metadata?.durationMs === "number" ? event.metadata.durationMs : 0;
      const secs = Math.max(0, Math.round(ms / 1000));
      return `Time outside fullscreen (+${secs}s)`;
    }
    case "copy_paste": {
      const action = event.metadata?.action || "clipboard";
      const source = event.metadata?.source;
      const len =
        typeof event.metadata?.textLength === "number"
          ? event.metadata.textLength
          : typeof event.metadata?.text === "string"
            ? event.metadata.text.length
            : null;
      const lenSuffix = len !== null ? ` · ${len} chars` : "";
      return source
        ? `${String(action).toUpperCase()} (${source}${lenSuffix})`
        : `${String(action).toUpperCase()} event${lenSuffix}`;
    }
    default:
      return event.eventType;
  }
}

interface IntegritySidebarProps {
  observedTotals: IntegrityCounters;
  roomSummary: RoomIntegritySummary | null;
  recentEvents: IntegrityEventRecord[];
  isIntervieweeOutsideFullscreen: boolean;
  showEventTimeline: boolean;
  onToggleTimeline: () => void;
}

export default function IntegritySidebar({
  observedTotals,
  roomSummary,
  recentEvents,
  isIntervieweeOutsideFullscreen,
  showEventTimeline,
  onToggleTimeline,
}: IntegritySidebarProps) {
  const latestClipboardEvent = recentEvents.find((ev) => ev.eventType === "copy_paste");
  const latestClipText =
    typeof latestClipboardEvent?.metadata?.text === "string"
      ? latestClipboardEvent.metadata.text
      : "";
  const latestClipAction = String(
    latestClipboardEvent?.metadata?.action || "clipboard",
  ).toUpperCase();
  const latestClipLen =
    typeof latestClipboardEvent?.metadata?.textLength === "number"
      ? latestClipboardEvent.metadata.textLength
      : latestClipText.length;

  return (
    <div className="rounded-xl border border-edge bg-panel p-3.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-copy">Interviewee Event Log</span>
        <button
          type="button"
          className="rounded-md border border-edge bg-tint px-2 py-1 font-mono text-[11px] font-medium text-secondary transition hover:bg-tint"
          onClick={onToggleTimeline}
        >
          {showEventTimeline ? "Hide Log" : `Log (${roomSummary?.events.length ?? 0})`}
        </button>
      </div>

      {isIntervieweeOutsideFullscreen && (
        <p className="mt-2 rounded-md border border-alert-edge bg-alert-surface px-2.5 py-1.5 text-[11px] font-medium text-alert">
          Interviewee is currently outside fullscreen
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-edge bg-tint p-2">
          <span className="block text-[10px] font-medium text-secondary">Alt+Tab</span>
          <strong className="font-mono text-sm text-copy">{observedTotals.altTabCount}</strong>
        </div>
        <div className="rounded-lg border border-edge bg-tint p-2">
          <span className="block text-[10px] font-medium text-secondary">FS Exits</span>
          <strong className="font-mono text-sm text-copy">{observedTotals.fullscreenExitCount}</strong>
        </div>
        <div className="rounded-lg border border-edge bg-tint p-2">
          <span className="block text-[10px] font-medium text-secondary">Outside FS</span>
          <strong className="font-mono text-sm text-copy">{observedTotals.fullscreenExitSeconds}s</strong>
        </div>
        <div className="rounded-lg border border-edge bg-tint p-2">
          <span className="block text-[10px] font-medium text-secondary">Copy / Paste</span>
          <strong className="font-mono text-sm text-copy">{observedTotals.copyPasteCount}</strong>
        </div>
      </div>

      {latestClipboardEvent && (
        <div className="mt-3 rounded-lg border border-edge bg-tint p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-secondary">
              Latest {latestClipAction} ({latestClipLen} chars
              {latestClipboardEvent.metadata?.truncated ? ", truncated" : ""})
            </span>
            <span className="font-mono text-[10px] text-secondary">
              {new Date(latestClipboardEvent.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </span>
          </div>
          <pre className="mt-1.5 max-h-24 overflow-auto rounded border border-edge bg-panel p-2 font-mono text-[11px] text-copy">
            {latestClipText || "(empty / no text payload)"}
          </pre>
        </div>
      )}

      {showEventTimeline && (
        <div className="mt-3 max-h-60 space-y-2 overflow-y-auto border-t border-edge pt-2.5">
          {recentEvents.length === 0 ? (
            <p className="text-[11px] text-secondary">No interviewee events logged yet.</p>
          ) : (
            recentEvents.slice(0, 12).map((ev) => {
              const clipText =
                ev.eventType === "copy_paste" && typeof ev.metadata?.text === "string"
                  ? ev.metadata.text
                  : "";
              return (
                <div key={ev.id} className="rounded-lg border border-edge bg-tint p-2">
                  <div className="flex items-start justify-between gap-2 text-[11px]">
                    <span className="text-secondary">
                      <strong className="font-semibold text-copy">{ev.participantName}:</strong>{" "}
                      {formatEventLabel(ev)}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-secondary">
                      {new Date(ev.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>
                  {clipText && (
                    <pre className="mt-1.5 overflow-x-auto rounded border border-edge bg-panel p-1.5 font-mono text-[10px] text-copy">
                      {clipText}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
