export type SeatStatus = "available" | "sold" | "held"

export type DefaultSeat = {
  status: SeatStatus
  selectedBy: string | null
  holdExpiresAt: string | null
}

export const SEAT_ROWS = [
  ["A1", "A2", "A3", "A4", "A5"],
  ["B1", "B2", "B3", "B4", "B5"],
  ["C1", "C2", "C3", "C4", "C5"],
  ["D1", "D2", "D3", "D4", "D5"],
  ["E1", "E2", "E3", "E4", "E5"],
]

const SOLD_AT_START = ["A3", "B2", "B4", "C3", "D3", "E3"]

export function createDefaultSeats(): Record<string, DefaultSeat> {
  const seats: Record<string, DefaultSeat> = {}
  SEAT_ROWS.flat().forEach(id => {
    seats[id] = {
      status: SOLD_AT_START.includes(id) ? "sold" : "available",
      selectedBy: null,
      holdExpiresAt: null,
    }
  })
  return seats
}