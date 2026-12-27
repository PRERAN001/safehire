"use client";

import { useEffect, useRef } from "react";

export function PreviewVideo({ stream }: { stream: MediaStream }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="h-full w-full -scale-x-100 object-cover"
    />
  );
}

export function VideoTile({
  stream,
  label,
  muted = false,
}: {
  stream: MediaStream | null;
  label: string;
  muted?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const hasLiveVideo = Boolean(
    stream
      ?.getVideoTracks()
      .some((track) => track.readyState === "live" && track.enabled),
  );

  return (
    <article className="relative aspect-video w-full overflow-hidden rounded-xl border border-edge bg-zinc-900">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full object-cover ${hasLiveVideo ? "block" : "hidden"}`}
      />
      {!hasLiveVideo && (
        <div className="flex h-full w-full items-center justify-center bg-tint px-4 text-center text-xs font-medium text-secondary">
          {label}
        </div>
      )}
      <span className="absolute bottom-2.5 left-2.5 rounded-full border border-edge/90 bg-panel/95 px-2.5 py-0.5 text-xs font-semibold text-copy shadow-2xs backdrop-blur-xs">
        {label}
      </span>
    </article>
  );
}
