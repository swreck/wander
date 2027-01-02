import { useState, useEffect, useRef, useCallback } from "react";
import { changeWords } from "../lib/changeWords";
import { resting, RESTING, AWAKE } from "../lib/resting";

interface SyncEvent {
  type: string;
  userCode?: string;
  displayName?: string;
  description?: string;
  quiet?: boolean;
  timestamp?: number;
}

interface UseTripSyncResult {
  pendingChanges: number;
  latestAction: string | null;
  connected: boolean;
  dismiss: () => void;
}

export default function useTripSync(
  tripId: string | undefined,
  userCode: string | undefined,
): UseTripSyncResult {
  const [pendingChanges, setPendingChanges] = useState(0);
  const [latestAction, setLatestAction] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    setPendingChanges(0);
    setLatestAction(null);
    // Screens already caught up when the news arrived; one more look costs little
    window.dispatchEvent(new CustomEvent("wander:data-changed"));
  }, []);

  useEffect(() => {
    if (!tripId || !userCode) return;

    const clientId = Math.random().toString(36).slice(2);

    function connect() {
      // Don't connect while nobody is looking at the page (lib/resting: a page left open on a Mac kept production's
      // database awake), or when offline
      if (resting()) return;
      if (!navigator.onLine) {
        setConnected(false);
        return;
      }

      const token = localStorage.getItem("wander:token") || localStorage.getItem("wander_token");
      const url = `/api/sse/trip/${tripId}?clientId=${clientId}&userCode=${userCode}&token=${token}`;
      const es = new EventSource(url);
      esRef.current = es;

      es.onopen = () => {
        setConnected(true);
        // Back after a dropped connection: changes made meanwhile never arrived as news, so catch up
        if (retryCountRef.current > 0) window.dispatchEvent(new CustomEvent("wander:data-changed"));
        retryCountRef.current = 0; // Reset backoff on successful connection
      };

      es.onmessage = (event) => {
        try {
          const data: SyncEvent = JSON.parse(event.data);
          if (data.type === "connected") {
            setConnected(true);
            return;
          }
          if (data.type === "change" && data.userCode !== userCode) {
            // Someone taking back their own addition isn't news to pop up over your screen (round 12: "Julie took
            // … off …" over Home) — the screens still catch up quietly below
            const takeBack = /^(took |took back|marked .* not done)/i.test(data.description || "");
            if (!takeBack && !data.quiet) {
              setPendingChanges((n) => n + 1);
              setLatestAction(changeWords(data.displayName || "Someone", data.description, 70));
            }
            // Open screens catch up at once; the notice stays to say what changed. Round 7: after Ken
            // switched lunch, Larisa's open Now card kept the old place and its Maps link until she
            // tapped the notice. A wrong "where" is worse than a screen that updates while you look.
            window.dispatchEvent(new CustomEvent("wander:data-changed"));
          }
        } catch {
          // Ignore malformed events
        }
      };

      es.onerror = () => {
        setConnected(false);
        es.close();
        esRef.current = null;

        // Exponential backoff: 1s, 2s, 4s, 8s, 16s, max 30s
        const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 30000);
        retryCountRef.current++;

        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          if (navigator.onLine && !resting()) {
            connect();
          }
        }, delay);
      };
    }

    connect();

    // Reconnect when coming back online (not while the page rests: it opens when its person is back)
    function handleOnline() {
      if (resting()) return;
      if (!esRef.current || esRef.current.readyState === EventSource.CLOSED) {
        retryCountRef.current = 0;
        connect();
      }
    }

    function handleOffline() {
      setConnected(false);
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    }

    // Nobody looking: the stream closes and nothing opens it again until they are back
    function handleResting() {
      handleOffline();
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    }

    // Back: the stream opens again, and every open screen catches up once on what it missed
    function handleAwake() {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      retryCountRef.current = 0;
      if (!esRef.current || esRef.current.readyState === EventSource.CLOSED) connect();
      window.dispatchEvent(new CustomEvent("wander:data-changed"));
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(RESTING, handleResting);
    window.addEventListener(AWAKE, handleAwake);

    return () => {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(RESTING, handleResting);
      window.removeEventListener(AWAKE, handleAwake);
    };
  }, [tripId, userCode]);

  return { pendingChanges, latestAction, connected, dismiss };
}
