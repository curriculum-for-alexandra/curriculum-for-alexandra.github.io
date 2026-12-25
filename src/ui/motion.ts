import { flushSync } from "react-dom";

type Motion = "page" | "forward" | "backward" | "panel" | "detail";
let active: ViewTransition | undefined;
let pending: (() => void) | undefined;

// Preserve the bookmark if the reader reloads before the first frame.
window.addEventListener("pagehide", () => pending?.());

// A second action can arrive before the browser captures the first frame.
// Commit the previous change once, without waiting for its animation.
export function smooth(update: () => void, kind: Motion = "detail") {
  pending?.();
  active?.skipTransition();
  if (
    !document.startViewTransition ||
    document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }

  const commit = () => {
    if (pending !== commit) return;
    pending = undefined;
    flushSync(update);
  };
  pending = commit;
  const root = document.documentElement;
  root.dataset.motion = kind;
  const transition = document.startViewTransition(commit);
  active = transition;
  // Skipping a transition rejects ready even when the DOM update succeeds.
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    if (active !== transition) return;
    active = undefined;
    delete root.dataset.motion;
  });
}
