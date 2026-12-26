import { useContext, useState } from "react";
import CopyButton from "./CopyButton";
import { GetThereCountry } from "./GetThere";
import { useFollowing } from "../contexts/AuthContext";
import { copyWords } from "../lib/copyWords";

/** Grab runs in Vietnam and Cambodia, and not in Japan: the button shows only on a day spent where it runs. */
export const grabRunsIn = (country?: string | null): boolean => !!country && /^(vietnam|cambodia)$/i.test(country.trim());
/** Grab's own app, on its screen for booking a ride. Grab publishes no way to hand it an address in words (its links
 *  take a spot on the map, which the plan does not hold for a hotel), so the address travels on the clipboard. */
export const GRAB_HREF = "grab://open?screenType=BOOKING";

/** "Paste in Grab ↗" beside "Copy address" (Ken, Dec 17 2026: "Can you add a button next to the copy address that
 *  automatically inserts that address and grab. It's OK if you cannot, it would just be a nice feature."). One tap
 *  copies the address and opens Grab, where it is pasted as where you're going. The button says "Copied" for a moment,
 *  which is what a phone without Grab shows for the tap. */
export function GrabButton({ address, name }: { address: string; name: string }) {
  const [state, setState] = useState<"" | "ok" | "no">("");
  return (
    <a href={GRAB_HREF} data-grab aria-label={`Copy the address of ${name} and open Grab`}
      onClick={(e) => {
        e.preventDefault();
        // (the copy first, then Grab: leaving at once could cut the copy short)
        // (a phone that refuses its clipboard stays here and says so: Grab with nothing to paste helps no one)
        let left = false;
        const open = () => { if (!left) { left = true; window.location.href = GRAB_HREF; } };
        copyWords(address).catch(() => ({ ok: false })).then((r) => {
          setState(r.ok ? "ok" : "no");
          window.setTimeout(() => setState(""), 2500);
          if (r.ok) open();
        });
      }}
      className="flex-1 inline-flex items-center justify-center min-h-[44px] min-w-[118px] px-2 rounded-lg bg-[#f0ebe3] text-[14px] text-[#3a3128] whitespace-nowrap">
      <span role="status">{state === "ok" ? "Copied" : state === "no" ? "Press and hold it" : "Paste in Grab ↗"}</span>
    </a>
  );
}

/** A hotel's street address with "Copy address" beside it: land, open a car app, paste it as where you're going (Ken,
 *  Dec 15 2026: "Hotels need address on next and day screen's for fast copy and paste into a car app like grab… e.g.,
 *  fly, arrive, car to hotel"). Until then the address was words near the foot of the day, to be typed again by hand.
 *  Spans throughout, so it can sit inside a sentence's paragraph. The words can be pressed and held too, which is what
 *  the button says to do when the phone refuses its clipboard. A postal code ("381-0497") stays on one line. The
 *  button keeps one width through "Copied", so the address beside it never re-wraps under a thumb. Where the row is
 *  narrow (a check-in opened in the day's list, beside its time) the button sits under the address, which keeps the
 *  row's whole width: a long address in a 100-point column ran to five lines. On a day in Vietnam or Cambodia
 *  the address takes its own line and "Copy address" and "Paste in Grab ↗" share the line under it, each half the
 *  width: the same shape as Walk and Taxi beneath them, so a line that has all four reads as one block of buttons
 *  (Ken, Dec 17 2026: "these are in phases getting a little crowded… lots of random user interface elements have
 *  been put together and had never been unified. Keep that in mind again"). Side by side at each their own width,
 *  the two stacked in the narrow column beside a time, above Walk and Taxi: three rows of buttons, none aligned. */
export default function AddressCopy({ address, name, className = "mt-1", under = null }: { address: string; name: string; className?: string;
  /** one quiet line under the address (a place added to a day: how far it is from that night's hotel, Batch 254) */
  under?: string | null }) {
  // (someone following from home calls no car there: the address and its copy button only)
  const fromHome = !!useFollowing();
  const grab = grabRunsIn(useContext(GetThereCountry)) && !fromHome;
  const words = (
    // (in a column a basis would be a height: the address's own line takes none)
    <span className={`${grab ? "block" : "flex-1 basis-[170px]"} min-w-0 text-sm text-[#514636] [overflow-wrap:anywhere]`} style={{ userSelect: "text", WebkitUserSelect: "text" }}>
      {address.split(/(\d{3}-\d{4})/).map((part, k) => (k % 2 ? <span key={k} className="whitespace-nowrap">{part}</span> : part))}
    </span>
  );
  const below = under ? <span className="block text-sm text-[#6b5d4a]" data-address-under>{under}</span> : null;
  if (grab) {
    return (
      <span className={`flex flex-col gap-1 ${className}`} data-address-copy>
        {words}
        {below}
        <span className="flex flex-wrap gap-2">
          <CopyButton text={address} what={`address of ${name}`} label="Copy address" className="flex-1 min-w-[118px]! px-2! whitespace-nowrap" />
          <GrabButton address={address} name={name} />
        </span>
      </span>
    );
  }
  return (
    <span className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`} data-address-copy>
      {words}
      <CopyButton text={address} what={`address of ${name}`} label="Copy address" className="min-w-[128px]!" />
      {/* (beside "Copy address" the address shares its row: the line goes under both, the row's whole width) */}
      {below && <span className="basis-full">{below}</span>}
    </span>
  );
}
