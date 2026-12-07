/**
 * W01 on the school's launch pad, one Space per step:
 *   1  the robot helper pops up and says hi; the class votes its name (keys 1–3)
 *   2  the mission: five things are hiding in space — find them all to fly home
 *   3  "3!"   4  "2!"   5  the robot says "BANANA?!" (the class shouts "NO! ONE!")   6  "1!"
 * then Space = blast off.
 */
export const LIFTOFF_NAME = 1;
export const LIFTOFF_MISSION = 2;
export const LIFTOFF_BANANA = 5;
export const LIFTOFF_STAGES = 6;
export const MISSION_MS = 2000;
export const liftoffStepMs = (s: number) => (s === LIFTOFF_NAME ? 900 : s === LIFTOFF_MISSION ? MISSION_MS : s === LIFTOFF_BANANA ? 800 : 650);
/** the big number for each countdown stage (null = not a countdown number) */
export const countdownText = (s: number) => (s === 3 ? '3' : s === 4 ? '2' : s === LIFTOFF_BANANA ? 'BANANA?!' : s === 6 ? '1' : null);
