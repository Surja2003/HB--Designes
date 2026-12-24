/**
 * What a booking of The Floor will cost, before we confirm it by phone.
 * Shorter bookings still pay for the full shift.
 */
export function estimateRent({
  perShift,
  extraHour,
  shiftHours,
  hours,
}: {
  perShift: number;
  extraHour: number;
  shiftHours: number;
  hours: number;
}): number {
  return perShift + extraHour * Math.max(0, hours - shiftHours);
}
