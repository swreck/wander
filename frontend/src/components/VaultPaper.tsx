import CopyButton from "./CopyButton";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { api } from "../lib/api";
import useBackToClose from "../hooks/useBackToClose";
import VaultGate from "./VaultGate";
import { DOC_TYPES, FIELD_LABELS, DATE_FIELDS } from "../lib/docFields";

/**
 * "Show my passport" under Scout's answer (Ken, Dec 13 2026: "Yes, on your suggestion about Face ID"). Scout only ever
 * sees a locked paper; this button opens it here, after Face ID or the vault's PIN, straight from the vault's own read
 * (GET /traveler-documents/trip/:id with the vault's key). The details never pass through Scout, and the offline helper
 * never keeps them (sw.ts).
 */
export type VaultPaperRef = { id: string; type: string; label?: string };

const NAMES: Record<string, string> = { passport: "passport", visa: "visa", insurance: "travel insurance" };

export function vaultButtonWords(p: VaultPaperRef, all: VaultPaperRef[]): string {
  const name = NAMES[p.type] || "paper";
  // (two of a kind — two visas — are told apart by their own label)
  const twin = all.filter((q) => q.type === p.type).length > 1 && p.label;
  return `Show my ${name}${twin ? ` · ${p.label}` : ""}`;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
function shown(field: string, value: unknown): string {
  const s = String(value ?? "").trim();
  if (DATE_FIELDS.includes(field) && ISO_DAY.test(s)) {
    const d = new Date(`${s}T12:00:00Z`);
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  return s;
}

function Details({ tripId, paper, token }: { tripId: string; paper: VaultPaperRef; token: string }) {
  const [doc, setDoc] = useState<{ type: string; label?: string | null; data: Record<string, unknown> } | null | "gone" | "failed">(null);
  useEffect(() => {
    let live = true;
    api.get<{ documents?: { id: string; type: string; label?: string | null; data: Record<string, unknown> }[] }>(
      `/traveler-documents/trip/${tripId}`, { "X-Vault-Token": token },
    ).then((p) => {
      if (!live) return;
      const d = p?.documents?.find((x) => x.id === paper.id);
      setDoc(d && !(d.data as any)?.locked ? d : d ? "failed" : "gone");
    }).catch(() => { if (live) setDoc("failed"); });
    return () => { live = false; };
  }, [tripId, paper.id, token]);

  if (doc === null) return <p className="px-4 py-8 text-center text-sm text-[#6b5d4a]">Opening…</p>;
  if (doc === "gone") return <p className="px-4 py-8 text-center text-sm text-[#6b5d4a]">That paper isn't in your vault any more.</p>;
  if (doc === "failed") return <p className="px-4 py-8 text-center text-sm text-[#6b5d4a]">It didn't open just now. Try again when there's signal.</p>;
  const kind = DOC_TYPES.find((t) => t.value === doc.type);
  const fields = ((kind?.fields as readonly string[] | undefined) || Object.keys(doc.data))
    .filter((f) => shown(f, doc.data[f]));
  return (
    <div className="px-4 py-4">
      {doc.label && <p className="text-sm text-[#6b5d4a] mb-2">{doc.label}</p>}
      {fields.length === 0 ? (
        <p className="text-sm text-[#6b5d4a]">Nothing is written on it yet. Profile is where it's filled in.</p>
      ) : (
        <dl className="space-y-3">
          {fields.map((f) => (
            <div key={f} className="flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <dt className="text-xs text-[#6b5d4a]">{FIELD_LABELS[f] || f}</dt>
                {/* (selectable, and with Copy: onto an arrival form) */}
                <dd className="text-lg text-[#3a3128] select-text break-words" data-vault-field={f}>{shown(f, doc.data[f])}</dd>
              </div>
              <CopyButton text={String(shown(f, doc.data[f]))} what={(FIELD_LABELS[f] || f).toLowerCase()} />
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/**
 * The paper itself, above whatever opened it: Scout's panel (z-55), or the papers for immigration (z-90). `after` sits
 * under it: from Scout, the papers for immigration when a border is near (Ken, Dec 13 2026: "the Visa, pre-immigration
 * documents, and passport and any other appropriate document… should all be easy to get to from each other").
 */
export function VaultPaperDialog({ tripId, paper, onClose, z = 70, after }: { tripId: string; paper: VaultPaperRef; onClose: () => void; z?: number; after?: ReactNode }) {
  useBackToClose(true, onClose);
  return createPortal(
    // (near the top, so the PIN box stays clear of the keyboard)
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center px-3"
      style={{ zIndex: z, paddingTop: "calc(env(safe-area-inset-top, 0px) + 12vh)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-label={`Your ${NAMES[paper.type] || "paper"}`} data-vault-sheet
        className="bg-[#faf8f5] rounded-2xl w-full max-w-md max-h-[76vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#e0d8cc]">
          <h2 className="text-lg font-medium text-[#3a3128]">Your {NAMES[paper.type] || "paper"}</h2>
          <button onClick={onClose} className="min-h-[44px] px-2 text-[#514636] text-sm font-medium">Done</button>
        </div>
        <VaultGate>{(token) => <Details tripId={tripId} paper={paper} token={token} />}</VaultGate>
        {after}
      </div>
    </div>,
    document.body,
  );
}

export default function VaultPaper({ tripId, paper, all, after }: { tripId: string; paper: VaultPaperRef; all: VaultPaperRef[]; after?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const words = vaultButtonWords(paper, all);
  return (
    <>
      <button data-vault-button onClick={() => setOpen(true)}
        className="min-h-[44px] px-3 rounded-lg bg-white border border-[#e0d8cc] text-sm text-[#514636] text-left">
        🔐 {words}
      </button>
      {open && <VaultPaperDialog tripId={tripId} paper={paper} onClose={() => setOpen(false)} after={after} />}
    </>
  );
}
