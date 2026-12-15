import CopyButton from "./CopyButton";

/** A hotel's street address with "Copy address" beside it: land, open a car app, paste it as where you're going (Ken,
 *  Dec 15 2026: "Hotels need address on next and day screen's for fast copy and paste into a car app like grab… e.g.,
 *  fly, arrive, car to hotel"). Until then the address was words near the foot of the day, to be typed again by hand.
 *  Spans throughout, so it can sit inside a sentence's paragraph. The words can be pressed and held too, which is what
 *  the button says to do when the phone refuses its clipboard. A postal code ("381-0497") stays on one line. The
 *  button keeps one width through "Copied", so the address beside it never re-wraps under a thumb. Where the row is
 *  narrow (a check-in opened in the day's list, beside its time) the button sits under the address, which keeps the
 *  row's whole width: a long address in a 100-point column ran to five lines. */
export default function AddressCopy({ address, name, className = "mt-1" }: { address: string; name: string; className?: string }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`} data-address-copy>
      <span className="flex-1 basis-[170px] min-w-0 text-sm text-[#514636] [overflow-wrap:anywhere]" style={{ userSelect: "text", WebkitUserSelect: "text" }}>
        {address.split(/(\d{3}-\d{4})/).map((part, k) => (k % 2 ? <span key={k} className="whitespace-nowrap">{part}</span> : part))}
      </span>
      <CopyButton text={address} what={`address of ${name}`} label="Copy address" className="min-w-[128px]!" />
    </span>
  );
}
