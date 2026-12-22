/**
 * browser.close() for Google Chrome (Playwright, channel "chrome"), never longer than `ms`. Chrome itself quits within
 * a few seconds, but its crash reporter, which outlives it and holds Chrome's output pipe, can stay about 20 s more
 * (Batch 238's map page, Dec 22 2026; longer on a busy Mac), and Playwright's close waits for that pipe to close. Past
 * the cap the file goes on: Playwright's own handler ends whatever it launched when the test process exits.
 */
export async function closeChrome(browser: { close(): Promise<void> } | null | undefined, ms = 8000): Promise<"closed" | "capped"> {
  if (!browser) return "closed";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const capped = new Promise<"capped">((r) => { timer = setTimeout(() => r("capped"), ms); });
  const how = await Promise.race([browser.close().then(() => "closed" as const, () => "closed" as const), capped]);
  clearTimeout(timer);
  if (how === "capped") console.error(`[close-chrome] browser.close() still waiting after ${ms / 1000} s; left to the test process's exit`);
  return how;
}
