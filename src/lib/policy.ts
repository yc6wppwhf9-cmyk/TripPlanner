import type { FlightOption, HotelOption } from "./types";

// Sample company travel policy. These numbers are placeholders: replace them with
// the real policy before going live.
export const POLICY = {
  currency: "USD",
  businessClassMinDurationMin: 6 * 60, // business class only allowed on flights of 6h+
  maxHotelPerNight: {
    default: 180,
    "New York": 260,
    London: 240,
    Singapore: 220,
    Dubai: 220,
    "San Francisco": 250,
  } as Record<string, number>,
  maxHotelStars: 4,
};

export function hotelCap(city: string): number {
  return POLICY.maxHotelPerNight[city] ?? POLICY.maxHotelPerNight.default;
}

export function flightPolicyIssues(f: FlightOption): string[] {
  const issues: string[] = [];
  if (f.cabin === "Business" && f.durationMin < POLICY.businessClassMinDurationMin)
    issues.push("Business class needs a flight of 6h or more");
  if (f.cabin === "Premium Economy" && f.durationMin < 4 * 60)
    issues.push("Premium economy needs a flight of 4h or more");
  return issues;
}

export function hotelPolicyIssues(h: HotelOption): string[] {
  const issues: string[] = [];
  const cap = hotelCap(h.city);
  if (h.pricePerNight > cap) issues.push(`Over nightly cap of $${cap}`);
  if (h.stars > POLICY.maxHotelStars) issues.push(`Above ${POLICY.maxHotelStars}-star limit`);
  return issues;
}

export function money(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: POLICY.currency,
    maximumFractionDigits: 0,
  }).format(n);
}

export function nightsBetween(a: string, b: string): number {
  const d = (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
  return Math.max(1, Math.round(d));
}
