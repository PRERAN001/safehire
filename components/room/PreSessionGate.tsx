"use client";

import { Check, Circle } from "lucide-react";
import Brand from "@/components/Brand";
import ThemeSwitch from "@/components/ThemeSwitch";
import { PreviewVideo } from "./VideoTile";

interface PreSessionGateProps {
  roomId: string;
  name: string;
  isInterviewer: boolean;
  localStream: MediaStream | null;
  currentVolume: number;
  peakVolume: number;
  micVolumeThreshold: number;
  micCheckPassed: boolean;
  enablingMedia: boolean;
  gateError: string;
  sessionIdCopied: boolean;
  inviteCopied: boolean;
  onCopySessionId: () => void;
  onCopyInviteLink: () => void;
  onStartSession: () => void;
}

export default function PreSessionGate({
  roomId,
  name,
  isInterviewer,
  localStream,
  currentVolume,
  peakVolume,
  micVolumeThreshold,
  micCheckPassed,
  enablingMedia,
  gateError,
  sessionIdCopied,
  inviteCopied,
  onCopySessionId,
  onCopyInviteLink,
  onStartSession,
}: PreSessionGateProps) {
  const thresholdMet =
    currentVolume > micVolumeThreshold || peakVolume > micVolumeThreshold;
  const primaryBtnClass =
    "inline-flex h-11 items-center justify-center rounded-full bg-action px-6 text-sm font-medium text-on-action shadow-xs transition hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-45";
  const secondaryBtnClass =
    "inline-flex items-center justify-center rounded-full border border-edge bg-panel px-4 py-2 text-sm font-medium text-copy shadow-2xs transition hover:border-edge hover:bg-tint";

  return (
    <main className="room-gate relative flex min-h-screen items-center justify-center bg-canvas px-4 pb-10 text-copy">
      <header className="account-header">
        <Brand />
        <ThemeSwitch />
      </header>
      <section className="w-full max-w-xl rounded-2xl border border-edge bg-panel p-8 shadow-sm">
        <p className="font-mono text-xs font-semibold tracking-widest text-link uppercase">
          SESSION SETUP &amp; INTEGRITY
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-copy">
          Camera, Mic &amp; Voice Check
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Welcome, <strong className="font-semibold text-copy">{name}</strong>. Before
          beginning the session, enable your devices and verify your microphone volume.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge bg-tint px-3.5 py-2.5">
          <span className="font-mono text-xs font-medium text-secondary">
            Session ID: {roomId}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`${secondaryBtnClass} px-3 py-1.5 text-xs`}
              onClick={onCopySessionId}
            >
              {sessionIdCopied ? "Copied!" : "Copy ID"}
            </button>
            <button
              type="button"
              className={`${secondaryBtnClass} px-3 py-1.5 text-xs`}
              onClick={onCopyInviteLink}
            >
              {inviteCopied ? "Link Copied!" : "Copy Invite Link"}
            </button>
          </div>
        </div>

        {localStream && (
          <div className="my-5 space-y-4">
            <div className="h-44 w-full overflow-hidden rounded-xl border border-edge bg-zinc-950">
              <PreviewVideo stream={localStream} />
            </div>

            <div className="rounded-xl border border-edge bg-tint p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-copy">
                  Mic Check (&gt; {micVolumeThreshold}% Volume)
                </span>
                <span
                  className={`font-mono ${
                    currentVolume > micVolumeThreshold ? "text-link" : "text-secondary"
                  }`}
                >
                  {currentVolume}%
                </span>
              </div>

              <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full border border-edge bg-panel">
                <div
                  className={`h-full transition-all duration-75 ${
                    thresholdMet ? "bg-blue-600" : "bg-slate-400"
                  }`}
                  style={{ width: `${Math.min(100, currentVolume)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-zinc-900"
                  style={{ left: `${micVolumeThreshold}%` }}
                  title={`Above ${micVolumeThreshold}% Threshold`}
                />
              </div>

              <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-secondary">
                <span>Current: {currentVolume}%</span>
                <span>Target: &gt;{micVolumeThreshold}%</span>
                <span>Peak: {peakVolume}%</span>
              </div>

              <div className="mt-3 flex items-center gap-2 text-xs font-medium">
                {micCheckPassed ? (
                  <Check size={15} className="shrink-0 text-link" />
                ) : (
                  <Circle size={15} className="shrink-0 text-alert" />
                )}
                <span className={micCheckPassed ? "text-copy" : "text-secondary"}>
                  {micCheckPassed
                    ? `Mic volume verified (Peak: ${peakVolume}% > ${micVolumeThreshold}%)`
                    : `Speak into your mic above ${micVolumeThreshold}% volume (Peak: ${peakVolume}%)`}
                </span>
              </div>

              {micCheckPassed && (
                <p className="mt-2 text-xs font-semibold text-link">
                  Microphone verified! You may now enter and begin.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-edge bg-tint p-4 text-xs text-secondary">
          {isInterviewer ? (
            <>
              <p className="font-semibold text-copy">Interviewer Mode:</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed">
                <li>
                  <strong className="font-semibold text-copy">Host Controls:</strong>{" "}
                  Fullscreen, clipboard, and tab-switch restrictions are not enforced on your
                  side, and you can toggle your mic/camera inside the room.
                </li>
                <li>
                  <strong className="font-semibold text-copy">
                    Live Activity &amp; Scorecard:
                  </strong>{" "}
                  View real-time interviewee integrity events, load coding questions with test
                  cases, and record private evaluation notes.
                </li>
              </ul>
            </>
          ) : (
            <>
              <p className="font-semibold text-copy">Session Rules:</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed">
                <li>
                  <strong className="font-semibold text-copy">
                    Camera &amp; Mic Locked:
                  </strong>{" "}
                  Your camera and microphone will remain active continuously. There is no option
                  to mute or disable them.
                </li>
                <li>
                  <strong className="font-semibold text-copy">Strict Fullscreen:</strong>{" "}
                  Exiting fullscreen will prompt you to re-enter fullscreen to continue.
                </li>
                <li>
                  <strong className="font-semibold text-copy">Room Clipboard:</strong> Copy,
                  cut, and paste within the room. Text from other apps or tabs cannot be pasted
                  here.
                </li>
                <li>
                  <strong className="font-semibold text-copy">
                    Activity after an event:
                  </strong>{" "}
                  After a detected tab switch or blocked paste, the report records editor line
                  changes and code run times for up to one minute.
                </li>
                <li>
                  <strong className="font-semibold text-copy">
                    No Alt+Tab / Window Switching:
                  </strong>{" "}
                  System keyboard lock (in Chrome/Edge) intercepts Alt+Tab, and switching away
                  from this window pauses the session.
                </li>
              </ul>
            </>
          )}
        </div>

        {gateError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-alert-edge bg-alert-surface px-3.5 py-2.5 text-xs font-medium text-alert"
          >
            {gateError}
          </p>
        )}

        <button
          type="button"
          className={`${primaryBtnClass} mt-6 w-full`}
          disabled={enablingMedia || (Boolean(localStream) && !micCheckPassed)}
          onClick={onStartSession}
        >
          {enablingMedia
            ? "Activating devices…"
            : !localStream
              ? "1. Enable Camera & Mic"
              : !micCheckPassed
                ? `Speak into mic (Peak: ${peakVolume}% / >${micVolumeThreshold}%)`
                : isInterviewer
                  ? "2. Enter room"
                  : "2. Enter Fullscreen & Begin Session"}
        </button>
      </section>
    </main>
  );
}
