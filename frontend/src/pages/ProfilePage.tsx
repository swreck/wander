import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import VaultGate from "../components/VaultGate";
import { NearBorderPapers, VisaPictures, PapersGuideLink } from "../components/BorderPapers";
import type { TravelerProfile, TravelerDocument, Trip } from "../lib/types";

// ── Constants ──────────────────────────────────────────────────

import { DOC_TYPES, FIELD_LABELS, DATE_FIELDS, docLine } from "../lib/docFields";
import CopyButton from "../components/CopyButton";

const INTEREST_TAGS = [
  { key: "food", label: "Food", emoji: "\u{1F35C}" },
  { key: "nature", label: "Nature", emoji: "\u{1F33F}" },
  { key: "art", label: "Art", emoji: "\u{1F3A8}" },
  { key: "history", label: "History", emoji: "\u{1F3DB}\uFE0F" },
  { key: "nightlife", label: "Nightlife", emoji: "\u{1F319}" },
  { key: "shopping", label: "Shopping", emoji: "\u{1F6CD}\uFE0F" },
  { key: "ceramics", label: "Ceramics", emoji: "\u{1F3FA}" },
  { key: "temples", label: "Temples", emoji: "\u26E9\uFE0F" },
  { key: "architecture", label: "Architecture", emoji: "\u{1F3D7}\uFE0F" },
];

interface TravelerData {
  id: string;
  displayName: string;
  preferences: Record<string, unknown> | null;
}

interface Learning {
  id: string;
  content: string;
  scope: string;
  source: string;
  createdAt: string;
  traveler?: { displayName: string };
}

