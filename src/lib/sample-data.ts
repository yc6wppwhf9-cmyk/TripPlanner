import type { FlightOption, HotelOption, TravelRequest, User } from "./types";

// ---------------------------------------------------------------------------
// SAMPLE DATA. No real flight or hotel API is connected yet. Options below are
// generated deterministically from the route so the same search always shows
// the same results. Swap `searchFlights` / `searchHotels` for a real provider.
// ---------------------------------------------------------------------------

export const USERS: User[] = [
  { id: "u-hr", name: "Priya Shah", role: "hr", department: "People Ops" },
  { id: "u-mgr1", name: "Daniel Okafor", role: "manager", department: "Sales" },
  { id: "u-mgr2", name: "Mei Lin", role: "manager", department: "Engineering" },
  { id: "u-emp1", name: "Arjun Mehta", role: "employee", department: "Sales", managerId: "u-mgr1" },
  { id: "u-emp2", name: "Sara Novak", role: "employee", department: "Sales", managerId: "u-mgr1" },
  { id: "u-emp3", name: "Tom Becker", role: "employee", department: "Engineering", managerId: "u-mgr2" },
];

export const CITIES = [
  "Mumbai",
  "Delhi",
  "Bengaluru",
  "Dubai",
  "Singapore",
  "London",
  "New York",
  "San Francisco",
  "Berlin",
  "Tokyo",
];

const AIRLINES = [
  { name: "SkyBridge Air", code: "SB" },
  { name: "Northwind Airways", code: "NW" },
  { name: "Coastal Jet", code: "CJ" },
  { name: "Meridian Airlines", code: "MA" },
  { name: "BlueHaven", code: "BH" },
];

const HOTEL_BRANDS = [
  "Grand Plaza",
  "Harbour View",
  "City Stay Suites",
  "The Meridian",
  "Parkside Inn",
  "Business Hub Hotel",
  "Urban Nest",
  "Royal Crest",
];

