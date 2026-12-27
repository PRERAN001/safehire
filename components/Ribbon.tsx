"use client";

import { useEffect, useRef } from "react";

export default function Ribbon({ inverted = false }: { inverted?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    function draw() {
      if (!canvas || !context) return;
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = clientWidth * ratio;
      canvas.height = clientHeight * ratio;
      context.scale(canvas.width / 800, canvas.height / 500);
      context.lineWidth = 1.15;
      context.strokeStyle = inverted ? "#ffffff99" : "#176affbc";

      // Interpolate the curves past each other to twist the bundle of threads.
      for (let line = 0; line <= 56; line++) {
        const t = line / 56;
        context.beginPath();
        context.moveTo(-10, 30 + t * 255);
        context.bezierCurveTo(195, -30 + t * 525, 282, 495 - t * 430, 470, 300 + t * 35);
        context.bezierCurveTo(585, 195 + t * 320, 650, 320 + t * 202, 830, 455);
        context.stroke();
      }
    }

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [inverted]);

  return <canvas aria-hidden="true" ref={ref} />;
}
