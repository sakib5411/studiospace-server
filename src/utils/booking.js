/**
 * Returns true when two half-open time ranges [start, end) overlap.
 * Times are zero-padded HH:MM strings, so lexical comparison is safe.
 */
export function hasTimeOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

export function timeToMinutes(time) {
  if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) return NaN;
  const [hours, minutes] = time.split(":").map(Number);
  if (hours > 23 || minutes > 59) return NaN;
  return hours * 60 + minutes;
}

export function isValidTimeRange(startTime, endTime) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return Number.isFinite(start) && Number.isFinite(end) && end > start;
}