// ── Main Component ─────────────────────────────────────────────

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  // Preferences state
  const [, setTraveler] = useState<TravelerData | null>(null);
  const [interests, setInterests] = useState<Record<string, boolean>>({});
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Document state (preserved from original)
  const [profile, setProfile] = useState<TravelerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  // (the trip this phone last opened: with no signal the page still knows whose papers to show)
  const [tripId, setTripId] = useState<string | null>(() => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } });
  const [addingType, setAddingType] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [formPrivate, setFormPrivate] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  // Learnings state
  const [learnings, setLearnings] = useState<Learning[]>([]);
  const [learningsLoading, setLearningsLoading] = useState(false);

  // Vault state
  const [vaultToken, setVaultToken] = useState<string | null>(null);
  const [showVaultGate, setShowVaultGate] = useState(false);
  const vaultTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPlanner = user?.role === "planner";

  // ── Load all data ──────────────────────────────────────────

  useEffect(() => {
    async function load() {
      try {
        // Load trip + documents (existing logic)
        const trip = await api.get<Trip>("/trips/active");
        if (trip) {
          setTripId(trip.id);
          const p = await api.get<TravelerProfile | { documents: [] }>(`/traveler-documents/trip/${trip.id}`);
          setProfile(p && "id" in p ? p : null);
        }

        // Load traveler preferences
        if (user?.travelerId) {
          const t = await api.get<TravelerData>(`/auth/travelers/${user.travelerId}`);
          setTraveler(t);
          if (t.preferences && typeof t.preferences === "object") {
            const prefs = t.preferences as Record<string, unknown>;
            const interestMap: Record<string, boolean> = {};
            const savedInterests = (prefs.interests as string[]) || [];
            for (const tag of INTEREST_TAGS) {
              interestMap[tag.key] = savedInterests.includes(tag.key);
            }
            setInterests(interestMap);
          }
        }
      } catch {
        /* ignore */
      }
      setLoading(false);
    }
    // (no signal, on the plane or at the desk — Ken, Dec 13 2026: the page opens at once with what the phone holds, the
    // papers for immigration among it; with a weak signal it stops waiting after six seconds)
    const giveUp = setTimeout(() => setLoading(false), typeof navigator !== "undefined" && navigator.onLine === false ? 0 : 6000);
    void load().finally(() => clearTimeout(giveUp));
    return () => clearTimeout(giveUp);
  }, [user?.travelerId]);

  // Auto-lock vault after 5 minutes
  useEffect(() => {
    if (vaultToken) {
      vaultTimerRef.current = setTimeout(() => {
        setVaultToken(null);
        showToast("Vault locked again");
      }, 15 * 60 * 1000);
    }
    return () => {
      if (vaultTimerRef.current) clearTimeout(vaultTimerRef.current);
    };
  }, [vaultToken]);

  // Re-fetch documents when vault unlocks
  useEffect(() => {
    if (vaultToken && tripId) {
      api.get<TravelerProfile | { documents: [] }>(
        `/traveler-documents/trip/${tripId}`,
        { "X-Vault-Token": vaultToken }
      ).then((p) => {
        setProfile(p && "id" in p ? p : null);
      }).catch(() => {});
    }
  }, [vaultToken, tripId]);

  // Opened from the trip's search ("visa", "passport"): Your Documents is brought to the top, under the page's bar.
  // Again a moment later, once what's above it has its height. (Batch 212)
  useEffect(() => {
    if (loading || window.location.hash !== "#your-documents") return;
    const show = () => document.getElementById("your-documents")?.scrollIntoView({ block: "start" });
    const timers = [0, 400].map((ms) => setTimeout(show, ms));
    return () => timers.forEach(clearTimeout);
  }, [loading]);

  // Load learnings for planners
  useEffect(() => {
    if (!isPlanner) return;
    async function loadLearnings() {
      setLearningsLoading(true);
      try {
        const data = await api.get<Learning[]>("/learnings");
        // Filter to this user's learnings
        const mine = data.filter((l) => l.traveler?.displayName === user?.displayName);
        setLearnings(mine);
      } catch {
        /* ignore */
      }
      setLearningsLoading(false);
    }
    loadLearnings();
  }, [isPlanner, user?.displayName]);

  // ── Preference handlers ────────────────────────────────────

  const toggleInterest = useCallback((key: string) => {
    setInterests((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  async function savePreferences() {
    if (!user?.travelerId) return;
    setSavingPrefs(true);
    try {
      const selectedInterests = Object.entries(interests)
        .filter(([, on]) => on)
        .map(([key]) => key);
      // (only interests are sent — Wander keeps the rest of their choices as they are)
      const prefs = { interests: selectedInterests };
      const updated = await api.patch<TravelerData>(`/auth/travelers/${user.travelerId}`, { preferences: prefs });
      setTraveler(updated);
      showToast("Got it");
    } catch {
      showToast("That didn't stick \u2014 give it another try", "error");
    }
    setSavingPrefs(false);
  }

  // ── Document handlers (preserved from original) ────────────

  const vaultHeaders = vaultToken ? { "X-Vault-Token": vaultToken } : undefined;

  async function reloadDocs() {
    if (!tripId) return;
    const p = await api.get<TravelerProfile | { documents: [] }>(
      `/traveler-documents/trip/${tripId}`,
      vaultHeaders,
    );
    setProfile(p && "id" in p ? p : null);
  }

  async function handleSave() {
    if (!tripId || !addingType) return;
    try {
      await api.post("/traveler-documents", {
        tripId,
        type: addingType,
        data: formData,
        isPrivate: formPrivate,
      }, vaultHeaders);
      showToast("Got it");
      setAddingType(null);
      setFormData({});
      setFormPrivate(false);
      await reloadDocs();
    } catch {
      showToast("Couldn't save \u2014 check your connection and try again", "error");
    }
  }

  async function handleUpdate(docId: string) {
    try {
      await api.patch(`/traveler-documents/${docId}`, {
        data: formData,
        isPrivate: formPrivate,
      }, vaultHeaders);
      showToast("Updated");
      setEditingId(null);
      setFormData({});
      await reloadDocs();
    } catch {
      showToast("Couldn't update \u2014 check your connection and try again", "error");
    }
  }

  async function handleDelete(docId: string) {
    try {
      await api.delete(`/traveler-documents/${docId}`);
      setConfirmingDeleteId(null);
      showToast("Removed");
      await reloadDocs();
    } catch {
      showToast("Couldn't delete \u2014 check your connection and try again", "error");
    }
  }

  function startEdit(doc: TravelerDocument) {
    setEditingId(doc.id);
    setFormData(doc.data || {});
    setFormPrivate(doc.isPrivate);
    setAddingType(null);
  }

  function startAdd(type: string) {
    setAddingType(type);
    setFormData({});
    setFormPrivate(false);
    setEditingId(null);
  }

  // ── Derived data ───────────────────────────────────────────

  const docs = profile?.documents || [];
  const docsByType = DOC_TYPES.map((t) => ({
    ...t,
    // (tickets in the order they're flown; one with no day goes last)
    docs: docs.filter((d) => d.type === t.value).sort((a, b) => t.value !== "ticket" ? 0
      : String(a.data?.date || "9999").localeCompare(String(b.data?.date || "9999"))),
  }));

  const SENSITIVE_TYPES = ["passport", "visa", "insurance"];
  const hasSensitiveDocs = docs.some((d) => SENSITIVE_TYPES.includes(d.type));
  const hasLockedDocs = docs.some((d) => d.data && (d.data as any).locked === true);

  // ── Loading state ──────────────────────────────────────────

  if (loading) {
    return (
      // A way back while it loads (round 13: "Finding your profile..." with nothing to tap)
      <div className="min-h-[100dvh] bg-[#faf8f5] text-[#6b5d4a]">
        <button onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"))}
          className="min-h-[44px] min-w-[44px] px-4 text-sm text-[#514636]" style={{ marginTop: 8 }}>‹ Back</button>{/* (the page already leaves the status bar's room) */}
        <p className="text-center mt-[30vh]">Finding your profile…</p>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#faf8f5]/95 backdrop-blur-sm border-b border-[#e5ddd0] px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button
            onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate("/"))}
            aria-label="Back"
            className="text-sm text-[#514636] min-h-[44px] min-w-[44px] -my-2"
          >
            ‹ Back
          </button>
          <h1 className="text-lg font-medium text-[#3a3128]">{user?.displayName}</h1>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 pb-16 space-y-6">
        {/* (handing the phone to someone: tapping your name on Home lands here, and sign-out lives in Settings — user-ken2,
            Oct 16, looked for it here first) */}
        <button type="button" onClick={() => navigate("/settings")} className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">
          Settings, and signing out of this phone ›
        </button>
        {/* Intro */}
        <p className="text-sm text-[#6b5d4a] leading-relaxed">
          What Scout knows about you.
        </p>

        {/* ── Section 1: About You ────────────────────────────── */}
        <section className="rounded-xl border border-[#e5ddd0] bg-white p-5">
          <h2 className="text-sm font-medium text-[#6b5d4a] mb-3">About You</h2>

          <p className="text-sm text-[#6b5d4a] mb-4">
            What draws you to a place? Tap the ones that feel right.
          </p>

          <div className="flex flex-wrap gap-2 mb-4">
            {INTEREST_TAGS.map((tag) => (
              <button
                key={tag.key}
                onClick={() => toggleInterest(tag.key)}
                className={`px-3 py-1.5 min-h-[44px] rounded-full text-sm transition-colors ${
                  interests[tag.key]
                    ? "bg-[#514636] text-white"
                    : "bg-[#f5f0ea] text-[#6b5d4a] hover:bg-[#ece5db]"
                }`}
              >
                {tag.emoji} {tag.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-[#6b5d4a]">
              You can also update this by telling Scout in chat
            </p>
            <button
              onClick={savePreferences}
              disabled={savingPrefs}
              className="px-4 py-1.5 min-h-[44px] min-w-[44px] rounded-lg bg-[#514636] text-white text-sm font-medium hover:bg-[#3a3128] transition-colors disabled:opacity-50"
            >
              {savingPrefs ? "Saving..." : "Save"}
            </button>
          </div>
        </section>

        {/* ── Vault Gate Modal ─────────────────────────────────── */}
        {showVaultGate && (
          <div className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center">
            <div
              className="bg-[#faf8f5] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[85vh] overflow-hidden"
              style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#e0d8cc]">
                <h2 className="text-lg font-medium text-[#3a3128]">Unlock your documents</h2>
                <button onClick={() => setShowVaultGate(false)} className="text-[#6b5d4a] text-sm">
                  Cancel
                </button>
              </div>
              <VaultGate>
                {(token) => {
                  // Vault just unlocked — store token and close gate
                  if (!vaultToken) {
                    setTimeout(() => {
                      setVaultToken(token);
                      setShowVaultGate(false);
                    }, 0);
                  }
                  return (
                    <div className="p-6 text-center">
                      <p className="text-sm text-[#6b5d4a]">Unlocked — loading your documents...</p>
                    </div>
                  );
                }}
              </VaultGate>
            </div>
          </div>
        )}

        {/* ── Section 2: Your Documents ───────────────────────── */}
        <section id="your-documents" className="scroll-mt-20 rounded-xl border border-[#e5ddd0] bg-white p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-medium text-[#6b5d4a]">Your Documents</h2>
            {hasLockedDocs && !vaultToken && (
              <button
                onClick={() => setShowVaultGate(true)}
                className="text-xs px-2.5 py-1 min-h-[44px] min-w-[44px] rounded-lg bg-[#514636] text-white hover:bg-[#3a3128] transition-colors"
              >
                Unlock
              </button>
            )}
            {vaultToken && (
              <span className="text-xs text-[#6b5d4a]">Unlocked</span>
            )}
          </div>
          {/* (Ken, Dec 13 2026: "It starts clean, but it seems to get quite messy and wordy in my version… what is visible
              is clear and convenient (ie, obvious UI and few keystrokes) when needed": who sees what, in three short lines) */}
          <p className="text-xs text-[#6b5d4a] mb-4 leading-relaxed">
            Passport, visa and insurance details open with your documents PIN or Face ID. Your group sees only that you have one. They see the rest, unless you choose &ldquo;Only me&rdquo;.
          </p>
          {/* (a border near: the papers kept for it, one tap away — Ken, Dec 13 2026, components/BorderPapers.tsx) */}
          {tripId && <NearBorderPapers tripId={tripId} className="mb-4" />}
          {/* (the walk-through of every paper, for anyone with a border ahead: Batch 200) */}
          {tripId && <PapersGuideLink tripId={tripId} className="mb-4" />}

          <div className="space-y-4">
            {docsByType.map((section) => (
              <div key={section.value}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-[#3a3128]">
                    {section.icon} {section.label}
                  </h3>
                  {/* (a visa is added as a picture, below; typing its details is the second way there) */}
                  {!(section.value === "visa" && tripId) && (
                    <button
                      onClick={() => startAdd(section.value)}
                      className="text-sm text-[#514636] hover:text-[#3a3128] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-end"
                    >
                      + Add
                    </button>
                  )}
                </div>
                {section.value === "visa" && tripId && <VisaPictures tripId={tripId} onType={() => startAdd("visa")} />}
                {section.value === "passport" && tripId && <VisaPictures tripId={tripId} kind="passport" />}

                {/* Existing documents */}
                {section.docs.map((doc) => {
                  // If vault is already unlocked, don't show per-document lock
                  const isLocked = !vaultToken && doc.data && (doc.data as any).locked === true;
                  return (
                    <div key={doc.id} className="mb-2 bg-[#faf8f5] rounded-lg border border-[#e5ddd0] p-3">
                      {isLocked ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-[#6b5d4a]">
                            {section.icon} {doc.label || section.label}
                          </span>
                          <button
                            onClick={() => setShowVaultGate(true)}
                            className="text-xs text-[#514636] hover:text-[#3a3128] transition-colors min-h-[44px] px-1"
                          >
                            Unlock to view
                          </button>
                        </div>
                      ) : editingId === doc.id ? (
                        <DocumentForm
                          fields={section.fields as unknown as string[]}
                          data={formData}
                          isPrivate={formPrivate}
                          onChange={setFormData}
                          onPrivacyChange={setFormPrivate}
                          onSave={() => handleUpdate(doc.id)}
                          onCancel={() => { setEditingId(null); setFormData({}); }}
                          saveLabel="Update"
                          sensitive={["passport", "visa", "insurance"].includes(section.value)}
                        />
                      ) : (
                        <DocRow
                          doc={doc}
                          sensitive={["passport", "visa", "insurance"].includes(section.value)}
                          kindLabel={section.label}
                          confirming={confirmingDeleteId === doc.id}
                          onEdit={() => startEdit(doc)}
                          onAskRemove={() => setConfirmingDeleteId(doc.id)}
                          onRemove={() => handleDelete(doc.id)}
                          onKeep={() => setConfirmingDeleteId(null)}
                        />
                      )}
                    </div>
                  );
                })}

                {/* Add new form */}
                {addingType === section.value && (
                  <div className="mb-2 bg-[#faf8f5] rounded-lg border border-[#514636] p-3">
                    <DocumentForm
                      fields={section.fields as unknown as string[]}
                      data={formData}
                      isPrivate={formPrivate}
                      onChange={setFormData}
                      onPrivacyChange={setFormPrivate}
                      onSave={handleSave}
                      onCancel={() => { setAddingType(null); setFormData({}); }}
                      saveLabel="Save"
                      sensitive={["passport", "visa", "insurance"].includes(section.value)}
                    />
                  </div>
                )}

              </div>
            ))}
          </div>
        </section>

        {/* ── Section 3: Your Learnings (Planners only) ───────── */}
        {isPlanner && (
          <section className="rounded-xl border border-[#e5ddd0] bg-white p-5">
            <h2 className="text-sm font-medium text-[#6b5d4a] mb-1">What Scout has picked up from you</h2>
            <p className="text-[13px] text-[#6b5d4a] mb-4">
              Things you've told Scout along the way, so it remembers how you like to travel.
            </p>

            {learningsLoading ? (
              <p className="text-sm text-[#6b5d4a]">Looking…</p>
            ) : learnings.length === 0 ? (
              <p className="text-sm text-[#6b5d4a]">
                Nothing yet. As you talk with Scout, what it picks up shows here.
              </p>
            ) : (
              <div className="space-y-3">
                {learnings.slice(0, 10).map((learning) => (
                  <div key={learning.id} className="bg-[#faf8f5] rounded-lg border border-[#e5ddd0] p-3">
                    <p className="text-sm text-[#3a3128] leading-relaxed">{learning.content}</p>
                    <p className="text-xs text-[#6b5d4a] mt-1">
                      {new Date(learning.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                      {learning.scope === "trip_specific" && " \u00B7 This trip"}
                    </p>
                  </div>
                ))}
                {learnings.length > 10 && (
                  <p className="text-xs text-[#6b5d4a] text-center">
                    Showing 10 of {learnings.length}
                  </p>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

// ── One kept document: what it is, the fact a desk asks for, Copy; the rest behind More ──
// (Ken, Dec 13 2026: "what is visible is clear and convenient (ie, obvious UI and few keystrokes) when needed".
// lib/docFields.ts, docLine)

function DocRow({ doc, sensitive, kindLabel, confirming, onEdit, onAskRemove, onRemove, onKeep }: {
  doc: TravelerDocument; sensitive: boolean; kindLabel: string; confirming: boolean;
  onEdit: () => void; onAskRemove: () => void; onRemove: () => void; onKeep: () => void;
}) {
  const [more, setMore] = useState(false);
  const { title, fact, rest } = docLine(doc);
  const quiet = "min-h-[44px] text-sm text-[#6b5d4a] underline underline-offset-2";
  const who = sensitive
    ? (doc.isPrivate ? "Only you know you have this." : "Your group sees only that you have one.")
    : (doc.isPrivate ? "Only you can see this." : "Your travel group can see this.");
  return (
    <div data-doc-row={doc.type}>
      {/* (under "Passport", a row titled "Passport" says nothing: its number leads) */}
      {title !== kindLabel && <p className="text-[15px] font-medium text-[#3a3128] [overflow-wrap:anywhere]" data-doc-title>{title}</p>}
      {fact && (
        <div className="flex items-center gap-3 mt-0.5">
          <div className="min-w-0 flex-1">
            {fact.label && <p className="text-xs text-[#6b5d4a]">{fact.label}</p>}
            <p className={`text-[15px] text-[#3a3128] select-text [overflow-wrap:anywhere] ${more ? "whitespace-pre-wrap" : "line-clamp-2"}`} data-doc-fact>{fact.value}</p>
          </div>
          <CopyButton text={fact.value} what={(fact.label || title).toLowerCase()} />
        </div>
      )}
      <button onClick={() => setMore((m) => !m)} aria-expanded={more} className={quiet}>{more ? "Less" : "More"}</button>
      {more && (
        <div data-doc-more>
          {rest.length > 0 && (
            <dl className="space-y-1.5 mb-1">
              {rest.map((f) => (
                <div key={f.key}>
                  <dt className="text-xs text-[#6b5d4a]">{f.label}</dt>
                  <dd className="text-sm text-[#3a3128] select-text whitespace-pre-wrap [overflow-wrap:anywhere]">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-xs text-[#6b5d4a]">{who}</p>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-x-4">
              <span className="text-sm text-[#3a3128]">Remove this from your trip?</span>
              <button onClick={onRemove} className="min-h-[44px] px-1 text-sm font-medium text-[#8a3a1a]">Remove</button>
              <button onClick={onKeep} className="min-h-[44px] px-1 text-sm text-[#514636]">Keep</button>
            </div>
          ) : (
            <div className="flex gap-x-5">
              <button onClick={onEdit} className={quiet}>Edit</button>
              <button onClick={onAskRemove} className={quiet}>Remove</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Document Form (preserved from original) ────────────────────

function DocumentForm({
  fields, data, isPrivate, onChange, onPrivacyChange, onSave, onCancel, saveLabel, sensitive = false,
}: {
  fields: string[];
  data: Record<string, string>;
  isPrivate: boolean;
  /** A passport, visa or insurance: its details are never shown to anyone else (backend travelerDocuments.ts) */
  sensitive?: boolean;
  onChange: (d: Record<string, string>) => void;
  onPrivacyChange: (p: boolean) => void;
  onSave: () => void;
  onCancel: () => void;
  saveLabel: string;
}) {
  return (
    <div className="space-y-2">
      {fields.map((field) => (
        <div key={field}>
          <label htmlFor={`doc-field-${field}`} className="text-[13px] text-[#6b5d4a]">{FIELD_LABELS[field] || field}</label>
          <input
            id={`doc-field-${field}`}
            type={DATE_FIELDS.includes(field) ? "date" : "text"}
            value={data[field] || ""}
            onChange={(e) => onChange({ ...data, [field]: e.target.value })}
            // 44pt tall, and 16px text so iPhone Safari doesn't zoom the page on tap (round 10)
            className="w-full mt-0.5 px-2.5 py-1.5 min-h-[44px] rounded border border-[#e5ddd0] text-base text-[#3a3128]
                       bg-white focus:outline-none focus:ring-1 focus:ring-[#a89880]"
            placeholder={FIELD_LABELS[field] || field}
          />
        </div>
      ))}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={() => onPrivacyChange(!isPrivate)}
          // A switch VoiceOver can announce as on or off (round 11: it read as a plain label)
          // Spoken as it reads ("Everyone in this trip") and then the hint beside it, which says what a tap does — a
          // spoken name that differs from the words on screen confuses VoiceOver users (round 11)
          aria-describedby="doc-privacy-hint"
          // It decides who sees a passport number — a full-size target (round 10: it was 148×26)
          className={`text-sm px-3 py-2 min-h-[44px] rounded border transition-colors ${
            isPrivate
              ? "border-[#514636] bg-[#514636] text-white"
              : "border-[#e5ddd0] text-[#6b5d4a] hover:bg-[#f5f0ea]"
          }`}
        >
          {isPrivate ? "\u{1F512} Only me" : "\u{1F465} Everyone in this trip"}
        </button>
        <span id="doc-privacy-hint" className="text-[13px] text-[#6b5d4a] flex-1">
          {sensitive
            ? (isPrivate ? "Only you know you have this — tap to let your group see that you have one" : "Your group sees only that you have one, never its details — tap to hide even that")
            : (isPrivate ? "Only you can see this — tap to share it with your travel group" : "Your travel group can see this — tap to keep it to yourself")}
        </span>
      </div>
      <div className="flex gap-2 pt-1">
        <button
          onClick={onSave}
          className="flex-1 py-2 min-h-[44px] rounded-lg bg-[#514636] text-white text-sm font-medium hover:bg-[#3a3128] transition-colors"
        >
          {saveLabel}
        </button>
        <button
          onClick={onCancel}
          className="py-2 px-4 min-h-[44px] rounded-lg border border-[#e5ddd0] text-sm text-[#6b5d4a] hover:bg-[#f5f0ea] transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
