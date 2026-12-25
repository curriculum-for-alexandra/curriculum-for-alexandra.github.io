import { useLayoutEffect, useRef } from "react";

// Measure the unscaled paper, so a resize never feeds back into its own scale.
export function useSpreadFit() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const paper = ref.current!;
    const frame = paper.parentElement!;
    function fit() {
      const scale = Math.min(1, frame.clientHeight / paper.offsetHeight);
      paper.style.setProperty("--fit", String(scale));
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    observer.observe(paper);
    return () => observer.disconnect();
  }, []);
  return ref;
}
