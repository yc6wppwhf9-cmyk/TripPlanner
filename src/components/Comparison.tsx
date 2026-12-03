"use client";

import { useMemo, useState } from "react";
import type { FlightOption, HotelOption } from "@/lib/types";
import { searchFlights, searchHotels } from "@/lib/sample-data";
import { flightPolicyIssues, hotelCap, hotelPolicyIssues, money, nightsBetween } from "@/lib/policy";

function dur(m: number) {
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

type FlightSort = "price" | "duration" | "depart";
type HotelSort = "price" | "rating" | "distance";

export interface Selection {
  flight?: FlightOption;
  hotel?: HotelOption;
}

export function Comparison({
  origin,
  destination,
  departDate,
  returnDate,
  showFlights = true,
  showHotels = true,
  selection,
  onSelect,
}: {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  showFlights?: boolean;
  showHotels?: boolean;
  selection?: Selection;
  onSelect?: (s: Selection) => void;
}) {
  const [tab, setTab] = useState<"flights" | "hotels">(showFlights ? "flights" : "hotels");
  const flights = useMemo(() => searchFlights(origin, destination, departDate), [origin, destination, departDate]);
  const hotels = useMemo(() => searchHotels(destination), [destination]);
  const nights = nightsBetween(departDate, returnDate);

  return (
    <div>
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm sm:inline-flex">
        {showFlights && (
          <button onClick={() => setTab("flights")} className={`flex-1 whitespace-nowrap rounded-md px-4 py-1.5 ${tab === "flights" ? "bg-white font-medium shadow-sm" : "text-slate-600"}`}>
            Flights ({flights.length})
          </button>
        )}
        {showHotels && (
          <button onClick={() => setTab("hotels")} className={`flex-1 whitespace-nowrap rounded-md px-4 py-1.5 ${tab === "hotels" ? "bg-white font-medium shadow-sm" : "text-slate-600"}`}>
            Hotels ({hotels.length})
          </button>
        )}
      </div>
      {tab === "flights" && showFlights ? (
        <FlightCompare flights={flights} selected={selection?.flight} onSelect={onSelect ? (f) => onSelect({ ...selection, flight: f }) : undefined} />
      ) : (
        <HotelCompare hotels={hotels} nights={nights} city={destination} selected={selection?.hotel} onSelect={onSelect ? (h) => onSelect({ ...selection, hotel: h }) : undefined} />
      )}
    </div>
  );
}

function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">{children}</div>;
}

function PolicyTag({ issues }: { issues: string[] }) {
  return issues.length ? (
    <span title={issues.join("; ")} className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700">
      Out of policy
    </span>
  ) : (
    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700">In policy</span>
  );
}

