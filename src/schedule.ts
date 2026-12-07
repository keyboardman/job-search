/** Créneau planifié Europe/Paris : une fois par jour à 13:00. */
export const SCHEDULE_SLOTS = [13] as const;
export type ScheduleSlot = (typeof SCHEDULE_SLOTS)[number];

export function parisDateString(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Heure Europe/Paris (0–23). */
export function parisHour(d = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      hour: "numeric",
      hourCycle: "h23",
    }).format(d),
  );
}

/** Créneau unique 13:00 Europe/Paris. */
export function parisScheduleSlot(_d = new Date()): ScheduleSlot {
  return 13;
}
