/**
 * Ken's way, from Home, to what each person's short story is today and whether they saw it (Dec 5 2026; pages/
 * EggsOthersPage). The trip's organizer only, on a trip that has the stories.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";

export default function EggOthersLine({ tripId }: { tripId: string }) {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    api.get<{ organizer?: boolean }>(`/tell-ken/trip/${tripId}/organizer`)
      .then((r) => { if (!r?.organizer) return; return api.get<{ people: unknown[] }>(`/eggs/trip/${tripId}/others?today=2000-01-01`).then((o) => { if (live) setShow(Array.isArray(o?.people) && o.people.length > 0); }); })
      .catch(() => { /* no signal: the line waits for the next open */ });
    return () => { live = false; };
  }, [tripId]);
  if (!show) return null;
  return (
    <button type="button" onClick={() => navigate("/stories")} className="w-full text-left -mt-2 mb-3 min-h-[44px] px-3 rounded-lg text-sm text-[#514636] flex items-center justify-between">
      <span>Everyone's WanderMints today</span><span aria-hidden>›</span>
    </button>
  );
}
