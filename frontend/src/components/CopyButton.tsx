import { useState } from "react";
import { copyWords } from "../lib/copyWords";

/** "Copy": one number or line onto the phone's clipboard, saying so for a moment (Ken, Dec 13 2026: "the visa numbers
 *  isolated for copy and paste"). `what` names it for a screen reader: "passport number". */
export default function CopyButton({ text, what, label = "Copy", className = "" }: { text: string; what: string; label?: string; className?: string }) {
  const [state, setState] = useState<"" | "ok" | "no">("");
  return (
    <button type="button" aria-label={`Copy ${what}`} data-copy
      onClick={async () => {
        const r = await copyWords(text).catch(() => ({ ok: false }));
        setState(r.ok ? "ok" : "no");
        setTimeout(() => setState(""), 2500);
      }}
      className={`shrink-0 min-h-[44px] min-w-[76px] px-3 rounded-lg bg-[#f0ebe3] text-[14px] text-[#3a3128] ${className}`}>
      <span role="status">{state === "ok" ? "Copied" : state === "no" ? "Press and hold it" : label}</span>
    </button>
  );
}
