export type Role = "employee" | "manager" | "hr";

export interface User {
  id: string;
  name: string;
  role: Role;
  department: string;
  managerId?: string;
}

export type RequestStatus =
  | "pending_manager"
  | "pending_hr"
  | "approved"
  | "booked"
  | "rejected"
  | "cancelled";

export interface HistoryEntry {
  at: string;
  byId: string;
  action: string;
  comment?: string;
}

export interface Booking {
  flightId?: string;
  hotelId?: string;
  flightCost: number;
  hotelCost: number;
  total: number;
  reference: string;
  bookedAt: string;
  bookedById: string;
}

export interface TravelRequest {
  id: string;
  employeeId: string;
  purpose: string;
  origin: string;
  destination: string;
  departDate: string; // yyyy-mm-dd
  returnDate: string; // yyyy-mm-dd
  needsFlight: boolean;
  needsHotel: boolean;
  estimatedBudget: number;
  notes?: string;
  status: RequestStatus;
  createdAt: string;
  history: HistoryEntry[];
  booking?: Booking;
}

export type CabinClass = "Economy" | "Premium Economy" | "Business";

export interface FlightOption {
  id: string;
  airline: string;
  flightNo: string;
  origin: string;
  destination: string;
  departTime: string; // HH:mm
  arriveTime: string; // HH:mm
  durationMin: number;
  stops: number;
  cabin: CabinClass;
  price: number; // round trip, per traveller
  refundable: boolean;
  baggageKg: number;
}

export interface HotelOption {
  id: string;
  name: string;
  city: string;
  area: string;
  stars: number;
  rating: number; // guest rating out of 10
  pricePerNight: number;
  distanceKm: number; // from city centre / office
  breakfast: boolean;
  freeCancellation: boolean;
  amenities: string[];
}
