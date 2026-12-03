import type { HallBooking } from '../types';

/** True when two HH:mm ranges overlap (touching edges do not overlap). */
export const timesOverlap = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  aStart < bEnd && bStart < aEnd;

/** Finds an APPROVED booking that overlaps the requested slot for the same hall. */
export function findConflict(
  bookings: HallBooking[],
  hallId: string,
  date: string,
  start: string,
  end: string,
  ignoreId?: string,
): HallBooking | undefined {
  return bookings.find(
    (b) =>
      b.status === 'approved' &&
      b.id !== ignoreId &&
      b.hallId === hallId &&
      b.date === date &&
      timesOverlap(start, end, b.startTime, b.endTime),
  );
}
