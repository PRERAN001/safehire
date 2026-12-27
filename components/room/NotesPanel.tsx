"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, ChevronRight } from "lucide-react";

interface NotesPanelProps {
  questionTitle: string | null;
  notes: string;
  onNotesChange: (value: string) => void;
  isInterviewer: boolean;
  allowClipboard?: boolean;
  onOpenQuestionPicker?: () => void;
}

export default function NotesPanel({
  questionTitle,
  notes,
  onNotesChange,
  isInterviewer,
  allowClipboard = false,
  onOpenQuestionPicker,
}: NotesPanelProps) {
  const [expanded, setExpanded] = useState(Boolean(notes || questionTitle));

  return (
    <section
      className="rounded-xl border border-edge bg-panel shadow-2xs"
      aria-label="Problem prompt and shared notes"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-copy"
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <BookOpen size={13} className="text-link" />
          <span>{questionTitle ? `Problem: ${questionTitle}` : "Problem & Notes"}</span>
          {!expanded && notes.trim().length > 0 && (
            <span className="font-mono text-[11px] font-normal text-secondary">
              ({notes.length} chars)
            </span>
          )}
        </button>

        {isInterviewer && onOpenQuestionPicker && (
          <button
            type="button"
            onClick={onOpenQuestionPicker}
            className="rounded-full border border-edge bg-tint px-3 py-1 text-xs font-medium text-link transition hover:bg-canvas"
          >
            Load Question
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t border-edge px-3.5 py-2.5">
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            rows={5}
            spellCheck={false}
            placeholder={
              isInterviewer
                ? "Paste the interview problem statement or notes here (synced live with candidate)…"
                : "Problem prompt & shared interview notes…"
            }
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
            className="w-full resize-y rounded-lg border border-edge bg-canvas/50 p-2.5 font-mono text-xs leading-relaxed text-copy placeholder:text-secondary focus:border-blue-600 focus:outline-none"
          />
        </div>
      )}
    </section>
  );
}
