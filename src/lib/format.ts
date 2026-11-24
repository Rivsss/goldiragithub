/** WordPress-style date, e.g. "November 23, 2026" (site timezone is UTC). */
export function formatDate(isoGmt: string): string {
  return new Date(`${isoGmt}Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** ISO 8601 with offset, as WordPress prints in datetime="" attributes. */
export const isoWithOffset = (isoGmt: string) => `${isoGmt}+00:00`;
