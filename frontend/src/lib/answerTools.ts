/**
 * Batch 226, Scout opens calm (trip-data/december-plan/start-simple-plan.md; behind the start-simple switch,
 * lib/startSimple). Ken (Dec 18 2026): "start simple, see value, then see more." Sources, Copy, Select and Read aloud
 * show under the LATEST answer; an older answer shows them when it is tapped, one open at a time, and the tap must not
 * break choosing words (a tap, not a press). Pure and tested (backend/tests/start-simple-226-phone.test.ts); the
 * panel's wiring is useOlderAnswer, below.
 */
import { useEffect, useState, type RefObject } from "react";

type Role = "user" | "assistant";

/** The first bubble of the answer bubble i belongs to (an answer can come in two); -1 for a question */
export function answerStart(i: number, roles: readonly Role[]): number {
  if (roles[i] !== "assistant") return -1;
  let k = i;
  for (; k > 0 && roles[k - 1] === "assistant"; k--);
  return k;
}

/** The latest answer: the answer after the last question; -1 while a question waits for one, or with none */
export function latestAnswer(roles: readonly Role[]): number {
  const last = roles.length - 1;
  return last >= 0 && roles[last] === "assistant" ? answerStart(last, roles) : -1;
}

/** Whether bubble i shows the four: it is part of the latest answer, or of the older answer that is open */
export function toolsShow(i: number, roles: readonly Role[], open: number | null): boolean {
  const s = answerStart(i, roles);
  return s >= 0 && (s === latestAnswer(roles) || s === open);
}

/** The older answer open after a tap on bubble i: it opens, or closes when it was the open one; the latest answer and
 *  a question change nothing */
export function tapAnswer(i: number, roles: readonly Role[], open: number | null): number | null {
  const s = answerStart(i, roles);
  if (s < 0 || s === latestAnswer(roles)) return open;
  return s === open ? null : s;
}

/** A tap counts only when no words are chosen and the finger was not on a link or a button */
export function countsAsTap({ chosen, onControl }: { chosen: number; onControl: boolean }): boolean {
  return chosen === 0 && !onControl;
}

/**
 * The older answer that is open, for Scout's panel: a tap on an older answer's words opens it (another closes; the same
 * again closes it). It listens on the panel's scrolling list while the panel is open; a new message closes it.
 * `count` is the number of messages; `roles` their roles in order (each drawn as one [data-msg] row).
 */
export function useOlderAnswer(box: RefObject<HTMLElement | null>, open: boolean, roles: readonly Role[]): number | null {
  const [opened, setOpened] = useState<number | null>(null);
  const key = roles.join(",");
  useEffect(() => { setOpened(null); }, [roles.length]);
  useEffect(() => {
    const el = box.current;
    if (!open || !el) return;
    const list = key ? (key.split(",") as Role[]) : [];
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const row = t?.closest?.("[data-msg]");
      if (!row || !el.contains(row)) return;
      const s = window.getSelection();
      const chosen = s && !s.isCollapsed ? s.toString().length : 0;
      const onControl = !!t?.closest?.("a,button,input,textarea,select,label,[role=button],[role=radio]");
      if (!countsAsTap({ chosen, onControl })) return;
      const i = [...el.querySelectorAll("[data-msg]")].indexOf(row);
      if (i < 0) return;
      setOpened((o) => tapAnswer(i, list, o));
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [box, open, key]);
  return opened;
}
