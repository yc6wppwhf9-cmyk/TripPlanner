"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { Comparison } from "@/components/Comparison";
import { CITIES } from "@/lib/sample-data";

function plus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function ComparePage() {
  const [q, setQ] = useState({ origin: "Mumbai", destination: "London", departDate: plus(21), returnDate: plus(25) });
  const set = (k: keyof typeof q, v: string) => setQ((s) => ({ ...s, [k]: v }));

  return (
    <>
      <PageHeader title="Compare flights and hotels" subtitle="Check prices before raising a request. Results are sample data until a booking provider is connected." />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">From</label>
          <select className="input" value={q.origin} onChange={(e) => set("origin", e.target.value)}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">To</label>
          <select className="input" value={q.destination} onChange={(e) => set("destination", e.target.value)}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Depart</label>
          <input type="date" className="input" value={q.departDate} onChange={(e) => set("departDate", e.target.value)} />
        </div>
        <div>
          <label className="label">Return</label>
          <input type="date" className="input" value={q.returnDate} onChange={(e) => set("returnDate", e.target.value)} />
        </div>
      </div>
      <Comparison {...q} />
    </>
  );
}
