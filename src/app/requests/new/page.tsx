"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/ui";
import { CITIES } from "@/lib/sample-data";

function plus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function NewRequest() {
  const { submitRequest, me } = useStore();
  const router = useRouter();
  const [f, setF] = useState({
    purpose: "",
    origin: "Mumbai",
    destination: "Dubai",
    departDate: plus(14),
    returnDate: plus(17),
    needsFlight: true,
    needsHotel: true,
    estimatedBudget: 1200,
    notes: "",
  });
  const [error, setError] = useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.purpose.trim()) return setError("Add the purpose of the trip.");
    if (f.origin === f.destination) return setError("Origin and destination must differ.");
    if (f.returnDate < f.departDate) return setError("Return date must be on or after the departure date.");
    if (!f.needsFlight && !f.needsHotel) return setError("Pick at least a flight or a hotel.");
    const id = submitRequest({ ...f, purpose: f.purpose.trim(), notes: f.notes.trim() || undefined });
    router.push(`/requests/${id}`);
  }

  return (
    <>
      <PageHeader
        title="New travel request"
        subtitle={
          me.role === "employee"
            ? "Goes to your manager first, then HR. HR books once both approve."
            : "Your own trips go straight to HR for approval."
        }
      />
      <form onSubmit={submit} className="card max-w-2xl space-y-5 p-6">
        <div>
          <label className="label">Purpose of trip</label>
          <input className="input" value={f.purpose} onChange={(e) => set("purpose", e.target.value)} placeholder="e.g. Client meeting with Acme" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">From</label>
            <select className="input" value={f.origin} onChange={(e) => set("origin", e.target.value)}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">To</label>
            <select className="input" value={f.destination} onChange={(e) => set("destination", e.target.value)}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Depart</label>
            <input type="date" className="input" value={f.departDate} onChange={(e) => set("departDate", e.target.value)} />
          </div>
          <div>
            <label className="label">Return</label>
            <input type="date" className="input" value={f.returnDate} onChange={(e) => set("returnDate", e.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.needsFlight} onChange={(e) => set("needsFlight", e.target.checked)} /> Needs flight
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.needsHotel} onChange={(e) => set("needsHotel", e.target.checked)} /> Needs hotel
          </label>
        </div>
        <div className="max-w-xs">
          <label className="label">Estimated budget (USD)</label>
          <input type="number" min={0} className="input" value={f.estimatedBudget} onChange={(e) => set("estimatedBudget", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Notes for approver (optional)</label>
          <textarea className="input min-h-20" value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Preferred times, visa needs, client paying, etc." />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary" type="submit">Submit request</button>
          <button className="btn-secondary" type="button" onClick={() => router.back()}>Cancel</button>
        </div>
      </form>
    </>
  );
}
