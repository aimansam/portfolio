// The dotted, flickering header pattern of the Magic UI portfolio template (MIT, see LICENSE-magicui), shortened.
// It stops when off screen, and is a still pattern for visitors who prefer reduced motion.
import { useEffect, useRef } from 'react';

const SQUARE = 2;
const STEP = 4;
const FLICKER = 0.3;
const MAX_OPACITY = 0.3;

export default function FlickeringGrid() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = 0;
    let rows = 0;
    let squares = new Float32Array();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = getComputedStyle(canvas).color;
      squares.forEach((opacity, i) => {
        ctx.globalAlpha = opacity;
        ctx.fillRect(Math.floor(i / rows) * STEP, (i % rows) * STEP, SQUARE, SQUARE);
      });
    };
    const tick = (time: number) => {
      const seconds = Math.min((time - last) / 1000, 0.1);
      // About 15 frames a second is enough for a flicker.
      if (seconds > 0.06) {
        last = time;
        squares.forEach((_, i) => {
          if (Math.random() < FLICKER * seconds) squares[i] = Math.random() * MAX_OPACITY;
        });
        draw();
      }
      frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      rows = Math.max(1, Math.floor(canvas.height / STEP));
      squares = Float32Array.from({ length: Math.floor(canvas.width / STEP) * rows }, () => Math.random() * MAX_OPACITY);
      draw();
    });
    resize.observe(canvas);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(tick);
    });
    visible.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      [resize, theme, visible].forEach((observer) => observer.disconnect());
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none size-full text-foreground" />;
}
