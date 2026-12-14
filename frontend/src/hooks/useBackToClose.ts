/**
 * useBackToClose — while a panel (Scout, the trip menu, Actions, phrases) is open, the phone's
 * Back gesture closes the panel instead of leaving Wander.
 *
 * Opening the panel adds one step to the browser's history; Back removes it and closes the panel.
 * Closing the panel any other way (✕, tapping outside) removes the step too, so Back afterwards
 * behaves normally.
 */

import { useEffect, useRef } from "react";

// The open panels' steps, oldest first. Three can be stacked (the papers for immigration, a paper's pages, one page
// zoomed): Back from the top one shows the middle one's step, and the bottom one, under both, stays open too.
const steps: string[] = [];

export default function useBackToClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const marker = `wander-panel-${Math.random().toString(36).slice(2)}`;
    window.history.pushState({ ...(window.history.state || {}), wanderPanel: marker }, "");
    steps.push(marker);
    let closedByBack = false;
    const onPop = () => {
      // Only when OUR step came off. Panels can be open one on another (Actions, with Scout on top): Back
      // (or Scout stepping down) removes Scout's step, and Actions — whose step is showing again — stays,
      // and so does any panel under the one now showing.
      const showing = steps.indexOf(window.history.state?.wanderPanel);
      if (showing !== -1 && showing >= steps.indexOf(marker)) return;
      closedByBack = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      const at = steps.indexOf(marker);
      if (at !== -1) steps.splice(at, 1);
      // Closed some other way: take our history step back off, so Back doesn't need a second press
      if (!closedByBack && window.history.state?.wanderPanel === marker) window.history.back();
    };
  }, [open]);
}
