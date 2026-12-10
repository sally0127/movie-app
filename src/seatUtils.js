export const HOLD_MINUTES = 5

export function isHoldActive(seat, now) {
  return seat.status === "selected"
    && seat.holdExpiresAt
    && seat.holdExpiresAt.toMillis() > now
}