const AREAS = ["Central", "Business District", "Airport", "Old Town", "Riverside", "Tech Park"];
const AMENITIES = ["Wi-Fi", "Gym", "Pool", "Airport shuttle", "Workspace", "Laundry", "Spa", "Parking"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string) {
  let x = hash(seed) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

// rough "distance" so long-haul routes cost more and take longer
function routeBaseMinutes(a: string, b: string): number {
  const i = CITIES.indexOf(a);
  const j = CITIES.indexOf(b);
  if (i < 0 || j < 0) return 180 + (hash(a + b) % 600);
  return 90 + Math.abs(i - j) * 110;
}

export function searchFlights(origin: string, destination: string, date: string): FlightOption[] {
  const r = rng(`${origin}|${destination}|${date}`);
  const base = routeBaseMinutes(origin, destination);
  const out: FlightOption[] = [];
  for (let k = 0; k < 8; k++) {
    const airline = AIRLINES[Math.floor(r() * AIRLINES.length)];
    const stops = r() < 0.55 ? 0 : r() < 0.8 ? 1 : 2;
    const duration = Math.round(base * (1 + stops * 0.35) + r() * 60);
    const depMin = Math.floor(r() * 22 * 60);
    const arrMin = (depMin + duration) % (24 * 60);
    const cabinRoll = r();
    const cabin = cabinRoll < 0.65 ? "Economy" : cabinRoll < 0.85 ? "Premium Economy" : "Business";
    const cabinMult = cabin === "Economy" ? 1 : cabin === "Premium Economy" ? 1.6 : 3.2;
    const price = Math.round((base * 1.4 + 80 + r() * 220 - stops * 60) * cabinMult);
    out.push({
      id: `F-${hash(origin + destination + date + k).toString(36).slice(0, 6).toUpperCase()}`,
      airline: airline.name,
      flightNo: `${airline.code}${100 + Math.floor(r() * 899)}`,
      origin,
      destination,
      departTime: `${pad(Math.floor(depMin / 60))}:${pad(depMin % 60)}`,
      arriveTime: `${pad(Math.floor(arrMin / 60))}:${pad(arrMin % 60)}`,
      durationMin: duration,
      stops,
      cabin,
      price: Math.max(90, price),
      refundable: r() < 0.4,
      baggageKg: [15, 20, 23, 30][Math.floor(r() * 4)],
    });
  }
  return out;
}

export function searchHotels(city: string): HotelOption[] {
  const r = rng(`hotel|${city}`);
  const out: HotelOption[] = [];
  const used = new Set<string>();
  for (let k = 0; k < 8; k++) {
    let brand = HOTEL_BRANDS[Math.floor(r() * HOTEL_BRANDS.length)];
    while (used.has(brand)) brand = HOTEL_BRANDS[(HOTEL_BRANDS.indexOf(brand) + 1) % HOTEL_BRANDS.length];
    used.add(brand);
    const stars = 3 + Math.floor(r() * 3);
    const amenities = AMENITIES.filter(() => r() < 0.5);
    out.push({
      id: `H-${hash(city + brand).toString(36).slice(0, 6).toUpperCase()}`,
      name: `${brand} ${city}`,
      city,
      area: AREAS[Math.floor(r() * AREAS.length)],
      stars,
      rating: Math.round((6.8 + r() * 2.9) * 10) / 10,
      pricePerNight: Math.round(70 + stars * 35 + r() * 120),
      distanceKm: Math.round(r() * 150) / 10,
      breakfast: r() < 0.55,
      freeCancellation: r() < 0.6,
      amenities: amenities.length ? amenities : ["Wi-Fi"],
    });
  }
  return out;
}

export function findFlight(id: string, origin: string, destination: string, date: string) {
  return searchFlights(origin, destination, date).find((f) => f.id === id);
}

export function findHotel(id: string, city: string) {
  return searchHotels(city).find((h) => h.id === id);
}

function daysFromNow(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function ago(hours: number) {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

export function seedRequests(): TravelRequest[] {
  return [
    {
      id: "TR-1001",
      employeeId: "u-emp1",
      purpose: "Client pitch with Acme Retail",
      origin: "Mumbai",
      destination: "Dubai",
      departDate: daysFromNow(12),
      returnDate: daysFromNow(15),
      needsFlight: true,
      needsHotel: true,
      estimatedBudget: 1400,
      status: "pending_manager",
      createdAt: ago(5),
      history: [{ at: ago(5), byId: "u-emp1", action: "Submitted" }],
    },
    {
      id: "TR-1002",
      employeeId: "u-emp3",
      purpose: "Engineering offsite",
      origin: "Bengaluru",
      destination: "Singapore",
      departDate: daysFromNow(20),
      returnDate: daysFromNow(24),
      needsFlight: true,
      needsHotel: true,
      estimatedBudget: 1800,
      status: "pending_hr",
      createdAt: ago(30),
      history: [
        { at: ago(30), byId: "u-emp3", action: "Submitted" },
        { at: ago(20), byId: "u-mgr2", action: "Manager approved", comment: "Planned in Q4 budget." },
      ],
    },
    {
      id: "TR-1003",
      employeeId: "u-emp2",
      purpose: "Trade show: RetailTech Expo",
      origin: "Delhi",
      destination: "London",
      departDate: daysFromNow(30),
      returnDate: daysFromNow(35),
      needsFlight: true,
      needsHotel: true,
      estimatedBudget: 3200,
      status: "approved",
      createdAt: ago(72),
      history: [
        { at: ago(72), byId: "u-emp2", action: "Submitted" },
        { at: ago(60), byId: "u-mgr1", action: "Manager approved" },
        { at: ago(40), byId: "u-hr", action: "HR approved", comment: "Ready to book." },
      ],
    },
    {
      id: "TR-1004",
      employeeId: "u-emp1",
      purpose: "Quarterly sales review",
      origin: "Mumbai",
      destination: "Delhi",
      departDate: daysFromNow(6),
      returnDate: daysFromNow(7),
      needsFlight: true,
      needsHotel: true,
      estimatedBudget: 600,
      status: "booked",
      createdAt: ago(200),
      history: [
        { at: ago(200), byId: "u-emp1", action: "Submitted" },
        { at: ago(180), byId: "u-mgr1", action: "Manager approved" },
        { at: ago(150), byId: "u-hr", action: "HR approved" },
        { at: ago(149), byId: "u-hr", action: "Booked", comment: "Ref BK-7Q2M" },
      ],
      booking: {
        flightCost: 240,
        hotelCost: 165,
        total: 405,
        reference: "BK-7Q2M",
        bookedAt: ago(149),
        bookedById: "u-hr",
      },
    },
    {
      id: "TR-1005",
      employeeId: "u-emp3",
      purpose: "Conference: DevSummit",
      origin: "Bengaluru",
      destination: "San Francisco",
      departDate: daysFromNow(45),
      returnDate: daysFromNow(52),
      needsFlight: true,
      needsHotel: true,
      estimatedBudget: 6500,
      status: "rejected",
      createdAt: ago(100),
      history: [
        { at: ago(100), byId: "u-emp3", action: "Submitted" },
        { at: ago(90), byId: "u-mgr2", action: "Manager rejected", comment: "Over budget this quarter, try virtual attendance." },
      ],
    },
  ];
}