function FlightCompare({ flights, selected, onSelect }: { flights: FlightOption[]; selected?: FlightOption; onSelect?: (f: FlightOption) => void }) {
  const [sort, setSort] = useState<FlightSort>("price");
  const [nonstop, setNonstop] = useState(false);
  const [inPolicy, setInPolicy] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const rows = flights
    .filter((f) => (!nonstop || f.stops === 0) && (!inPolicy || flightPolicyIssues(f).length === 0))
    .sort((a, b) => (sort === "price" ? a.price - b.price : sort === "duration" ? a.durationMin - b.durationMin : a.departTime.localeCompare(b.departTime)));
  const cheapest = Math.min(...rows.map((f) => f.price));
  const fastest = Math.min(...rows.map((f) => f.durationMin));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? [...p.slice(1), id] : [...p, id]));
  const compared = flights.filter((f) => picked.includes(f.id));

  return (
    <>
      <Toolbar>
        <label className="flex items-center gap-2">
          Sort by
          <select className="input !w-auto !py-1" value={sort} onChange={(e) => setSort(e.target.value as FlightSort)}>
            <option value="price">Lowest price</option>
            <option value="duration">Shortest</option>
            <option value="depart">Departure time</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={nonstop} onChange={(e) => setNonstop(e.target.checked)} /> Non-stop only</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={inPolicy} onChange={(e) => setInPolicy(e.target.checked)} /> In policy only</label>
        <span className="text-slate-500 sm:ml-auto">Tick up to 3 to compare side by side</span>
      </Toolbar>

      {compared.length >= 2 && (
        <SideBySide
          title="Flight comparison"
          cols={compared.map((f) => `${f.airline} ${f.flightNo}`)}
          rows={[
            ["Price (return)", compared.map((f) => money(f.price)), compared.map((f) => f.price), "min"],
            ["Duration", compared.map((f) => dur(f.durationMin)), compared.map((f) => f.durationMin), "min"],
            ["Stops", compared.map((f) => (f.stops ? `${f.stops} stop${f.stops > 1 ? "s" : ""}` : "Non-stop")), compared.map((f) => f.stops), "min"],
            ["Times", compared.map((f) => `${f.departTime} → ${f.arriveTime}`)],
            ["Cabin", compared.map((f) => f.cabin)],
            ["Baggage", compared.map((f) => `${f.baggageKg} kg`), compared.map((f) => -f.baggageKg), "min"],
            ["Refundable", compared.map((f) => (f.refundable ? "Yes" : "No"))],
            ["Policy", compared.map((f) => flightPolicyIssues(f).join("; ") || "In policy")],
          ]}
          onClear={() => setPicked([])}
        />
      )}

      <div className="space-y-2">
        {rows.map((f) => {
          const issues = flightPolicyIssues(f);
          const isSel = selected?.id === f.id;
          return (
            <div key={f.id} className={`card flex flex-wrap items-center gap-4 p-4 ${isSel ? "ring-2 ring-brand-500" : ""}`}>
              <input type="checkbox" aria-label="Compare" checked={picked.includes(f.id)} onChange={() => toggle(f.id)} />
              <div className="w-40">
                <div className="font-medium">{f.airline}</div>
                <div className="text-xs text-slate-500">{f.flightNo} · {f.cabin}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-lg font-semibold tabular-nums">{f.departTime}</div>
                <div className="text-center text-xs text-slate-500">
                  {dur(f.durationMin)}
                  <div className="my-0.5 h-px w-20 bg-slate-300" />
                  {f.stops ? `${f.stops} stop${f.stops > 1 ? "s" : ""}` : "Non-stop"}
                </div>
                <div className="text-lg font-semibold tabular-nums">{f.arriveTime}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {f.price === cheapest && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">Cheapest</span>}
                {f.durationMin === fastest && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-xs font-medium text-violet-700">Fastest</span>}
                <PolicyTag issues={issues} />
                {f.refundable && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Refundable</span>}
              </div>
              <div className="ml-auto text-right">
                <div className="text-lg font-semibold tabular-nums">{money(f.price)}</div>
                <div className="text-xs text-slate-500">return, per person</div>
              </div>
              {onSelect && (
                <button className={isSel ? "btn-primary" : "btn-secondary"} onClick={() => onSelect(f)}>
                  {isSel ? "Selected" : "Select"}
                </button>
              )}
            </div>
          );
        })}
        {!rows.length && <div className="card p-6 text-center text-sm text-slate-500">No flights match these filters.</div>}
      </div>
    </>
  );
}

function HotelCompare({ hotels, nights, city, selected, onSelect }: { hotels: HotelOption[]; nights: number; city: string; selected?: HotelOption; onSelect?: (h: HotelOption) => void }) {
  const [sort, setSort] = useState<HotelSort>("price");
  const [inPolicy, setInPolicy] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const rows = hotels
    .filter((h) => !inPolicy || hotelPolicyIssues(h).length === 0)
    .sort((a, b) => (sort === "price" ? a.pricePerNight - b.pricePerNight : sort === "rating" ? b.rating - a.rating : a.distanceKm - b.distanceKm));
  const cheapest = Math.min(...rows.map((h) => h.pricePerNight));
  const best = Math.max(...rows.map((h) => h.rating));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? [...p.slice(1), id] : [...p, id]));
  const compared = hotels.filter((h) => picked.includes(h.id));

  return (
    <>
      <Toolbar>
        <label className="flex items-center gap-2">
          Sort by
          <select className="input !w-auto !py-1" value={sort} onChange={(e) => setSort(e.target.value as HotelSort)}>
            <option value="price">Lowest price</option>
            <option value="rating">Best rated</option>
            <option value="distance">Closest to centre</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={inPolicy} onChange={(e) => setInPolicy(e.target.checked)} /> In policy only</label>
        <span className="text-slate-500">Policy cap in {city}: {money(hotelCap(city))}/night · {nights} night{nights > 1 ? "s" : ""}</span>
      </Toolbar>

      {compared.length >= 2 && (
        <SideBySide
          title="Hotel comparison"
          cols={compared.map((h) => h.name)}
          rows={[
            ["Per night", compared.map((h) => money(h.pricePerNight)), compared.map((h) => h.pricePerNight), "min"],
            [`Total (${nights} nights)`, compared.map((h) => money(h.pricePerNight * nights)), compared.map((h) => h.pricePerNight), "min"],
            ["Guest rating", compared.map((h) => `${h.rating}/10`), compared.map((h) => -h.rating), "min"],
            ["Stars", compared.map((h) => "★".repeat(h.stars))],
            ["Area", compared.map((h) => `${h.area}, ${h.distanceKm} km`), compared.map((h) => h.distanceKm), "min"],
            ["Breakfast", compared.map((h) => (h.breakfast ? "Included" : "No"))],
            ["Free cancellation", compared.map((h) => (h.freeCancellation ? "Yes" : "No"))],
            ["Amenities", compared.map((h) => h.amenities.join(", "))],
            ["Policy", compared.map((h) => hotelPolicyIssues(h).join("; ") || "In policy")],
          ]}
          onClear={() => setPicked([])}
        />
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((h) => {
          const isSel = selected?.id === h.id;
          return (
            <div key={h.id} className={`card flex flex-col gap-3 p-4 ${isSel ? "ring-2 ring-brand-500" : ""}`}>
              <div className="flex items-start gap-3">
                <input type="checkbox" className="mt-1" aria-label="Compare" checked={picked.includes(h.id)} onChange={() => toggle(h.id)} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{h.name}</div>
                  <div className="text-xs text-slate-500">
                    <span className="text-amber-500">{"★".repeat(h.stars)}</span> · {h.area} · {h.distanceKm} km from centre
                  </div>
                </div>
                <div className="rounded-md bg-slate-900 px-2 py-1 text-sm font-semibold text-white">{h.rating}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {h.pricePerNight === cheapest && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">Cheapest</span>}
                {h.rating === best && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-xs font-medium text-violet-700">Top rated</span>}
                <PolicyTag issues={hotelPolicyIssues(h)} />
                {h.breakfast && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Breakfast</span>}
                {h.freeCancellation && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Free cancellation</span>}
              </div>
              <div className="mt-auto flex items-end justify-between">
                <div className="text-xs text-slate-500">{h.amenities.join(" · ")}</div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{money(h.pricePerNight)}<span className="text-xs font-normal text-slate-500">/night</span></div>
                    <div className="text-xs text-slate-500">{money(h.pricePerNight * nights)} total</div>
                  </div>
                  {onSelect && (
                    <button className={isSel ? "btn-primary" : "btn-secondary"} onClick={() => onSelect(h)}>
                      {isSel ? "Selected" : "Select"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {!rows.length && <div className="card p-6 text-center text-sm text-slate-500">No hotels match these filters.</div>}
      </div>
    </>
  );
}

type Row = [label: string, values: string[], scores?: number[], best?: "min"];

function SideBySide({ title, cols, rows, onClear }: { title: string; cols: string[]; rows: Row[]; onClear: () => void }) {
  return (
    <div className="card mb-4 overflow-x-auto">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <div className="text-sm font-semibold">{title}</div>
        <button className="text-xs text-slate-500 hover:text-slate-800" onClick={onClear}>Clear</button>
      </div>
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="bg-slate-50">
            <th className="th w-40" />
            {cols.map((c) => <th key={c} className="th !normal-case !text-slate-800">{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(([label, values, scores]) => {
            const bestScore = scores ? Math.min(...scores) : undefined;
            const tie = scores ? scores.filter((s) => s === bestScore).length === scores.length : true;
            return (
              <tr key={label}>
                <td className="td font-medium text-slate-500">{label}</td>
                {values.map((v, i) => (
                  <td key={i} className={`td ${!tie && scores?.[i] === bestScore ? "font-semibold text-emerald-700" : ""}`}>{v}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
