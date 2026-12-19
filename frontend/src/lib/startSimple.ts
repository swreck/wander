/**
 * Start simple, see value, then see more (Batches 224 to 226; trip-data/december-plan/start-simple-plan.md). Ken (Dec 18
 * 2026): "look for ways to enhance wander's and/or scouts proactive ability help people to start simple, see value, then
 * see more." All of it sits behind this one switch. Production builds without VITE_START_SIMPLE, so every screen is
 * exactly as it was until Ken has seen the pictures and said yes; going live is one commit that makes it true.
 */
export const START_SIMPLE: boolean = import.meta.env.VITE_START_SIMPLE === "1";

/** Home's two designs, drawn for the fresh judge from the same data (the weather page was won this way): "A" puts today
 *  first and the map under it, "B" keeps the map first at 150 pt. A build picks one with VITE_SIMPLE_HOME=B; A otherwise. */
export const SIMPLE_HOME: "A" | "B" = import.meta.env.VITE_SIMPLE_HOME === "B" ? "B" : "A";
